const { onSchedule } = require("firebase-functions/v2/scheduler");
const { getFirestore } = require("firebase-admin/firestore");
const { getStorage } = require("firebase-admin/storage");
const { GoogleGenAI } = require("@google/genai");
const linkedinService = require("../services/linkedin.service");
const instagramService = require("../services/instagram.service");

const BASE_URL = "https://www.atlashealth-services.com";

/**
 * Strategic Atlas Catalog Anchors (merged with live Firestore `products` at runtime).
 * Ensures every Monday editorial is 100% anchored to an existing Atlas offering.
 */
const ATLAS_CATALOG_ANCHORS = [
  {
    id: "24genetics-skin-hair",
    category: "Longevity & Anti-Aging",
    atlasPath: "/pricing/24genetics",
    demoPath: "/skin-hair-report?sample=356556&mode=aesthetic_clinic",
    topicFocus: "Polygenic skin & hair DNA testing (APOE glycation, CAT catalase antioxidant defense, FBXO40 photoaging, AR/IL2RA alopecia) translated into cosmetic vs. medical clinic protocols (Atlas DermaHair DNA™).",
    tags: ["PrecisionDermatology", "Genomics", "AestheticMedicine", "Trichology", "AtlasHealth"],
  },
  {
    id: "24genetics-nutrition",
    category: "Metabolic & Weight",
    atlasPath: "/pricing/24genetics",
    demoPath: "/dna-ai",
    topicFocus: "Nutrigenomics & AI-guided nutrition (FTO, MTHFR, TCF7L2, MCM6, FADS1/2) paired with multimodal food scanning and chrononutrition 3-capsule protocols.",
    tags: ["Nutrigenomics", "MetabolicHealth", "PrecisionNutrition", "Longevity", "AtlasHealth"],
  },
  {
    id: "metabolic-incretins",
    category: "Metabolic & Weight",
    atlasPath: "/pricing/peptides",
    demoPath: "/tools/peptide-calculator",
    topicFocus: "Next-generation dual and triple incretin mimetics (Tirzepatide, Retatrutide), lean-mass preservation, and cold-chain reconstitution quality control in longevity clinics.",
    tags: ["MetabolicMedicine", "GLP1", "PeptideTherapeutics", "LongevityClinics", "AtlasHealth"],
  },
  {
    id: "recovery-peptides",
    category: "Recovery & Repair",
    atlasPath: "/pricing/peptides",
    demoPath: "/guides/peptide-reconstitution-dosing",
    topicFocus: "Tissue repair & cellular recovery protocols (BPC-157, TB-500, GHK-Cu), RP-HPLC >=99% purity verification, and standardized 10R lyophilized vial handling.",
    tags: ["RegenerativeMedicine", "PeptideTherapeutics", "QualityControl", "GMP", "AtlasHealth"],
  },
  {
    id: "hormonal-bhrt",
    category: "Hormonal Optimization",
    atlasPath: "/pricing/pellets",
    demoPath: "/guides/hormone-pellets-implantation",
    topicFocus: "EU GMP bioidentical hormone pellet therapy (BHRT): zero-order pharmacokinetics, estradiol/testosterone titration, and longitudinal biomarker monitoring.",
    tags: ["BHRT", "HormoneOptimization", "LongevityMedicine", "ClinicalProtocols", "AtlasHealth"],
  },
  {
    id: "diagnostics-bloodo-eterna",
    category: "Clinical Operations",
    atlasPath: "/eterna",
    demoPath: "/pricing/bloodo",
    topicFocus: "Capillary dried blood spot (DBS) diagnostics (HbA1c, NAD+, Vitamin D, Omega ratio) & multi-omics biological age tracking for high-compliance longevity clinics.",
    tags: ["Diagnostics", "LongevityMedicine", "Biomarkers", "PreventiveHealth", "AtlasHealth"],
  },
];

function selectAtlasTopicAnchor(recentPosts = [], liveProductNames = [], now = new Date()) {
  const recentText = recentPosts
    .map((p) => `${p.title || ""} ${p.pillar || ""} ${p.slug || ""}`.toLowerCase())
    .join(" | ");

  const unused = ATLAS_CATALOG_ANCHORS.filter((a) => !recentText.includes(a.id));
  const pool = unused.length > 0 ? unused : ATLAS_CATALOG_ANCHORS;
  const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const week = Math.floor((now - start) / (7 * 24 * 3600 * 1000));
  const chosen = pool[week % pool.length];

  return {
    ...chosen,
    liveCatalogContext: liveProductNames.slice(0, 12).join(", "),
  };
}

