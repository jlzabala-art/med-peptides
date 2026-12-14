import crypto from 'node:crypto';

const DEFAULT_ANTI_LOOP_WINDOW_MS = 120 * 1000;

/**
 * Constant-time string comparison for webhook secrets.
 */
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies the incoming Bigin webhook request against the configured secret.
 * Supports Authorization: Bearer <secret>, x-bigin-secret, x-zoho-secret,
 * or ?secret= / ?token= query parameters, plus optional body token for /actions/watch.
 */
export function verifyBiginWebhookSecret(request, secret, payload = null) {
  if (!secret) return true;

  const authHeader = request?.headers?.get?.('authorization') || '';
  const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
  const biginHeader = (request?.headers?.get?.('x-bigin-secret') || '').trim();
  const zohoHeader = (request?.headers?.get?.('x-zoho-secret') || '').trim();

  let urlSecret = '';
  let urlToken = '';
  try {
    const urlObj = new URL(request?.url || 'http://localhost/');
    urlSecret = (urlObj.searchParams.get('secret') || '').trim();
    urlToken = (urlObj.searchParams.get('token') || '').trim();
  } catch {
    // Ignore malformed URLs in synthetic tests
  }

  const bodyToken = typeof payload?.token === 'string' ? payload.token.trim() : '';

  return [bearer, biginHeader, zohoHeader, urlSecret, urlToken, bodyToken].some((candidate) =>
    safeEqual(candidate, String(secret).trim())
  );
}

/**
 * Parses JSON or form-urlencoded Bigin webhook payloads.
 */
export async function parseBiginWebhookBody(request) {
  const contentType = request.headers.get('content-type') || '';
  let payload = {};

  if (contentType.includes('application/json')) {
    payload = await request.json().catch(() => ({}));
  } else if (contentType.includes('application/x-www-form-urlencoded')) {
    const formData = await request.formData();
    formData.forEach((value, key) => {
      if (typeof value === 'string' && (value.startsWith('{') || value.startsWith('['))) {
        try {
          payload[key] = JSON.parse(value);
          return;
        } catch {
          // Keep plain string if not valid JSON
        }
      }
      payload[key] = value;
    });
  } else {
    const text = await request.text().catch(() => '');
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = { raw: text };
      }
    }
  }

  return { contentType, payload: payload && typeof payload === 'object' ? payload : {} };
}

/**
 * Unwraps Bigin webhook payload into { module, record, operation, notificationMeta }.
 * Supports Workflow Webhooks (JSON/Form), API v1 (Deals) & v2 (Pipelines),
 * and Notification API (/actions/watch) events.
 */
export function extractBiginWebhookRecord(payload = {}, queryModule = '') {
  const modHint = String(
    queryModule ||
      payload.module ||
      payload.Module ||
      payload.se_module ||
      ''
  )
    .trim()
    .toLowerCase();

  let record = payload;
  let inferredModule = '';

  if (Array.isArray(payload.Pipelines) && payload.Pipelines.length > 0) {
    record = payload.Pipelines[0];
    inferredModule = 'Pipelines';
  } else if (Array.isArray(payload.Deals) && payload.Deals.length > 0) {
    record = payload.Deals[0];
    inferredModule = 'Pipelines';
  } else if (Array.isArray(payload.Contacts) && payload.Contacts.length > 0) {
    record = payload.Contacts[0];
    inferredModule = 'Contacts';
  } else if (Array.isArray(payload.data) && payload.data.length > 0) {
    record = payload.data[0];
  } else if (payload.pipeline && typeof payload.pipeline === 'object') {
    record = payload.pipeline;
    inferredModule = 'Pipelines';
  } else if (payload.deal && typeof payload.deal === 'object') {
    record = payload.deal;
    inferredModule = 'Pipelines';
  } else if (payload.contact && typeof payload.contact === 'object') {
    record = payload.contact;
    inferredModule = 'Contacts';
  }

  if (!record || typeof record !== 'object') {
    record = {};
  }

  // Notification API (/actions/watch) sends { channel_id, ids, resource_uri, operation }
  const watchIds = Array.isArray(payload.ids) ? payload.ids.map(String) : [];
  const resourceUri = String(payload.resource_uri || '');
  const operation = String(payload.operation || payload.event || '').trim().toLowerCase();

  if (!inferredModule) {
    if (
      modHint === 'pipelines' ||
      modHint === 'deals' ||
      resourceUri.includes('/Pipelines') ||
      resourceUri.includes('/Deals') ||
      record.Deal_Name ||
      record.Pipeline ||
      record.Sub_Pipeline ||
      (record.Stage && !record.Email && !record.First_Name && !record.Last_Name)
    ) {
      inferredModule = 'Pipelines';
    } else {
      inferredModule = 'Contacts';
    }
  }

  return {
    module: inferredModule,
    record,
    operation: operation || 'upsert',
    watchIds,
    channelId: payload.channel_id ? String(payload.channel_id) : null,
  };
}

