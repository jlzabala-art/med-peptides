import {
  buildBiginEventKey,
  extractBiginWebhookRecord,
  isNotifiablePipelineStage,
  mapBiginStageToAtlasStatus,
  normalizeBiginPipelineRecord,
  parseBiginWebhookBody,
  verifyBiginWebhookSecret,
} from './biginWebhookHelpers.js';

const COMPLETED_STATUSES = new Set([
  'completed',
  'processed',
  'processed_doctor',
  'processed_pipeline',
]);

async function resolveWebhookSecret(adminDb, explicitSecret) {
  if (explicitSecret !== undefined) return explicitSecret;
  if (process.env.BIGIN_WEBHOOK_SECRET) return process.env.BIGIN_WEBHOOK_SECRET;
  if (!adminDb) return '';
  try {
    const snap = await adminDb.collection('zoho_token_cache').doc('credentials').get();
    if (snap.exists && snap.data()?.bigin_webhook_secret) {
      return snap.data().bigin_webhook_secret;
    }
  } catch {
    // Non-fatal fallback
  }
  return '';
}

async function handlePipelineWebhook(adminDb, rawRecord, webhookEventRef, now) {
  const deal = normalizeBiginPipelineRecord(rawRecord);
  if (!deal.dealId && !deal.dealName) {
    await webhookEventRef.set(
      {
        status: 'skipped_no_identity',
        reason: 'Missing dealId and dealName in pipeline webhook payload',
        processedAt: now,
      },
      { merge: true }
    );
    return {
      status: 200,
      body: {
        success: true,
        message: 'Pipeline webhook logged, but skipped: missing deal identity.',
        webhookId: webhookEventRef.id,
      },
    };
  }

  const atlasStatus = mapBiginStageToAtlasStatus(deal.stage);
  const dealDocId = deal.dealId || webhookEventRef.id;

  // 1. Upsert canonical CRM deal snapshot
  await adminDb.collection('crm_deals').doc(dealDocId).set(
    {
      ...deal,
      atlasStatus,
      syncSource: 'bigin_webhook',
      lastBiginWebhookAt: now,
      updatedAt: now,
    },
    { merge: true }
  );

  // 2. Sync matching institutional_inquiries
  let inquiriesUpdated = 0;
  if (deal.dealId) {
    const inqSnap = await adminDb
      .collection('institutional_inquiries')
      .where('zohoBiginDealId', '==', deal.dealId)
      .limit(10)
      .get();

    for (const doc of inqSnap.docs) {
      await doc.ref.set(
        {
          biginStage: deal.stage,
          biginSubPipeline: deal.subPipeline,
          biginDealName: deal.dealName,
          biginAmount: deal.amount,
          ...(atlasStatus ? { crmStatus: atlasStatus } : {}),
          zohoSyncedAt: now,
          updatedAt: now,
        },
        { merge: true }
      );
      inquiriesUpdated++;
    }
  }

  if (inquiriesUpdated === 0 && deal.contactId) {
    const byContactSnap = await adminDb
      .collection('institutional_inquiries')
      .where('zohoBiginContactId', '==', deal.contactId)
      .limit(5)
      .get();

    for (const doc of byContactSnap.docs) {
      await doc.ref.set(
        {
          zohoBiginDealId: deal.dealId || null,
          biginStage: deal.stage,
          biginSubPipeline: deal.subPipeline,
          biginDealName: deal.dealName,
          biginAmount: deal.amount,
          ...(atlasStatus ? { crmStatus: atlasStatus } : {}),
          zohoSyncedAt: now,
          updatedAt: now,
        },
        { merge: true }
      );
      inquiriesUpdated++;
    }
  }

  // 3. Sync matching quotations if linked
  let quotationsUpdated = 0;
  if (deal.dealId) {
    const quoteSnap = await adminDb
      .collection('quotations')
      .where('biginDealId', '==', deal.dealId)
      .limit(10)
      .get();

    for (const doc of quoteSnap.docs) {
      await doc.ref.set(
        {
          biginStage: deal.stage,
          biginSubPipeline: deal.subPipeline,
          biginSyncedAt: now,
          updatedAt: now,
        },
        { merge: true }
      );
      quotationsUpdated++;
    }
  }

  // 4. Notify admin on key commercial stage transitions
  if (isNotifiablePipelineStage(deal.stage)) {
    await adminDb.collection('notifications').add({
      targetRole: ['admin'],
      type: 'bigin_pipeline_stage',
      title: `Bigin Pipeline: ${deal.dealName || deal.dealId} → ${deal.stage}`,
      message: `Deal "${deal.dealName || deal.dealId}" (${deal.subPipeline || 'Pipeline'}) moved to stage "${deal.stage}"${deal.amount ? ` ($${deal.amount})` : ''}.`,
      link: '/admin/quotations',
      severity: atlasStatus === 'won' ? 'success' : atlasStatus === 'lost' ? 'warning' : 'info',
      isRead: false,
      createdAt: now,
    });
  }

  await webhookEventRef.set(
    {
      status: 'processed_pipeline',
      dealId: deal.dealId || null,
      stage: deal.stage || null,
      atlasStatus,
      inquiriesUpdated,
      quotationsUpdated,
      processedAt: now,
    },
    { merge: true }
  );

  return {
    status: 200,
    body: {
      success: true,
      module: 'Pipelines',
      message: 'Pipeline deal synchronized from Zoho Bigin webhook',
      webhookId: webhookEventRef.id,
      dealId: deal.dealId || null,
      stage: deal.stage || null,
      atlasStatus,
      inquiriesUpdated,
      quotationsUpdated,
    },
  };
}