function hasValidLinkedInToken(settings) {
  if (!settings?.accessToken || !settings?.urn) return false;
  if (!settings.expiresAt) return true;
  const exp = typeof settings.expiresAt.toDate === "function" ? settings.expiresAt.toDate() : new Date(settings.expiresAt);
  return !Number.isNaN(exp.getTime()) && exp.getTime() > Date.now();
}

async function generateWithSearchOrFallback(ai, db, prompt, { useSearch = false } = {}) {
  let candidates = [
    process.env.GEMINI_PRIMARY_MODEL,
    process.env.GEMINI_MODEL_FAST,
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-pro-latest",
  ].filter(Boolean);

  try {
    const cfgSnap = await db.collection("_config").doc("ai_models").get();
    if (cfgSnap.exists) {
      const cfg = cfgSnap.data() || {};
      const dyn = Array.isArray(cfg.fast) ? cfg.fast : Array.isArray(cfg.models) ? cfg.models : [];
      candidates = [...new Set([...dyn, ...candidates])];
    }
  } catch {}

  let lastErr = null;
  for (const model of candidates) {
    try {
      const req = { model, contents: prompt };
      if (useSearch) req.config = { tools: [{ googleSearch: {} }] };
      const resp = await ai.models.generateContent(req);
      const text = String(resp.text || "").trim();
      if (text) return { text, modelUsed: model };
    } catch (err) {
      lastErr = err;
      if (useSearch) {
        try {
          const resp = await ai.models.generateContent({ model, contents: prompt });
          const text = String(resp.text || "").trim();
          if (text) return { text, modelUsed: model };
        } catch (err2) {
          lastErr = err2;
        }
      }
    }
  }
  throw lastErr || new Error("All Gemini models failed in mondayAuthorityBlog");
}

async function generateEditorialImage(ai, title, anchorId) {
  const prompt = `Authentic editorial cover photograph (Nature / NEJM / Monocle medical journal style) shot on Leica SL2 85mm f/2.8 in soft natural daylight inside a modern European longevity & clinical compounding laboratory, subtly evoking "${title}". Clean borosilicate glass, brushed steel, muted navy (#003666) and clinical teal (#0d9488) accents, warm ivory travertine, shallow depth of field. Strictly NO text, NO letters, NO numbers, NO logos, NO neon glow, NO people.`;
  const IMAGE_CANDIDATES = [
    "gemini-2.5-flash-image",
    "gemini-3.1-flash-image-preview",
    "gemini-3-pro-image-preview",
    "gemini-3.1-flash-lite-image",
  ];

  for (const imgModel of IMAGE_CANDIDATES) {
    try {
      const imageResponse = await ai.models.generateContent({
        model: imgModel,
        contents: prompt,
        config: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } },
      });
      const parts = imageResponse?.candidates?.[0]?.content?.parts || [];
      const found = parts.find((p) => p?.inlineData?.data);
      if (found?.inlineData?.data) {
        const bucket = getStorage().bucket();
        const fileName = `blog_images/monday_${anchorId}_${Date.now()}.jpg`;
        const file = bucket.file(fileName);
        await file.save(Buffer.from(found.inlineData.data, "base64"), { metadata: { contentType: "image/jpeg" } });
        await file.makePublic();
        return `https://storage.googleapis.com/${bucket.name}/${fileName}`;
      }
    } catch (err) {
      console.warn(`[mondayAuthorityBlog] Image model "${imgModel}" failed: ${err.message}`);
    }
  }
  return "";
}

