export type NormalizedPaymentStatus = "PAID" | "FAILED" | "PENDING";

export interface CreatePaymentIntentInput {
  amount: number; // In currency units (e.g. 250 HTG or 25 USD)
  currency: "HTG" | "USD";
  referenceId: string; // Unique order reference e.g. "CMD-2026-0001"
  paymentMethod: "moncash" | "moncash_ussd" | "natcash" | "natcash_ussd" | "carte" | "kashpaw" | "all" | "paypal";
  phoneNumber?: string; // Required for USSD (e.g. "50912345678")
  customerEmail?: string;
  customerName?: string;
  description?: string;
  returnUrl?: string;
  cancelUrl?: string;
}

export interface CreatePaymentIntentResult {
  success: boolean;
  transactionId: string;
  redirectUrl: string | null;
  provider: "PAYM" | "PAYPAL";
  referenceId?: string;
  previousReferenceId?: string;
  isUssd?: boolean;
  effectivePaymentMethod?: string;
  ussdInstructions?: string;
  phoneNumber?: string;
  message?: string;
  rawResponse?: any;
}

export interface VerifyPaymentInput {
  referenceId?: string;
  transactionId?: string;
}

export interface VerifyPaymentResult {
  success: boolean;
  isPaid: boolean;
  status: NormalizedPaymentStatus;
  transStatus?: string;
  amount: number;
  currency: "HTG" | "USD";
  transactionId: string;
  referenceId: string;
  providerTransactionId?: string;
  payerPhone?: string;
  payerEmail?: string;
  rawResponse?: any;
}

export interface WebhookVerificationResult {
  isValid: boolean;
  eventId?: string;
  eventType: string;
  transactionId?: string;
  referenceId?: string;
  providerPaymentId?: string;
  newStatus?: NormalizedPaymentStatus;
  rawStatus?: string;
  amount?: number;
  payerPhone?: string;
  rawPayload: any;
}

export interface PaymentGateway {
  createPaymentIntent(input: CreatePaymentIntentInput): Promise<CreatePaymentIntentResult>;
  verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult>;
  verifyWebhook(rawBody: string | Buffer, headers: Record<string, string | string[] | undefined>): Promise<WebhookVerificationResult>;
}

