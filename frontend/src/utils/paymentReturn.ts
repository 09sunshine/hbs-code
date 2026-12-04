import { z } from "zod";

/**
 * Coerces string or numeric query parameters to strings safely.
 * Prevents router/query-parser crashes when numeric Pay'm IDs (e.g. id_transaction=261128296452)
 * are parsed as JavaScript numbers instead of strings.
 */
const stringOrNumberOpt = z
  .union([z.string(), z.number()])
  .transform((val) => String(val).trim())
  .optional();

export const paymReturnQuerySchema = z
  .object({
    statut: stringOrNumberOpt,
    status: stringOrNumberOpt,
    trans_status: stringOrNumberOpt,
    id_transaction: stringOrNumberOpt,
    transaction_id: stringOrNumberOpt,
    refference_id: stringOrNumberOpt,
    reference_id: stringOrNumberOpt,
    referenceId: stringOrNumberOpt,
    montant: stringOrNumberOpt,
    amount: stringOrNumberOpt,
    token: stringOrNumberOpt,
    order_id: stringOrNumberOpt,
    PayerID: stringOrNumberOpt,
  })
  .passthrough();

export type ParsedPaymReturnParams = {
  referenceId: string;
  transactionId: string;
  statut: string;
  montant: string;
  raw: Record<string, unknown>;
};

export function parsePaymReturnParams(
  input: URLSearchParams | Record<string, unknown> | string,
): ParsedPaymReturnParams {
  let rawObj: Record<string, unknown> = {};

  if (typeof input === "string") {
    const sp = new URLSearchParams(input.startsWith("?") ? input : `?${input}`);
    sp.forEach((value, key) => {
      rawObj[key] = value;
    });
  } else if (input instanceof URLSearchParams) {
    input.forEach((value, key) => {
      rawObj[key] = value;
    });
  } else if (input && typeof input === "object") {
    rawObj = { ...input };
  }

  const result = paymReturnQuerySchema.safeParse(rawObj);
  const data = result.success ? result.data : (rawObj as Record<string, any>);

  const referenceId = String(
    data.refference_id || data.reference_id || data.referenceId || "",
  ).trim();

  const transactionId = String(
    data.id_transaction || data.transaction_id || data.token || data.order_id || "",
  ).trim();

  const statut = String(data.statut || data.trans_status || data.status || "")
    .trim()
    .toLowerCase();

  const montant = String(data.montant || data.amount || "").trim();

  return {
    referenceId,
    transactionId,
    statut,
    montant,
    raw: data,
  };
}

export function hasPaymReturnQuery(search: string | URLSearchParams): boolean {
  const sp = typeof search === "string" ? new URLSearchParams(search) : search;
  return (
    sp.has("id_transaction") ||
    sp.has("transaction_id") ||
    sp.has("refference_id") ||
    sp.has("reference_id") ||
    sp.has("referenceId") ||
    sp.has("statut")
  );
}

export function stripPaymentReturnParamsFromUrl(): void {
  if (typeof window === "undefined" || !window.history?.replaceState) return;
  const cleanUrl = window.location.pathname;
  if (window.location.search) {
    window.history.replaceState({}, document.title, cleanUrl);
  }
}