async function runMondayEditorialPipeline({ db, apiKey = process.env.GEMINI_API_KEY, forcePublishLinkedIn = null } = {}) {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set.");
  }
  const ai = new GoogleGenAI({ apiKey });

  const [settingsSnap, igSettingsSnap, recentSnap, productsSnap] = await Promise.all([
    db.collection("settings").doc("linkedin").get(),
    db.collection("settings").doc("instagram").get(),
    db.collection("blogPosts").orderBy("createdAt", "desc").limit(20).get(),
    db.collection("products").limit(40).get(),
  ]);

  const settings = settingsSnap.exists ? settingsSnap.data() : {};
  const igSettings = igSettingsSnap.exists ? igSettingsSnap.data() : {};
  const autopilot = forcePublishLinkedIn !== null ? forcePublishLinkedIn : settings.autopilot !== false;
  const canPublishLinkedIn = autopilot && hasValidLinkedInToken(settings);
  const canPublishInstagram = (igSettings.autopilot !== false) && instagramService.hasValidInstagramToken(igSettings);

  const recentPosts = recentSnap.docs.map((d) => d.data() || {});
  const liveProductNames = productsSnap.docs
    .map((d) => d.data()?.name)
    .filter(Boolean);

  const anchor = selectAtlasTopicAnchor(recentPosts, liveProductNames, new Date());

  const prompt = `You are the Chief Medical Editor & Founder Ghostwriter for Atlas Health Services (${BASE_URL}), a B2B clinical longevity, genomics, and compounding supply platform serving clinics in Europe & the UAE/GCC.

TODAY IS MONDAY (${new Date().toISOString().slice(0, 10)}).
1. Use Google Search to identify ONE timely, high-impact clinical, scientific, or regulatory trend from the current month/week relevant to this Atlas Health offering:
   Anchor Topic: ${anchor.topicFocus}
   Related Atlas URL: ${BASE_URL}${anchor.atlasPath}
   Live Atlas Catalog Context: ${anchor.liveCatalogContext || "24Genetics, Peptides, BHRT Pellets, Bloodo, Eterna"}
   Recent Blog Titles to AVOID repeating: ${recentPosts.slice(0, 8).map((p) => p.title).join(" | ")}

2. Write a comprehensive, authoritative, peer-grade clinical blog article (in English, with full Spanish translation) AND a high-engagement native LinkedIn founder post transitioning readers from the LinkedIn feed to the full Atlas article.

Rules:
- Healthcare & aesthetic clinic professionals only. Zero cure claims, zero patient-directed dosing, zero prices.
- ZERO AI-slop clichés (never use: delve, landscape, game-changer, revolutionize, unlock, paramount, tapestry).
- LinkedIn post: hook <=135 chars before the fold, crisp 1-2 line paragraphs, 3 scannable "->" insights with real numbers/mechanisms, 1 founder takeaway, and 1 open question to physicians/clinic directors. Do NOT include URL or hashtags inside linkedinPost (added automatically).

Respond STRICTLY as valid JSON:
{
  "title": "Authoritative English clinical title",
  "excerpt": "1-2 sentence sharp summary",
  "seoTitle": "SEO title <= 60 chars",
  "seoDescription": "Meta description <= 155 chars",
  "evidenceLevel": "Human Clinical Trials | Review & Cohort Data | Mechanistic & Preclinical",
  "takeaways": ["Takeaway 1", "Takeaway 2", "Takeaway 3"],
  "body": [
    { "type": "heading", "level": 2, "content": "Why This Matters Now" },
    { "type": "paragraph", "content": "..." },
    { "type": "heading", "level": 2, "content": "Mechanism & Clinical Evidence" },
    { "type": "table", "headers": ["Dimension", "Standard Approach", "Precision Atlas Approach"], "rows": [["...", "...", "..."], ["...", "...", "..."]] },
    { "type": "heading", "level": 2, "content": "Implementation in Clinic" },
    { "type": "list", "ordered": false, "items": ["...", "...", "..."] }
  ],
  "clinicalAIQuestions": ["Question 1?", "Question 2?"],
  "translations": {
    "es": {
      "title": "Título clínico en español",
      "excerpt": "Resumen ejecutivo en español (1-2 frases)",
      "takeaways": ["Punto clave 1", "Punto clave 2", "Punto clave 3"],
      "body": [
        { "type": "heading", "level": 2, "content": "Por qué importa ahora" },
        { "type": "paragraph", "content": "..." },
        { "type": "table", "headers": ["Dimensión", "Enfoque Estándar", "Enfoque Precisión Atlas"], "rows": [["...", "...", "..."], ["...", "...", "..."]] },
        { "type": "list", "ordered": false, "items": ["...", "...", "..."] }
      ]
    }
  },
  "linkedinPost": "Native English founder LinkedIn post (850-1200 chars, NO URL, NO hashtags)"
}`;

  const { text: rawJson, modelUsed } = await generateWithSearchOrFallback(ai, db, prompt, { useSearch: true });
  const parsed = JSON.parse(String(rawJson || "").replace(/^```json\s*|\s*```$/gi, "").trim());

  const title = parsed.title || "Atlas Monday Clinical Brief";
  const summary = parsed.excerpt || "Evidence-based clinical update from Atlas Health Services.";
  const slug = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

  const heroImageUrl = await generateEditorialImage(ai, title, anchor.id);
  const hashtagsLine = anchor.tags.slice(0, 4).map((t) => `#${t}`).join(" ");
  const linkedinPost = parsed.linkedinPost
    ? `${String(parsed.linkedinPost).trim()}\n\n${hashtagsLine}`
    : "";

  const instagramCaption = instagramService.formatInstagramCaption({
    title,
    excerpt: summary,
    tags: anchor.tags,
  });

  const newBlog = {
    title,
    slug,
    author: "José Luis Zabala del Ojo",
    category: anchor.category,
    body: Array.isArray(parsed.body) ? parsed.body : [{ type: "paragraph", content: summary }],
    excerpt: summary,
    summary,
    seoTitle: parsed.seoTitle || title,
    seoDescription: parsed.seoDescription || summary,
    takeaways: Array.isArray(parsed.takeaways) ? parsed.takeaways : [],
    evidenceLevel: parsed.evidenceLevel || "Review & Cohort Data",
    clinicalAIQuestions: Array.isArray(parsed.clinicalAIQuestions) ? parsed.clinicalAIQuestions : [],
    relatedAtlasPath: anchor.atlasPath,
    relatedDemoPath: anchor.demoPath,
    ...(parsed.translations ? { translations: parsed.translations } : {}),
    linkedinPost,
    instagramCaption,
    lang: "en",
    pillar: anchor.id,
    sourceMode: "monday_authority_engine",
    modelUsed,
    tags: anchor.tags,
    readTime: 6,
    publishDate: new Date().toISOString().slice(0, 10),
    status: canPublishLinkedIn || canPublishInstagram ? "published" : "draft",
    publishToBlog: canPublishLinkedIn || canPublishInstagram,
    publishToLinkedIn: false,
    linkedInShared: false,
    publishToInstagram: false,
    instagramShared: false,
    heroImageUrl,
    imageUrl: heroImageUrl,
    views: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const docRef = await db.collection("blogPosts").add(newBlog);

  let linkedInResult = null;
  if (canPublishLinkedIn) {
    const blogUrl = `${BASE_URL}/blog/${slug}`;
    linkedInResult = await linkedinService.publishPost(
      settings.accessToken,
      settings.urn,
      title,
      summary,
      blogUrl,
      {
        lang: "en",
        linkedinPost,
        hashtags: anchor.tags,
        imageUrl: heroImageUrl,
      }
    );
    await docRef.set(
      {
        publishToLinkedIn: true,
        linkedInShared: true,
        linkedInPostId: linkedInResult.postId,
        linkedInSharedAt: new Date(),
      },
      { merge: true }
    );
  }

  let instagramResult = null;
  if (canPublishInstagram && heroImageUrl) {
    try {
      instagramResult = await instagramService.publishPost(
        igSettings.accessToken,
        igSettings.igUserId,
        title,
        summary,
        {
          instagramCaption,
          hashtags: anchor.tags,
          imageUrl: heroImageUrl,
        }
      );
      await docRef.set(
        {
          publishToInstagram: true,
          instagramShared: true,
          instagramMediaId: String(instagramResult.mediaId),
          instagramImageUrl: instagramResult.imageUrl,
          instagramSharedAt: new Date(),
          instagramPublishStatus: "published",
          instagramError: null,
        },
        { merge: true }
      );
    } catch (igErr) {
      console.error("[mondayAuthorityBlog] Instagram publish failed:", igErr?.message || igErr);
      await docRef.set(
        {
          instagramPublishStatus: "failed",
          instagramError: igErr?.message || "Instagram publish error",
        },
        { merge: true }
      );
    }
  }

  return {
    postId: docRef.id,
    slug,
    title,
    category: anchor.category,
    heroImageUrl,
    publishedToLinkedIn: Boolean(linkedInResult?.postId),
    linkedInPostId: linkedInResult?.postId || null,
    publishedToInstagram: Boolean(instagramResult?.mediaId),
    instagramMediaId: instagramResult?.mediaId || null,
    modelUsed,
  };
}

// Every Monday at 08:00 Europe/Madrid
exports.mondayAuthorityBlog = onSchedule(
  { schedule: "0 8 * * 1", timeZone: "Europe/Madrid" },
  async () => {
    const db = getFirestore();
    try {
      const result = await runMondayEditorialPipeline({ db });
      console.log("[mondayAuthorityBlog] Completed:", result);
    } catch (error) {
      console.error("[mondayAuthorityBlog] Error:", error);
    }
  }
);

exports.runMondayEditorialPipeline = runMondayEditorialPipeline;
exports._selectAtlasTopicAnchor = selectAtlasTopicAnchor;
exports.ATLAS_CATALOG_ANCHORS = ATLAS_CATALOG_ANCHORS;