async function handleContactWebhook(adminDb, rawContact, webhookEventRef, now, importBiginWholesalerAction) {
  const contactId = rawContact.id || rawContact.contact_id || rawContact.Contact_ID || rawContact.ID;
  const email = rawContact.Email || rawContact.email || rawContact.Email_Address;
  const firstName = rawContact.First_Name || rawContact.firstName || '';
  const lastName = rawContact.Last_Name || rawContact.lastName || '';
  const name = rawContact.Full_Name || rawContact.name || `${firstName} ${lastName}`.trim();
  const phone = rawContact.Mobile || rawContact.Phone || rawContact.phone || rawContact.mobile || '';

  let companyName;
  let accountId = '';
  if (typeof rawContact.Account_Name === 'object' && rawContact.Account_Name !== null) {
    companyName = rawContact.Account_Name.name || '';
    accountId = rawContact.Account_Name.id || '';
  } else if (typeof rawContact.Account_Name === 'string') {
    companyName = rawContact.Account_Name;
  } else {
    companyName = rawContact.companyName || rawContact.Company || '';
  }

  const description = rawContact.Description || rawContact.notes || '';

  if (!email || !contactId) {
    await webhookEventRef.set(
      {
        status: 'skipped_no_identity',
        reason: 'Missing contact ID or email in webhook payload',
        processedAt: now,
      },
      { merge: true }
    );
    return {
      status: 200,
      body: {
        success: true,
        message: 'Webhook logged, but skipped provisioning: missing email or contact ID.',
        webhookId: webhookEventRef.id,
      },
    };
  }

  let currency = 'AED';
  const rawCountry = (rawContact.Mailing_Country || rawContact.country || '').toLowerCase();
  if (rawCountry.includes('spain') || rawCountry.includes('españa') || rawCountry.includes('eu')) {
    currency = 'EUR';
  } else if (rawContact.Currency === 'USD' || rawContact.currency === 'USD') {
    currency = 'USD';
  }

  const customMarkup = Number(rawContact.Markup || rawContact.Commercial_Markup || 20) || 20;

  const titleLower = String(rawContact.Title || '').toLowerCase();
  const specLower = String(rawContact.Speciality || '').toLowerCase();
  const descLower = String(description).toLowerCase();
  const isDoctorContact =
    titleLower.includes('dr') ||
    titleLower.includes('doctor') ||
    titleLower.includes('surgeon') ||
    titleLower.includes('physician') ||
    titleLower.includes('md') ||
    specLower.length > 0 ||
    descLower.includes('dha license') ||
    descLower.includes('surgeon');

  if (isDoctorContact) {
    let userDocRef = null;
    let existingData = {};
    const userByBigin = await adminDb
      .collection('users')
      .where('zohoContactId', '==', String(contactId))
      .limit(1)
      .get();
    if (!userByBigin.empty) {
      userDocRef = userByBigin.docs[0].ref;
      existingData = userByBigin.docs[0].data() || {};
    } else {
      const userByEmail = await adminDb.collection('users').where('email', '==', email).limit(1).get();
      if (!userByEmail.empty) {
        userDocRef = userByEmail.docs[0].ref;
        existingData = userByEmail.docs[0].data() || {};
      }
    }

    const street = rawContact.Mailing_Street || '';
    const city = rawContact.Mailing_City || '';
    const country = rawContact.Mailing_Country || '';
    const fullAddress = [street, city, country].filter(Boolean).join(', ');

    let licenseNumber = existingData.license || '';
    const licMatch = description.match(/DHA\s*(?:License|Licence)?[:\s-]*([A-Z0-9-]+)/i);
    if (licMatch) licenseNumber = licMatch[1];

    const cleanDocName = name.startsWith('Dr.')
      ? name
      : rawContact.Title
        ? `${rawContact.Title} ${name}`
        : `Dr. ${name}`;

    const doctorData = {
      name: cleanDocName,
      displayName: cleanDocName,
      title: rawContact.Title || existingData.title || 'Dr.',
      specialty:
        rawContact.Speciality ||
        (titleLower.includes('surgeon') ? rawContact.Title : existingData.specialty || 'Specialist Physician'),
      clinic: companyName || existingData.clinic || '',
      clinicName: companyName || existingData.clinicName || '',
      address: fullAddress || existingData.address || '',
      city: city || existingData.city || 'Dubai',
      country: country || existingData.country || 'United Arab Emirates',
      phone: rawContact.Phone || phone || existingData.phone || '',
      clinicPhone: rawContact.Phone || phone || existingData.clinicPhone || '',
      mobile: rawContact.Mobile || phone || existingData.mobile || '',
      email,
      secondaryEmail: rawContact.Secondary_Email || existingData.secondaryEmail || '',
      description,
      zohoContactId: String(contactId),
      role: 'doctor',
      isDoctor: true,
      syncSource: 'bigin_webhook',
      lastBiginWebhookAt: now,
      updatedAt: now,
    };
    if (licenseNumber) {
      doctorData.license = licenseNumber;
      doctorData.licenseNumber = licenseNumber;
    }

    if (userDocRef) {
      await userDocRef.set(doctorData, { merge: true });
    } else {
      const newDoc = adminDb.collection('users').doc();
      await newDoc.set({ ...doctorData, createdAt: now });
    }

    try {
      const rxSnap = await adminDb
        .collection('prescriptions')
        .where('treatingDoctor.zohoContactId', '==', String(contactId))
        .get();

      for (const doc of rxSnap.docs) {
        await doc.ref.update({
          doctorName: doctorData.name,
          doctorSpecialty: doctorData.specialty,
          clinic: doctorData.clinic,
          clinicName: doctorData.clinicName,
          'treatingDoctor.name': doctorData.name,
          'treatingDoctor.clinic': doctorData.clinic,
          'treatingDoctor.clinicName': doctorData.clinicName,
          'treatingDoctor.specialty': doctorData.specialty,
          'treatingDoctor.address': doctorData.address,
          'treatingDoctor.phone': doctorData.phone,
          'treatingDoctor.mobile': doctorData.mobile,
          'treatingDoctor.email': doctorData.email,
          'treatingDoctor.license': doctorData.license || '',
          updatedAt: now,
        });
      }
    } catch (err) {
      console.warn('[/api/webhooks/zoho-bigin] Prescription cascade notice:', err);
    }

    await webhookEventRef.set(
      {
        status: 'processed_doctor',
        doctorName: doctorData.name,
        clinicName: doctorData.clinicName,
        processedAt: now,
      },
      { merge: true }
    );

    return {
      status: 200,
      body: {
        success: true,
        module: 'Contacts',
        message: 'Doctor profile and associated prescriptions synchronized from Zoho Bigin',
        webhookId: webhookEventRef.id,
        doctor: doctorData,
      },
    };
  }

  const syncResult = await importBiginWholesalerAction({
    contact: {
      id: String(contactId),
      name: name || companyName || 'Wholesaler Partner',
      firstName,
      lastName,
      email,
      phone,
      companyName: companyName || name,
      accountId: String(accountId),
      description,
    },
    customMarkup,
    currency,
    syncSource: 'bigin_webhook',
  });

  if (syncResult.success) {
    await webhookEventRef.set(
      {
        status: 'processed',
        wholesalerId: syncResult.wholesaler?.id,
        processedAt: now,
      },
      { merge: true }
    );

    return {
      status: 200,
      body: {
        success: true,
        module: 'Contacts',
        message: 'Wholesaler successfully synchronized from Zoho Bigin webhook',
        webhookId: webhookEventRef.id,
        wholesaler: syncResult.wholesaler,
      },
    };
  }

  await webhookEventRef.set(
    {
      status: 'failed',
      error: syncResult.error,
      processedAt: now,
    },
    { merge: true }
  );

  return {
    status: 422,
    body: {
      success: false,
      error: syncResult.error,
      webhookId: webhookEventRef.id,
    },
  };
}

