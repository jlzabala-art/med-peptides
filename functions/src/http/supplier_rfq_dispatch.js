"use strict";

const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getStorage } = require("firebase-admin/storage");
const { defineSecret } = require("firebase-functions/params");
const { GoogleGenAI } = require("@google/genai");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const os = require("os");
const path = require("path");
const fs = require("fs");
const { gmailUser, gmailAppPass } = require("../config");

const GEMINI_API_KEY_SECRET = defineSecret("GEMINI_API_KEY");

const SENDER_EMAIL = "jose@mediluxeme.com";
const SENDER_DISPLAY_NAME = "Jose Luis Zabala · Mediluxe Health Solutions";
const DEFAULT_APP_BASE_URL = "https://www.atlashealth-services.com";

const ADMIN_EMAILS = new Set([
  "jlzabala@gmail.com",
  "jose@mediluxeme.com",
  "jose@mediluxem.com",
  "jose@mediluxe.com",
  "admin@atlashealth-services.com",
  "admin@regenpept.test",
  "kasia@mediluxeme.com",
  "business@mediluxeme.com",
]);

/**
 * Checks whether an email address is syntactically valid and not a synthetic test domain.
 * @param {string} email
 * @returns {boolean}
 */
function isDeliverableEmail(email) {
  if (!email || typeof email !== "string") return false;
  const normalized = email.trim().toLowerCase();
  if (
    normalized.endsWith(".test") ||
    normalized.endsWith(".example") ||
    normalized.endsWith(".invalid") ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith("@example.com")
  ) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

/**
 * Resolves the primary contact email from a supplier record.
 * @param {object} supplier
 * @returns {string}
 */
function resolveSupplierPrimaryEmail(supplier = {}) {
  const candidates = [
    supplier.email,
    supplier.contact_email,
    supplier.contactEmail,
    ...(Array.isArray(supplier.contacts) ? supplier.contacts.map((c) => c?.email) : []),
  ];
  for (const c of candidates) {
    if (isDeliverableEmail(c)) {
      return String(c).trim();
    }
  }
  return "";
}

/**
 * Resolves the primary contact person name from a supplier record.
 * @param {object} supplier
 * @returns {string}
 */
function resolveSupplierContactName(supplier = {}) {
  if (Array.isArray(supplier.contacts)) {
    const primary = supplier.contacts.find((c) => c?.isPrimary && c?.name) || supplier.contacts.find((c) => c?.name);
    if (primary?.name) return String(primary.name).trim();
  }
  return String(
    supplier.contactName ||
    supplier.contact_name ||
    supplier.contact ||
    ""
  ).trim();
}

/**
 * Verifies that the caller is an authenticated Atlas Admin.
 * @param {object} auth - request.auth from Firebase Callable
 */
async function assertAdminCaller(auth) {
  if (!auth || !auth.uid) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }
  const tokenEmail = String(auth.token?.email || "").toLowerCase().trim();
  const tokenRole = String(auth.token?.role || "").toLowerCase().trim();
  if (auth.token?.admin === true || tokenRole === "admin" || ADMIN_EMAILS.has(tokenEmail)) {
    return;
  }
  const db = getFirestore();
  const userSnap = await db.collection("users").doc(auth.uid).get().catch(() => null);
  const userData = userSnap?.exists ? userSnap.data() : null;
  const dbRole = String(userData?.role || "").toLowerCase().trim();
  if (dbRole === "admin" || (Array.isArray(userData?.roles) && userData.roles.includes("admin"))) {
    return;
  }
  throw new HttpsError("permission-denied", "Admin authorization required for supplier RFQ dispatch.");
}

/**
 * Escapes HTML special characters for safe email table rendering.
 * @param {unknown} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Determines preferred language ('es' | 'en') from supplier country/override.
 * @param {object} supplier
 * @param {string} [languageOverride]
 * @returns {'es' | 'en'}
 */
function resolveSupplierLanguage(supplier = {}, languageOverride = "auto") {
  if (languageOverride === "es" || languageOverride === "en") {
    return languageOverride;
  }
  const country = String(supplier.country || supplier.originCountry || "").toLowerCase();
  if (/\b(spain|españa|es|mexico|méxico|colombia|argentina|chile|peru|perú)\b/.test(country)) {
    return "es";
  }
  return "en";
}

