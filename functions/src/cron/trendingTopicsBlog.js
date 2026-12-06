const { onSchedule } = require("firebase-functions/v2/scheduler");
const { getFirestore } = require("firebase-admin/firestore");
const { getStorage } = require("firebase-admin/storage");
const { GoogleGenAI } = require("@google/genai");
const linkedinService = require("../services/linkedin.service");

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

  const hashtags = [...new Set([...(Array.isArray(post.tags) && post.tags.length ? post.tags : ["PeptideTherapeutics", "LongevityMedicine", "ClinicalSupply"]), "AtlasHealth"]
    .map((t) => `#${String(t).replace(/[^a-zA-Z0-9]+/g, "")}`)
    .filter((t) => t.length > 2))]
    .slice(0, 5)
    .join(" ");

  // Keep in sync with src/lib/social/linkedinCopy.js (web composer prompt).
  const prompt = `You are ghost-writing a native English LinkedIn post for José Luis Zabala del Ojo, Founder of Atlas Health Services (atlashealth-services.com), a B2B clinical supply platform for clinics and physicians in Europe and the UAE/GCC.

Source article:
Title: ${post.title || ""}
Category: ${post.category || "Clinical Research"}
Excerpt: ${post.excerpt || post.summary || ""}
Key notes:
${contextText}

Voice: first-person founder — sharp, sober, evidence-led, with one clear opinion about what this means for clinical practice. Zero hype, zero clickbait.

EXACT FORMAT (plain text, real line breaks):
Line 1: Hook of MAX 140 characters — a surprising figure, counter-intuitive finding or paradigm shift. No emojis, no question.
Line 2: One sentence on why this matters for a clinic or medical director.
(blank line)
A short lead-in line such as "What the evidence actually shows:"
(blank line)
→ Insight 1 (concrete number, timeframe or study detail when available)
→ Insight 2
→ Insight 3
(blank line)
1–2 lines of founder perspective for day-to-day clinical practice.
(blank line)
One open question inviting physicians / clinic directors to share their experience.
(blank line)
Last line: exactly these hashtags: ${hashtags}

Rules:
- English only. 900–1,300 characters total.
- Do NOT include any URL (the link is inserted automatically above the hashtags).
- Compliance: healthcare professionals only. No cure claims, no patient-directed dosing, no prices, no supplier or brand names.
- No markdown (no **, no headings). Use "→" for insights.
- Output ONLY the final post text.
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

      // 2. All existing blog posts shared → generate a fresh English article rotating across the 4 Atlas pillars
      const pillar = pickPillar();
      const prompt = `You are ghost-writing for José Luis Zabala del Ojo, Founder of Atlas Health Services (atlashealth-services.com), a B2B clinical supplier for clinics and physicians in Europe & the UAE/GCC.
Write in English ONLY, first-person founder voice: expert, sober, scientific, never hype.
Topic pillar: ${pillar.en}
Pick one concrete, current angle within that pillar.

Compliance rules (mandatory):
- Audience is healthcare professionals. No cure claims, no patient-directed dosing advice, no prices, no supplier names.

Output format:
1. Blog article in pure HTML (no markdown fences):
   <h1>[Title]</h1>
   <p><strong>[Hook]</strong> [Intro]</p>
   <h2>[Section]</h2><p>[Content]</p><ul><li>[Point]</li></ul>
2. <summary-meta>[1–2 sentence summary]</summary-meta>
3. <linkedin-meta>[Native English LinkedIn post, 850–1,200 characters: 2-line hook, 3 insights starting with "→ ", closing question to physicians/clinic directors. No hashtags, no URL.]</linkedin-meta>`;

      const { text: generatedHtml } = await generateTextResilient(ai, db, prompt);

      let content = generatedHtml || "";
      let summary = "A new clinical perspective from Atlas Health Services.";
      const summaryMatch = content.match(/<summary-meta>(.*?)<\/summary-meta>/s);
      if (summaryMatch) {
        summary = summaryMatch[1].trim();
        content = content.replace(summaryMatch[0], "");
      }

      let linkedinPost = "";
      const liMatch = content.match(/<linkedin-meta>(.*?)<\/linkedin-meta>/s);
      if (liMatch) {
        linkedinPost = liMatch[1].trim();
        content = content.replace(liMatch[0], "");
      }

      let title = "Atlas Clinical Perspective";
      const titleMatch = content.match(/<h1>(.*?)<\/h1>/);
      if (titleMatch) title = titleMatch[1].trim();

      const slug = title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

      const tags = pillar.tags;
      if (linkedinPost) {
        linkedinPost = `${linkedinPost}\n\n${tags.slice(0, 4).map((t) => `#${t}`).join(" ")}`;
      }

      let heroImageUrl = "";
      try {
        const imageResponse = await ai.models.generateImages({
          model: "imagen-3.0-generate-001",
          prompt: `Premium, minimal, cinematic 3D scientific visualization representing: ${title}. Deep navy and teal palette, clean laboratory aesthetic, no text, no people, 4k.`,
          config: { numberOfImages: 1, outputMimeType: "image/jpeg", aspectRatio: "16:9" },
        });
        const img = imageResponse.generatedImages?.[0]?.image?.imageBytes;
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
        category: pillar.id === "pellets-bhrt" ? "Hormone Optimization" : pillar.id === "b2b-market" ? "Clinical Operations" : "Peptide Therapeutics",
        content: content.trim(),
        excerpt: summary,
        summary,
        linkedinPost,
        lang: "en",
        pillar: pillar.id,
        tags,
        status: canPublishLinkedIn ? "published" : "draft",
        publishToBlog: canPublishLinkedIn,
        publishToLinkedIn: false,
        linkedInShared: false,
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
    } catch (error) {
      console.error("Error in editorial LinkedIn cron:", error);
    }
  }
);

exports._pickPillar = pickPillar;
