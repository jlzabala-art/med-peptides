const { onSchedule } = require("firebase-functions/v2/scheduler");
const { getFirestore } = require("firebase-admin/firestore");
const axios = require("axios");

const GRAPH_API_BASE = "https://graph.facebook.com/v21.0";

// Monthly Meta/Instagram long-lived token refresh (refreshes within 14 days of expiry)
exports.instagramTokenRefresh = onSchedule(
  { schedule: "0 1 1 * *", timeZone: "Europe/Madrid", memory: "256MiB", timeoutSeconds: 60 },
  async () => {
    const db = getFirestore();
    try {
      const snap = await db.collection("settings").doc("instagram").get();
      if (!snap.exists) {
        console.log("[instagramTokenRefresh] No settings/instagram doc yet.");
        return;
      }

      const data = snap.data() || {};
      const { accessToken, expiresAt } = data;
      const appId = process.env.META_APP_ID || data.appId;
      const appSecret = process.env.META_APP_SECRET || data.appSecret;

      if (!accessToken) {
        console.log("[instagramTokenRefresh] No Instagram accessToken stored.");
        return;
      }
      if (!appId || !appSecret) {
        console.warn("[instagramTokenRefresh] META_APP_ID / META_APP_SECRET not configured; skipping Meta token exchange.");
        return;
      }

      if (expiresAt) {
        const expMs = typeof expiresAt.toDate === "function" ? expiresAt.toDate().getTime() : new Date(expiresAt).getTime();
        const daysLeft = (expMs - Date.now()) / (1000 * 60 * 60 * 24);
        if (!Number.isNaN(daysLeft) && daysLeft > 14) {
          console.log(`[instagramTokenRefresh] Token still valid (${daysLeft.toFixed(1)}d left); no refresh needed.`);
          return;
        }
      }

      const resp = await axios.get(`${GRAPH_API_BASE}/oauth/access_token`, {
        params: {
          grant_type: "fb_exchange_token",
          client_id: appId,
          client_secret: appSecret,
          fb_exchange_token: accessToken,
        },
        timeout: 10000,
      });

      const newAccessToken = resp.data && resp.data.access_token;
      const expiresIn = Number(resp.data && resp.data.expires_in) || 60 * 24 * 60 * 60;
      if (!newAccessToken) {
        throw new Error("Meta Graph API did not return a refreshed access_token.");
      }

      await snap.ref.set(
        {
          accessToken: newAccessToken,
          expiresAt: new Date(Date.now() + expiresIn * 1000),
          lastRefreshedAt: new Date(),
          refreshError: null,
        },
        { merge: true }
      );

      console.log("[instagramTokenRefresh] Refreshed Meta long-lived token successfully.");
    } catch (err) {
      console.error("[instagramTokenRefresh] Failed:", err?.response?.data || err?.message || err);
    }
  }
);
