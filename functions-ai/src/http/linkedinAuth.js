const { onRequest } = require("firebase-functions/v2/https");
const { getFirestore } = require("firebase-admin/firestore");

const LINKEDIN_CLIENT_ID = process.env.LINKEDIN_CLIENT_ID;
const LINKEDIN_CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET;

// Allowlisted OAuth callback URLs (must also be registered in the LinkedIn Developer App → Auth → Redirect URLs).
const DEFAULT_REDIRECT_URI =
  process.env.LINKEDIN_REDIRECT_URI || "https://www.atlashealth-services.com/admin/social-media";
const ALLOWED_REDIRECT_URIS = new Set([
  DEFAULT_REDIRECT_URI,
  "https://www.atlashealth-services.com/admin/social-media",
  "https://www.atlashealth-services.com/admin/marketing",
  "http://localhost:3000/admin/social-media",
  "http://localhost:3000/admin/marketing",
]);

function resolveRedirectUri(candidate) {
  const clean = String(candidate || "").split("?")[0].split("#")[0];
  return ALLOWED_REDIRECT_URIS.has(clean) ? clean : DEFAULT_REDIRECT_URI;
}

exports.generateAuthUrl = onRequest({ cors: true }, (req, res) => {
  if (!LINKEDIN_CLIENT_ID) {
    return res.status(500).json({ error: "LinkedIn Client ID missing" });
  }

  const redirectUri = resolveRedirectUri(req.query?.redirectUri);
  const state = Math.random().toString(36).substring(7);

  const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${LINKEDIN_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}&scope=${encodeURIComponent("openid profile w_member_social")}`;

  return res.json({ url: authUrl, redirectUri });
});

exports.handleAuthCallback = onRequest({ cors: true }, async (req, res) => {
  const { code } = req.body || {};
  const redirectUri = resolveRedirectUri(req.body?.redirectUri);

  if (!code) {
    return res.status(400).json({ error: "Missing authorization code" });
  }

  try {
    const axios = require("axios");
    const tokenResponse = await axios.post("https://www.linkedin.com/oauth/v2/accessToken", null, {
      params: {
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: LINKEDIN_CLIENT_ID,
        client_secret: LINKEDIN_CLIENT_SECRET,
      },
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });

    const accessToken = tokenResponse.data.access_token;
    const expiresIn = tokenResponse.data.expires_in;
    const refreshToken = tokenResponse.data.refresh_token;
    const refreshTokenExpiresIn = tokenResponse.data.refresh_token_expires_in;

    // Identify who authorized (personal member profile → author URN for posting)
    const userResponse = await axios.get("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const { sub, name } = userResponse.data || {};

    const db = getFirestore();
    await db.collection("settings").doc("linkedin").set(
      {
        accessToken,
        expiresAt: new Date(Date.now() + expiresIn * 1000),
        refreshToken: refreshToken || null,
        refreshTokenExpiresAt: refreshTokenExpiresIn ? new Date(Date.now() + refreshTokenExpiresIn * 1000) : null,
        urn: `urn:li:person:${sub}`,
        memberName: name || null,
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return res.json({ success: true, message: "LinkedIn Connected Successfully", memberName: name || null });
  } catch (error) {
    console.error("LinkedIn OAuth Error:", error.response?.data || error.message);
    return res.status(500).json({ error: "Failed to exchange code for token" });
  }
});
