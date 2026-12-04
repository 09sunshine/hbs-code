import crypto from "crypto";
import { env } from "../../../config/env.js";
import { logger } from "../../../config/logger.js";
import { AppError } from "../../../errors/app-error.js";
import {
  CreatePaymentIntentInput,
  CreatePaymentIntentResult,
  NormalizedPaymentStatus,
  PaymentGateway,
  VerifyPaymentInput,
  VerifyPaymentResult,
  WebhookVerificationResult,
} from "../interfaces/payment-gateway.interface.js";

const PAYM_PAID_STATUSES = new Set(["ok", "success", "succes", "completed", "paid"]);
const PAYM_FAILED_STATUSES = new Set(["failed", "cancelled", "canceled", "error"]);

/**
 * Strictly maps Pay'm `trans_status` (or webhook `new_status` / `status`) into PAID | FAILED | PENDING.
 * NEVER checks API-level `"status": true` as payment completion.
 */
export function mapPaymTransStatus(transStatus: unknown): NormalizedPaymentStatus {
  if (typeof transStatus !== "string") {
    return "PENDING";
  }
  const normalized = transStatus.trim().toLowerCase();
  if (!normalized || normalized === "no") {
    return "PENDING";
  }
  if (PAYM_PAID_STATUSES.has(normalized)) {
    return "PAID";
  }
  if (PAYM_FAILED_STATUSES.has(normalized)) {
    return "FAILED";
  }
  return "PENDING";
}

/**
 * Normalizes provider aliases ("paym", "moncash", "natcash", "MonCash/NatCash", etc.) to "PAYM" or "PAYPAL".
 */
export function normalizePaymentProvider(provider?: string, paymentMethod?: string): "PAYM" | "PAYPAL" {
  const p = (provider || "").trim().toLowerCase();
  const m = (paymentMethod || "").trim().toLowerCase();
  if (m === "paypal" || p === "paypal") {
    return "PAYPAL";
  }
  if (
    p === "paym" ||
    p === "moncash" ||
    p === "moncash_ussd" ||
    p === "natcash" ||
    p === "natcash_ussd" ||
    p === "moncash/natcash" ||
    p === "plopplop" ||
    p === "carte" ||
    p === "kashpaw"
  ) {
    return "PAYM";
  }
  return m === "paypal" ? "PAYPAL" : "PAYM";
}

/**
 * Normalizes a Haitian mobile number into 11 digits `509XXXXXXXX`.
 * Accepts 8-digit local numbers (`38123456`) or `509` prefixed (`+509 3812-3456`).
 * Returns null if invalid.
 */
