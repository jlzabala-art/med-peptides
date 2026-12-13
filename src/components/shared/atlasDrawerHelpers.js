/**
 * Modular helpers extracted from PublicAtlasAIDrawer.jsx
 * Keeps welcome message generation and static topic presets decoupled from UI state.
 */

export function buildBlogWelcomeMessage(contextAnchor, lang = 'en') {
  if (!contextAnchor?.sectionTitle) return '';
  const isEs = lang === 'es';
  const blogLines = [`### 📖 ${contextAnchor.sectionTitle}`];
  if (contextAnchor.excerpt) {
    blogLines.push(contextAnchor.excerpt);
  }
  const takeawaysList = Array.isArray(contextAnchor.takeaways)
    ? contextAnchor.takeaways.filter(Boolean).slice(0, 3)
    : [];
  if (takeawaysList.length > 0) {
    blogLines.push(
      `**${isEs ? 'Ideas Clave del Artículo:' : 'Key Article Takeaways:'}**`,
      takeawaysList.map((t) => `• ${t}`).join('\n')
    );
  }
  blogLines.push(
    `*${
      isEs
        ? 'Haz cualquier pregunta sobre este artículo, sus biomarcadores o su aplicación práctica.'
        : 'Ask any question about this article, its biomarkers, or practical interpretation.'
    }*`
  );
  return blogLines.join('\n\n');
}

export const ATLAS_CATALOG_TOPICS = [
  { label: 'Metabolic Formulations', query: 'Which high-purity formulations are designed for metabolic and glycemic research?', keys: ['metabolic', 'glycemic', 'weight'] },
  { label: 'In-Stock Immediate Dispatch', query: 'Which research compounds are currently verified in stock for immediate dispatch?', keys: ['stock', 'dispatch', 'ship', 'available'] },
  { label: 'Verified Synthesis Standard', query: 'What is the dual-stage RP-HPLC synthesis standard and release testing criteria?', keys: ['standard', 'synthesis', 'purity', 'release', 'quality'] },
  { label: 'Research Volume Tiers', query: 'What multi-vial research volume tiers and bulk study discounts are supported?', keys: ['volume', 'tier', 'bulk', 'multi-vial'] },
  { label: 'Cellular Repair Peptides', query: 'What cellular repair and wound healing peptides are cataloged?', keys: ['repair', 'tissue', 'healing', 'bpc', 'tb-500'] },
  { label: 'Neuro & Longevity Monograph', query: 'What nootropic and cellular longevity peptides are available in the repository?', keys: ['neuro', 'longevity', 'semax', 'selank', 'epithalon'] },
];

export function resolvePublicAtlasLink(value) {
  if (!/^\/(?!\/)/.test(value) || /[\\\s\p{Cc}]/u.test(value)) return null;

  const url = new URL(value, 'https://atlas.invalid');
  const publicPath = /^\/(?:proto(?:\/.*)?|p(?:\/.*)?|pricing(?:\/.*)?|compounding|blog(?:\/.*)?|discover|contact|catalog|calculator|what-are-peptides)\/?$/;
  if (!publicPath.test(url.pathname) || /%(?:2f|5c)/i.test(url.pathname)) return null;

  return url.pathname + url.search + url.hash;
}
