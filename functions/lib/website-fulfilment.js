/**
 * KasuhaNET website package fulfilment plans.
 * Pure preparation data only: no payment, database, messaging or deployment calls.
 */

const clean = (value, max = 500) =>
  String(value ?? "").trim().replace(/[\\u0000-\\u001f\\u007f]/g, "").slice(0, max);

const COMMON_INTAKE = Object.freeze([
  { key: "business_name", label: "Business / brand name", required: true },
  { key: "contact_person", label: "Main contact person", required: true },
  { key: "contact_email", label: "Official contact email", required: true },
  { key: "whatsapp", label: "WhatsApp / phone", required: true },
  { key: "business_description", label: "Business description", required: true },
  { key: "products_services", label: "Products / services and key details", required: true },
  { key: "logo", label: "Logo file or written approval to use a text logo", required: false },
  { key: "brand_references", label: "Brand colours / reference websites", required: false },
  { key: "images", label: "Images with usage rights confirmed", required: true },
  { key: "domain_preference", label: "Preferred domain or existing domain details", required: true },
  { key: "social_links", label: "Social media links", required: false },
  { key: "legal_content", label: "Privacy / terms / business disclaimers, if applicable", required: false }
]);

const COMMON_GATES = Object.freeze([
  "payment_verified",
  "existing_invoice_reference_checked",
  "customer_intake_complete",
  "content_and_asset_rights_checked",
  "scope_confirmed",
  "internal_quality_assurance_passed",
  "customer_preview_approved",
  "deployment_prerequisites_confirmed",
  "live_site_smoke_test_passed",
  "ownership_handover_accepted"
]);

const TASKS = Object.freeze([
  { key: "order_review", title: "Semak pesanan dan pakej", depends_on: ["payment_verified"] },
  { key: "customer_intake", title: "Kumpul maklumat dan bahan pelanggan", depends_on: ["order_review"] },
  { key: "scope_lock", title: "Sahkan skop, halaman dan pengecualian", depends_on: ["customer_intake"] },
  { key: "content_preparation", title: "Sediakan / semak kandungan", depends_on: ["scope_lock"] },
  { key: "asset_preparation", title: "Semak logo, imej, hak penggunaan dan optimasi", depends_on: ["customer_intake"] },
  { key: "design_build", title: "Bina reka bentuk dan halaman responsif", depends_on: ["content_preparation", "asset_preparation"] },
  { key: "functional_qa", title: "Uji pautan, borang, WhatsApp dan paparan", depends_on: ["design_build"] },
  { key: "seo_qa", title: "Semak SEO asas, metadata dan perkongsian sosial", depends_on: ["design_build"] },
  { key: "customer_preview", title: "Hantar preview dan rekod kelulusan", depends_on: ["functional_qa", "seo_qa"] },
  { key: "revision_round", title: "Laksanakan pembetulan dalam skop", depends_on: ["customer_preview"] },
  { key: "deployment", title: "Terbitkan laman selepas kelulusan", depends_on: ["revision_round"] },
  { key: "live_verification", title: "Uji laman sebenar selepas penerbitan", depends_on: ["deployment"] },
  { key: "ownership_handover", title: "Serah fail, akses dan dokumentasi", depends_on: ["live_verification"] },
  { key: "acceptance_closeout", title: "Dapatkan pengesahan serahan dan tutup projek", depends_on: ["ownership_handover"] }
]);

const PACKAGES = Object.freeze({
  LANDING: Object.freeze({
    code: "LANDING",
    name: "Landing Page",
    page_count: 1,
    pages: ["Landing Page"],
    inclusions: [
      "Satu halaman responsif untuk memperkenalkan satu perniagaan / tawaran utama",
      "Hero, penerangan, produk atau servis utama, CTA dan bahagian hubungan",
      "Pautan WhatsApp / media sosial yang dibekalkan pelanggan",
      "SEO asas satu halaman dan metadata perkongsian sosial",
      "Satu aliran borang hubungan ringkas hanya jika kaedah penghantaran borang telah dipersetujui"
    ],
    exclusions: [
      "Laman berbilang halaman",
      "CMS / dashboard admin / login pengguna",
      "Database, e-commerce, cart atau payment gateway",
      "Penulisan kandungan profesional, fotografi atau logo baharu",
      "Domain, hosting, VPS, email hosting dan caj pihak ketiga",
      "Integrasi kompleks, automasi tersuai dan penyelenggaraan berterusan"
    ]
  }),
  STANDARD: Object.freeze({
    code: "STANDARD",
    name: "Standard Website",
    page_count: 5,
    pages: ["Home", "About Us", "Services / Products", "Portfolio / Gallery", "Contact Us"],
    inclusions: [
      "Lima halaman responsif dengan navigasi dan footer seragam",
      "Kandungan dan imej berdasarkan bahan yang dibekalkan pelanggan",
      "Pautan WhatsApp, media sosial dan lokasi / peta jika dibekalkan",
      "SEO asas setiap halaman dan metadata perkongsian sosial",
      "Borang hubungan ringkas hanya jika kaedah penghantaran borang telah dipersetujui"
    ],
    exclusions: [
      "CMS / dashboard admin / login pengguna",
      "Database, e-commerce, cart atau payment gateway",
      "Penulisan kandungan profesional, fotografi atau logo baharu",
      "Domain, hosting, VPS, email hosting dan caj pihak ketiga",
      "Integrasi kompleks, automasi tersuai dan penyelenggaraan berterusan"
    ]
  })
});

