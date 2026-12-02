import {
  createPaidOrderEvent,
  createOrderWorkflow,
  buildFulfilmentPlan
} from "./post-purchase-engine.js";

export async function ensurePostPurchaseWorkflowTable(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS post_purchase_workflows (
    event_id TEXT PRIMARY KEY,
    gateway TEXT NOT NULL,
    order_id TEXT NOT NULL,
    product_code TEXT,
    status TEXT NOT NULL DEFAULT 'PAID',
    invoice_no TEXT,
    event_json TEXT NOT NULL,
    workflow_json TEXT NOT NULL,
    fulfilment_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(gateway, order_id)
  )`).run();
}

export async function dispatchVerifiedPaidOrder(db, gateway, orderId) {
  const safeGateway = String(gateway || "").toLowerCase();
  const table = safeGateway === "stripe" ? "stripe_orders"
    : safeGateway === "toyyibpay" ? "toyyibpay_orders" : null;
  if (!table) throw new Error("Unsupported payment gateway");

  const row = await db.prepare(`SELECT id, package_id, package_name, amount, currency,
    customer_name, customer_email, customer_phone, status, paid_at
    FROM ${table} WHERE id = ?`).bind(String(orderId)).first();

  if (!row || row.status !== "paid") {
    throw new Error("Workflow dispatch requires a paid order record");
  }

  const packageId = String(row.package_id || "").trim().toLowerCase();
  const productCode = packageId === "landing-page" ? "LANDING"
    : packageId === "premium-standard" ? "STANDARD" : "";
  const event = createPaidOrderEvent({
    gateway: safeGateway,
    order_id: row.id,
    payment_status: row.status,
    customer_name: row.customer_name,
    customer_email: row.customer_email,
    customer_phone: row.customer_phone,
    package_name: row.package_name,
    package_id: packageId,
    product_code: productCode,
    fulfilment_type: productCode ? "service" : "manual",
    amount: Number(row.amount),
    currency: row.currency || "myr",
    paid_at: row.paid_at
  });

  const invoice = await db.prepare("SELECT invoice_no FROM sales_invoices WHERE gateway = ? AND order_id = ?").bind(safeGateway, String(row.id)).first();
  if (!invoice?.invoice_no) throw new Error("Existing paid invoice record is required before workflow dispatch");
  const invoiceNo = invoice.invoice_no;
  const workflow = createOrderWorkflow(event);
  const fulfilment = buildFulfilmentPlan(event);
  await ensurePostPurchaseWorkflowTable(db);

  await db.prepare(`INSERT OR IGNORE INTO post_purchase_workflows
    (event_id, gateway, order_id, product_code, status, invoice_no, event_json, workflow_json, fulfilment_json)
    VALUES (?, ?, ?, ?, 'PAID', ?, ?, ?, ?)`)
    .bind(
      event.event_id,
      safeGateway,
      String(row.id),
      productCode || null,
      invoiceNo,
      JSON.stringify(event),
      JSON.stringify(workflow),
      JSON.stringify(fulfilment)
    ).run();

  const saved = await db.prepare(`SELECT event_id, status, invoice_no
    FROM post_purchase_workflows WHERE gateway = ? AND order_id = ?`)
    .bind(safeGateway, String(row.id)).first();
  if (!saved) throw new Error("Post-purchase workflow could not be persisted");

  return {
    event_id: saved.event_id,
    status: saved.status,
    invoice_no: saved.invoice_no,
    route: fulfilment.route,
    product_code: productCode || null
  };
}
