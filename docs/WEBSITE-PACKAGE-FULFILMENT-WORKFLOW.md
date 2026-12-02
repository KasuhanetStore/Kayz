# KasuhaNET Website Package Fulfilment Workflow v1.0

## Purpose
This specification prepares the operational work that starts after a payment gateway has independently verified a paid order. It covers the Landing Page and Standard Website service packages and produces a deterministic project plan for the shared post-purchase workflow.

## Safety boundary
- Stripe and ToyyibPay remain independent payment verifiers.
- Only a trusted server-side verified-paid event may start post-purchase processing.
- Reuse the existing invoice record and invoice helper. Never create a second invoice.
- This package module is pure data and validation. It does not call Stripe, ToyyibPay, Cloudflare D1, Telegram, email, hosting APIs or deployment APIs.
- No credentials, passwords, card data, OTPs, private keys or hosting secrets may be requested in customer intake.
- Domain, hosting, VPS and third-party recurring charges are excluded unless the specific order explicitly includes them.

## Product catalogue

### LANDING — Landing Page
One page only. Recommended sections: hero / main offer, business introduction, products or services, key benefits, primary CTA and contact details.

Included:
- Responsive one-page website.
- Customer-supplied copy and images arranged into the agreed sections.
- WhatsApp / social links supplied by customer.
- Basic page SEO and social metadata.
- Simple contact form only when the form delivery method is agreed and configured.

Not included by default:
- Additional pages, CMS, admin dashboard, member login, database, e-commerce, cart, payment gateway, professional copywriting, new logo, photography, domain, hosting, VPS, email hosting, paid third-party services, complex integrations or ongoing maintenance.

### PREMIUM_STANDARD — Premium Standard Website
The live catalogue labels this product "KasuhaNET Premium Standard" (RM900++ published base price, subject to the live sale price and quotation). The detailed published scope is a multi-page website, generally 5-10 agreed pages, with custom CMS.

Included according to the approved scope:
- Responsive multi-page website and consistent navigation.
- Custom CMS for agreed content types.
- Product showcase or club activity gallery.
- Blog / Codex / documentation section.
- Enquiry and booking forms with agreed notification destination.
- Advanced SEO structure, heading hierarchy, XML sitemap and Google Search Console preparation.
- Custom-domain support. Domain registration and renewal are not automatically included.
- Payment gateway integration only when explicitly confirmed in the approved scope.

The exact page list, CMS content types, form behavior, notification recipient, SEO keywords and any payment integration must be confirmed in the project intake and written scope before development. Do not assume e-commerce, cart, stock management, user accounts or every third-party integration is included.

Not included by default:
- Domain registration / renewal, hosting, VPS, email hosting and third-party recurring fees unless quoted.
- Full e-commerce, cart, inventory and order management unless quoted.
- Professional copywriting, new logo design or photography unless quoted.
- Custom integrations, automation and ongoing maintenance unless agreed.

Package prices are intentionally not duplicated in this module. The live product catalogue and checkout remain the source of truth for price and currency.

## Customer intake
Required:
1. Business / brand name.
2. Main contact person.
3. Official contact email.
4. WhatsApp / phone.
5. Business description.
6. Products / services and key details.
7. Images with confirmed usage rights.
8. Preferred domain or details of an existing domain.

Optional where applicable:
- Logo or approval to use a text logo.
- Brand colours and reference websites.
- Social media links.
- Privacy, terms and business disclaimers.

Customer must confirm spelling, contact information, claims/prices, asset usage rights and whether domain / hosting are included. Do not proceed with missing required fields.

