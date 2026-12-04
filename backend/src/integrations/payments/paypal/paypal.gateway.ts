import { env } from "../../../config/env.js";
import { logger } from "../../../config/logger.js";
import {
  CreatePaymentIntentInput,
  CreatePaymentIntentResult,
  PaymentGateway,
  VerifyPaymentInput,
  VerifyPaymentResult,
  WebhookVerificationResult,
} from "../interfaces/payment-gateway.interface.js";

export class PayPalGateway implements PaymentGateway {
  private baseUrl: string;
  private clientId?: string;
  private clientSecret?: string;

  constructor() {
    this.baseUrl =
      env.PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
    this.clientId = env.PAYPAL_CLIENT_ID;
    this.clientSecret = env.PAYPAL_CLIENT_SECRET;
  }

  private async getAccessToken(): Promise<string> {
    if (!this.clientId || !this.clientSecret) {
      throw new Error("PayPal Client ID or Secret is not configured.");
    }

    const auth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString("base64");
    const response = await fetch(`${this.baseUrl}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });

    if (!response.ok) {
      throw new Error(`Failed to obtain PayPal access token: HTTP ${response.status}`);
    }

    const data: any = await response.json();
    return data.access_token;
  }

  async createPaymentIntent(input: CreatePaymentIntentInput): Promise<CreatePaymentIntentResult> {
    const formattedAmount = (input.amount / 100).toFixed(2); // Convert cents to standard currency format if needed, or direct
    const amountVal = input.amount > 1000 ? (input.amount / 100).toFixed(2) : input.amount.toFixed(2);

    try {
      let accessToken = "";
      try {
        accessToken = await this.getAccessToken();
      } catch (err: any) {
        if (process.env.NODE_ENV !== "production") {
          logger.warn("PayPal credentials not available, using sandbox dev mock");
          const mockId = `PAYPAL-MOCK-${Date.now()}`;
          return {
            success: true,
            transactionId: mockId,
            redirectUrl: `${env.FRONTEND_URL}/checkout/mock-paypal?order_id=${mockId}&refference_id=${input.referenceId}`,
            provider: "PAYPAL",
            message: "Sandbox test order created",
          };
        }
        throw err;
      }

      const response = await fetch(`${this.baseUrl}/v2/checkout/orders`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "PayPal-Request-Id": input.referenceId,
        },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [
            {
              reference_id: input.referenceId,
              description: input.description || `HBS Payment Ref: ${input.referenceId}`,
              amount: {
                currency_code: input.currency === "USD" ? "USD" : "USD", // PayPal handles USD
                value: amountVal,
              },
            },
          ],
          application_context: {
            brand_name: "Haitian Business Summit",
            landing_page: "NO_PREFERENCE",
            user_action: "PAY_NOW",
            return_url: input.returnUrl || `${env.FRONTEND_URL}/checkout/callback`,
            cancel_url: input.cancelUrl || `${env.FRONTEND_URL}/checkout/cancel`,
          },
        }),
      });

      const data: any = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `PayPal order creation failed: HTTP ${response.status}`);
      }

      const approveLink = data.links?.find((link: any) => link.rel === "approve")?.href;

      return {
        success: true,
        transactionId: data.id,
        redirectUrl: approveLink || null,
        provider: "PAYPAL",
        rawResponse: data,
      };
    } catch (err: any) {
      if (process.env.NODE_ENV !== "production") {
        const mockId = `PAYPAL-DEV-${Date.now()}`;
        return {
          success: true,
          transactionId: mockId,
          redirectUrl: `${env.FRONTEND_URL}/checkout/mock-paypal?order_id=${mockId}&refference_id=${input.referenceId}`,
          provider: "PAYPAL",
          message: "Sandbox fallback",
        };
      }
      logger.error({ err: err.message }, "PayPal payment intent creation failed");
      throw err;
    }
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    const orderId = input.transactionId;
    if (!orderId) {
      throw new Error("Transaction ID (PayPal Order ID) is required to verify payment.");
    }

    try {
      let accessToken = "";
      try {
        accessToken = await this.getAccessToken();
      } catch (err) {
        if (process.env.NODE_ENV === "test") {
          return {
            success: false,
            isPaid: false,
            status: "PENDING",
            amount: 0,
            currency: "USD",
            transactionId: orderId,
            referenceId: input.referenceId || "REF-TEST",
          };
        }
        throw err;
      }

      // Check order status first
      const orderRes = await fetch(`${this.baseUrl}/v2/checkout/orders/${orderId}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      const orderData: any = await orderRes.json();

      let isPaid = orderData.status === "COMPLETED";
      let captureId = "";

      // If approved, capture it
      if (orderData.status === "APPROVED") {
        const captureRes = await fetch(`${this.baseUrl}/v2/checkout/orders/${orderId}/capture`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        });
        const captureData: any = await captureRes.json();
        isPaid = captureData.status === "COMPLETED";
        captureId = captureData.purchase_units?.[0]?.payments?.captures?.[0]?.id || "";
      }

      const unit = orderData.purchase_units?.[0] || {};
      const amount = Number(unit.amount?.value) || 0;
      const isFailed = orderData.status === "VOIDED" || orderData.status === "PAYER_ACTION_REQUIRED";

      return {
        success: true,
        isPaid,
        status: isPaid ? "PAID" : isFailed ? "FAILED" : "PENDING",
        amount,
        currency: "USD",
        transactionId: orderId,
        referenceId: unit.reference_id || input.referenceId || "",
        providerTransactionId: captureId || undefined,
        payerEmail: orderData.payer?.email_address,
        rawResponse: orderData,
      };
    } catch (err: any) {
      if (process.env.NODE_ENV === "test") {
        return {
          success: false,
          isPaid: false,
          status: "PENDING",
          amount: 0,
          currency: "USD",
          transactionId: orderId,
          referenceId: input.referenceId || "DEV-REF",
        };
      }
      logger.error({ err: err.message }, "PayPal verification failed");
      throw err;
    }
  }

  async verifyWebhook(
    rawBody: string | Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<WebhookVerificationResult> {
    const rawString = typeof rawBody === "string" ? rawBody : rawBody.toString("utf8");
    let payload: any = {};
    try {
      payload = JSON.parse(rawString);
    } catch {
      return { isValid: false, eventType: "unknown", rawPayload: rawString };
    }

    const lowerHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(headers || {})) {
      if (v !== undefined) {
        lowerHeaders[k.toLowerCase()] = Array.isArray(v) ? v[0] : v;
      }
    }

    const transmissionId = lowerHeaders["paypal-transmission-id"];
    const transmissionTime = lowerHeaders["paypal-transmission-time"];
    const certUrl = lowerHeaders["paypal-cert-url"];
    const authAlgo = lowerHeaders["paypal-auth-algo"];
    const transmissionSig = lowerHeaders["paypal-transmission-sig"];

    const eventType = payload.event_type || "";
    const resource = payload.resource || {};
    const isCompleted = eventType === "PAYMENT.CAPTURE.COMPLETED";
    const isFailed = eventType === "PAYMENT.CAPTURE.DENIED" || eventType === "PAYMENT.CAPTURE.DECLINED";

    const baseResult: Omit<WebhookVerificationResult, "isValid"> = {
      eventId: payload.id,
      eventType,
      transactionId: resource.supplementary_data?.related_ids?.order_id || resource.id,
      referenceId: resource.custom_id || resource.reference_id,
      providerPaymentId: isCompleted ? resource.id : undefined,
      newStatus: isCompleted ? "PAID" : isFailed ? "FAILED" : "PENDING",
      amount: resource.amount ? Number(resource.amount.value) : undefined,
      rawPayload: payload,
    };

    if (
      !env.PAYPAL_WEBHOOK_ID ||
      !transmissionId ||
      !transmissionTime ||
      !certUrl ||
      !authAlgo ||
      !transmissionSig
    ) {
      return { isValid: false, ...baseResult };
    }

    // Prevent SSRF on paypal-cert-url header
    try {
      const parsedCertUrl = new URL(certUrl);
      if (
        parsedCertUrl.protocol !== "https:" ||
        (!parsedCertUrl.hostname.endsWith(".paypal.com") && parsedCertUrl.hostname !== "api.paypal.com")
      ) {
        return { isValid: false, ...baseResult };
      }
    } catch {
      return { isValid: false, ...baseResult };
    }

    try {
      const accessToken = await this.getAccessToken();
      const verifyResponse = await fetch(`${this.baseUrl}/v1/notifications/verify-webhook-signature`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          auth_algo: authAlgo,
          cert_url: certUrl,
          transmission_id: transmissionId,
          transmission_sig: transmissionSig,
          transmission_time: transmissionTime,
          webhook_id: env.PAYPAL_WEBHOOK_ID,
          webhook_event: payload,
        }),
      });

      if (!verifyResponse.ok) {
        logger.warn({ status: verifyResponse.status }, "PayPal webhook signature verification HTTP error");
        return { isValid: false, ...baseResult };
      }

      const verifyData: any = await verifyResponse.json();
      const isValid = verifyData?.verification_status === "SUCCESS";
      return { isValid, ...baseResult };
    } catch (err: any) {
      logger.error({ err: err.message }, "PayPal webhook cryptographic verification failed");
      return { isValid: false, ...baseResult };
    }
  }
}
