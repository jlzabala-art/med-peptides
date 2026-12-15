const crypto = require("crypto");
const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");
const { ZOHO_OAUTH_URL, ZOHO_OAUTH_URL_GLOBAL, ZOHO_SECRETS } = require("../lib/zoho_config");

const zohoClientId = defineSecret(ZOHO_SECRETS.CLIENT_ID);
const zohoClientSecret = defineSecret(ZOHO_SECRETS.CLIENT_SECRET);
const zohoRefreshToken = defineSecret(ZOHO_SECRETS.REFRESH_TOKEN);

const BIGIN_BASE_URLS = [
  "https://www.zohoapis.me/bigin/v2",
  "https://www.zohoapis.com/bigin/v2",
  "https://www.zohoapis.me/bigin/v1",
  "https://www.zohoapis.com/bigin/v1",
];
const ANTI_LOOP_WINDOW_MS = 120 * 1000;

function computeUserCrmHash(userData = {}) {
  const address = userData.address && typeof userData.address === "object" ? userData.address : {};
  const snapshot = {
    email: String(userData.email || "").trim().toLowerCase(),
    firstName: String(userData.firstName || "").trim(),
    lastName: String(userData.lastName || "").trim(),
    name: String(userData.name || userData.displayName || "").trim(),
    phone: String(userData.phone || userData.mobile || "").trim(),
    role: String(userData.role || "").trim(),
    professionalRole: String(userData.professionalRole || "").trim(),
    specialty: String(userData.specialty || "").trim(),
    clinicName: String(userData.clinicName || userData.clinic || "").trim(),
    medicalLicense: String(userData.medicalLicense || userData.license || "").trim(),
    verificationStatus: String(userData.verificationStatus || "").trim(),
    street: String(address.street || "").trim(),
    city: String(address.city || "").trim(),
    postalCode: String(address.postalCode || "").trim(),
    country: String(address.country || userData.country || "").trim(),
  };
  return crypto.createHash("sha256").update(JSON.stringify(snapshot)).digest("hex").slice(0, 16);
}

function shouldSyncUserToBigin(beforeData, afterData, nowMs = Date.now()) {
  if (!afterData || !afterData.email) return { shouldSync: false, reason: "missing_email" };

  if (afterData.role !== "doctor" && afterData.role !== "clinic" && afterData.role !== "wholesaler") {
    return { shouldSync: false, reason: "non_medical_role" };
  }

  // Anti-loop guard: skip echo if this write originated from Bigin inbound webhook
  if (afterData.syncSource === "bigin_webhook" && afterData.lastBiginWebhookAt) {
    const webhookMs = Date.parse(afterData.lastBiginWebhookAt);
    if (Number.isFinite(webhookMs) && nowMs - webhookMs <= ANTI_LOOP_WINDOW_MS) {
      return { shouldSync: false, reason: "origin_bigin_webhook" };
    }
  }

  // Field-diff guard: skip if non-CRM fields changed (e.g., lastLoginAt, updatedAt, fcmToken)
  if (beforeData) {
    if (computeUserCrmHash(beforeData) === computeUserCrmHash(afterData)) {
      return { shouldSync: false, reason: "no_crm_field_changes" };
    }
  }

  return { shouldSync: true, reason: "crm_fields_changed" };
}