/**
 * Builds an HTML table and plain-text block for the requested items.
 * @param {Array<object>} items
 * @param {'es' | 'en'} lang
 */
function formatItemsBlocks(items = [], lang = "en") {
  const isEs = lang === "es";
  const rowsHtml = items
    .map((item, idx) => {
      const name = escapeHtml(item.name || "Product");
      const strength = escapeHtml(item.strength || item.dosage || "Standard");
      const unit = escapeHtml(item.unit || item.units || "Unit");
      const qty = escapeHtml(item.quantity ?? 1);
      const coldBadge = item.coldChain
        ? `<span style="display:inline-block;background:#e0f2fe;color:#0369a1;font-size:11px;font-weight:600;padding:2px 6px;border-radius:4px;">${isEs ? "Frío 2–8 °C" : "Cold Chain 2–8 °C"}</span>`
        : "";
      const noteText = item.notes ? `<div style="font-size:12px;color:#64748b;margin-top:2px;">${escapeHtml(item.notes)}</div>` : "";
      return `
        <tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#475569;text-align:center;">${idx + 1}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${name}${noteText}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#334155;">${strength}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#334155;">${unit}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f172a;text-align:right;">${qty}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${coldBadge || (isEs ? "Ambiente" : "Ambient")}</td>
        </tr>
      `;
    })
    .join("");

  const htmlTable = `
    <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;border:1px solid #cbd5e1;border-radius:6px;">
      <thead>
        <tr style="background:#003666;color:#ffffff;text-align:left;">
          <th style="padding:9px 10px;width:36px;text-align:center;">#</th>
          <th style="padding:9px 10px;">${isEs ? "Producto / Principio Activo" : "Product / Active Ingredient"}</th>
          <th style="padding:9px 10px;">${isEs ? "Concentración / Spec" : "Strength / Spec"}</th>
          <th style="padding:9px 10px;">${isEs ? "Unidad / Formato" : "Unit / Form"}</th>
          <th style="padding:9px 10px;text-align:right;">${isEs ? "Cant." : "Qty"}</th>
          <th style="padding:9px 10px;">${isEs ? "Conservación" : "Storage"}</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
  `;

  const textList = items
    .map((item, idx) => {
      const parts = [
        `${idx + 1}. ${item.name || "Product"}`,
        item.strength || item.dosage ? `(${item.strength || item.dosage})` : "",
        `— ${item.quantity ?? 1} ${item.unit || item.units || "Unit"}`,
        item.coldChain ? `[${isEs ? "Cadena de frío 2–8 °C" : "Cold Chain 2–8 °C"}]` : "",
        item.notes ? `| ${item.notes}` : "",
      ].filter(Boolean);
      return parts.join(" ");
    })
    .join("\n");

  return { htmlTable, textList };
}

/**
 * Wraps a supplier email body in a clean Mediluxe Health Solutions HTML frame.
 * @param {object} params
 * @returns {string}
 */
