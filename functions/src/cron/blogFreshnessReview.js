const { onSchedule } = require('firebase-functions/v2/scheduler');
const { getFirestore } = require('firebase-admin/firestore');

/**
 * Monthly Content Freshness Review (`blogFreshnessReview`)
 * Checks published `blogPosts` older than 90 days, queries Europe PMC for recent
 * peer-reviewed publications matching the article topic, and refreshes
 * `researchUpdate` + `updatedAt` in Firestore.
 */
exports.blogFreshnessReview = onSchedule(
  {
    schedule: '0 8 1 * *',
    timeZone: 'UTC',
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 180,
  },
  async () => {
    const db = getFirestore();
    const cutoffMs = Date.now() - 90 * 86400000;
    const snap = await db.collection('blogPosts').limit(100).get();
    let reviewed = 0;

    for (const doc of snap.docs) {
      const d = doc.data() || {};
      const lastTs = Date.parse(d.updatedAt || d.publishDate || '') || 0;
      if (lastTs > cutoffMs) continue;

      const queryTerm = String(d.title || doc.id)
        .replace(/[^a-zA-Z0-9\s+-]/g, ' ')
        .split(/\s+/)
        .slice(0, 4)
        .join(' ');

      try {
        const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(queryTerm + ' AND PUB_YEAR:[2025 TO 2026]')}&format=json&pageSize=1&sort=CITED%20desc`;
        const res = await fetch(url);
        const json = res.ok ? await res.json() : null;
        const hit = json?.resultList?.result?.[0];

        if (hit?.title) {
          const pubUrl = hit.pmid
            ? `https://pubmed.ncbi.nlm.nih.gov/${hit.pmid}/`
            : `https://europepmc.org/search?query=${encodeURIComponent(queryTerm)}`;
          await doc.ref.update({
            author: d.author || 'Atlas',
            researchUpdate: {
              summary: `Recent ${hit.pubYear || '2026'} literature (${hit.journalTitle || 'peer-reviewed journal'}): "${String(hit.title).replace(/\.$/, '')}."`,
              sourceTitle: 'View Latest Research Source →',
              sourceUrl: pubUrl,
            },
            updatedAt: new Date().toISOString(),
          });
          reviewed += 1;
        }
      } catch (err) {
        console.warn(`[blogFreshnessReview] Skipped ${doc.id}:`, err?.message || err);
      }
    }

    console.log(`[blogFreshnessReview] Completed. Refreshed ${reviewed} articles.`);
  }
);