async function getAccessToken(clientId, clientSecret, refreshToken) {
  const urls = [ZOHO_OAUTH_URL, ZOHO_OAUTH_URL_GLOBAL];
  for (const url of urls) {
    try {
      const params = new URLSearchParams({
        grant_type: "refresh_token",
        client_id: clientId,
        client_secret: clientSecret.replace(/\n/g, ""),
        refresh_token: refreshToken.replace(/\n/g, ""),
      });
      
      const res = await fetch(`${url}?${params}`, { method: "POST", signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error(`OAuth failed: ${res.status}`);
      const data = await res.json();
      if (data.access_token) return data.access_token;
    } catch (err) {
      console.warn(`[Zoho OAuth] Failed for URL ${url}:`, err.message);
    }
  }
  throw new Error("Could not obtain Zoho access token");
}

async function biginUpsertContact(accessToken, contactData) {
  for (const base of BIGIN_BASE_URLS) {
    try {
      const url = `${base}/Contacts/upsert`;
      const payload = {
        data: [contactData],
        duplicate_check_fields: ["Email"]
      };

      const res = await fetch(url, {
        method: "POST",
        headers: { 
          "Authorization": `Zoho-oauthtoken ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      
      if (!res.ok) throw new Error(`Bigin API failed: ${res.status}`);
      const result = await res.json();
      return result;
    } catch (err) {
      console.warn(`[Bigin API] Upsert failed for ${base}:`, err.message);
    }
  }
  return null;
}

module.exports = onDocumentWritten(
  {
    document: "users/{userId}",
    secrets: [zohoClientId, zohoClientSecret, zohoRefreshToken],
    region: "europe-west1",
  },
  async (event) => {
    if (!event.data.after.exists) {
      // Document was deleted. No action needed for now.
      return;
    }

    const beforeData = event.data.before.exists ? event.data.before.data() : null;
    const userData = event.data.after.data();
    const guard = shouldSyncUserToBigin(beforeData, userData);
    if (!guard.shouldSync) {
      console.log(`[Bigin Sync] Skipping (${guard.reason}): ${userData?.email || event.params?.userId}`);
      return;
    }

    try {
      const accessToken = await getAccessToken(
        zohoClientId.value(),
        zohoClientSecret.value(),
        zohoRefreshToken.value()
      );

      const contactName = userData.firstName 
        ? `${userData.firstName} ${userData.lastName || ''}`.trim() 
        : userData.name || userData.displayName || userData.clinicName || 'Unknown';

      const tags = (userData.tags && Array.isArray(userData.tags)) ? [...userData.tags] : [];
      if (!tags.includes('Atlas Health')) {
        tags.push('Atlas Health');
      }

      const addressDetails = userData.address || {};

      // Enrich description with Medical Data
      let descriptionBlocks = [];
      if (userData.professionalRole) descriptionBlocks.push(`Role: ${userData.professionalRole}`);
      if (userData.specialty) descriptionBlocks.push(`Specialty: ${userData.specialty}`);
      if (userData.clinicName) descriptionBlocks.push(`Clinic: ${userData.clinicName}`);
      if (userData.medicalLicense) descriptionBlocks.push(`Medical License: ${userData.medicalLicense}`);
      if (userData.yearsOfExperience) descriptionBlocks.push(`Experience: ${userData.yearsOfExperience} years`);
      if (userData.verificationStatus) descriptionBlocks.push(`Verification: ${userData.verificationStatus}`);
      if (userData.language) descriptionBlocks.push(`Language: ${userData.language}`);

      const contactData = {
        Last_Name: userData.lastName || contactName || "Unknown",
        First_Name: userData.firstName || "",
        Email: userData.email,
        Phone: userData.phone || "",
        Description: descriptionBlocks.join('\n') || 'Profile created from Atlas Health Portal',
        Mailing_Street: addressDetails.street || "",
        Mailing_City: addressDetails.city || "",
        Mailing_Zip: addressDetails.postalCode || "",
        Mailing_Country: addressDetails.country || "",
        Tag: tags.map(t => ({ name: t }))
      };

      console.log(`[Bigin Sync] Upserting contact for: ${userData.email}`);
      const result = await biginUpsertContact(accessToken, contactData);
      
      if (result && result.data && result.data[0].status === "success") {
        console.log(`[Bigin Sync] Successfully synced contact: ${userData.email}`);
      } else {
        console.error(`[Bigin Sync] Failed to sync contact: ${userData.email}`, JSON.stringify(result));
      }
    } catch (err) {
      console.error("[Bigin Sync] Error syncing to Bigin:", err);
    }
  }
);