function buildStyledHtmlEmail({ greeting, introParagraph, htmlTable, closingParagraph, prfqId, publicUrl, supplierCustomerRef, lang }) {
  const isEs = lang === "es";
  const refPill = supplierCustomerRef
    ? `<span style="display:inline-block;background:#f1f5f9;color:#334155;padding:3px 8px;border-radius:4px;font-size:12px;font-weight:600;margin-left:6px;">${isEs ? "Ref. Cliente" : "Customer No."}: ${escapeHtml(supplierCustomerRef)}</span>`
    : "";

  const portalBlock = publicUrl
    ? `
      <div style="margin:18px 0;padding:12px 14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;font-size:13px;color:#334155;">
        <strong>${isEs ? "Opción rápida:" : "Quick Option:"}</strong>
        ${isEs
          ? "Puedes responder directamente a este correo con tu oferta en PDF/texto, o completar precios y plazos en el portal seguro:"
          : "You may reply directly to this email with your formal quotation (PDF/text), or submit pricing directly via our secure portal:"}
        <div style="margin-top:8px;">
          <a href="${escapeHtml(publicUrl)}" style="display:inline-block;background:#003666;color:#ffffff;text-decoration:none;padding:8px 14px;border-radius:5px;font-weight:600;font-size:13px;">
            ${isEs ? "Abrir Portal de Cotización" : "Open Supplier Quote Portal"} (${escapeHtml(prfqId)})
          </a>
        </div>
      </div>
    `
    : "";

  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;font-size:14px;line-height:1.6;max-width:740px;">
      <p style="margin:0 0 12px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 12px;">${escapeHtml(introParagraph).replace(/\n/g, "<br/>")} ${refPill}</p>
      ${htmlTable}
      <div style="margin:12px 0;white-space:pre-line;">${escapeHtml(closingParagraph)}</div>
      ${portalBlock}
      <div style="margin-top:20px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:13px;color:#475569;">
        <strong style="color:#0f172a;">Jose Luis Zabala</strong><br/>
        Mediluxe Health Solutions FZE<br/>
        <a href="mailto:${SENDER_EMAIL}" style="color:#003666;text-decoration:none;">${SENDER_EMAIL}</a>
      </div>
    </div>
  `;
}

/**
 * Deterministic fallback email draft builder when AI is unavailable or fails.
 */
function buildDeterministicDraft({
  supplier,
  items,
  deliveryDestination,
  customInstructions,
  prfqId,
  publicUrl,
  language,
}) {
  const lang = resolveSupplierLanguage(supplier, language);
  const isEs = lang === "es";
  const contactName = resolveSupplierContactName(supplier);
  const companyName = supplier.companyName || supplier.displayName || supplier.name || "Partner";
  const customerRef = supplier.customerReferenceCode || "";
  const incotermHint = supplier.commercialTerms?.incoterm || (isEs ? "EXW / FCA" : "EXW / FCA");
  const currencyHint = supplier.currency || supplier.commercialTerms?.currency || "EUR";
  const hasColdChain = items.some((i) => i.coldChain);
  const dest = deliveryDestination || (isEs ? "España / UE" : "Dubai, UAE");

  const greeting = contactName
    ? (isEs ? `Estimado/a ${contactName},` : `Dear ${contactName},`)
    : (isEs ? `Estimado equipo comercial de ${companyName},` : `Dear ${companyName} Sales Team,`);

  const introParagraph = isEs
    ? `Les agradecemos nos envíen su mejor cotización formal (disponibilidad, precio y plazo de entrega) para las siguientes ${items.length} referencias, con destino previsto a ${dest}:`
    : `We would appreciate receiving your formal quotation (availability, pricing, pack sizes, and lead time) for the following ${items.length} items for delivery/export to ${dest}:`;

  const requirements = isEs
    ? [
        `Por favor, incluyan en su oferta:`,
        `• Marca / fabricante, país de origen y formato de caja (unidades por envase).`,
        `• Precio unitario y total en ${currencyHint} (Incoterm ${incotermHint}).`,
        `• Fecha de caducidad mínima del stock actual y plazo estimado de entrega.`,
        hasColdChain ? `• Condiciones y coste separado para los ítems con cadena de frío (2–8 °C).` : null,
        `• Documentación regulatoria o requisitos de licencia aplicables para ${dest}.`,
        customInstructions ? `\nNotas adicionales: ${customInstructions}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    : [
        `Please include in your quotation:`,
        `• Brand / manufacturer, country of origin, and exact pack size (units per box).`,
        `• Unit and total pricing in ${currencyHint} (Incoterm: ${incotermHint}).`,
        `• Minimum expiry date of available stock and estimated lead time.`,
        hasColdChain ? `• Cold chain (2–8 °C) handling requirements and separate chilled freight estimate.` : null,
        `• Export / compliance documentation required for delivery to ${dest}.`,
        customInstructions ? `\nAdditional notes: ${customInstructions}` : null,
      ]
        .filter(Boolean)
        .join("\n");

  const { htmlTable, textList } = formatItemsBlocks(items, lang);

  const subject = isEs
    ? `Solicitud de Cotización (RFQ) · ${items.length} ítems · Destino ${dest} [${prfqId}]`
    : `RFQ – Quotation Request (${items.length} Items) · Dest. ${dest}${customerRef ? ` · Ref #${customerRef}` : ""} [${prfqId}]`;

  const textBody = [
    greeting,
    "",
    introParagraph + (customerRef ? ` (${isEs ? "Nuestra ref. cliente" : "Customer No."}: ${customerRef})` : ""),
    "",
    textList,
    "",
    requirements,
    publicUrl ? `\n${isEs ? "Portal seguro de cotización" : "Secure Quote Portal"}: ${publicUrl}` : "",
    "",
    isEs ? "Quedamos a la espera de su respuesta. Un saludo cordial," : "Best regards,",
    "Jose Luis Zabala",
    "Mediluxe Health Solutions FZE",
    SENDER_EMAIL,
  ]
    .filter((line) => line !== null && line !== undefined)
    .join("\n");

  const htmlBody = buildStyledHtmlEmail({
    greeting,
    introParagraph,
    htmlTable,
    closingParagraph: requirements,
    prfqId,
    publicUrl,
    supplierCustomerRef: customerRef,
    lang,
  });

  return { subject, textBody, htmlBody, language: lang };
}

