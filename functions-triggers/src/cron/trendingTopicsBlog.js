const { onSchedule } = require("firebase-functions/v2/scheduler");
const { getFirestore } = require("firebase-admin/firestore");
const { getStorage } = require("firebase-admin/storage");
const { GoogleGenAI } = require("@google/genai");
const linkedinService = require("../services/linkedin.service");
const instagramService = require("../services/instagram.service");

const API_KEY = process.env.GEMINI_API_KEY;
const BASE_URL = "https://www.atlashealth-services.com";

/**
 * Editorial pillars aligned with the Atlas catalog (Firestore SSOT).
 * Used once all existing queued blogPosts have been shared on LinkedIn.
 */
const PILLARS = [
  {
    id: "pellets-bhrt",
    en: "EU GMP bioidentical hormone pellets (subcutaneous BHRT): zero-order release pharmacokinetics, estradiol & testosterone, trocar insertion protocols, lab follow-up.",
    tags: ["BHRT", "HormonePellets", "HormoneOptimization", "ClinicalMedicine", "AtlasHealth"],
  },
  {
    id: "vials-10r",
    en: "10R lyophilized peptide vials: ≥99% RP-HPLC purity control, batch COA, reconstitution standards, 2–8 °C cold chain and clinic traceability.",
    tags: ["PeptideTherapeutics", "QualityControl", "GMP", "ClinicalPharmacy", "AtlasHealth"],
  },
  {
    id: "pens-3ml",
    en: "3 mL multi-dose peptide pens and therapeutic bundles: click-dial dosing precision, patient adherence, in-use stability and clinical use cases.",
    tags: ["Peptides", "LongevityMedicine", "RegenerativeMedicine", "ClinicalSupply", "AtlasHealth"],
  },
  {
    id: "b2b-market",
    en: "Founder perspective on the B2B longevity and hormone-optimization market in Europe & the UAE/GCC: supply standardization, documentation and what clinics ask for.",
    tags: ["Longevity", "HealthcareB2B", "DubaiHealthcare", "ClinicalSupply", "AtlasHealth"],
  },
];

function pickPillar(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.floor((date - start) / (7 * 24 * 3600 * 1000));
  const slot = date.getUTCDay() === 4 ? 1 : 0;
  return PILLARS[(week * 2 + slot) % PILLARS.length];
}

function extractBodyText(post) {
  if (typeof post.aiContent === "string" && post.aiContent.trim()) {
    return post.aiContent.slice(0, 3000);
  }
  if (Array.isArray(post.body)) {
    return post.body
      .map((b) => (typeof b === "string" ? b : [b?.heading, b?.title, b?.text, b?.content].filter(Boolean).join(" ")))
      .join("\n")
      .slice(0, 3000);
  }
  if (typeof post.content === "string") {
    return post.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 3000);
  }
  return "";
}

const FALLBACK_GEMINI_MODELS = [
  process.env.GEMINI_PRIMARY_MODEL,
  process.env.GEMINI_MODEL_FAST,
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
  "gemini-pro-latest",
].filter(Boolean);

async function generateTextResilient(ai, db, prompt) {
  let candidates = [...FALLBACK_GEMINI_MODELS];
  try {
    const cfgSnap = await db.collection("_config").doc("ai_models").get();
    if (cfgSnap.exists) {
      const cfg = cfgSnap.data() || {};
      const dynamicList = Array.isArray(cfg.fast) ? cfg.fast : Array.isArray(cfg.models) ? cfg.models : [];
      candidates = [...new Set([...dynamicList, ...candidates])];
    }
  } catch {}

  let lastErr = null;
  for (const model of candidates) {
    try {
      const resp = await ai.models.generateContent({ model, contents: prompt });
      const text = String(resp.text || "").trim();
      if (text) return { text, modelUsed: model };
    } catch (err) {
      lastErr = err;
      console.warn(`[trendingTopicsBlog] Model "${model}" failed (${err.message}); falling back...`);
    }
  }
  throw lastErr || new Error("All Gemini candidate models failed");
}

