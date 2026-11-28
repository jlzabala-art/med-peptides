import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';

const ApplyCostBodySchema = z.object({
  productId: z.string().min(1).optional(),
  variantId: z.string().min(1).optional(),
  currency: z.enum(['EUR', 'USD', 'AED']).optional(),
});

/**
 * Pure helper computing catalog cost update payload from a supplier quotation.
 */
export function buildCatalogCostPatch(quotation = {}, { unitCost, currency = 'EUR', actor = 'admin' } = {}) {
  const numericCost = Number(unitCost);
  if (!Number.isFinite(numericCost) || numericCost <= 0) return null;

  const nowIso = new Date().toISOString();
  const patch = {
    costUpdatedAt: nowIso,
    lastQuotationId: quotation.id || '',
    lastQuotationNumber: quotation.quotationNumber || quotation.id || '',
    lastQuotationRevision: quotation.revision || null,
    costUpdateActor: actor,
  };

  if (currency === 'USD') {
    patch.costUsd = Number(numericCost.toFixed(2));
  } else {
    patch.costEur = Number(numericCost.toFixed(2));
    patch.unitCost = Number(numericCost.toFixed(2));
  }

  return patch;
}

export function createApplyToCatalogHandler(deps = {}) {
  return withApiHandler(
    async ({ db, body, params, user }) => {
      const quotationId = String(params?.id || '').trim();
      if (!quotationId) {
        return { status: 400, data: { ok: false, success: false, error: 'Missing quotation id' } };
      }

      const quoteRef = db.collection('supplier_quotations').doc(quotationId);
      const quoteSnap = await quoteRef.get();
      if (!quoteSnap.exists) {
        return { status: 404, data: { ok: false, success: false, error: 'Supplier quotation not found' } };
      }

      const quotation = { id: quoteSnap.id, ...quoteSnap.data() };
      const lineItems = Array.isArray(quotation.lineItems) ? quotation.lineItems : [];
      const firstLine = lineItems[0] || {};

      const targetProductId = body?.productId || quotation.productId || firstLine.productId;
      if (!targetProductId) {
        return {
          status: 400,
          data: { ok: false, success: false, error: 'Quotation has no linked catalog productId' },
        };
      }

      const targetVariantId = body?.variantId || quotation.variantId || firstLine.variantId || null;
      const currency = body?.currency || quotation.currency || 'EUR';
      const unitCost = Number(
        firstLine.unitPrice ?? quotation.unitPrice ?? quotation.pricing?.unitPrice ?? 0
      );

      const actorEmail = user?.email || 'admin';
      const costPatch = buildCatalogCostPatch(quotation, { unitCost, currency, actor: actorEmail });
      if (!costPatch) {
        return {
          status: 400,
          data: { ok: false, success: false, error: 'Invalid unit price on supplier quotation' },
        };
      }

      const productRef = db.collection('products').doc(targetProductId);
      const productSnap = await productRef.get();
      if (!productSnap.exists) {
        return {
          status: 404,
          data: { ok: false, success: false, error: `Product ${targetProductId} not found` },
        };
      }

      const productData = productSnap.data() || {};
      const existingVariants = Array.isArray(productData.variants) ? productData.variants : [];
      let updatedVariantsCount = 0;

      const nextVariants = existingVariants.map((v) => {
        const matchesVariant = targetVariantId
          ? v.id === targetVariantId || v.sku === targetVariantId
          : quotation.supplierId && v.supplierId === quotation.supplierId;

        if (!matchesVariant) return v;
        updatedVariantsCount++;
        return {
          ...v,
          ...costPatch,
          pricing: {
            ...(v.pricing || {}),
            ...(currency === 'USD'
              ? { costUsd: costPatch.costUsd }
              : { costEur: costPatch.costEur, costPriceEur: costPatch.costEur }),
          },
        };
      });

      const productUpdate = {
        ...costPatch,
        updatedAt: costPatch.costUpdatedAt,
      };
      if (updatedVariantsCount > 0) {
        productUpdate.variants = nextVariants;
      }

      await productRef.set(productUpdate, { merge: true });

      // Update variant subcollection doc if targetVariantId exists
      if (targetVariantId) {
        const subRef = productRef.collection('variants').doc(targetVariantId);
        const subSnap = await subRef.get();
        if (subSnap.exists) {
          await subRef.set(
            {
              ...costPatch,
              updatedAt: costPatch.costUpdatedAt,
            },
            { merge: true }
          );
          if (updatedVariantsCount === 0) updatedVariantsCount = 1;
        }
      }

      // Immutable audit entry
      await db.collection('audit_logs').add({
        action: 'supplier_quotation_apply_to_catalog',
        quotationId,
        quotationNumber: quotation.quotationNumber || quotationId,
        supplierId: quotation.supplierId || null,
        productId: targetProductId,
        variantId: targetVariantId,
        unitCost: costPatch.costEur ?? costPatch.costUsd,
        currency,
        actor: actorEmail,
        createdAt: costPatch.costUpdatedAt,
      });

      return {
        status: 200,
        data: {
          ok: true,
          success: true,
          quotationId,
          productId: targetProductId,
          variantId: targetVariantId,
          updatedCount: updatedVariantsCount,
          appliedUnitCost: costPatch.costEur ?? costPatch.costUsd,
          currency,
        },
      };
    },
    {
      auth: 'admin',
      requireDb: true,
      bodySchema: ApplyCostBodySchema,
      allowEmptyBody: true,
      deps,
    }
  );
}

export const POST = createApplyToCatalogHandler();
