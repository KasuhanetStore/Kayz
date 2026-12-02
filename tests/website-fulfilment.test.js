import test from "node:test";
import assert from "node:assert/strict";
import {
  getWebsitePackageDefinition,
  buildWebsiteCustomerIntake,
  buildWebsiteProjectPlan,
  validateWebsiteIntake
} from "../functions/lib/website-fulfilment.js";

test("Landing Page package is one page with clear exclusions", () => {
  const pkg = getWebsitePackageDefinition("LANDING");
  assert.equal(pkg.page_count, 1);
  assert.deepEqual(pkg.pages, ["Landing Page"]);
  assert.ok(pkg.exclusions.some(item => /domain, hosting/i.test(item)));
  assert.ok(pkg.exclusions.some(item => /CMS/i.test(item)));
});

test("Premium Standard package defines CMS-enabled 5 to 10 page scope", () => {
  const pkg = getWebsitePackageDefinition("STANDARD");
  assert.equal(pkg.page_count, "5-10");
  assert.ok(pkg.inclusions.some(item => /Custom CMS/.test(item)));\n  assert.ok(pkg.inclusions.some(item => /Blog \/ Codex/.test(item)));\n  assert.ok(pkg.inclusions.some(item => /booking forms/.test(item)));\n  assert.ok(!pkg.exclusions.some(item => /CMS/.test(item)));
});

test("customer intake validates required materials without requesting secrets", () => {
  const schema = buildWebsiteCustomerIntake("LANDING");
  assert.ok(schema.fields.some(field => field.key === "images" && field.required));
  assert.ok(!schema.fields.some(field => /password|otp|card/i.test(field.key)));
  const result = validateWebsiteIntake("STANDARD", { business_name: "ABC" });
  assert.equal(result.valid, false);
  assert.ok(result.missing_required.includes("contact_email"));\n  assert.ok(result.missing_required.includes("cms_content_types"));\n  assert.ok(result.missing_required.includes("form_requirements"));
});

test("builds a complete project plan with ordered gated tasks and ownership handover", () => {
  const plan = buildWebsiteProjectPlan("STANDARD", { order_id: "KN-100", gateway: "toyyibpay" });
  assert.equal(plan.payment_gateway, "toyyibpay");
  assert.equal(plan.invoice_reference, "reuse_existing_invoice_record");
  assert.equal(plan.project_status, "AWAITING_CUSTOMER_INFO");
  assert.equal(plan.tasks.length, 14);
  assert.deepEqual(plan.tasks[5].depends_on, ["content_preparation", "asset_preparation"]);
  assert.ok(plan.handover_checklist.some(item => /Source files/.test(item)));
  assert.throws(() => buildWebsiteProjectPlan("LANDING", {}), /Order ID/);
});

test("rejects unknown package codes", () => {
  assert.throws(() => getWebsitePackageDefinition("GOLD"), /Unsupported website package/);
});