const HANDOVER = Object.freeze([
  "Live website URL and verified page list",
  "Source files / repository export included in the agreed scope",
  "Customer-provided assets and usage-rights notes",
  "Domain registrar ownership or transfer / access instructions, if domain is purchased for the customer",
  "Hosting account ownership or access instructions, if hosting is purchased for the customer",
  "Deployment, DNS and SSL summary without exposing secrets",
  "Website operation and basic update guide",
  "Backup snapshot or source archive",
  "Third-party service list, renewal responsibility and recurring costs",
  "Customer acceptance record and handover date"
]);

export function getWebsitePackageDefinition(code) {
  const key = clean(code, 24).toUpperCase();
  const item = PACKAGES[key];
  if (!item) throw new Error("Unsupported website package code");
  return {
    ...item,
    pages: [...item.pages],
    inclusions: [...item.inclusions],
    exclusions: [...item.exclusions]
  };
}

export function buildWebsiteCustomerIntake(code) {
  const pkg = getWebsitePackageDefinition(code);
  return {
    package_code: pkg.code,
    package_name: pkg.name,
    page_count: pkg.page_count,
    fields: COMMON_INTAKE.map(field => ({ ...field })),
    package_specific_note: pkg.code === "LANDING"
      ? "Sediakan kandungan untuk satu halaman dan satu tawaran / tindakan utama."
      : "Sediakan kandungan berasingan untuk lima halaman yang disenaraikan.",
    customer_must_confirm: [
      "Maklumat dan ejaan nama perniagaan adalah tepat",
      "Pelanggan mempunyai hak menggunakan semua logo, foto dan teks yang dihantar",
      "Semua harga, tuntutan produk dan maklumat hubungan telah disemak",
      "Domain / hosting termasuk atau tidak termasuk telah dipersetujui secara bertulis"
    ]
  };
}

export function buildWebsiteProjectPlan(code, context = {}) {
  const pkg = getWebsitePackageDefinition(code);
  const orderId = clean(context.order_id, 100);
  if (!orderId) throw new Error("Order ID is required to create a website project plan");
  return {
    plan_version: "1.0",
    order_id: orderId,
    package_code: pkg.code,
    package_name: pkg.name,
    page_count: pkg.page_count,
    pages: [...pkg.pages],
    project_status: "AWAITING_CUSTOMER_INFO",
    payment_gateway: clean(context.gateway, 24).toLowerCase() || null,
    invoice_reference: "reuse_existing_invoice_record",
    intake: buildWebsiteCustomerIntake(code),
    scope: { inclusions: [...pkg.inclusions], exclusions: [...pkg.exclusions] },
    gates: [...COMMON_GATES],
    tasks: TASKS.map((task, index) => ({
      ...task,
      depends_on: [...task.depends_on],
      sequence: index + 1,
      status: "blocked"
    })),
    handover_checklist: [...HANDOVER],
    rules: [
      "Do not start production work until payment is verified and required customer materials are received.",
      "Do not infer missing content, prices, legal claims, domain ownership or asset rights.",
      "Any request outside the package scope requires a written change request and separate quote.",
      "Never request or store passwords, card details, OTPs or private keys in the intake form.",
      "Customer owns the delivered website files and customer-purchased domain / hosting accounts as stated in the signed handover; third-party licences remain subject to their terms.",
      "Do not mark the project complete until live verification and ownership handover are acknowledged."
    ]
  };
}

export function validateWebsiteIntake(code, values = {}) {
  const schema = buildWebsiteCustomerIntake(code);
  const missing = schema.fields
    .filter(field => field.required && !clean(values[field.key], 2000))
    .map(field => field.key);
  return { valid: missing.length === 0, missing_required: missing };
}
