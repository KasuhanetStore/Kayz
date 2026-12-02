import test from "node:test";
import assert from "node:assert/strict";
import {
  createPaidOrderEvent,
  createOrderWorkflow,
  canTransitionOrder,
  transitionOrderWorkflow,
  buildCustomerPaymentNotice,
  buildStaffOrderNotice
} from "../functions/lib/post-purchase-engine.js";

const paidOrder = {
  gateway: "stripe",
  id: "order_test_001",
  status: "paid",
  customer_name: "Test Customer",
  customer_email: "customer@example.com",
  customer_phone: "+60123456789",
  package_name: "Website package",
  amount: 29900,
  currency: "myr",
  paid_at: "2026-12-02T10:00:00.000Z"
};

test("normalizes only a verified paid order", () => {
  const event = createPaidOrderEvent(paidOrder);
  assert.equal(event.event_id, "stripe:order_test_001:paid");
  assert.equal(event.payment_status, "paid");
  assert.equal(event.amount, 29900);
});

test("rejects an unpaid order and unsupported gateway", () => {
  assert.throws(() => createPaidOrderEvent({ ...paidOrder, status: "pending" }), /verified paid order/);
  assert.throws(() => createPaidOrderEvent({ ...paidOrder, gateway: "unknown" }), /Unsupported payment gateway/);
});

test("creates workflow and enforces status transitions", () => {
  const event = createPaidOrderEvent(paidOrder);
  const initial = createOrderWorkflow(event, "2026-12-02T10:01:00.000Z");
  assert.equal(initial.status, "PAID");
  assert.equal(canTransitionOrder("PAID", "PROCESSING"), true);
  assert.equal(canTransitionOrder("PAID", "COMPLETED"), false);
  const processing = transitionOrderWorkflow(initial, "PROCESSING", "MR.JAY", "2026-12-02T10:02:00.000Z");
  assert.equal(processing.status, "PROCESSING");
  assert.equal(processing.history.length, 2);
  assert.throws(() => transitionOrderWorkflow(processing, "PAID"), /Invalid order status transition/);
});

test("completed and cancelled are terminal", () => {
  assert.equal(canTransitionOrder("COMPLETED", "PROCESSING"), false);
  assert.equal(canTransitionOrder("CANCELLED", "PROCESSING"), false);
});

test("builds customer and staff notices without exposing payment secrets", () => {
  const event = createPaidOrderEvent(paidOrder);
  const customer = buildCustomerPaymentNotice(event, "KN-INV-202612-00001");
  const staff = buildStaffOrderNotice(event);
  assert.match(customer, /KN-INV-202612-00001/);
  assert.match(staff, /NEW VERIFIED PAID ORDER/);
  assert.doesNotMatch(customer + staff, /STRIPE_SECRET|card number|password=/i);
});

test("creates explicit fulfilment plans and routes unknown products to manual review", async () => {
  const { buildFulfilmentPlan } = await import("../functions/lib/post-purchase-engine.js");
  assert.equal(buildFulfilmentPlan({ order_id: "A1", fulfilment_type: "digital" }).route, "digital_delivery");
  assert.equal(buildFulfilmentPlan({ order_id: "A2", fulfilment_type: "unknown" }).route, "manual_review");
});

test("tracks task lifecycle, retries, and dependency gates", async () => {
  const {
    transitionWorkflowTask,
    canStartWorkflowTask,
    calculateWorkflowRetry,
    getWorkflowTaskId
  } = await import("../functions/lib/post-purchase-engine.js");
  const event = createPaidOrderEvent(paidOrder);
  const initial = createOrderWorkflow(event, "2026-12-02T10:01:00.000Z");
  assert.equal(canStartWorkflowTask(initial, "fulfilment"), true);
  const started = transitionWorkflowTask(initial, "fulfilment", "in_progress", {}, "2026-12-02T10:02:00.000Z");
  assert.equal(started.tasks.find(task => task.key === "fulfilment").attempts, 1);
  const failed = transitionWorkflowTask(started, "fulfilment", "failed", { error: "Provider timeout" }, "2026-12-02T10:03:00.000Z");
  assert.equal(failed.tasks.find(task => task.key === "fulfilment").last_error, "Provider timeout");
  const retry = transitionWorkflowTask(failed, "fulfilment", "in_progress", {}, "2026-12-02T10:04:00.000Z");
  assert.equal(retry.tasks.find(task => task.key === "fulfilment").attempts, 2);
  assert.equal(calculateWorkflowRetry(2, 0).delay_ms, 60000);
  assert.equal(getWorkflowTaskId(event.event_id, "fulfilment"), "stripe:order_test_001:paid:fulfilment");
});

test("builds scheduled follow-up and customer-safe status notices", async () => {
  const {
    buildPostPurchaseFollowUpPlan,
    buildCustomerOrderStatusNotice
  } = await import("../functions/lib/post-purchase-engine.js");
  const plan = buildPostPurchaseFollowUpPlan("2026-12-02T10:00:00.000Z");
  assert.equal(plan.length, 2);
  assert.equal(plan[0].scheduled_at, "2026-12-03T10:00:00.000Z");
  const notice = buildCustomerOrderStatusNotice("KN-100", "PROCESSING", "Website package");
  assert.match(notice, /being processed/);
  assert.throws(() => buildCustomerOrderStatusNotice("KN-100", "UNKNOWN"), /Unsupported/);
});


test("routes verified website service orders into package-specific project plans", async () => {
  const { buildFulfilmentPlan } = await import("../functions/lib/post-purchase-engine.js");
  const event = createPaidOrderEvent({
    ...paidOrder,
    gateway: "toyyibpay",
    id: "bill_123",
    fulfilment_type: "service",
    package_id: "premium-standard"
  });
  const plan = buildFulfilmentPlan(event);
  assert.equal(plan.route, "website_project");
  assert.equal(plan.project.page_count, "5-10");
  assert.equal(plan.project.payment_gateway, "toyyibpay");
  assert.equal(plan.project.invoice_reference, "reuse_existing_invoice_record");
});
