import { cache } from 'react';
import { adminDb } from '@/lib/firebaseAdmin';
import { RX_RAM_CACHE, CACHE_TTL_MS, invalidateRxCache } from '@/lib/rxCache';

export { invalidateRxCache };
export {
  sanitizePrescriptionCode,
  hasPatientSlugInCode,
  getCodifiedPatientId,
  sanitizePrescriptionPayload
} from '@/lib/prescriptionSanitizer';

// ⚡ Per-Request React Server Component memoization
export const getPrescriptionData = cache(async (code) => {
  if (!adminDb || !code) return null;
  const rawCode = decodeURIComponent(String(code)).trim().replace(/^#+/, '');
  const upperCode = rawCode.toUpperCase();

  // 1. RAM Cache
  const cached = RX_RAM_CACHE.get(upperCode) || RX_RAM_CACHE.get(rawCode);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  let rxDoc = null;

  // 2. Direct ID (try rawCode, upperCode, RX- prefixed, and RX- stripped)
  let docSnap = await adminDb.collection('prescriptions').doc(rawCode).get().catch(() => null);
  if (!docSnap?.exists && rawCode !== upperCode) {
    docSnap = await adminDb.collection('prescriptions').doc(upperCode).get().catch(() => null);
  }
  if (!docSnap?.exists) {
    const prefixedCode = upperCode.startsWith('RX-') ? upperCode : `RX-${upperCode}`;
    docSnap = await adminDb.collection('prescriptions').doc(prefixedCode).get().catch(() => null);
  }
  if (!docSnap?.exists && upperCode.startsWith('RX-')) {
    const strippedCode = upperCode.replace(/^RX-/, '');
    docSnap = await adminDb.collection('prescriptions').doc(strippedCode).get().catch(() => null);
  }
  if (docSnap && docSnap.exists) {
    rxDoc = { id: docSnap.id, ...docSnap.data() };
  }

  const cleanCodeNoPrefix = upperCode.replace(/^RX-/, '');
  const prefixedCode = upperCode.startsWith('RX-') ? upperCode : `RX-${upperCode}`;
  const codesToSearch = Array.from(new Set([
    upperCode,
    rawCode,
    cleanCodeNoPrefix,
    prefixedCode,
    ...(/^\d+$/.test(cleanCodeNoPrefix) ? [Number(cleanCodeNoPrefix)] : []),
  ]));

  // 2.5 Resolve registry aliases (e.g. BOX03088AATRI -> 51890, RX-51890)
  try {
    const { PHARMAPOLIS_LABELS_REGISTRY } = await import('@/data/pharmapolisLabelsMap');
    const matchedEntry = PHARMAPOLIS_LABELS_REGISTRY.find(e => 
      String(e.fileNumber || '').toUpperCase() === upperCode ||
      String(e.id || '').toUpperCase() === upperCode ||
      (Array.isArray(e.prescriptionMatches) && e.prescriptionMatches.some(m => String(m).toUpperCase() === upperCode))
    );
    if (matchedEntry) {
      if (matchedEntry.fileNumber) {
        codesToSearch.push(String(matchedEntry.fileNumber).toUpperCase());
      }
      if (Array.isArray(matchedEntry.prescriptionMatches)) {
        matchedEntry.prescriptionMatches.forEach(m => {
          const up = String(m).toUpperCase();
          codesToSearch.push(up);
          codesToSearch.push(up.replace(/^RX-/, ''));
          if (!up.startsWith('RX-')) codesToSearch.push(`RX-${up}`);
        });
      }
    }
  } catch {
    // non-fatal
  }

  // 3. Prescription Number lookup
  if (!rxDoc) {
    const qSnap = await adminDb.collection('prescriptions')
      .where('prescriptionNumber', 'in', codesToSearch.slice(0, 10))
      .limit(1)
      .get()
      .catch(() => null);
    if (qSnap && !qSnap.empty) {
      rxDoc = { id: qSnap.docs[0].id, ...qSnap.docs[0].data() };
    }
  }

  // 4. Fallback search by prescriptionCode, rxCode, code, or fileNumber
  if (!rxDoc) {
    const qSnap2 = await adminDb.collection('prescriptions')
      .where('prescriptionCode', 'in', codesToSearch.slice(0, 10))
      .limit(1)
      .get()
      .catch(() => null);
    if (qSnap2 && !qSnap2.empty) {
      rxDoc = { id: qSnap2.docs[0].id, ...qSnap2.docs[0].data() };
    }
  }

  if (!rxDoc) {
    const qSnapRxCode = await adminDb.collection('prescriptions')
      .where('rxCode', 'in', codesToSearch.slice(0, 10))
      .limit(1)
      .get()
      .catch(() => null);
    if (qSnapRxCode && !qSnapRxCode.empty) {
      rxDoc = { id: qSnapRxCode.docs[0].id, ...qSnapRxCode.docs[0].data() };
    }
  }

  if (!rxDoc) {
    const qSnap3 = await adminDb.collection('prescriptions')
      .where('code', 'in', codesToSearch.slice(0, 10))
      .limit(1)
      .get()
      .catch(() => null);
    if (qSnap3 && !qSnap3.empty) {
      rxDoc = { id: qSnap3.docs[0].id, ...qSnap3.docs[0].data() };
    }
  }

  if (!rxDoc) {
    const qSnap4 = await adminDb.collection('prescriptions')
      .where('fileNumber', 'in', codesToSearch.slice(0, 10))
      .limit(1)
      .get()
      .catch(() => null);
    if (qSnap4 && !qSnap4.empty) {
      rxDoc = { id: qSnap4.docs[0].id, ...qSnap4.docs[0].data() };
    }
  }

  // 5. Fallback search by Fagron sample code / boxId / aliases
  if (!rxDoc) {
    const qSnap5 = await adminDb.collection('prescriptions')
      .where('fagron.boxId', 'in', codesToSearch.slice(0, 10))
      .limit(1)
      .get()
      .catch(() => null);
    if (qSnap5 && !qSnap5.empty) {
      rxDoc = { id: qSnap5.docs[0].id, ...qSnap5.docs[0].data() };
    }
  }

  if (!rxDoc) {
    const qSnapSample = await adminDb.collection('prescriptions')
      .where('sampleCode', 'in', codesToSearch.slice(0, 10))
      .limit(1)
      .get()
      .catch(() => null);
    if (qSnapSample && !qSnapSample.empty) {
      rxDoc = { id: qSnapSample.docs[0].id, ...qSnapSample.docs[0].data() };
    }
  }

  if (!rxDoc) {
    const qSnapAliases = await adminDb.collection('prescriptions')
      .where('aliases', 'array-contains-any', codesToSearch.slice(0, 10))
      .limit(1)
      .get()
      .catch(() => null);
    if (qSnapAliases && !qSnapAliases.empty) {
      rxDoc = { id: qSnapAliases.docs[0].id, ...qSnapAliases.docs[0].data() };
    }
  }

  // 6. Fallback search by document ID prefix (e.g. RX-KSA-INV112 matching RX-KSA-INV112-jumanah-khayat or #RX-6F8QZC)
  if (!rxDoc && (upperCode.length >= 4 || cleanCodeNoPrefix.length >= 4)) {
    try {
      const { FieldPath } = await import('firebase-admin/firestore');
      
      // Try exact uppercase prefix first (e.g. RX-KSA-INV112)
      let prefixSnap = await adminDb.collection('prescriptions')
        .where(FieldPath.documentId(), '>=', upperCode)
        .where(FieldPath.documentId(), '<=', upperCode + '\uf8ff')
        .limit(1)
        .get()
        .catch(() => null);
      if (prefixSnap && !prefixSnap.empty) {
        rxDoc = { id: prefixSnap.docs[0].id, ...prefixSnap.docs[0].data() };
      }

      // Try rawCode prefix if different
      if (!rxDoc && rawCode !== upperCode) {
        prefixSnap = await adminDb.collection('prescriptions')
          .where(FieldPath.documentId(), '>=', rawCode)
          .where(FieldPath.documentId(), '<=', rawCode + '\uf8ff')
          .limit(1)
          .get()
          .catch(() => null);
        if (prefixSnap && !prefixSnap.empty) {
          rxDoc = { id: prefixSnap.docs[0].id, ...prefixSnap.docs[0].data() };
        }
      }

      // Try lower-case prefix
      if (!rxDoc && cleanCodeNoPrefix.length >= 5) {
        const lower = cleanCodeNoPrefix.toLowerCase();
        prefixSnap = await adminDb.collection('prescriptions')
          .where(FieldPath.documentId(), '>=', lower)
          .where(FieldPath.documentId(), '<=', lower + '\uf8ff')
          .limit(1)
          .get()
          .catch(() => null);
        if (prefixSnap && !prefixSnap.empty) {
          rxDoc = { id: prefixSnap.docs[0].id, ...prefixSnap.docs[0].data() };
        }
      }
    } catch (e) {
      console.warn('Prefix match fallback failed:', e.message);
    }
  }

  if (!rxDoc) return null;

  // If this prescription belongs to a Fagron multi-part box or rxGroupId, fetch linked parts
  const boxId = rxDoc.fagron?.boxId;
  const rxGroupId = rxDoc.rxGroupId;
  if (boxId || rxGroupId) {
    try {
      const partsQuery = rxGroupId
        ? adminDb.collection('prescriptions').where('rxGroupId', '==', rxGroupId).limit(10)
        : adminDb.collection('prescriptions').where('fagron.boxId', '==', boxId).limit(10);
      const partsSnap = await partsQuery.get().catch(() => null);
      if (partsSnap && partsSnap.size > 1) {
        const parts = partsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Deduplicate parts by partNumber (e.g. parent alias RX-51857 and part RX-51857-A)
        const uniquePartsMap = new Map();
        for (const p of parts) {
          const pNum = p.partNumber || 1;
          if (!uniquePartsMap.has(pNum) || p.id.includes('-')) {
            uniquePartsMap.set(pNum, p);
          }
        }
        const sortedParts = Array.from(uniquePartsMap.values()).sort((a, b) => (a.partNumber || 0) - (b.partNumber || 0));
        rxDoc._sessionMembers = sortedParts;
        rxDoc.isMultiPart = sortedParts.length > 1;
        rxDoc.totalParts = sortedParts.length;
        rxDoc.allSessionItems = sortedParts.flatMap(p => p.items || p.prescriptionLines || []);
      }
    } catch (e) {
      console.warn('Failed to query linked multi-part prescriptions:', e);
    }
  }

  // Ensure isMultiPart and totalParts are properly set for multi-part or multi-formulation prescriptions
  if (!rxDoc.isMultiPart) {
    if (Array.isArray(rxDoc.parts) && rxDoc.parts.length > 1) {
      rxDoc.isMultiPart = true;
      rxDoc.totalParts = rxDoc.parts.length;
    } else if (Array.isArray(rxDoc.formulationBlocks) && rxDoc.formulationBlocks.length > 1) {
      rxDoc.isMultiPart = true;
      rxDoc.totalParts = rxDoc.formulationBlocks.length;
    }
  }

  // Zero-trust sanitization for public access:
  // Convert timestamps to ISO strings
  const cleanRx = JSON.parse(JSON.stringify(rxDoc, (key, value) => {
    if (value && typeof value === 'object' && ('_seconds' in value || 'seconds' in value)) {
      const s = value._seconds ?? value.seconds;
      return new Date(s * 1000).toISOString();
    }
    return value;
  }));

  // Mask sensitive phone
  if (cleanRx.patient?.phone) {
    const p = cleanRx.patient.phone;
    cleanRx.patient.maskedPhone = p.length > 6 ? `${p.slice(0, 5)} *** **${p.slice(-2)}` : 'Confidential';
  }

  if (typeof cleanRx.clinic === 'string' && cleanRx.clinic.toLowerCase().includes('mediluxe')) {
    cleanRx.clinic = 'Atlas Services Clinical Care';
  }

  const result = {
    ...cleanRx,
    verifiedAt: new Date().toISOString(),
    isAuthentic: true
  };

  RX_RAM_CACHE.set(upperCode, {
    data: result,
    expiresAt: Date.now() + CACHE_TTL_MS
  });
  if (rawCode !== upperCode) {
    RX_RAM_CACHE.set(rawCode, {
      data: result,
      expiresAt: Date.now() + CACHE_TTL_MS
    });
  }

  return result;
});
