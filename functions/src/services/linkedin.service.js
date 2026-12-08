const axios = require("axios");

const BASE_URL = "https://www.atlashealth-services.com";
const DEFAULT_HASHTAGS = ["#PeptideTherapeutics", "#BHRT", "#LongevityMedicine", "#ClinicalSupply", "#AtlasHealth"];

function resolveAbsoluteImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${BASE_URL}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;
}

const CTA_LABELS_EN = [
  "Read the complete clinical brief on Atlas:",
  "Full comparison table & clinical references:",
  "Protocol notes & B2B summary:",
];

function pickCtaLabel(seed = "", lang = "en") {
  if (lang === "es") return "Artículo completo en Atlas:";
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return CTA_LABELS_EN[h % CTA_LABELS_EN.length];
}

function insertLinkBeforeHashtags(text, url, lang = "en") {
  const clean = String(text || "").trim();
  const label = pickCtaLabel(url, lang);
  if (!clean) return `${label} ${url}`;
  if (clean.includes(url)) return clean;

  const lines = clean.split("\n");
  const lastNonEmptyIdx = lines.reduce((acc, line, idx) => (line.trim() ? idx : acc), -1);
  if (lastNonEmptyIdx >= 0 && /^(#[A-Za-z0-9_]+\s*)+$/.test(lines[lastNonEmptyIdx].trim())) {
    const before = lines.slice(0, lastNonEmptyIdx).join("\n").trimEnd();
    const tagsLine = lines[lastNonEmptyIdx].trim();
    return `${before}\n\n${label} ${url}\n\n${tagsLine}`;
  }

  return `${clean}\n\n${label} ${url}`;
}

/**
 * Builds native LinkedIn commentary in founder voice with the link placed cleanly before hashtags.
 */
function buildCommentary({ title, summary, url, lang = "en", linkedinPost, hashtags }) {
  if (linkedinPost && String(linkedinPost).trim()) {
    return insertLinkBeforeHashtags(linkedinPost, url, lang);
  }
  const tags = (Array.isArray(hashtags) && hashtags.length ? hashtags : DEFAULT_HASHTAGS)
    .slice(0, 4)
    .map((t) => (String(t).startsWith("#") ? t : `#${String(t).replace(/[^a-zA-Z0-9]+/g, "")}`))
    .filter((t) => t.length > 1)
    .join(" ");

  const label = lang === "es" ? "Artículo completo:" : "Read the full clinical brief:";
  return `${title}\n\n${summary || ""}\n\n${label} ${url}\n\n${tags}`.trim();
}

async function uploadNativeImage(accessToken, urn, imageUrl) {
  const absoluteUrl = resolveAbsoluteImageUrl(imageUrl);
  if (!absoluteUrl) return null;

  try {
    const imgResp = await axios.get(absoluteUrl, {
      responseType: "arraybuffer",
      timeout: 15000,
    });
    const contentType = imgResp.headers["content-type"] || "image/png";
    const imageBuffer = Buffer.from(imgResp.data);
    if (!imageBuffer.length) return null;

    const registerResp = await axios.post(
      "https://api.linkedin.com/v2/assets?action=registerUpload",
      {
        registerUploadRequest: {
          recipes: ["urn:li:digitalmediaRecipe:feedshare-image"],
          owner: urn,
          serviceRelationships: [
            {
              relationshipType: "OWNER",
              identifier: "urn:li:userGeneratedContent",
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "X-Restli-Protocol-Version": "2.0.0",
          "Content-Type": "application/json",
        },
      }
    );

    const uploadUrl =
      registerResp.data?.value?.uploadMechanism?.["com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest"]?.uploadUrl;
    const asset = registerResp.data?.value?.asset;
    if (!uploadUrl || !asset) return null;

    await axios.put(uploadUrl, imageBuffer, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": contentType,
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 20000,
    });

    return asset;
  } catch (err) {
    console.warn("[linkedin.service] Native image upload failed, falling back to ARTICLE:", err.response?.data || err.message);
    return null;
  }
}

/**
 * Publishes a post to LinkedIn using native IMAGE upload when `opts.imageUrl` is provided,
 * falling back cleanly to an ARTICLE card if no image is available.
 */
async function publishPost(accessToken, urn, title, summary, url, opts = {}) {
  const commentary = buildCommentary({ title, summary, url, ...opts });
  const imageAsset = opts.imageUrl ? await uploadNativeImage(accessToken, urn, opts.imageUrl) : null;

  const shareContent = imageAsset
    ? {
        shareCommentary: { text: commentary },
        shareMediaCategory: "IMAGE",
        media: [
          {
            status: "READY",
            media: imageAsset,
            description: { text: summary || title },
            title: { text: title },
          },
        ],
      }
    : {
        shareCommentary: { text: commentary },
        shareMediaCategory: "ARTICLE",
        media: [
          {
            status: "READY",
            description: { text: summary || title },
            originalUrl: url,
            title: { text: title },
          },
        ],
      };

  const postBody = {
    author: urn,
    lifecycleState: "PUBLISHED",
    specificContent: {
      "com.linkedin.ugc.ShareContent": shareContent,
    },
    visibility: {
      "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC",
    },
  };

  try {
    const response = await axios.post("https://api.linkedin.com/v2/ugcPosts", postBody, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "X-Restli-Protocol-Version": "2.0.0",
        "Content-Type": "application/json",
      },
    });

    return {
      success: true,
      postId: response.data.id,
      mediaMode: imageAsset ? "IMAGE" : "ARTICLE",
      data: response.data,
    };
  } catch (error) {
    console.error("Error publishing to LinkedIn:", error.response?.data || error.message);
    throw new Error(error.response?.data?.message || error.message);
  }
}

module.exports = {
  publishPost,
  buildCommentary,
  uploadNativeImage,
};
