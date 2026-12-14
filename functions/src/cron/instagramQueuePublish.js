const { onSchedule } = require("firebase-functions/v2/scheduler");
const { getFirestore } = require("firebase-admin/firestore");
const { GoogleGenAI } = require("@google/genai");
const instagramService = require("../services/instagram.service");

const GEMINI_CANDIDATES = [
  process.env.GEMINI_PRIMARY_MODEL,
  process.env.GEMINI_MODEL_FAST,
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
].filter(Boolean);

function extractBodyText(post = {}) {
  if (Array.isArray(post.body) && post.body.length) {
    return post.body
      .map((b) => (typeof b === "string" ? b : [b?.heading, b?.title, b?.text, b?.content].filter(Boolean).join(" ")))
      .join("\n")
      .slice(0, 1800);
  }
  return String(post.aiContent || post.content || post.excerpt || "").slice(0, 1800);
}

async function generateInstagramCaptionResilient(ai, db, post) {
  let candidates = [...GEMINI_CANDIDATES];
  try {
    const cfgSnap = await db.collection("_config").doc("ai_models").get();
    if (cfgSnap.exists) {
      const cfg = cfgSnap.data() || {};
      const dyn = Array.isArray(cfg.fast) ? cfg.fast : Array.isArray(cfg.models) ? cfg.models : [];
      candidates = [...new Set([...dyn, ...candidates])];
    }
  } catch {}

  const tags = Array.isArray(post.tags) ? post.tags.slice(0, 5) : [];
  const prompt = `Create an Instagram Feed caption in English for @mediluxegulf (European BIO dermo-cosmetics, cellular longevity, genetics & precision wellness since 2007) based on this Atlas Health article.

STRICT RULES:
1. Total length MUST stay between 450 and 1,100 characters (never exceed 2,200).
2. Line 1 MUST be a crisp scroll-stopping hook <= 105 characters (visible before "...more").
3. Include 3 short scannable bullet insights using "• " (concrete, science-backed, zero fluff).
4. Do NOT put raw URLs in the body (Instagram captions do not support clickable links). Include 1 clean CTA line: "Read the full guide via the link in bio • @mediluxegulf"
5. End with a single line of 8–10 relevant hashtags including #MediluxeGulf #AtlasHealth ${tags.map((t) => `#${String(t).replace(/[^a-zA-Z0-9]/g, "")}`).join(" ")}.
6. Avoid medical diagnosis claims for DNA/DBS kits; frame them as wellness, preventive, or cellular longevity insights.
7. Output ONLY the final Instagram caption text — no quotes, no markdown fences.

ARTICLE TITLE: ${post.title || "Atlas Health Clinical Brief"}
CATEGORY: ${post.category || "Longevity & Aesthetics"}
SUMMARY: ${post.excerpt || post.summary || ""}
EXCERPT:
${extractBodyText(post)}`;

  for (const model of candidates) {
    try {
      const resp = await ai.models.generateContent({ model, contents: prompt });
      const text = String(resp.text || "")
        .replace(/^```[\w-]*\s*/i, "")
        .replace(/\s*```$/i, "")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .trim();
      if (text) return text.slice(0, 2200);
    } catch (err) {
      console.warn(`[instagramQueuePublish] Model "${model}" failed:`, err?.message || err);
    }
  }

  return instagramService.formatInstagramCaption({
    title: post.title,
    excerpt: post.excerpt || post.summary || "",
    tags,
  });
}

// Tuesday & Thursday at 09:15 Europe/Madrid — mirrors LinkedIn Tue/Thu periodic publishing for @mediluxegulf
exports.instagramQueuePublish = onSchedule(
  { schedule: "15 9 * * 2,4", timeZone: "Europe/Madrid", memory: "256MiB", timeoutSeconds: 180 },
  async () => {
    const db = getFirestore();
    const apiKey = process.env.GEMINI_API_KEY;
    const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

    try {
      const igSnap = await db.collection("settings").doc("instagram").get();
      const igSettings = igSnap.exists ? igSnap.data() || {} : {};
      const autopilot = igSettings.autopilot !== false;
      const tokenValid = instagramService.hasValidInstagramToken(igSettings);
      const canPublish = autopilot && tokenValid;

      console.log(`Instagram Queue Cron · autopilot=${autopilot} · tokenValid=${tokenValid}`);

      const recentSnap = await db.collection("blogPosts").orderBy("createdAt", "desc").limit(50).get();
      const nextQueued = recentSnap.docs.find((d) => {
        const p = d.data() || {};
        const img = p.instagramImageUrl || p.heroImageUrl || p.imageUrl || p.image || "";
        return p.publishToBlog === true && p.instagramShared !== true && Boolean(img);
      });

      if (!nextQueued) {
        console.log("[instagramQueuePublish] No unshared published blogPosts with cover image in queue.");
        return;
      }

      const post = nextQueued.data() || {};
      let instagramCaption = String(post.instagramCaption || "").trim();
      if (!instagramCaption) {
        instagramCaption = ai
          ? await generateInstagramCaptionResilient(ai, db, post)
          : instagramService.formatInstagramCaption({
              title: post.title,
              excerpt: post.excerpt || post.summary || "",
              tags: post.tags || [],
            });
      }

      if (!canPublish) {
        await nextQueued.ref.set({ instagramCaption, updatedAt: new Date() }, { merge: true });
        console.log(`Prepared Instagram caption for "${post.title}" (skipped auto-publish: autopilot=${autopilot}, tokenValid=${tokenValid}).`);
        return;
      }

      const res = await instagramService.publishPost(
        igSettings.accessToken,
        igSettings.igUserId,
        post.title || "Atlas Health Clinical Brief",
        post.excerpt || post.summary || "",
        {
          instagramCaption,
          hashtags: post.tags || [],
          imageUrl: post.instagramImageUrl || post.heroImageUrl || post.imageUrl || post.image || "",
        }
      );

      await nextQueued.ref.set(
        {
          publishToInstagram: true,
          instagramShared: true,
          instagramMediaId: String(res.mediaId),
          instagramImageUrl: res.imageUrl,
          instagramCaption,
          instagramSharedAt: new Date(),
          instagramPublishStatus: "published",
          instagramError: null,
          updatedAt: new Date(),
        },
        { merge: true }
      );

      console.log(`Auto-published queued blog post "${post.title}" to Instagram (@${igSettings.username || "mediluxegulf"}):`, res.mediaId);
    } catch (err) {
      console.error("[instagramQueuePublish] Cron error:", err?.message || err);
    }
  }
);
