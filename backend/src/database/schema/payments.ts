import { pgTable, text, timestamp, boolean, uuid, index, bigint } from "drizzle-orm/pg-core";
import { users } from "./auth.js";
import { organizations } from "./organizations.js";

export const paymentOrders = pgTable("payment_orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  referenceId: text("reference_id").notNull().unique(), // Current Pay'm refference_id / unique merchant ref
  internalReference: text("internal_reference").unique(), // Immutable internal HBS order reference
  orderNumber: text("order_number"),
  orderType: text("order_type").notNull(), // "TICKET", "BOOTH", "SPONSORSHIP", "VIP_EXPERIENCE", "AFTER_PARTY", "WORKSHOP", "B2B_MEETING", "GENERAL"
  targetId: uuid("target_id"), // Optional linked ticket_orders.id, booth_reservations.id, or experience_bookings.id
  userId: text("user_id"), // Owner user ID or "guest"
  organizationId: uuid("organization_id").references(() => organizations.id),
  provider: text("provider").notNull(), // "PAYM" or "PAYPAL"
  paymentMethod: text("payment_method").default("moncash").notNull(), // "moncash", "moncash_ussd", "natcash", "natcash_ussd", "carte", "all", "paypal"
  amount: bigint("amount", { mode: "number" }).notNull(), // Authoritative amount in USD cents (single source of truth)
  amountUsd: bigint("amount_usd", { mode: "number" }), // USD cents
  amountHtg: bigint("amount_htg", { mode: "number" }), // Integer HTG
  currency: text("currency").notNull(), // Charged currency: "HTG" or "USD"
  exchangeRate: text("exchange_rate"),
  status: text("status").default("PENDING").notNull(), // "PENDING", "PAID", "FAILED", "CANCELLED", "REFUNDED"
  redirectUrl: text("redirect_url"),
  providerOrderId: text("provider_order_id"), // Pay'm transaction_id or PayPal Order ID
  providerPaymentId: text("provider_payment_id").unique(), // Unique settlement ID (Pay'm provider_transac / PayPal capture_id) for replay protection
  providerTransactionId: text("provider_transaction_id"),
  payerPhone: text("payer_phone"),
  payerEmail: text("payer_email"),
  metadata: text("metadata"), // JSON: { previous_references: string[], previous_order_ids: string[], ... }
  idempotencyKey: text("idempotency_key").unique(),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("pay_orders_ref_idx").on(table.referenceId),
  index("pay_orders_internal_ref_idx").on(table.internalReference),
  index("pay_orders_provider_order_idx").on(table.providerOrderId),
  index("pay_orders_user_idx").on(table.userId),
  index("pay_orders_status_idx").on(table.status),
]);

export const paymentTransactions = pgTable("payment_transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  paymentOrderId: uuid("payment_order_id").notNull().references(() => paymentOrders.id, { onDelete: "cascade" }),
  transactionId: text("transaction_id").notNull(), // Pay'm transaction_id or PayPal capture_id
  providerTransac: text("provider_transac"), // Pay'm provider_transac (MonCash / Natcash backend trace)
  method: text("method").notNull(), // "moncash", "moncash_ussd", "natcash", "natcash_ussd", "carte", "paypal"
  amount: bigint("amount", { mode: "number" }).notNull(),
  currency: text("currency").notNull(),
  payerPhone: text("payer_phone"),
  payerEmail: text("payer_email"),
  status: text("status").notNull(), // "PAID", "PENDING", "FAILED"
  rawPayload: text("raw_payload"), // JSON payload
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("pay_trans_order_idx").on(table.paymentOrderId),
  index("pay_trans_id_idx").on(table.transactionId),
]);

export const paymentWebhooks = pgTable("payment_webhooks", {
  id: uuid("id").defaultRandom().primaryKey(),
  provider: text("provider").notNull(), // "PAYM" or "PAYPAL"
  eventId: text("event_id"),
  eventType: text("event_type").notNull(), // "transaction.created", "transaction.status_changed", etc.
  referenceId: text("reference_id"),
  transactionId: text("transaction_id"),
  providerStatus: text("provider_status"),
  rawBody: text("raw_body").notNull(),
  signature: text("signature"),
  isVerified: boolean("is_verified").default(false).notNull(),
  isProcessed: boolean("is_processed").default(false).notNull(),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const invoices = pgTable("invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(), // "INV-2026-001"
  paymentOrderId: uuid("payment_order_id").notNull().references(() => paymentOrders.id),
  organizationId: uuid("organization_id").references(() => organizations.id),
  userId: text("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  amount: bigint("amount", { mode: "number" }).notNull(),
  currency: text("currency").notNull(),
  status: text("status").default("paid").notNull(), // "paid", "issued", "void", "refunded"
  pdfUrl: text("pdf_url"),
  issuedAt: timestamp("issued_at").defaultNow().notNull(),
  paidAt: timestamp("paid_at").defaultNow().notNull(),
}, (table) => [
  index("invoices_org_idx").on(table.organizationId),
  index("invoices_user_idx").on(table.userId),
]);

export const refunds = pgTable("refunds", {
  id: uuid("id").defaultRandom().primaryKey(),
  paymentOrderId: uuid("payment_order_id").notNull().references(() => paymentOrders.id),
  amount: bigint("amount", { mode: "number" }).notNull(),
  currency: text("currency").notNull(),
  reason: text("reason").notNull(),
  status: text("status").default("completed").notNull(),
  refundReference: text("refund_reference"),
  processedByUserId: text("processed_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const paymentReconciliationLogs = pgTable("payment_reconciliation_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  paymentOrderId: uuid("payment_order_id").references(() => paymentOrders.id),
  referenceId: text("reference_id").notNull(),
  discrepancyType: text("discrepancy_type").notNull(), // "STATUS_MISMATCH", "AMOUNT_MISMATCH", "UNMATCHED_WEBHOOK"
  expectedStatus: text("expected_status"),
  actualStatus: text("actual_status"),
  resolutionNotes: text("resolution_notes"),
  loggedAt: timestamp("logged_at").defaultNow().notNull(),
});

