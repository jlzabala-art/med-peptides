import { NextResponse } from 'next/server';
import { payableAnnotationRepo } from '@/repositories/payableAnnotationRepository.server';
import { authorize, isAdminEmail } from '@/lib/access/payablesAccessGuard';

export const dynamic = 'force-dynamic';

/**
 * POST /api/payables/[token]/bill-annotation
 * PATCH /api/payables/[token]/bill-annotation
 * 
 * Saves administrative annotations, free-text descriptions, and associated product catalog links
 * to a specific bill within the payables statement in Firestore.
 * 
 * Target Firestore Path: payables_statements/{wholesalerId}/bills/{billId}
 * 
 * Security: Requires verified admin credentials (session cookie, Bearer token, or authorized admin email).
 */
async function handleSaveAnnotation(request, { params }) {
  try {
    const resolvedParams = await params;
    const token = resolvedParams?.token;

    if (!token) {
      return NextResponse.json({ error: 'Missing token parameter' }, { status: 400 });
    }

    if (!payableAnnotationRepo.isReady()) {
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    const body = await request.json().catch(() => ({}));
    const billId = String(body.billId || '').trim();

    if (!billId) {
      return NextResponse.json({ error: 'Missing billId' }, { status: 400 });
    }

    // 1. Resolve share record & wholesaler ID
    let shareDoc = null;
    let wholesalerId = null;

    const tokenQuery = await payableAnnotationRepo.sharedStatements()
      .where('token', '==', token)
      .limit(1)
      .get();

    if (!tokenQuery.empty) {
      shareDoc = tokenQuery.docs[0].data();
      wholesalerId = shareDoc.wholesalerId || tokenQuery.docs[0].id;
    } else {
      const directDoc = await payableAnnotationRepo.sharedStatements().doc(token).get();
      if (directDoc.exists) {
        shareDoc = directDoc.data();
        wholesalerId = shareDoc.wholesalerId || directDoc.id;
      }
    }

    if (!shareDoc || !wholesalerId) {
      return NextResponse.json({ error: 'Payables statement not found' }, { status: 404 });
    }

    // 2. Authorize Admin
    const auth = await authorize(request, token, shareDoc);
    const callerEmail = String(body.email || auth.email || '').trim().toLowerCase();
    const hasAdminAccess = auth.isAdmin || isAdminEmail(callerEmail);

    if (!hasAdminAccess) {
      return NextResponse.json({
        error: 'Forbidden: Admin access required to update bill descriptions and product associations'
      }, { status: 403 });
    }

    // 3. Format and sanitize fields
    const nowIso = new Date().toISOString();
    const description = typeof body.description === 'string' ? body.description.trim() : '';

    const associatedProducts = Array.isArray(body.associatedProducts)
      ? body.associatedProducts.map(p => ({
          id: String(p.id || p.productId || '').trim(),
          name: String(p.name || p.productName || '').trim(),
          sku: String(p.sku || '').trim(),
          category: String(p.category || '').trim(),
          slug: String(p.slug || '').trim(),
          url: String(p.url || (p.slug ? `/p/${p.slug}` : (p.id ? `/p/${p.id}` : ''))).trim(),
          quantity: Math.max(1, Number(p.quantity) || 1),
          allocatedCostAed: Math.max(0, Number(p.allocatedCostAed) || 0)
        })).filter(p => p.id || p.name)
      : [];

    const associatedSuppliers = Array.isArray(body.associatedSuppliers)
      ? body.associatedSuppliers.map(s => ({
          id: String(s.id || s.supplierId || '').trim(),
          name: String(s.name || s.supplierName || '').trim(),
          vendorNumber: String(s.vendorNumber || s.code || '').trim(),
          country: String(s.country || '').trim()
        })).filter(s => s.id || s.name)
      : [];

    const billRef = payableAnnotationRepo.statements().doc(wholesalerId).collection('bills').doc(billId);

    const updatePayload = {
      adminDescription: description,
      adminDescriptionUpdatedAt: nowIso,
      adminDescriptionUpdatedBy: callerEmail || 'admin@atlashealth-services.com',
      associatedProducts,
      associatedSuppliers,
      updatedAt: nowIso
    };

    await billRef.set(updatePayload, { merge: true });

    return NextResponse.json({
      success: true,
      billId,
      ...updatePayload
    });
  } catch (error) {
    console.error('[/api/payables/[token]/bill-annotation] Error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request, context) {
  return handleSaveAnnotation(request, context);
}

export async function PATCH(request, context) {
  return handleSaveAnnotation(request, context);
}

export async function GET(request, { params }) {
  try {
    const resolvedParams = await params;
    const token = resolvedParams?.token;
    const { searchParams } = new URL(request.url);
    const billId = searchParams.get('billId');

    if (!token || !billId) {
      return NextResponse.json({ error: 'Missing token or billId' }, { status: 400 });
    }

    const tokenQuery = await payableAnnotationRepo.sharedStatements()
      .where('token', '==', token)
      .limit(1)
      .get();

    let shareDoc = null;
    let wholesalerId = null;
    if (!tokenQuery.empty) {
      shareDoc = tokenQuery.docs[0].data();
      wholesalerId = shareDoc.wholesalerId || tokenQuery.docs[0].id;
    } else {
      const directDoc = await payableAnnotationRepo.sharedStatements().doc(token).get();
      if (directDoc.exists) {
        shareDoc = directDoc.data();
        wholesalerId = shareDoc.wholesalerId || directDoc.id;
      }
    }

    if (!shareDoc || !wholesalerId) {
      return NextResponse.json({ error: 'Statement not found' }, { status: 404 });
    }

    const billSnap = await payableAnnotationRepo.statements().doc(wholesalerId).collection('bills').doc(billId).get();
    if (!billSnap.exists) {
      return NextResponse.json({ error: 'Bill not found' }, { status: 404 });
    }

    const d = billSnap.data();
    const auth = await authorize(request, token, shareDoc);

    // If unauthenticated / locked, return masked info confirming existence without leaking confidential data
    if (!auth.ok) {
      const hasProducts = Array.isArray(d.associatedProducts) && d.associatedProducts.length > 0;
      const hasSuppliers = Array.isArray(d.associatedSuppliers) && d.associatedSuppliers.length > 0;
      const hasNotes = Boolean(d.adminDescription && d.adminDescription.trim());

      const maskClinicalName = (str) => {
        if (!str) return '••••••••';
        const s = String(str).trim();
        return s.length <= 4 ? '••••••••' : `${s.slice(0, 4)}••••••••`;
      };

      const maskSku = (sku) => {
        if (!sku) return 'SKU-••••';
        const s = String(sku).trim();
        return s.length <= 4 ? `${s.slice(0, 2)}••••` : `${s.slice(0, 4)}••••`;
      };

      return NextResponse.json({
        billId,
        isMasked: true,
        hasAdminDescription: hasNotes,
        adminDescription: hasNotes
          ? '•••••••••••••••••••••••••••••••••••••••• (Confidential Clinical & Financial Reconciliation Notes — Sign In to View)'
          : '',
        adminDescriptionUpdatedAt: d.adminDescriptionUpdatedAt || null,
        hasAssociatedProducts: hasProducts,
        associatedProductsCount: hasProducts ? d.associatedProducts.length : 0,
        associatedProducts: hasProducts
          ? d.associatedProducts.map(p => ({
              id: 'PROD-••••',
              name: maskClinicalName(p.name || p.productName),
              sku: maskSku(p.sku),
              quantity: p.quantity || 1,
              isMasked: true
            }))
          : [],
        hasAssociatedSuppliers: hasSuppliers,
        associatedSuppliersCount: hasSuppliers ? d.associatedSuppliers.length : 0,
        associatedSuppliers: hasSuppliers
          ? d.associatedSuppliers.map(s => ({
              id: 'SUP-••••',
              name: maskClinicalName(s.name || s.supplierName),
              vendorNumber: s.vendorNumber ? 'VEN-••••' : null,
              isMasked: true
            }))
          : []
      });
    }

    return NextResponse.json({
      billId,
      isMasked: false,
      adminDescription: d.adminDescription || '',
      adminDescriptionUpdatedAt: d.adminDescriptionUpdatedAt || null,
      adminDescriptionUpdatedBy: d.adminDescriptionUpdatedBy || null,
      associatedProducts: d.associatedProducts || [],
      associatedSuppliers: d.associatedSuppliers || []
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