/**
 * Generates an opaque publicToken matching existing purchase_rfqs convention.
 */
function mintPublicToken() {
  const rand = crypto.randomBytes(4).toString("hex");
  const ts = Date.now().toString(36);
  return `rfq_${ts}_${rand}`;
}

/**
 * Generates a short human-readable PRFQ code.
 */
function mintPrfqId() {
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `PRFQ-${suffix}`;
}

/**
 * 1. parseQuickRfqItems
 * Extracts structured procurement line items from EITHER an uploaded file in Storage
 * (image/PDF/CSV/Excel) OR pasted text (WhatsApp/email/table), matching against Firestore products.
 */
exports.parseQuickRfqItems = onCall(
  {
    region: "us-central1",
    secrets: [GEMINI_API_KEY_SECRET],
    cors: true,
    timeoutSeconds: 180,
    memory: "1GiB",
  },
  async (request) => {
    await assertAdminCaller(request.auth);

    const { storagePath, mimeType, rawText } = request.data || {};
    if (!storagePath && (!rawText || !String(rawText).trim())) {
      throw new HttpsError("invalid-argument", "Provide either storagePath or rawText.");
    }

    const callerUid = request.auth.uid;
    if (storagePath && !String(storagePath).startsWith(`temp_imports/${callerUid}/`)) {
      throw new HttpsError("permission-denied", "Access denied: file does not belong to this user.");
    }

    const db = getFirestore();
    const catalog = [];
    try {
      const productsSnap = await db.collection("products").select("name", "displayName", "dosage", "presentation", "category").get();
      productsSnap.forEach((doc) => {
        const p = doc.data();
        catalog.push({
          id: doc.id,
          name: p.name || p.displayName || doc.id,
          dosage: p.dosage || "",
          presentation: p.presentation || "",
        });
      });
    } catch (err) {
      console.warn("[parseQuickRfqItems] Catalog fetch warning:", err.message);
    }

    const apiKey = GEMINI_API_KEY_SECRET.value();
    if (!apiKey) {
      throw new HttpsError("failed-precondition", "GEMINI_API_KEY is not configured.");
    }

    const ai = new GoogleGenAI({ apiKey });
    let uploadedFile = null;
    let tempFilePath = null;

    try {
      const systemInstruction = `You are a pharmaceutical & clinical procurement specialist AI.
Extract every requested product line item from the provided document or text (which may include hospital injectables, ampoules, IV infusions, peptides, APIs, supplements, or medical devices).

Here is our internal Product Catalog (JSON):
${JSON.stringify(catalog.slice(0, 1500))}

Rules:
1. Extract exact item name (keep brand and generic if given, e.g. "Perfalgan (Paracetamol 1 g)").
2. Separate strength/dosage (e.g. "50 mg", "100 mg", "1 g", or "" if unspecified).
3. Extract unit/form (e.g. "Ampoule", "IV Infusion", "Vial", "Box", "Pack", "g").
4. Extract integer quantity (default 1 if missing).
5. Set coldChain=true if the medicine typically requires 2–8°C refrigeration (e.g. Cisatracurium, Succinylcholine/Suxamethonium, Insulin, Oxytocin, certain biologics/peptides), otherwise false.
6. Match catalogMatchId ONLY if it is a genuine presentation/product match (NOT if catalog only has raw API powder or oral capsules when the request is for ampoules/injectables!).
7. In notes, flag missing strength (e.g. "Strength not specified — confirm concentration") if the request omitted strength for an injectable that comes in multiple strengths.

Return ONLY a valid JSON array of objects with schema:
[
  {
    "name": string,
    "strength": string,
    "unit": string,
    "quantity": number,
    "coldChain": boolean,
    "notes": string,
    "catalogMatchId": string | null,
    "catalogMatchName": string | null,
    "inCatalog": boolean
  }
]`;

      const contents = [];
      if (storagePath) {
        const bucket = getStorage().bucket();
        tempFilePath = path.join(os.tmpdir(), path.basename(storagePath) || "rfq_input");
        await bucket.file(storagePath).download({ destination: tempFilePath });
        uploadedFile = await ai.files.upload({
          file: tempFilePath,
          config: { mimeType: mimeType || "application/octet-stream" },
        });
        contents.push({
          fileData: { fileUri: uploadedFile.uri, mimeType: uploadedFile.mimeType },
        });
        contents.push({ text: "Extract all requested procurement line items from this file." });
      } else {
        contents.push({ text: `Extract all requested procurement line items from this text:\n\n${String(rawText).trim()}` });
      }

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: {
          systemInstruction,
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      });

      const text = response.text || response.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
      const clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(clean);
      const items = Array.isArray(parsed)
        ? parsed.map((it) => ({
            name: String(it.name || "").trim(),
            strength: String(it.strength || "").trim(),
            unit: String(it.unit || "Unit").trim(),
            quantity: Math.max(1, parseInt(it.quantity, 10) || 1),
            coldChain: Boolean(it.coldChain),
            notes: String(it.notes || "").trim(),
            catalogMatchId: it.catalogMatchId || null,
            catalogMatchName: it.catalogMatchName || null,
            inCatalog: Boolean(it.inCatalog && it.catalogMatchId),
          }))
        : [];

      return { success: true, items };
    } catch (err) {
      console.error("[parseQuickRfqItems] Failed:", err);
      throw new HttpsError("internal", err.message || "Failed to parse RFQ items.");
    } finally {
      if (uploadedFile?.name) {
        await ai.files.delete({ name: uploadedFile.name }).catch(() => {});
      }
      if (tempFilePath && fs.existsSync(tempFilePath)) {
        try { fs.unlinkSync(tempFilePath); } catch (_) {}
      }
    }
  }
);

