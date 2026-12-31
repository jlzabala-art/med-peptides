 
import { collection, getDocs, addDoc, doc, getDoc, query, limit, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';


export const faqRepository = {
  /**
   * Fetch all FAQ records from Firestore.
   * Each doc already embeds:
   *   - product_ids[]   — canonical product doc IDs
   *   - protocol_ids[]  — related protocol IDs
   *   - is_global       — true if not product-specific
   */
  async getAllFaqs({ maxLimit = 100 } = {}) {
    try {
      const snapshot = await getDocs(query(collection(db, 'peptide_faq'), limit(maxLimit)));
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error('Error fetching FAQs:', error);
      throw error;
    }
  },

  /**
   * Fetch FAQs for a specific product by its canonical ID.
   * Uses the product doc's embedded faq_ids[] array.
   */
  async getFaqsForProduct(productId) {
    try {
      const productRef = doc(db, 'products', productId);
      const productSnap = await getDoc(productRef);
      if (!productSnap.exists()) return [];

      const faqIds = productSnap.data().faq_ids || [];
      if (!faqIds.length) return [];

      // Fetch each FAQ by its ID directly (no mapping needed)
      const faqDocs = await Promise.all(
        faqIds.map(faqId => getDoc(doc(db, 'peptide_faq', faqId)))
      );

      return faqDocs
        .filter(d => d.exists())
        .map(d => ({ id: d.id, ...d.data() }));
    } catch (error) {
      console.error(`Error fetching FAQs for product ${productId}:`, error);
      throw error;
    }
  },

  /**
   * Bounded read bundle for the public FAQ Discovery screen.
   */
  async getFaqDiscoveryBundle({ maxLimit = 150 } = {}) {
    const [faqSnap, catSnap, engineSnap, compareSnap, configSnap] = await Promise.all([
      getDocs(query(collection(db, 'peptide_faq'), limit(maxLimit))),
      getDocs(query(collection(db, 'faq_categories'), limit(50))),
      getDocs(query(collection(db, 'peptide_related_engine'), limit(100))),
      getDocs(query(collection(db, 'peptide_compare_blocks'), limit(100))),
      getDocs(query(collection(db, 'faq_landing_config'), limit(5))),
    ]);
    return {
      faqs: faqSnap.docs.map((d) => ({ ...d.data(), faqId: d.id })),
      categories: catSnap.docs.map((d) => d.data()).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
      relatedEngine: engineSnap.docs.map((d) => d.data()),
      compareBlocks: compareSnap?.docs.map((d) => d.data()) || [],
      landingConfig: configSnap.docs[0]?.data() || null,
    };
  },

  async logSearchInquiry({ query: q, userId = 'guest', userEmail = 'guest', source = 'research_academy' }) {
    if (!q || !String(q).trim()) return;
    await addDoc(collection(db, 'search_inquiry_logs'), {
      query: String(q).trim(),
      timestamp: serverTimestamp(),
      userId,
      userEmail,
      source,
    });
  }
};
