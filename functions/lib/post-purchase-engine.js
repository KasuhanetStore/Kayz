/**
 * KasuhaNET Post-Purchase Engine v1.0
 *
 * Storage- and gateway-neutral workflow primitives.
 * This module deliberately does not import or access Stripe, Cloudflare D1,
 * checkout code, or payment credentials.
 */

export const POST_PURCHASE_STATUSES = Object.freeze([
  "PAID",
  "PROCESSING",
  "WAITING_CUSTOMER",
  "READY",
  "COMPLETED",
  "ON_HOLD",
  "CANCELLED"
]);

const TRANSITIONS = Object.freeze({
  PAID: ["PROCESSING", "ON_HOLD", "CANCELLED"],
  PROCESSING: ["WAITING_CUSTOMER", "READY", "ON_HOLD", "CANCELLED"],
  WAITING_CUSTOMER: ["PROCESSING", "READY", "ON_HOLD", "CANCELLED"],
  READY: ["COMPLETED", "ON_HOLD"],
  ON_HOLD: ["PROCESSING", "WAITING_CUSTOMER", "READY", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: []
});

const cleanText = (value, max = 160) =>
  String(value ?? "").trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max);

export function canTransitionOrder(from, to) {
  return Boolean(TRANSITIONS[from]?.includes(to));
}

/**
 * Build a normalized event only from a payment gateway's already-verified
 * paid-order record. Callers must not pass browser/client claims as proof.
 */
export function createPaidOrderEvent(order) {
  if (!order || typeof order !== "object") throw new TypeError("Order record is required");
  if (order.payment_status !== "paid" && order.status !== "paid") {
    throw new Error("Post-purchase processing requires a verified paid order");
  }

  const gateway = cleanText(order.gateway, 24).toLowerCase();
  const orderId = cleanText(order.order_id ?? order.id, 100);
  const email = cleanText(order.customer_email, 254).toLowerCase();
  const amount = Number(order.amount);

  if (!["stripe", "toyyibpay"].includes(gateway)) throw new Error("Unsupported payment gateway");
  if (!orderId) throw new Error("Order ID is required");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Valid customer email is required");
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error("Amount must be an integer in the gateway's minor currency unit");

  return Object.freeze({
    event_id: gateway + ":" + orderId + ":paid",
    event_type: "payment_verified",
    gateway,
    order_id: orderId,
    payment_status: "paid",
    customer_name: cleanText(order.customer_name, 100) || "Customer",
    customer_email: email,
    customer_phone: cleanText(order.customer_phone, 24),
    item_description: cleanText(order.package_name ?? order.description, 180),
    amount,
    currency: cleanText(order.currency || "myr", 8).toLowerCase(),
    paid_at: cleanText(order.paid_at, 40) || null
  });
}

export function createOrderWorkflow(event, now = new Date().toISOString()) {
  if (!event || event.event_type !== "payment_verified" || event.payment_status !== "paid") {
    throw new Error("A verified payment event is required");
  }
  return Object.freeze({
    workflow_version: "1.0",
    event_id: event.event_id,
    order_id: event.order_id,
    gateway: event.gateway,
    status: "PAID",
    created_at: now,
    updated_at: now,
    history: [{ status: "PAID", at: now, actor: "payment-verification" }],
    tasks: [
      { key: "invoice_reference", status: "reuse_existing_invoice_record" },
      { key: "customer_notification", status: "pending" },
      { key: "fulfilment", status: "pending" },
      { key: "customer_details", status: "pending" }
    ]
  });
}

export function transitionOrderWorkflow(workflow, nextStatus, actor = "staff", now = new Date().toISOString()) {
  if (!workflow || !POST_PURCHASE_STATUSES.includes(workflow.status)) {
    throw new Error("Invalid workflow record");
  }
  if (!POST_PURCHASE_STATUSES.includes(nextStatus) || !canTransitionOrder(workflow.status, nextStatus)) {
    throw new Error("Invalid order status transition: " + workflow.status + " -> " + nextStatus);
  }
  const history = [...(Array.isArray(workflow.history) ? workflow.history : [])];
  history.push({
    status: nextStatus,
    at: now,
    actor: cleanText(actor, 80) || "staff"
  });
  return Object.freeze({
    ...workflow,
    status: nextStatus,
    updated_at: now,
    history
  });
}

export function buildCustomerPaymentNotice(event, invoiceNo = "") {
  const name = cleanText(event?.customer_name, 100) || "Customer";
  const item = cleanText(event?.item_description, 180) || "Your order";
  const invoice = cleanText(invoiceNo, 48);
  return [
    "KasuhaNET | Payment confirmed",
    "Hello " + name + ",",
    "We have verified your payment for: " + item + ".",
    invoice ? "Invoice reference: " + invoice : "Your invoice reference will be confirmed by staff.",
    "Our team will review the order and contact you if further details are required.",
    "Please do not send passwords, card details or one-time codes."
  ].join("\n");
}

export function buildStaffOrderNotice(event) {
  return [
    "KASUHANET | NEW VERIFIED PAID ORDER",
    "Order: " + cleanText(event?.order_id, 100),
    "Gateway: " + cleanText(event?.gateway, 24).toUpperCase(),
    "Customer: " + (cleanText(event?.customer_name, 100) || "Customer"),
    "Email: " + cleanText(event?.customer_email, 254),
    "Item: " + (cleanText(event?.item_description, 180) || "Not specified"),
    "Amount: " + cleanText(event?.currency || "myr", 8).toUpperCase() + " " + (Number(event?.amount) / 100).toFixed(2),
    "Workflow: PAID -> PROCESSING"
  ].join("\n");
}
