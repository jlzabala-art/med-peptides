/**
 * firestoreLookupRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side Firestore repository backing useFirestoreData.js.
 */
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '@/firebase';

export async function listPeptideFaqs() {
  const snap = await getDocs(collection(db, 'peptide_faq'));
  return snap.docs.map((d) => ({ ...d.data(), faqId: d.id }));
}

export async function listProtocolsLimited(limitCount = 200) {
  const snap = await getDocs(query(collection(db, 'protocols'), limit(limitCount)));
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
}

export async function listActiveB2cSuppliersAndWholesellers() {
  const [supSnap, wholeSnap] = await Promise.all([
    getDocs(query(collection(db, 'suppliers'), where('statusB2C', '==', 'active'))),
    getDocs(query(collection(db, 'wholesellers'), where('statusB2C', '==', 'active'))),
  ]);
  const list = [];
  supSnap.forEach((d) => {
    const data = d.data();
    list.push(d.id, data.name, data.companyName, data.displayName, data.slug);
  });
  wholeSnap.forEach((d) => {
    const data = d.data();
    list.push(d.id, data.name, data.companyName, data.displayName, data.slug);
  });
  return [...new Set(list.filter(Boolean).map((s) => s.toLowerCase().trim()))];
}