## Build and delivery workflow
1. Payment verifier (Stripe OR ToyyibPay) confirms paid status server-side.
2. Shared engine registers one order event using gateway + existing order ID as idempotency identity.
3. Link the existing invoice record; do not generate a duplicate.
4. Create customer and staff work items.
5. Identify package using trusted catalogue product code LANDING or STANDARD, never by fuzzy description alone.
6. Generate customer intake schema and project plan.
7. Wait for required customer information and assets.
8. Lock scope and record exclusions / approved change requests.
9. Prepare content and check asset rights.
10. Build page(s) using the existing KasuhaNET delivery stack and agreed design.
11. Run functional QA: responsive layout, navigation, links, WhatsApp, forms and browser checks.
12. Run SEO QA: titles, descriptions, canonical / indexability decision, social metadata, image alt text and sitemap inclusion where applicable.
13. Send preview; record customer approval and revision requests.
14. Complete only revisions within the agreed scope. Price out extra work separately.
15. Confirm domain / hosting ownership and deployment prerequisites.
16. Publish and run live smoke tests.
17. Deliver source files, asset notes, access instructions, operating guide and backup.
18. Record customer acceptance, handover date and close the project.
19. Schedule after-sales follow-up using the shared engine's follow-up plan.

## Task dependency chain
- order_review -> customer_intake -> scope_lock
- scope_lock -> content_preparation
- customer_intake -> asset_preparation
- content_preparation + asset_preparation -> design_build
- design_build -> functional_qa + seo_qa
- functional_qa + seo_qa -> customer_preview
- customer_preview -> revision_round -> deployment -> live_verification -> ownership_handover -> acceptance_closeout

Tasks remain blocked until their declared dependencies are completed. The current module prepares the plan and dependencies. A production runner still needs an approved persistent store and authenticated staff/customer actions to enforce and record each gate.

## QA acceptance criteria
- Page count matches the purchased package.
- No broken navigation, image or CTA links.
- Mobile, tablet and desktop layouts checked.
- WhatsApp / contact links point to the customer's confirmed destination.
- Form submission tested only if a form is in scope.
- Customer confirms copy, contact details, images and preview.
- SEO metadata is present and no accidental noindex / robots block is introduced.
- SSL and live URL work after deployment.
- No test credentials, secrets or private customer data appear in public source.

## Ownership handover
Handover must include:
- Live URL and page list.
- Source files / repository export within agreed scope.
- Customer assets and usage-rights notes.
- Domain registrar ownership / transfer details where domain was purchased for customer.
- Hosting account ownership / access details where hosting was purchased for customer.
- DNS and SSL summary without disclosing secrets.
- Basic website operation / update guide.
- Backup snapshot or source archive.
- Third-party services, renewal responsibility and recurring charges.
- Customer acceptance record and handover date.

The customer owns the delivered website work and accounts purchased in their name as documented. Third-party fonts, plugins, stock media, software and platform components remain subject to their respective licences. Do not promise transfer of rights that KasuhaNET does not own.

## Change control
Any extra page, CMS, login, database, e-commerce, payment integration, custom automation, copywriting, new branding, photography, domain, hosting or maintenance request must be recorded as a change request and quoted separately unless explicitly included in the paid order.

## Implementation status
- [x] Product definitions and package boundaries.
- [x] Customer intake schema and required-field validator.
- [x] Project task plan with dependencies.
- [x] QA and ownership handover checklist.
- [x] Unit tests for package definitions, intake and plan generation.
- [ ] Connect exact product codes from trusted checkout order records (landing-page and premium-standard).
- [ ] Persist project plans and task state using an approved store.
- [ ] Staff UI / customer intake UI.
- [ ] Preview approval and handover acceptance capture.
- [ ] Staging end-to-end tests.
- [ ] Production activation after explicit approval.

This is a ready-to-integrate preparation layer, not yet a live fulfilment automation.


## Shared engine routing
`createPaidOrderEvent` carries the trusted `product_code` supplied by a server-side order adapter. `buildFulfilmentPlan` routes `fulfilment_type=service` plus an trusted `package_id` values `landing-page` or `premium-standard` (mapped internally to LANDING or STANDARD) into `buildWebsiteProjectPlan`. The project plan retains the gateway reference (`stripe` or `toyyibpay`) but does not perform payment verification. Missing or unknown product codes continue to the generic manual-review route.

The server-side adapter must map the exact product code from the trusted paid order / catalogue. Do not derive it from customer-submitted form fields, a browser redirect or a fuzzy product description.
