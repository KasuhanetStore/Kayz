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