/**
 * Orchestrates inbound Zoho Bigin webhook requests (Contacts, Pipelines/Deals, Watch notifications).
 */
export async function processBiginWebhook(request, deps = {}) {
  const now = new Date().toISOString();
  const { adminDb, importBiginWholesalerAction, biginRequest } = deps;

  if (!adminDb) {
    return { status: 500, body: { error: 'Firebase Admin not initialized' } };
  }

  let eventKey = null;
  let webhookEventRef = null;
  let parsedModule = 'Unknown';

  try {
    const { contentType, payload } = await parseBiginWebhookBody(request);
    const secret = await resolveWebhookSecret(adminDb, deps.secret);

    if (!verifyBiginWebhookSecret(request, secret, payload)) {
      return { status: 401, body: { error: 'Unauthorized webhook request' } };
    }

    let queryModule = '';
    try {
      queryModule = new URL(request.url).searchParams.get('module') || '';
    } catch {
      // Ignore synthetic URL parsing error
    }

    const { module, record: initialRecord, operation, watchIds } = extractBiginWebhookRecord(payload, queryModule);
    let record = initialRecord;
    parsedModule = module;

    // If Notification API (/actions/watch) sent IDs only, fetch record details via Bigin REST API
    if (
      watchIds.length > 0 &&
      biginRequest &&
      !record.Email &&
      !record.Deal_Name &&
      !record.Stage &&
      !record.Last_Name
    ) {
      try {
        const fetched = await biginRequest(`/${module}/${encodeURIComponent(watchIds[0])}`, {
          timeoutMs: 8000,
        });
        if (fetched.ok && Array.isArray(fetched.data?.data) && fetched.data.data[0]) {
          record = fetched.data.data[0];
        }
      } catch (watchErr) {
        console.warn('[/api/webhooks/zoho-bigin] Watch record fetch fallback:', watchErr.message);
      }
    }

    eventKey = buildBiginEventKey({ module, record, operation, watchIds, payload });
    webhookEventRef = adminDb.collection('webhook_events').doc(eventKey);

    // Idempotency check
    const existing = await webhookEventRef.get();
    if (existing.exists && COMPLETED_STATUSES.has(existing.data()?.status)) {
      return {
        status: 200,
        body: {
          status: 'skipped',
          message: 'Event already processed idempotently',
          webhookId: eventKey,
          module,
        },
      };
    }

    await webhookEventRef.set(
      {
        source: 'zoho-bigin',
        module,
        operation,
        eventKey,
        contentType,
        payload,
        status: 'processing',
        receivedAt: now,
      },
      { merge: true }
    );

    if (module === 'Pipelines') {
      return await handlePipelineWebhook(adminDb, record, webhookEventRef, now);
    }

    return await handleContactWebhook(adminDb, record, webhookEventRef, now, importBiginWholesalerAction);
  } catch (error) {
    console.error('[/api/webhooks/zoho-bigin] Error handling webhook:', error);

    if (webhookEventRef) {
      await webhookEventRef
        .set(
          {
            status: 'failed',
            error: error.message || 'Internal webhook error',
            processedAt: now,
          },
          { merge: true }
        )
        .catch(() => null);
    }

    await adminDb
      .collection('integrations_dlq')
      .add({
        source: 'zoho-bigin',
        module: parsedModule,
        eventKey,
        error: error.message || 'Internal webhook error',
        timestamp: now,
        status: 'pending_retry',
      })
      .catch(() => null);

    return {
      status: 500,
      body: {
        error: error.message || 'Internal webhook error',
        webhookId: eventKey,
      },
    };
  }
}
