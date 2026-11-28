import { FieldValue } from 'firebase-admin/firestore';
import { catalogAnalyticsSchema } from '@/schemas/apiSchemas';
import { apiSuccess, apiValidationError } from '@/lib/apiResponse';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const POST = withApiHandler(
  async ({ body, db }) => {
    const parseResult = catalogAnalyticsSchema.safeParse(body);

    if (!parseResult.success) {
      return apiValidationError(parseResult.error, 'Invalid catalog analytics payload');
    }

    const {
      catalogId,
      action,
      recipientName,
      destination,
      currency,
      cartUnits,
      cartTotal,
      itemNames,
    } = parseResult.data;

    const telemetryRef = db.collection('shared_catalog_telemetry').doc(catalogId);

    await telemetryRef.set(
      {
        catalogId,
        recipientName,
        lastAction: action,
        lastActiveAt: FieldValue.serverTimestamp(),
        latestDestination: destination,
        latestCurrency: currency,
        latestCartUnits: cartUnits,
        latestCartTotal: cartTotal,
        latestItems: itemNames,
        viewCount: FieldValue.increment(action === 'view' ? 1 : 0),
        orderInquiryCount: FieldValue.increment(action === 'open_whatsapp' ? 1 : 0),
        proFormaDownloadCount: FieldValue.increment(action === 'download_proforma' ? 1 : 0),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return apiSuccess({ recorded: true, catalogId, action });
  },
  { requireDb: true }
);