async function generateEnglishFounderCopy(ai, db, post) {
  const contextText = extractBodyText(post);
  const tagsList = Array.isArray(post.tags) && post.tags.length ? post.tags.join(", ") : "Peptides, Longevity, ClinicalMedicine";

  const hashtags = [...new Set([...(Array.isArray(post.tags) && post.tags.length ? post.tags : ["PeptideTherapeutics", "LongevityMedicine"]), "AtlasHealth"]
    .map((t) => `#${String(t).replace(/[^a-zA-Z0-9]+/g, "")}`)
    .filter((t) => t.length > 2))]
    .slice(0, 3)
    .join(" ");

  const FORMATS = [
    `Myth-Buster: Line 1 states a widespread clinical misconception (<=135 chars). Line 2 explains why it fails. Blank line. 3 numbered evidence points (1., 2., 3.) with concrete numbers. Blank line. 1-sentence clinic takeaway. Blank line. 1 open question.`,
    `Clinical Breakdown: Line 1 leads with a concrete clinical figure or finding (<=135 chars). Line 2 explains why it changes care. Blank line. 3 scannable insights starting with "→ ". Blank line. Brief evidence tier / source line. Blank line. 1 open question.`,
    `Medical Director Checklist: Line 1 sharp clinical hook (<=135 chars). Line 2: "3 checks before prescribing or sourcing this in clinic:". Blank line. Numbered 1., 2., 3. checks. Blank line. One pitfall to avoid. Blank line. 1 closing question.`,
    `Founder Field Note: Short 1–2 line paragraphs ONLY (no bullets, no arrows). First-person observation from European & UAE/GCC clinics, mechanism/evidence, practical implication, and 1 open question.`,
  ];
  const chosenFormat = FORMATS[Math.floor(Math.random() * FORMATS.length)];

  // Keep in sync with src/lib/social/linkedinCopy.js (web composer prompt).
  const prompt = `You are ghost-writing a native English LinkedIn post for José Luis Zabala del Ojo, Founder of Atlas Health Services (atlashealth-services.com), a B2B clinical supply platform for clinics and physicians in Europe and the UAE/GCC.

Source article:
Title: ${post.title || ""}
Category: ${post.category || "Clinical Research"}
Excerpt: ${post.excerpt || post.summary || ""}
Key notes:
${contextText}

Voice: first-person founder — sharp, sober, evidence-led, with one clear opinion about what this means for clinical practice. Zero hype, zero clickbait.

FORMAT:
${chosenFormat}
(blank line)
Last line: exactly these hashtags: ${hashtags}

Rules:
- English only. 850–1,250 characters total. Keep paragraphs <= 2 lines for mobile readability.
- ZERO AI-slop clichés: never use "delve", "landscape", "game-changer", "revolutionize", "unlock", "paramount", "tapestry", "in conclusion".
- Do NOT include any URL (the direct Atlas article link is inserted automatically right above the hashtags).
- Compliance: healthcare professionals only. No cure claims, no patient-directed dosing, no prices, no supplier or brand names.
- No markdown (no **, no headings). Output ONLY the final post text.
Topic keywords: ${tagsList}`;

  const { text } = await generateTextResilient(ai, db, prompt);

  return text
    .replace(/^```[a-z]*\n?/i, "")
    .replace(/\n?```$/i, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .trim();
}

function hasValidLinkedInToken(settings) {
  if (!settings?.accessToken || !settings?.urn) return false;
  if (!settings.expiresAt) return true;
  const exp = typeof settings.expiresAt.toDate === "function" ? settings.expiresAt.toDate() : new Date(settings.expiresAt);
  return !Number.isNaN(exp.getTime()) && exp.getTime() > Date.now();
}

// Tuesday & Thursday at 09:00 Europe/Madrid
exports.trendingTopicsBlog = onSchedule(
  { schedule: "0 9 * * 2,4", timeZone: "Europe/Madrid" },
  async () => {
    if (!API_KEY) {
      console.error("GEMINI_API_KEY is not set.");
      return;
    }

    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const db = getFirestore();

    try {
      const settingsSnap = await db.collection("settings").doc("linkedin").get();
      const settings = settingsSnap.exists ? settingsSnap.data() : {};
      // Default: automatic English publishing (can be paused in Admin → Social Media)
      const autopilot = settings.autopilot !== false;
      const canPublishLinkedIn = autopilot && hasValidLinkedInToken(settings);

      console.log(`LinkedIn Editorial Cron · autopilot=${autopilot} · tokenValid=${hasValidLinkedInToken(settings)}`);

      // 1. Queue-first: publish the next unshared existing blog article
      const recentSnap = await db.collection("blogPosts").orderBy("createdAt", "desc").limit(50).get();
      const nextQueued = recentSnap.docs.find((d) => d.data()?.linkedInShared !== true);

      if (nextQueued) {
        const post = nextQueued.data() || {};
        const slug = post.slug || nextQueued.id;
        const blogUrl = `${BASE_URL}/blog/${slug}`;

        let linkedinPost = (post.linkedinPost || "").trim();
        if (!linkedinPost) {
          linkedinPost = await generateEnglishFounderCopy(ai, db, post);
        }

        if (canPublishLinkedIn) {
          // Ensure blog article is publicly accessible before LinkedIn scrapes OG metadata
          await nextQueued.ref.set(
            {
              publishToBlog: true,
              status: "published",
              linkedinPost,
              lang: "en",
              updatedAt: new Date(),
            },
            { merge: true }
          );

          const res = await linkedinService.publishPost(
            settings.accessToken,
            settings.urn,
            post.title || "Atlas Clinical Research Brief",
            post.excerpt || post.summary || "",
            blogUrl,
            {
              lang: "en",
              linkedinPost,
              hashtags: post.tags || [],
              imageUrl: post.heroImageUrl || post.imageUrl || "",
            }
          );

          await nextQueued.ref.set(
            {
              publishToLinkedIn: true,
              linkedInShared: true,
              linkedInPostId: res.postId,
              linkedInSharedAt: new Date(),
              updatedAt: new Date(),
            },
            { merge: true }
          );
          console.log(`Auto-published queued blog post "${post.title}" to LinkedIn:`, res.postId);
        } else {
          // Save prepared English LinkedIn copy so admin can publish with 1 click once reconnected
          await nextQueued.ref.set(
            { linkedinPost, lang: "en", updatedAt: new Date() },
            { merge: true }
          );
          console.log(`Prepared English LinkedIn copy for "${post.title}" (skipped auto-publish: autopilot=${autopilot}, validToken=${hasValidLinkedInToken(settings)})`);
        }
        return;
      }

      // 2. All existing blog posts shared → generate a fresh structured bilingual article (EN + ES)
      const pillar = pickPillar();
      const tags = pillar.tags;
      const hashtagsLine = tags.slice(0, 3).map((t) => `#${t}`).join(" ");
      const prompt = `You are ghost-writing for José Luis Zabala del Ojo, Founder of Atlas Health Services (atlashealth-services.com), a B2B clinical supplier for clinics and physicians in Europe & the UAE/GCC.
Topic pillar: ${pillar.en}
Pick one concrete, current clinical angle within that pillar.
Audience: healthcare professionals only. No cure claims, no patient-directed dosing, no prices, no supplier names.
ZERO AI-slop clichés (never use delve, landscape, game-changer, revolutionize, unlock, paramount, tapestry).

Respond STRICTLY as valid JSON matching this schema:
{
  "title": "Concise English clinical article title",
  "excerpt": "1–2 sentence English clinical summary",
  "evidenceLevel": "Human Clinical Trials | Review & Cohort Data | Mechanistic & Preclinical",
  "takeaways": ["Key clinical point 1", "Key clinical point 2", "Key clinical point 3"],
  "body": [
    { "type": "heading", "level": 2, "content": "Section 1" },
    { "type": "paragraph", "content": "..." },
    { "type": "table", "headers": ["Parameter", "Mechanism", "Clinical Relevance"], "rows": [["...", "...", "..."], ["...", "...", "..."]] },
    { "type": "heading", "level": 2, "content": "Section 2" },
    { "type": "list", "ordered": false, "items": ["...", "...", "..."] }
  ],
  "clinicalAIQuestions": ["Question 1?", "Question 2?"],
  "translations": {
    "es": {
      "title": "Título clínico en español",
      "excerpt": "Resumen clínico en español (1–2 frases)",
      "takeaways": ["Punto clave 1", "Punto clave 2", "Punto clave 3"],
      "body": [
        { "type": "heading", "level": 2, "content": "Sección 1" },
        { "type": "paragraph", "content": "..." },
        { "type": "table", "headers": ["Parámetro", "Mecanismo", "Relevancia Clínica"], "rows": [["...", "...", "..."], ["...", "...", "..."]] },
        { "type": "heading", "level": 2, "content": "Sección 2" },
        { "type": "list", "ordered": false, "items": ["...", "...", "..."] }
      ]
    }
  },
  "linkedinPost": "Native English founder-voice LinkedIn post (850–1,200 chars, <=2-line paragraphs, hook <=135 chars, 3 concise points, closing question, NO URL, NO hashtags)"
}`;

      const { text: rawJson } = await generateTextResilient(ai, db, prompt);
      let parsed = null;
      try {
        parsed = JSON.parse(String(rawJson || "").replace(/^```json\s*|\s*```$/gi, "").trim());
      } catch {
        parsed = null;
      }

      const title = parsed?.title || "Atlas Clinical Perspective";
      const summary = parsed?.excerpt || "A new clinical perspective from Atlas Health Services.";
      const bodyBlocks = Array.isArray(parsed?.body) && parsed.body.length > 0
        ? parsed.body
        : [{ type: "paragraph", content: summary }];
      const takeaways = Array.isArray(parsed?.takeaways) ? parsed.takeaways : [];
      const evidenceLevel = parsed?.evidenceLevel || "Review & Cohort Data";
      const clinicalAIQuestions = Array.isArray(parsed?.clinicalAIQuestions) ? parsed.clinicalAIQuestions : [];
      const translations = parsed?.translations || null;

      let linkedinPost = String(parsed?.linkedinPost || "").trim();
      if (linkedinPost) {
        linkedinPost = `${linkedinPost}\n\n${hashtagsLine}`;
      }

      const slug = title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

      let heroImageUrl = "";
      try {
        const EDITORIAL_PHOTO_STYLES = [
          `Authentic editorial macro photograph shot on a Leica SL2 with 85mm f/2.8 lens in soft natural window light inside a Swiss compounding laboratory, subtly representing "${title}". Clear borosilicate glass vials, brushed stainless steel tray, natural reflections, muted slate-navy and clinical off-white palette, gentle analog film grain, shallow depth of field. Strictly NO text, NO labels, NO logos, NO neon glow, NO 3D CGI spheres, NO people.`,
          `Editorial architectural photograph of a quiet European medical research suite, subtly evoking "${title}". Soft morning daylight through frosted glass, travertine stone worktop, matte steel instruments, calm institutional aesthetic, Hasselblad medium format realism. Strictly NO text, NO letters, NO numbers, NO people, NO sci-fi glow.`,
          `Authentic scientific journal cover photograph (Nature / NEJM editorial style) showing optical phase-contrast microscopy of organic crystalline and lipid structures in muted deep teal, slate blue, and warm ivory tones, subtly representing "${title}". Real optical glass depth, subtle lens vignette. Strictly NO text, NO watermarks, NO 3D renders.`,
        ];
        const imgPrompt = EDITORIAL_PHOTO_STYLES[Math.floor(Math.random() * EDITORIAL_PHOTO_STYLES.length)];
        const IMAGE_CANDIDATES = [
          "gemini-2.5-flash-image",
          "gemini-3.1-flash-image-preview",
          "gemini-3-pro-image-preview",
          "gemini-3.1-flash-lite-image",
        ];
        let img = null;
        for (const imgModel of IMAGE_CANDIDATES) {
          try {
            const imageResponse = await ai.models.generateContent({
              model: imgModel,
              contents: imgPrompt,
              config: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } },
            });
            const parts = imageResponse?.candidates?.[0]?.content?.parts || [];
            const found = parts.find((p) => p?.inlineData?.data);
            if (found?.inlineData?.data) {
              img = found.inlineData.data;
              break;
            }
          } catch (mErr) {
            console.warn(`[trendingTopicsBlog] Image model "${imgModel}" failed (${mErr.message}); falling back...`);
          }
        }
        if (img) {
          const bucket = getStorage().bucket();
          const fileName = `blog_images/editorial_${pillar.id}_${Date.now()}.jpg`;
          const file = bucket.file(fileName);
          await file.save(Buffer.from(img, "base64"), { metadata: { contentType: "image/jpeg" } });
          await file.makePublic();
          heroImageUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;
        }
      } catch (imgError) {
        console.error("Failed to generate image:", imgError.message);
      }

      const newBlog = {
        title,
        slug,
        author: "José Luis Zabala del Ojo",
        category: pillar.id === "pellets-bhrt" ? "Hormonal Optimization" : pillar.id === "b2b-market" ? "Clinical Operations" : "Recovery & Repair",
        body: bodyBlocks,
        excerpt: summary,
        summary,
        takeaways,
        evidenceLevel,
        clinicalAIQuestions,
        ...(translations ? { translations } : {}),
        linkedinPost,
        instagramCaption: instagramService.formatInstagramCaption({ title, excerpt: summary, tags }),
        lang: "en",
        pillar: pillar.id,
        tags,
        readTime: 6,
        publishDate: new Date().toISOString().slice(0, 10),
        status: canPublishLinkedIn ? "published" : "draft",
        publishToBlog: canPublishLinkedIn,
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

      if (canPublishLinkedIn) {
        const blogUrl = `${BASE_URL}/blog/${slug}`;
        const res = await linkedinService.publishPost(
          settings.accessToken,
          settings.urn,
          title,
          summary,
          blogUrl,
          { lang: "en", linkedinPost, hashtags: tags, imageUrl: heroImageUrl }
        );
        await docRef.set(
          {
            publishToLinkedIn: true,
            linkedInShared: true,
            linkedInPostId: res.postId,
            linkedInSharedAt: new Date(),
          },
          { merge: true }
        );
        console.log("Created & auto-published fresh English editorial post:", docRef.id, res.postId);
      } else {
        console.log("Created fresh English editorial draft:", docRef.id);
      }

      try {
        const igSnap = await db.collection("settings").doc("instagram").get();
        const igSettings = igSnap.exists ? igSnap.data() || {} : {};
        if (heroImageUrl && igSettings.autopilot !== false && instagramService.hasValidInstagramToken(igSettings)) {
          const igRes = await instagramService.publishPost(
            igSettings.accessToken,
            igSettings.igUserId,
            title,
            summary,
            { instagramCaption: newBlog.instagramCaption, hashtags: tags, imageUrl: heroImageUrl }
          );
          await docRef.set(
            {
              publishToInstagram: true,
              instagramShared: true,
              instagramMediaId: String(igRes.mediaId),
              instagramImageUrl: igRes.imageUrl,
              instagramSharedAt: new Date(),
              instagramPublishStatus: "published",
              instagramError: null,
            },
            { merge: true }
          );
          console.log("Also auto-published fresh post to Instagram:", igRes.mediaId);
        }
      } catch (igErr) {
        console.error("Failed Instagram publish in trendingTopicsBlog:", igErr?.message || igErr);
      }
    } catch (error) {
      console.error("Error in editorial LinkedIn cron:", error);
    }
  }
);

exports._pickPillar = pickPillar;
