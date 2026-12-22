import { Info } from "lucide-react";

const PAYMENT_METHOD_HINTS: Record<string, string> = {
  moncash: "Redirects you to the MonCash web/app checkout to approve with your wallet PIN.",
  moncash_ussd: "Sends a direct USSD pop-up prompt to your phone (no browser redirect or mobile data needed).",
  natcash: "Redirects you to the NatCash web/app checkout to approve with your wallet PIN.",
  natcash_ussd: "Sends a direct USSD pop-up prompt to your phone (no browser redirect or mobile data needed).",
  carte: "Pay securely in USD using Visa, Mastercard, or debit/credit card via Square.",
  paypal: "Redirects you to PayPal to complete your payment in USD.",
};

export function PaymentMethodHint({ method }: { method: string }) {
  const key = String(method || "").toLowerCase();
  const hint = PAYMENT_METHOD_HINTS[key];
  if (!hint) return null;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 6,
        fontSize: 12,
        lineHeight: 1.45,
        color: "#5b554c",
        background: "#f8f6f1",
        border: "1px solid #e7ded2",
        borderRadius: 6,
        padding: "7px 10px",
      }}
    >
      <Info size={14} style={{ color: "var(--crimson)", flexShrink: 0, marginTop: 2 }} />
      <span>{hint}</span>
    </div>
  );
}