/**
 * Computes a deterministic idempotency key for Bigin webhook events.
 */
export function buildBiginEventKey({ module, record, operation = 'upsert', watchIds = [], payload = {} }) {
  const explicitEventId = payload.event_id || payload.message_id || payload.notification_id;
  if (explicitEventId) {
    return `bigin_${String(explicitEventId).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  }

  const recordId =
    record?.id ||
    record?.contact_id ||
    record?.Contact_ID ||
    record?.deal_id ||
    record?.Deal_ID ||
    record?.ID ||
    watchIds[0] ||
    'unknown';

  const fingerprintSource = JSON.stringify({
    module,
    operation,
    recordId: String(recordId),
    modifiedTime: record?.Modified_Time || record?.modified_time || null,
    stage: record?.Stage || record?.stage || null,
    email: record?.Email || record?.email || null,
    title: record?.Title || null,
    phone: record?.Mobile || record?.Phone || null,
    description: record?.Description || null,
    watchIds,
  });

  const digest = crypto.createHash('sha256').update(fingerprintSource).digest('hex').slice(0, 16);
  return `bigin_${module.toLowerCase()}_${String(recordId).replace(/[^a-zA-Z0-9_-]/g, '')}_${digest}`;
}

/**
 * Normalizes a Bigin Pipeline / Deal record (supports both API v1 Deals & v2 Pipelines).
 */
export function normalizeBiginPipelineRecord(raw = {}) {
  const dealId = String(raw.id || raw.deal_id || raw.Deal_ID || raw.ID || '').trim();
  const dealName = String(raw.Deal_Name || raw.Pipeline_Name || raw.deal_name || raw.name || '').trim();
  const stage = String(raw.Stage || raw.stage || '').trim();
  const subPipeline = String(raw.Sub_Pipeline || raw.Pipeline || raw.sub_pipeline || '').trim();
  const amount = Number(raw.Amount ?? raw.amount ?? 0) || 0;
  const closingDate = raw.Closing_Date || raw.closing_date || null;
  const description = String(raw.Description || raw.description || '').trim();

  let contactId = '';
  let contactName = '';
  if (raw.Contact_Name && typeof raw.Contact_Name === 'object') {
    contactId = String(raw.Contact_Name.id || '').trim();
    contactName = String(raw.Contact_Name.name || '').trim();
  } else if (typeof raw.Contact_Name === 'string') {
    contactName = raw.Contact_Name.trim();
  }
  if (!contactId && raw.contact_id) contactId = String(raw.contact_id).trim();

  let accountId = '';
  let accountName = '';
  if (raw.Account_Name && typeof raw.Account_Name === 'object') {
    accountId = String(raw.Account_Name.id || '').trim();
    accountName = String(raw.Account_Name.name || '').trim();
  } else if (typeof raw.Account_Name === 'string') {
    accountName = raw.Account_Name.trim();
  }

  return {
    dealId,
    dealName,
    stage,
    subPipeline,
    amount,
    closingDate,
    description,
    contactId,
    contactName,
    contactEmail: String(raw.Email || raw.Contact_Email || raw.email || '').trim().toLowerCase(),
    accountId,
    accountName,
    modifiedTime: raw.Modified_Time || raw.modified_time || null,
  };
}

/**
 * Maps a Bigin Pipeline Stage to Atlas inquiry / deal status.
 */
export function mapBiginStageToAtlasStatus(stage = '') {
  const s = String(stage).trim().toLowerCase();
  if (!s) return null;
  if (s.includes('closed won') || s === 'won') return 'won';
  if (s.includes('closed lost') || s === 'lost') return 'lost';
  if (s.includes('quote') || s.includes('proposal') || s.includes('negotiation')) return 'quoted';
  if (s.includes('qualification') || s.includes('needs analysis') || s.includes('new')) return 'qualified';
  return 'in_progress';
}

const NOTIFIABLE_STAGES = ['closed won', 'closed lost', 'proposal', 'price quote', 'negotiation', 'quotation'];

export function isNotifiablePipelineStage(stage = '') {
  const s = String(stage).trim().toLowerCase();
  return NOTIFIABLE_STAGES.some((token) => s.includes(token));
}

/**
 * Computes a stable hash of the user fields synchronized to Bigin,
 * used to prevent Firestore <-> Bigin ping-pong loops.
 */
export function computeBiginUserSyncHash(userData = {}) {
  const address = userData.address && typeof userData.address === 'object' ? userData.address : {};
  const snapshot = {
    email: String(userData.email || '').trim().toLowerCase(),
    firstName: String(userData.firstName || '').trim(),
    lastName: String(userData.lastName || '').trim(),
    name: String(userData.name || userData.displayName || '').trim(),
    phone: String(userData.phone || userData.mobile || '').trim(),
    role: String(userData.role || '').trim(),
    professionalRole: String(userData.professionalRole || '').trim(),
    specialty: String(userData.specialty || '').trim(),
    clinicName: String(userData.clinicName || userData.clinic || '').trim(),
    medicalLicense: String(userData.medicalLicense || userData.license || '').trim(),
    verificationStatus: String(userData.verificationStatus || '').trim(),
    street: String(address.street || '').trim(),
    city: String(address.city || '').trim(),
    postalCode: String(address.postalCode || '').trim(),
    country: String(address.country || userData.country || '').trim(),
  };
  return crypto.createHash('sha256').update(JSON.stringify(snapshot)).digest('hex').slice(0, 16);
}

/**
 * Pure anti-loop predicate mirroring the Cloud Function trigger guard.
 */
export function shouldSyncUserToBigin(beforeData, afterData, nowMs = Date.now(), windowMs = DEFAULT_ANTI_LOOP_WINDOW_MS) {
  if (!afterData || !afterData.email) return { shouldSync: false, reason: 'missing_email' };

  const allowedRoles = ['doctor', 'clinic', 'wholesaler'];
  if (!allowedRoles.includes(afterData.role)) {
    return { shouldSync: false, reason: 'non_medical_role' };
  }

  if (afterData.syncSource === 'bigin_webhook' && afterData.lastBiginWebhookAt) {
    const webhookMs = Date.parse(afterData.lastBiginWebhookAt);
    if (Number.isFinite(webhookMs) && nowMs - webhookMs <= windowMs) {
      return { shouldSync: false, reason: 'origin_bigin_webhook' };
    }
  }

  if (beforeData) {
    const beforeHash = computeBiginUserSyncHash(beforeData);
    const afterHash = computeBiginUserSyncHash(afterData);
    if (beforeHash === afterHash) {
      return { shouldSync: false, reason: 'no_crm_field_changes' };
    }
  }

  return { shouldSync: true, reason: 'crm_fields_changed' };
}
