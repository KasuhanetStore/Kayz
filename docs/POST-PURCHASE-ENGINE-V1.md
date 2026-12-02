# KasuhaNET Post-Purchase Engine v1.0

## Scope and protection boundary

This is an isolated workflow layer. It does not edit or import:
- Stripe checkout creation or Stripe webhook handling
- Cloudflare D1 schemas, bindings, or order records
- ToyyibPay callbacks or checkout creation
- Website checkout UI, product prices, or existing customer chat flow

The engine accepts an order only after a trusted server-side caller has confirmed `status=paid` or `payment_status=paid`. A browser redirect, query string, screenshot, or customer claim is never payment proof.

## Added module

`functions/lib/post-purchase-engine.js` provides:
- `createPaidOrderEvent(order)`: validates and normalizes a verified paid-order record.
- `createOrderWorkflow(event)`: starts the workflow at `PAID`.
- `canTransitionOrder(from, to)`: checks permitted status changes.
- `transitionOrderWorkflow(workflow, nextStatus, actor, now)`: appends a status-history entry and rejects invalid transitions.
- `buildCustomerPaymentNotice(event, invoiceNo)`: creates a customer-safe payment confirmation.
- `buildStaffOrderNotice(event)`: creates an internal Telegram-ready order alert.

No database, KV namespace, Telegram request, email provider, or external API is called by this module.

## Workflow

```text
VERIFIED PAYMENT
      |
      v
     PAID
      |
      v
  PROCESSING
    /     \
   v       v
WAITING   READY
CUSTOMER   |
   |       v
   +----> COMPLETED

Any active state may move to ON_HOLD.
ON_HOLD may resume to PROCESSING / WAITING_CUSTOMER / READY, or be CANCELLED.
COMPLETED and CANCELLED are terminal.
```

Invoice handling is deliberately described as `reuse_existing_invoice_record`. The current invoice helper is the source of truth; this engine must not create a second invoice or a second payment record.

## Normalized event contract

The trusted server-side adapter passes an object containing:
- `gateway`: `stripe` or `toyyibpay`
- `order_id`: existing gateway order identifier
- `status` or `payment_status`: exactly `paid`, set only after server-side verification
- `customer_name`, `customer_email`, optional `customer_phone`
- `package_name` or `description`
- `amount`: integer in the gateway's minor currency unit
- optional `currency`, `paid_at`

The module normalizes this into a deterministic event ID (`gateway:order_id:paid`) so a future adapter can implement idempotency without creating duplicate workflows.

## Notification policy

The message builders are pure functions. A future delivery adapter may send them through the existing Telegram bot using the already-configured bot token and staff chat IDs. Do not add a second bot token or create a second Telegram webhook. Do not send customer messages until the payment event is verified and an existing invoice reference has been checked.

## Deployment gate (not yet enabled)

This branch is intentionally not wired into live payment callbacks. Before enabling:
1. Review and approve the isolated module.
2. Add persistent workflow storage with a separate, explicitly approved binding or service. Do not use D1 for this version.
3. Add an idempotency constraint on `event_id` in that separate store.
4. Add a server-only adapter that reads an already-verified paid order; never accept payment status from a browser.
5. Route staff notices through the existing Telegram sender and handle Telegram failures with retry/dead-letter logging.
6. Add customer email delivery only after an email provider and sender identity are configured.
7. Run tests in staging using test orders; verify duplicate events, invalid transitions, Telegram failure, and customer-data redaction.
8. Deploy only after staging checks and explicit approval.

## Current implementation status

- [x] Isolated workflow primitives added on a feature branch.
- [x] Payment verification guard and allowed status transitions defined.
- [x] Customer/staff notification text builders added.
- [ ] Persistent storage adapter
- [ ] Telegram delivery adapter
- [ ] Email delivery adapter
- [ ] Live webhook integration
- [ ] Staging and production verification

This is a safe implementation foundation, not an active production automation. No live order, payment, or customer record is changed by this module.