/**
 * 2. generateSupplierRfqDrafts
 * Generates personalized RFQ email drafts (subject, plain text, styled HTML) for each selected supplier.
 */
exports.generateSupplierRfqDrafts = onCall(
  {
    region: "us-central1",
    secrets: [GEMINI_API_KEY_SECRET],
    cors: true,
    timeoutSeconds: 120,
    memory: "512MiB",
  },
  async (request) => {
    await assertAdminCaller(request.auth);

    const {
      items = [],
      suppliers = [],
      deliveryDestination = "",
      clientName = "",
      customInstructions = "",
      appBaseUrl = DEFAULT_APP_BASE_URL,
      language = "auto",
    } = request.data || {};

    if (!Array.isArray(items) || items.length === 0) {
      throw new HttpsError("invalid-argument", "At least one item is required.");
    }
    if (!Array.isArray(suppliers) || suppliers.length === 0) {
      throw new HttpsError("invalid-argument", "At least one supplier must be selected.");
    }

    const cleanBaseUrl = String(appBaseUrl || DEFAULT_APP_BASE_URL).replace(/\/+$/, "");
    const batchGroupId = `RFQ-BATCH-${Date.now().toString().slice(-6)}`;
    const apiKey = GEMINI_API_KEY_SECRET.value();

    // Pre-build deterministic drafts with unique prfqId & publicToken per supplier
    const prepared = suppliers.map((sup) => {
      const prfqId = mintPrfqId();
      const publicToken = mintPublicToken();
      const publicUrl = `${cleanBaseUrl}/rfq/${publicToken}`;
      const baseDraft = buildDeterministicDraft({
        supplier: sup,
        items,
        deliveryDestination,
        customInstructions,
        prfqId,
        publicUrl,
        language,
      });

      return {
        supplierId: sup.id,
        supplierName: sup.companyName || sup.displayName || sup.name || "Supplier",
        supplierEmail: resolveSupplierPrimaryEmail(sup) || String(sup.email || "").trim(),
        contactName: resolveSupplierContactName(sup),
        country: sup.country || sup.originCountry || "",
        customerReferenceCode: sup.customerReferenceCode || "",
        prfqId,
        publicToken,
        publicUrl,
        skip: false,
        ...baseDraft,
      };
    });

    // Optional AI personalization of intro & closing paragraphs (keeps item table & tokens deterministic)
    if (apiKey && prepared.length > 0) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const promptPayload = prepared.map((d, idx) => ({
          index: idx,
          supplierName: d.supplierName,
          contactName: d.contactName,
          country: d.country,
          language: d.language,
          customerReferenceCode: d.customerReferenceCode,
          prfqId: d.prfqId,
        }));

        const sysPrompt = `You are a pharmaceutical procurement director at Mediluxe Health Solutions FZE writing formal RFQ emails on behalf of Jose Luis Zabala (${SENDER_EMAIL}).
Notice: NEVER disclose the end client's name ("${clientName || "internal client"}") to suppliers.
For each supplier in the JSON list, personalize ONLY:
- "subject": clear professional subject including [${"${prfqId}"}] at the end
- "greeting": polite salutation using contactName if provided
- "introParagraph": 1-2 crisp sentences introducing the quote request for ${items.length} items to ${deliveryDestination || "our destination"}, referencing customerReferenceCode if present
- "closingParagraph": bullet list of commercial requirements tailored to the supplier type/country (pack sizes, brand/manufacturer, EUR/USD EXW/FCA, minimum expiry, lead time, cold chain 2-8C if needed, export/compliance docs for ${deliveryDestination || "destination"}, plus any custom instructions).

Items summary: ${items.map((i) => `${i.name} ${i.strength || ""} (${i.quantity} ${i.unit}${i.coldChain ? ", Cold Chain" : ""})`).join("; ")}
Custom instructions: ${customInstructions || "None"}

Output ONLY a JSON array of objects: [{"index": number, "subject": string, "greeting": string, "introParagraph": string, "closingParagraph": string}]`;

        const aiRes = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [{ text: JSON.stringify(promptPayload) }],
          config: {
            systemInstruction: sysPrompt,
            temperature: 0.25,
            responseMimeType: "application/json",
          },
        });

        const raw = aiRes.text || "[]";
        const personalized = JSON.parse(raw.replace(/```json/gi, "").replace(/```/g, "").trim());
        if (Array.isArray(personalized)) {
          for (const p of personalized) {
            const target = prepared[p.index];
            if (!target) continue;
            const { htmlTable, textList } = formatItemsBlocks(items, target.language);
            const subj = p.subject && String(p.subject).includes(target.prfqId)
              ? String(p.subject).trim()
              : `${p.subject || target.subject} [${target.prfqId}]`;
            const greeting = String(p.greeting || "").trim() || (target.language === "es" ? "Estimado equipo," : "Dear Team,");
            const intro = String(p.introParagraph || "").trim();
            const closing = String(p.closingParagraph || "").trim();

            if (intro && closing) {
              target.subject = subj;
              target.htmlBody = buildStyledHtmlEmail({
                greeting,
                introParagraph: intro,
                htmlTable,
                closingParagraph: closing,
                prfqId: target.prfqId,
                publicUrl: target.publicUrl,
                supplierCustomerRef: target.customerReferenceCode,
                lang: target.language,
              });
              target.textBody = [
                greeting,
                "",
                intro,
                "",
                textList,
                "",
                closing,
                "",
                `${target.language === "es" ? "Portal seguro" : "Secure Quote Portal"}: ${target.publicUrl}`,
                "",
                "Jose Luis Zabala",
                "Mediluxe Health Solutions FZE",
                SENDER_EMAIL,
              ].join("\n");
            }
          }
        }
      } catch (aiErr) {
        console.warn("[generateSupplierRfqDrafts] AI personalization fallback used:", aiErr.message);
      }
    }

    return {
      success: true,
      batchGroupId,
      senderEmail: SENDER_EMAIL,
      drafts: prepared,
    };
  }
);

