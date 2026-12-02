import { buildWebsiteProjectPlan } from "./website-fulfilment.js";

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

function resolveWebsiteProductCode(order) {
  const explicit = cleanText(order?.product_code, 24).toUpperCase();
  if (explicit === "LANDING" || explicit === "STANDARD") return explicit;
  const packageId = cleanText(order?.package_id, 120).toLowerCase();
  if (packageId === "landing-page") return "LANDING";
  if (packageId === "premium-standard") return "STANDARD";
  return "";
}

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
    fulfilment_type: cleanText(order.fulfilment_type, 32).toLowerCase() || "manual",
    product_code: resolveWebsiteProductCode(order),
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
    workflow_version: "1.1",
    event_id: event.event_id,
    order_id: event.order_id,
    gateway: event.gateway,
    status: "PAID",
    created_at: now,
    updated_at: now,
    history: [{ status: "PAID", at: now, actor: "payment-verification" }],
    tasks: [
      { key: "invoice_reference", status: "reuse_existing_invoice_record" },
      { key: "customer_notification", status: "pending", attempts: 0 },
      { key: "staff_assignment", status: "pending", attempts: 0 },
      { key: "customer_details", status: "pending", attempts: 0 },
      { key: "fulfilment_route", status: "pending", attempts: 0 },
      { key: "fulfilment", status: "pending", attempts: 0 },
      { key: "delivery_confirmation", status: "pending", attempts: 0 },
      { key: "post_purchase_followup", status: "pending", attempts: 0 }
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


const TASK_STATUSES = Object.freeze(["pending", "in_progress", "completed", "failed", "skipped"]);
const TASK_TRANSITIONS = Object.freeze({
  pending: ["in_progress", "skipped"],
  in_progress: ["completed", "failed", "skipped"],
  failed: ["pending", "in_progress", "skipped"],
  completed: [],
  skipped: []
});

/**
 * Classify fulfilment from an explicit trusted catalogue value. Unknown or
 * missing values are routed to manual review; the engine never guesses.
 */
export function buildFulfilmentPlan(event) {
  const type = cleanText(event?.fulfilment_type, 32).toLowerCase();
  const plans = {
    digital: { route: "digital_delivery", requires_staff: false, steps: ["verify_entitlement", "prepare_download", "deliver_secure_link", "confirm_delivery"] },
    service: { route: "service_fulfilment", requires_staff: true, steps: ["assign_staff", "confirm_scope", "schedule_work", "deliver_service", "confirm_acceptance"] },
    physical: { route: "physical_fulfilment", requires_staff: true, steps: ["confirm_stock", "prepare_shipment", "record_tracking", "confirm_delivery"] },
    subscription: { route: "subscription_setup", requires_staff: false, steps: ["provision_access", "send_access_instructions", "confirm_activation"] },
    manual: { route: "manual_review", requires_staff: true, steps: ["review_order", "contact_customer", "approve_fulfilment"] }
  };
  if (type === "service" && ["LANDING", "STANDARD"].includes(cleanText(event?.product_code, 24).toUpperCase())) {
    const project = buildWebsiteProjectPlan(event.product_code, {
      order_id: event.order_id,
      gateway: event.gateway
    });
    return Object.freeze({
      order_id: cleanText(event?.order_id, 100),
      fulfilment_type: "service",
      route: "website_project",
      requires_staff: true,
      product_code: project.package_code,
      steps: ["customer_intake", "scope_lock", "content_preparation", "asset_preparation", "design_build", "functional_qa", "seo_qa", "customer_preview", "revision_round", "deployment", "live_verification", "ownership_handover", "acceptance_closeout"],
      project
    });
  }
  const selected = plans[type] || plans.manual;
  return Object.freeze({
    order_id: cleanText(event?.order_id, 100),
    fulfilment_type: plans[type] ? type : "manual",
    ...selected,
    steps: [...selected.steps]
  });
}

/** Return true only when a task exists and its declared dependencies completed. */
export function canStartWorkflowTask(workflow, taskKey) {
  const tasks = Array.isArray(workflow?.tasks) ? workflow.tasks : [];
  const task = tasks.find(item => item.key === taskKey);
  if (!task || !["pending", "failed"].includes(task.status)) return false;
  const dependencies = Array.isArray(task.depends_on) ? task.depends_on : [];
  return dependencies.every(key => tasks.some(item => item.key === key && item.status === "completed"));
}

/**
 * Immutable task update with bounded error text and attempt tracking.
 * A failed task can be retried; completed/skipped tasks are terminal.
 */
export function transitionWorkflowTask(workflow, taskKey, nextStatus, details = {}, now = new Date().toISOString()) {
  if (!workflow || !Array.isArray(workflow.tasks)) throw new Error("Invalid workflow tasks");
  if (!TASK_STATUSES.includes(nextStatus)) throw new Error("Invalid workflow task status");
  const index = workflow.tasks.findIndex(item => item.key === taskKey);
  if (index < 0) throw new Error("Unknown workflow task: " + cleanText(taskKey, 80));
  const current = workflow.tasks[index];
  if (!TASK_TRANSITIONS[current.status]?.includes(nextStatus)) {
    throw new Error("Invalid task transition: " + current.status + " -> " + nextStatus);
  }
  const tasks = workflow.tasks.map((item, itemIndex) => itemIndex === index ? {
    ...item,
    status: nextStatus,
    attempts: nextStatus === "in_progress" ? (Number(item.attempts) || 0) + 1 : (Number(item.attempts) || 0),
    updated_at: now,
    ...(nextStatus === "failed" ? { last_error: cleanText(details.error, 240) || "Unspecified task failure" } : {}),
    ...(nextStatus === "completed" ? { completed_at: now } : {})
  } : item);
  return Object.freeze({ ...workflow, tasks, updated_at: now });
}

/** Exponential retry schedule. Pure helper; caller owns the actual retry queue. */
export function calculateWorkflowRetry(attempt, nowMs = Date.now(), baseDelayMs = 30000, maxDelayMs = 3600000) {
  const count = Math.max(1, Math.floor(Number(attempt) || 1));
  const base = Math.max(1000, Number(baseDelayMs) || 30000);
  const cap = Math.max(base, Number(maxDelayMs) || 3600000);
  const delay_ms = Math.min(cap, base * (2 ** Math.min(count - 1, 20)));
  return Object.freeze({ attempt: count, delay_ms, retry_at: new Date(nowMs + delay_ms).toISOString() });
}

/** Plan post-delivery customer care; it does not send messages itself. */
export function buildPostPurchaseFollowUpPlan(completedAt, offsetsHours = [24, 168]) {
  const start = Date.parse(completedAt);
  if (!Number.isFinite(start)) throw new Error("A valid completion timestamp is required");
  const offsets = Array.isArray(offsetsHours) ? offsetsHours : [];
  return Object.freeze(offsets
    .map(Number)
    .filter(hours => Number.isFinite(hours) && hours > 0 && hours <= 8760)
    .sort((a, b) => a - b)
    .map(hours => Object.freeze({
      after_hours: hours,
      scheduled_at: new Date(start + hours * 3600000).toISOString(),
      status: "pending"
    })));
}

/** Customer-safe status text. Never include internal errors or staff-only notes. */
export function buildCustomerOrderStatusNotice(orderId, status, itemName = "") {
  const labels = {
    PAID: "Your payment has been confirmed.",
    PROCESSING: "Your order is being processed.",
    WAITING_CUSTOMER: "We need additional information to continue your order.",
    READY: "Your order is ready.",
    COMPLETED: "Your order has been completed.",
    ON_HOLD: "Your order is temporarily on hold. Our team will contact you.",
    CANCELLED: "Your order has been cancelled. Please contact support if you need assistance."
  };
  if (!labels[status]) throw new Error("Unsupported customer order status");
  return [
    "KasuhaNET | Order update",
    "Order reference: " + cleanText(orderId, 100),
    cleanText(itemName, 180),
    labels[status],
    "Do not share passwords, card details or one-time codes."
  ].filter(Boolean).join("\n");
}

/** A stable key for deduplicating downstream work in an external store/queue. */
export function getWorkflowTaskId(eventId, taskKey) {
  const event = cleanText(eventId, 180);
  const task = cleanText(taskKey, 80);
  if (!event || !task) throw new Error("Event ID and task key are required");
  return event + ":" + task;
}
