const axios = require("axios");

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://www.atlashealth-services.com";
const GRAPH_API_BASE = "https://graph.facebook.com/v21.0";
const INSTAGRAM_MAX_CHARS = 2200;

function resolveAbsoluteImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${BASE_URL}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;
}

function hasValidInstagramToken(settings) {
  if (!settings || !settings.accessToken || !settings.igUserId) return false;
  if (!settings.expiresAt) return true;
  const exp = typeof settings.expiresAt.toDate === "function" ? settings.expiresAt.toDate() : new Date(settings.expiresAt);
  return !Number.isNaN(exp.getTime()) && exp.getTime() > Date.now();
}

function formatInstagramCaption({ title, excerpt, caption, tags = [] }) {
  const cleanCaption = String(caption || "").trim();
  if (cleanCaption) return cleanCaption.slice(0, INSTAGRAM_MAX_CHARS);

  const cleanTags = Array.isArray(tags)
    ? tags.slice(0, 5).map((t) => `#${String(t).replace(/[^a-zA-Z0-9]/g, "")}`).filter((t) => t.length > 1)
    : [];
  const allTags = Array.from(new Set(["#MediluxeGulf", "#AtlasHealth", "#LongevityMedicine", "#PrecisionWellness", ...cleanTags])).slice(0, 10).join(" ");

  return [
    String(title || "Atlas Health Clinical Brief").trim(),
    "",
    String(excerpt || "").trim().slice(0, 260) || "Read the full evidence-backed protocol from Atlas Health Services & Mediluxe Gulf.",
    "",
    "Read the full article via the link in bio • @mediluxegulf",
    "",
    allTags,
  ]
    .join("\n")
    .slice(0, INSTAGRAM_MAX_CHARS);
}

async function waitForContainerReady(creationId, accessToken, maxAttempts = 6) {
  for (let i = 0; i < maxAttempts; i++) {
    const resp = await axios.get(`${GRAPH_API_BASE}/${creationId}`, {
      params: { fields: "status_code,status", access_token: accessToken },
      timeout: 8000,
    });
    const code = resp.data && resp.data.status_code;
    if (code === "FINISHED") return true;
    if (code === "ERROR" || code === "EXPIRED") {
      throw new Error(`Instagram container processing failed (${code})`);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return true;
}

exports.hasValidInstagramToken = hasValidInstagramToken;
exports.formatInstagramCaption = formatInstagramCaption;

exports.publishPost = async (accessToken, igUserId, title, summary, options = {}) => {
  const mediaUrl = resolveAbsoluteImageUrl(options.imageUrl);
  if (!mediaUrl) {
    throw new Error("Instagram requires a public HTTPS cover image URL (heroImageUrl / imageUrl).");
  }

  const caption = formatInstagramCaption({
    title,
    excerpt: summary,
    caption: options.instagramCaption,
    tags: options.hashtags || [],
  });

  const createResp = await axios.post(
    `${GRAPH_API_BASE}/${encodeURIComponent(igUserId)}/media`,
    null,
    {
      params: {
        image_url: mediaUrl,
        caption,
        access_token: accessToken,
      },
      timeout: 15000,
    }
  );

  const creationId = createResp.data && createResp.data.id;
  if (!creationId) {
    throw new Error("Instagram did not return a creation_id.");
  }

  await waitForContainerReady(creationId, accessToken);

  const publishResp = await axios.post(
    `${GRAPH_API_BASE}/${encodeURIComponent(igUserId)}/media_publish`,
    null,
    {
      params: {
        creation_id: creationId,
        access_token: accessToken,
      },
      timeout: 15000,
    }
  );

  return {
    mediaId: (publishResp.data && publishResp.data.id) || creationId,
    imageUrl: mediaUrl,
    caption,
  };
};