/**
 * 3. dispatchSupplierRfqs
 * Sends personalized RFQ emails via Google Workspace SMTP (jose@mediluxeme.com),
 * creates linked purchase_rfqs documents with publicToken, and records mail_logs.
 */
exports.dispatchSupplierRfqs = onCall(
  {
    region: "us-central1",
    secrets: [gmailUser, gmailAppPass],
    cors: true,
    timeoutSeconds: 120,
    memory: "512MiB",
  },
  async (request) => {
    await assertAdminCaller(request.auth);

    const {
      batchGroupId = `RFQ-BATCH-${Date.now().toString().slice(-6)}`,
      clientName = "",
      clientId = null,
      deliveryDestination = "",
      items = [],
      dispatches = [],
      deliveryMode = "live", // 'live' | 'test'
      testRecipientEmail = SENDER_EMAIL,
    } = request.data || {};

    if (!Array.isArray(dispatches) || dispatches.length === 0) {
      throw new HttpsError("invalid-argument", "No supplier dispatches provided.");
    }

    const authEmail = String(gmailUser.value() || "").trim();
    const authPass = String(gmailAppPass.value() || "").trim();
    if (!authEmail || !authPass) {
      throw new HttpsError("failed-precondition", "GMAIL_USER / GMAIL_APP_PASS secrets are not configured.");
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: authEmail,
        pass: authPass,
      },
    });

    const authenticatedAsSender = authEmail.toLowerCase() === SENDER_EMAIL.toLowerCase();
    const db = getFirestore();
    const isTestMode = deliveryMode === "test";
    const safeTestRecipient = isDeliverableEmail(testRecipientEmail) ? String(testRecipientEmail).trim() : SENDER_EMAIL;

    const normalizedItems = (Array.isArray(items) ? items : []).map((it, idx) => ({
      itemId: it.itemId || `item_${idx + 1}`,
      name: String(it.name || "Item").trim(),
      productName: String(it.name || "Item").trim(),
      dosage: String(it.strength || it.dosage || "").trim(),
      concentration: String(it.strength || it.dosage || "").trim(),
      amount: Math.max(1, parseInt(it.quantity, 10) || 1),
      quantity: Math.max(1, parseInt(it.quantity, 10) || 1),
      unit: String(it.unit || "Unit").trim(),
      units: String(it.unit || "Unit").trim(),
      coldChain: Boolean(it.coldChain),
      notes: String(it.notes || "").trim(),
      productId: it.catalogMatchId || null,
      proposedUnitPrice: 0,
      targetCost: 0,
      finalUnitPrice: null,
    }));

    const results = [];
    let sentCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    for (const entry of dispatches) {
      if (entry.skip) {
        skippedCount += 1;
        results.push({ supplierId: entry.supplierId, supplierName: entry.supplierName, status: "skipped" });
        continue;
      }

      const intendedEmail = String(entry.supplierEmail || "").trim();
      if (!isDeliverableEmail(intendedEmail)) {
        failedCount += 1;
        results.push({
          supplierId: entry.supplierId,
          supplierName: entry.supplierName,
          status: "failed",
          error: "Invalid or missing supplier email address.",
        });
        continue;
      }

      const prfqId = entry.prfqId || mintPrfqId();
      const publicToken = entry.publicToken || mintPublicToken();

      // Idempotency guard: prevent duplicate live dispatch for the same prfqId
      if (!isTestMode) {
        const existingSnap = await db
          .collection("purchase_rfqs")
          .where("prfqId", "==", prfqId)
          .limit(1)
          .get();
        if (!existingSnap.empty && existingSnap.docs[0].data()?.emailDispatch?.status === "sent") {
          skippedCount += 1;
          results.push({
            supplierId: entry.supplierId,
            supplierName: entry.supplierName,
            prfqId,
            status: "already_sent",
          });
          continue;
        }
      }

      const targetTo = isTestMode ? safeTestRecipient : intendedEmail;
      const subject = isTestMode
        ? `[TEST PREVIEW -> ${entry.supplierName} <${intendedEmail}>] ${entry.subject || ""}`
        : String(entry.subject || `RFQ [${prfqId}]`).trim();

      const testNoticeHtml = isTestMode
        ? `<div style="background:#fffbeb;border:1px solid #f59e0b;border-radius:6px;padding:10px 14px;margin-bottom:14px;font-size:12px;color:#92400e;">
            <strong>Test Preview Mode:</strong> This message was NOT sent to <code>${escapeHtml(intendedEmail)}</code> (${escapeHtml(entry.supplierName)}).
           </div>`
        : "";

      const mailOptions = {
        from: `"${SENDER_DISPLAY_NAME}" <${SENDER_EMAIL}>`,
        ...(authenticatedAsSender ? {} : { sender: authEmail }),
        replyTo: SENDER_EMAIL,
        to: targetTo,
        subject,
        text: entry.textBody || "",
        html: entry.htmlBody ? `${testNoticeHtml}${entry.htmlBody}` : undefined,
      };

      try {
        const info = await transporter.sendMail(mailOptions);
        const now = new Date();

        // Persist purchase_rfqs record only on live dispatch (or keep test draft clean)
        let rfqDocId = null;
        if (!isTestMode) {
          const rfqRef = await db.collection("purchase_rfqs").add({
            prfqId,
            publicToken,
            batchGroupId,
            clientName: clientName || "",
            clientId: clientId || null,
            deliveryDestination: deliveryDestination || "",
            supplierId: entry.supplierId || null,
            supplierName: entry.supplierName || "Supplier",
            supplierEmail: intendedEmail,
            contactName: entry.contactName || "",
            clinicName: "Mediluxe Health Solutions FZE",
            items: normalizedItems,
            notes: `Batch ${batchGroupId}${clientName ? ` · Client: ${clientName}` : ""}${deliveryDestination ? ` · Dest: ${deliveryDestination}` : ""}`,
            adminNotes: `Dispatched via Atlas Multi-Supplier RFQ from ${SENDER_EMAIL} to ${intendedEmail}`,
            status: "pending_supplier",
            requestedByUid: request.auth.uid,
            totals: { subtotal: 0, shipping: 0, total: 0 },
            emailDispatch: {
              status: "sent",
              from: SENDER_EMAIL,
              smtpAuthUser: authenticatedAsSender ? SENDER_EMAIL : "fallback_smtp_user",
              authenticatedAsSender,
              to: intendedEmail,
              subject,
              messageId: info.messageId || null,
              language: entry.language || "en",
              sentAt: now.toISOString(),
            },
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
            expiresAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
          });
          rfqDocId = rfqRef.id;
        }

        await db.collection("mail_logs").add({
          type: isTestMode ? "supplier_rfq_test" : "supplier_rfq",
          from: SENDER_EMAIL,
          to: targetTo,
          intendedSupplierEmail: intendedEmail,
          supplierId: entry.supplierId || null,
          supplierName: entry.supplierName || "",
          prfqId,
          rfqDocId,
          batchGroupId,
          subject,
          messageId: info.messageId || null,
          status: "sent",
          createdAt: FieldValue.serverTimestamp(),
        });

        sentCount += 1;
        results.push({
          supplierId: entry.supplierId,
          supplierName: entry.supplierName,
          supplierEmail: targetTo,
          prfqId,
          publicToken,
          rfqDocId,
          messageId: info.messageId || null,
          status: "sent",
        });
      } catch (sendErr) {
        console.error(`[dispatchSupplierRfqs] Failed for ${intendedEmail}:`, sendErr);
        await db.collection("mail_logs").add({
          type: isTestMode ? "supplier_rfq_test" : "supplier_rfq",
          from: SENDER_EMAIL,
          to: targetTo,
          intendedSupplierEmail: intendedEmail,
          supplierId: entry.supplierId || null,
          supplierName: entry.supplierName || "",
          prfqId,
          batchGroupId,
          subject,
          status: "failed",
          error: sendErr.message || "SMTP error",
          createdAt: FieldValue.serverTimestamp(),
        }).catch(() => {});

        failedCount += 1;
        results.push({
          supplierId: entry.supplierId,
          supplierName: entry.supplierName,
          supplierEmail: intendedEmail,
          prfqId,
          status: "failed",
          error: sendErr.message || "SMTP error",
        });
      }
    }

    return {
      success: failedCount === 0 || sentCount > 0,
      batchGroupId,
      deliveryMode,
      senderEmail: SENDER_EMAIL,
      authenticatedAsSender,
      sentCount,
      failedCount,
      skippedCount,
      results,
    };
  }
);

module.exports._internals = {
  isDeliverableEmail,
  resolveSupplierPrimaryEmail,
  resolveSupplierContactName,
  resolveSupplierLanguage,
  buildDeterministicDraft,
  formatItemsBlocks,
};
