import { cache } from 'react';
import { adminDb } from '@/lib/firebaseAdmin';
import { RX_RAM_CACHE, CACHE_TTL_MS, invalidateRxCache } from '@/lib/rxCache';
import {
  getPrescriptionDocById,
  findPrescriptionByFieldIn,
  findPrescriptionByArrayContainsAny,
  findPrescriptionByIdPrefix,
  listPrescriptionsByFieldEquals,
} from '@/repositories/prescriptionServerRepository.server';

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
  let docSnap = await getPrescriptionDocById(rawCode);
  if (!docSnap?.exists && rawCode !== upperCode) {
    docSnap = await getPrescriptionDocById(upperCode);
  }
  if (!docSnap?.exists) {
    const prefixedCode = upperCode.startsWith('RX-') ? upperCode : `RX-${upperCode}`;
    docSnap = await getPrescriptionDocById(prefixedCode);
  }
  if (!docSnap?.exists && upperCode.startsWith('RX-')) {
    const strippedCode = upperCode.replace(/^RX-/, '');
    docSnap = await getPrescriptionDocById(strippedCode);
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
    const match = await findPrescriptionByFieldIn('prescriptionNumber', codesToSearch, 1);
    if (match) rxDoc = { id: match.id, ...match.data() };
  }

  // 4. Fallback search by prescriptionCode, rxCode, code, or fileNumber
  if (!rxDoc) {
    const match = await findPrescriptionByFieldIn('prescriptionCode', codesToSearch, 1);
    if (match) rxDoc = { id: match.id, ...match.data() };
  }

  if (!rxDoc) {
    const match = await findPrescriptionByFieldIn('rxCode', codesToSearch, 1);
    if (match) rxDoc = { id: match.id, ...match.data() };
  }

  if (!rxDoc) {
    const match = await findPrescriptionByFieldIn('code', codesToSearch, 1);
    if (match) rxDoc = { id: match.id, ...match.data() };
  }

  if (!rxDoc) {
    const match = await findPrescriptionByFieldIn('fileNumber', codesToSearch, 1);
    if (match) rxDoc = { id: match.id, ...match.data() };
  }

  // 5. Fallback search by Fagron sample code / boxId / aliases
  if (!rxDoc) {
    const match = await findPrescriptionByFieldIn('fagron.boxId', codesToSearch, 1);
    if (match) rxDoc = { id: match.id, ...match.data() };
  }

  if (!rxDoc) {
    const match = await findPrescriptionByFieldIn('sampleCode', codesToSearch, 1);
    if (match) rxDoc = { id: match.id, ...match.data() };
  }

  if (!rxDoc) {
    const match = await findPrescriptionByArrayContainsAny('aliases', codesToSearch, 1);
    if (match) rxDoc = { id: match.id, ...match.data() };
  }

  // 6. Fallback search by document ID prefix (e.g. RX-KSA-INV112 matching RX-KSA-INV112-jumanah-khayat or #RX-6F8QZC)
  if (!rxDoc && (upperCode.length >= 4 || cleanCodeNoPrefix.length >= 4)) {
    try {
      // Try exact uppercase prefix first (e.g. RX-KSA-INV112)
      let prefixMatch = await findPrescriptionByIdPrefix(upperCode, 1);
      if (prefixMatch) {
        rxDoc = { id: prefixMatch.id, ...prefixMatch.data() };
      }

      // Try rawCode prefix if different
      if (!rxDoc && rawCode !== upperCode) {
        prefixMatch = await findPrescriptionByIdPrefix(rawCode, 1);
        if (prefixMatch) {
          rxDoc = { id: prefixMatch.id, ...prefixMatch.data() };
        }
      }

      // Try lower-case prefix
      if (!rxDoc && cleanCodeNoPrefix.length >= 5) {
        const lower = cleanCodeNoPrefix.toLowerCase();
        prefixMatch = await findPrescriptionByIdPrefix(lower, 1);
        if (prefixMatch) {
          rxDoc = { id: prefixMatch.id, ...prefixMatch.data() };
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
      const partsSnap = rxGroupId
        ? await listPrescriptionsByFieldEquals('rxGroupId', rxGroupId, 10)
        : await listPrescriptionsByFieldEquals('fagron.boxId', boxId, 10);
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