export function normalizeHaitianPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = String(phone).replace(/[^0-9]/g, "");
  if (digits.length === 8) {
    return `509${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("509")) {
    return digits;
  }
  return null;
}

/**
 * Generates a collision-resistant unique Pay'm `refference_id`.
 */
export function generatePaymReferenceId(prefix = "CMD"): string {
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

function isHtmlPayload(raw: string, contentType?: string | null): boolean {
  if (contentType && contentType.toLowerCase().includes("text/html")) {
    return true;
  }
  const trimmed = raw.trim().toLowerCase();
  return trimmed.startsWith("<!doctype") || trimmed.startsWith("<html") || trimmed.includes("<title>");
}

function parsePaymResponseBody(rawText: string, contentType?: string | null): { isHtml: boolean; data: any | null } {
  if (isHtmlPayload(rawText, contentType)) {
    return { isHtml: true, data: null };
  }
  try {
    return { isHtml: false, data: JSON.parse(rawText) };
  } catch {
    return { isHtml: false, data: null };
  }
}

export class PaymGateway implements PaymentGateway {
  private baseUrl: string;
  private clientId: string;
  private clientSecret: string;

  constructor() {
    this.baseUrl = env.PAYM_BASE_URL.replace(/\/+$/, "");
    this.clientId = env.PAYM_CLIENT_ID;
    this.clientSecret = env.PAYM_CLIENT_SECRET;
  }

  private async postToPaym(endpoint: string, payload: Record<string, any>) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const rawText = await response.text();
      const contentType = response.headers.get("content-type");
      const parsed = parsePaymResponseBody(rawText, contentType);
      return { response, rawText, parsed };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * POST /api/paiement-marchand
   * Creates a transaction and returns redirection URL (or null + USSD instructions for USSD).
   * Handles automatic fallback from `natcash` web redirect -> `natcash_ussd` when a valid 509XXXXXXXX phone is supplied.
   */
  async createPaymentIntent(input: CreatePaymentIntentInput): Promise<CreatePaymentIntentResult> {
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw AppError.badRequest("Transaction amount must be greater than zero.");
    }

    if (input.currency === "HTG" && input.amount < 20) {
      throw AppError.badRequest("Pay'm requires a minimum transaction amount of 20 HTG.", {
        code: "MIN_AMOUNT_20_HTG",
      });
    }

    const normalizedPhone = normalizeHaitianPhone(input.phoneNumber);
    const isUssd = input.paymentMethod === "moncash_ussd" || input.paymentMethod === "natcash_ussd";

    if (isUssd && !normalizedPhone) {
      throw AppError.badRequest(
        `A valid 8-digit Haitian phone number (or 509XXXXXXXX) is required for ${input.paymentMethod}.`,
        { code: "INVALID_HAITIAN_PHONE" },
      );
    }

    const effectiveReturnUrl =
      input.returnUrl || env.PAYM_RETURN_URL || `${env.FRONTEND_URL.replace(/\/+$/, "")}/checkout/callback`;

    const buildPayload = (
      method: string,
      refId: string,
      ussdMode: boolean,
      phone: string | null,
    ): Record<string, any> => {
      if (ussdMode) {
        // Strictly send ONLY documented USSD fields (never return_url/lien_retour/redirect_url)
        return {
          client_id: this.clientId,
          refference_id: refId,
          montant: input.amount,
          payment_method: method,
          phone_number: phone,
        };
      }

      const webPayload: Record<string, any> = {
        client_id: this.clientId,
        refference_id: refId,
        montant: input.amount,
        payment_method: method,
        return_url: effectiveReturnUrl,
        lien_retour: effectiveReturnUrl,
        redirect_url: effectiveReturnUrl,
      };
      if (phone) {
        webPayload.phone_number = phone;
      }
      return webPayload;
    };

    const payload = buildPayload(input.paymentMethod, input.referenceId, isUssd, normalizedPhone);

    logger.info(
      { referenceId: input.referenceId, method: input.paymentMethod, isUssd },
      "Initiating Pay'm payment session",
    );

    let callResult;
    try {
      callResult = await this.postToPaym("/api/paiement-marchand", payload);
    } catch (err: any) {
      logger.error({ err: err.message, method: input.paymentMethod }, "Pay'm network call failed");
      if (input.paymentMethod === "natcash" && normalizedPhone) {
        return this.attemptNatcashUssdFallback(input, normalizedPhone, buildPayload);
      }
      if (input.paymentMethod === "natcash") {
        throw new AppError(
          "NatCash web checkout is unavailable upstream. Enter an 8-digit Haitian phone number for NatCash USSD push or switch to MonCash / PayPal.",
          503,
          "NATCASH_GATEWAY_UNAVAILABLE",
          { requiresPhoneForUssd: true, suggestedMethods: ["moncash", "paypal"] },
        );
      }
      throw new AppError(
        "Pay'm payment gateway is temporarily unreachable. Please retry or use PayPal.",
        503,
        "PAYM_GATEWAY_UNAVAILABLE",
        { suggestedMethods: ["paypal"] },
      );
    }

    const { response, parsed } = callResult;
    const data = parsed.data;
    const missingWebUrl = !isUssd && response.ok && data?.status && !data?.url;

    if (!response.ok || parsed.isHtml || !data || !data.status || missingWebUrl) {
      logger.warn(
        {
          httpStatus: response.status,
          isHtml: parsed.isHtml,
          method: input.paymentMethod,
          paymMessage: data?.message,
        },
        "Pay'm session creation failed upstream",
      );

      // Automatic fallback: `natcash` web redirect -> `natcash_ussd` when valid Haitian phone provided
      if (input.paymentMethod === "natcash") {
        if (normalizedPhone) {
          return this.attemptNatcashUssdFallback(input, normalizedPhone, buildPayload);
        }
        throw new AppError(
          "NatCash web checkout is unavailable upstream. Enter your 8-digit Haitian NatCash phone number for USSD push or switch to MonCash / PayPal.",
          503,
          "NATCASH_GATEWAY_UNAVAILABLE",
          { requiresPhoneForUssd: true, suggestedMethods: ["moncash", "paypal"] },
        );
      }

      if (parsed.isHtml || response.status >= 500 || response.status === 403 || !data) {
        throw new AppError(
          "Pay'm gateway returned an upstream error. Please try again or switch payment methods.",
          503,
          "PAYM_GATEWAY_UNAVAILABLE",
          { suggestedMethods: ["moncash", "paypal"] },
        );
      }

      throw new AppError(
        typeof data.message === "string" && data.message.trim()
          ? data.message
          : "Pay'm rejected the payment request.",
        400,
        "PAYM_REQUEST_REJECTED",
        { suggestedMethods: ["moncash", "paypal"] },
      );
    }

    return {
      success: true,
      transactionId: String(data.transaction_id),
      redirectUrl: isUssd ? null : String(data.url),
      provider: "PAYM",
      referenceId: input.referenceId,
      isUssd,
      effectivePaymentMethod: input.paymentMethod,
      phoneNumber: normalizedPhone || undefined,
      ussdInstructions: isUssd
        ? `A ${input.paymentMethod.startsWith("natcash") ? "NatCash" : "MonCash"} USSD prompt has been sent to ${normalizedPhone}. Confirm your PIN on your phone, then click Verify Payment.`
        : undefined,
      message: data.message || "Payment session initialized",
      rawResponse: data,
    };
  }

  private async attemptNatcashUssdFallback(
    input: CreatePaymentIntentInput,
    normalizedPhone: string,
    buildPayload: (method: string, refId: string, ussdMode: boolean, phone: string | null) => Record<string, any>,
  ): Promise<CreatePaymentIntentResult> {
    const freshRef = generatePaymReferenceId("CMD-NCU");
    const ussdPayload = buildPayload("natcash_ussd", freshRef, true, normalizedPhone);

    logger.info(
      { previousRef: input.referenceId, freshRef, phone: normalizedPhone },
      "Falling back from natcash web redirect to natcash_ussd",
    );

    try {
      const { response, parsed } = await this.postToPaym("/api/paiement-marchand", ussdPayload);
      const data = parsed.data;

      if (!response.ok || parsed.isHtml || !data || !data.status) {
        throw new AppError(
          "NatCash gateway is currently unavailable. Please switch to MonCash or PayPal.",
          503,
          "NATCASH_GATEWAY_UNAVAILABLE",
          { suggestedMethods: ["moncash", "paypal"] },
        );
      }

      return {
        success: true,
        transactionId: String(data.transaction_id),
        redirectUrl: null,
        provider: "PAYM",
        referenceId: freshRef,
        previousReferenceId: input.referenceId,
        isUssd: true,
        effectivePaymentMethod: "natcash_ussd",
        phoneNumber: normalizedPhone,
        ussdInstructions: `NatCash web checkout redirected to USSD push. Confirm the payment prompt on ${normalizedPhone} with your PIN, then verify status.`,
        message: data.message || "NatCash USSD payment prompt sent",
        rawResponse: data,
      };
    } catch (err: any) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        "NatCash gateway is temporarily unavailable. Please try MonCash or PayPal.",
        503,
        "NATCASH_GATEWAY_UNAVAILABLE",
        { suggestedMethods: ["moncash", "paypal"] },
      );
    }
  }

  /**
   * POST /api/paiement-verify
   * Strictly checks `trans_status` (NEVER `data.status === true`).
   */
  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    if (!input.referenceId && !input.transactionId) {
      throw AppError.badRequest("Either referenceId or transactionId must be provided to verify Pay'm payment.");
    }

    const payload: Record<string, any> = {
      client_id: this.clientId,
    };
    if (input.referenceId) payload.refference_id = input.referenceId;
    if (input.transactionId) payload.transaction_id = input.transactionId;

    let callResult;
    try {
      callResult = await this.postToPaym("/api/paiement-verify", payload);
    } catch (err: any) {
      logger.error({ err: err.message, referenceId: input.referenceId }, "Pay'm verification request unreachable");
      throw new AppError(
        "Unable to reach Pay'm verification service. Payment remains pending.",
        503,
        "PAYM_VERIFICATION_UNAVAILABLE",
      );
    }

    const { response, parsed } = callResult;
    const data = parsed.data;

    if (parsed.isHtml || response.status >= 500 || response.status === 403 || !data) {
      throw new AppError(
        "Pay'm verification gateway returned an upstream error. Payment remains pending.",
        503,
        "PAYM_VERIFICATION_UNAVAILABLE",
      );
    }

    // API-level `data.status === false` means lookup failed / not found -> NEVER treat as paid
    if (!response.ok || data.status !== true) {
      return {
        success: false,
        isPaid: false,
        status: "PENDING",
        transStatus: typeof data.trans_status === "string" ? data.trans_status : "no",
        amount: 0,
        currency: "HTG",
        transactionId: String(data.transaction_id || input.transactionId || ""),
        referenceId: String(data.refference_id || input.referenceId || ""),
        rawResponse: data,
      };
    }

    // Authoritative check: ONLY `trans_status` determines payment outcome (`status: true` only means lookup OK)
    const normalizedStatus = mapPaymTransStatus(data.trans_status);
    const isPaid = normalizedStatus === "PAID";

    return {
      success: true,
      isPaid,
      status: normalizedStatus,
      transStatus: typeof data.trans_status === "string" ? data.trans_status : "no",
      amount: Number(data.montant) || 0,
      currency: "HTG",
      transactionId: String(data.transaction_id || input.transactionId || ""),
      referenceId: String(data.refference_id || input.referenceId || ""),
      providerTransactionId: data.provider_transac || data.provider_payment_id || undefined,
      payerPhone: data.toPhone || data.phone_number || undefined,
      rawResponse: data,
    };
  }

  /**
   * Verifies Webhook HMAC-SHA256 signature in constant time against exact raw request body.
   * Supports header casings: x-webhook-signature, X-Webhook-Signature, x-signature, signature.
   * Supports nested (`data.transaction` / `transaction`) and flat payloads.
   */
  async verifyWebhook(
    rawBody: string | Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<WebhookVerificationResult> {
    const rawBuffer = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, "utf8");
    const rawString = rawBuffer.toString("utf8");

    // Case-insensitive lookup for supported signature headers
    const lowerHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(headers || {})) {
      if (v !== undefined) {
        lowerHeaders[k.toLowerCase()] = Array.isArray(v) ? v[0] : v;
      }
    }

    const sigHeader =
      lowerHeaders["x-webhook-signature"] ||
      lowerHeaders["x-signature"] ||
      lowerHeaders["signature"];

    let isValid = false;

    if (sigHeader && this.clientSecret) {
      const receivedHmac = sigHeader.trim().replace(/^sha256=/i, "");
      const expectedHmac = crypto
        .createHmac("sha256", this.clientSecret)
        .update(rawBuffer)
        .digest("hex");

      try {
        const receivedBuffer = Buffer.from(receivedHmac, "hex");
        const expectedBuffer = Buffer.from(expectedHmac, "hex");
        if (
          receivedBuffer.length > 0 &&
          receivedBuffer.length === expectedBuffer.length &&
          crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
        ) {
          isValid = true;
        }
      } catch {
        isValid = false;
      }
    }

    let payload: any = {};
    try {
      payload = JSON.parse(rawString);
    } catch {
      return {
        isValid: false,
        eventType: "unknown",
        rawPayload: rawString,
      };
    }

    const eventType = String(payload.event || "transaction.status_changed");

    // Support nested (`data.transaction`, `transaction`, `data`) and flat payloads
    const tx =
      (payload.data && typeof payload.data.transaction === "object" && payload.data.transaction) ||
      (payload.transaction && typeof payload.transaction === "object" && payload.transaction) ||
      (payload.data && typeof payload.data === "object" && payload.data) ||
      payload;

    const rawStatus =
      tx.new_status ??
      tx.trans_status ??
      tx.status ??
      payload.new_status ??
      payload.trans_status ??
      payload.status;

    const mappedStatus = mapPaymTransStatus(rawStatus);

    const transactionIdRaw =
      tx.transaction_id ?? tx.id_transaction ?? payload.transaction_id ?? payload.id_transaction;
    const referenceIdRaw =
      tx.refference_id ?? tx.reference_id ?? payload.refference_id ?? payload.reference_id;
    const providerPaymentIdRaw =
      tx.provider_transac ?? tx.provider_payment_id ?? payload.provider_transac ?? payload.provider_payment_id;
    const amountRaw = tx.montant ?? tx.amount ?? payload.montant ?? payload.amount;
    const phoneRaw = tx.toPhone ?? tx.phone_number ?? payload.toPhone ?? payload.phone_number;

    const transactionId = transactionIdRaw !== undefined && transactionIdRaw !== null ? String(transactionIdRaw) : undefined;
    const referenceId = referenceIdRaw !== undefined && referenceIdRaw !== null ? String(referenceIdRaw) : undefined;
    const providerPaymentId =
      providerPaymentIdRaw !== undefined && providerPaymentIdRaw !== null ? String(providerPaymentIdRaw) : undefined;

    const eventId =
      payload.event_id ||
      payload.id ||
      `${eventType}:${transactionId || referenceId || "unknown"}:${String(rawStatus || "none")}:${payload.timestamp || ""}`;

    return {
      isValid,
      eventId: String(eventId),
      eventType,
      transactionId,
      referenceId,
      providerPaymentId,
      newStatus: mappedStatus,
      rawStatus: rawStatus !== undefined ? String(rawStatus) : undefined,
      amount: amountRaw !== undefined && Number.isFinite(Number(amountRaw)) ? Number(amountRaw) : undefined,
      payerPhone: phoneRaw ? String(phoneRaw) : undefined,
      rawPayload: payload,
    };
  }
}
