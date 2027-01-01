import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ogs from 'open-graph-scraper';
import { buildAtlasSocialMetadata, resolveSafeSocialImageUrl } from '../src/lib/social/socialMetadataBuilder.js';
import { generateBlogPostJsonLd } from '../src/utils/seoStructuredData.js';
import { buildInstagramCopyPrompt, formatInstagramCaption } from '../src/lib/social/instagramCopy.js';
import { insertCommentPointerBeforeHashtags, insertLinkBeforeHashtags } from '../src/lib/social/linkedinPublisher.server.js';
import { convertBlogBlocksToMdx } from '../src/lib/blog/mdxClinicalUtils.js';

function metadataToHtml(meta) {
  const og = meta.openGraph || {};
  const imgs = Array.isArray(og.images) ? og.images : [];
  const img = imgs[0] || {};
  const escape = (v) => String(v || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return `<!doctype html>
<html lang="${og.locale === 'es_ES' ? 'es' : 'en'}">
  <head>
    <meta charset="utf-8" />
    <title>${escape(meta.title)}</title>
    <meta name="description" content="${escape(meta.description)}" />
    <meta property="og:title" content="${escape(og.title)}" />
    <meta property="og:description" content="${escape(og.description)}" />
    <meta property="og:url" content="${escape(og.url)}" />
    <meta property="og:site_name" content="${escape(og.siteName)}" />
    <meta property="og:locale" content="${escape(og.locale)}" />
    <meta property="og:type" content="${escape(og.type)}" />
    <meta property="og:image" content="${escape(img.url)}" />
    <meta property="og:image:type" content="${escape(img.type)}" />
    <meta property="og:image:width" content="${escape(img.width)}" />
    <meta property="og:image:height" content="${escape(img.height)}" />
    <meta name="twitter:card" content="${escape(meta.twitter?.card)}" />
    <meta name="twitter:title" content="${escape(meta.twitter?.title)}" />
    <meta name="twitter:description" content="${escape(meta.twitter?.description)}" />
  </head>
  <body></body>
</html>`;
}

test('buildAtlasSocialMetadata emits WhatsApp-ready EN/ES OpenGraph HTML parsed cleanly by open-graph-scraper', async () => {
  const esMeta = buildAtlasSocialMetadata({
    title: 'GLOW — Monografía Técnica Clínica',
    description: 'Especificaciones verificadas de reconstitución y lote para profesionales.',
    canonicalPath: '/p/glow',
    lang: 'es',
    imageUrl: '/images/products/teletest/hla.svg',
    imageTopic: 'peptides',
  });

  const parsedEs = await ogs({ html: metadataToHtml(esMeta) });
  assert.equal(parsedEs.error, false);
  assert.equal(parsedEs.result.ogTitle, 'GLOW — Monografía Técnica Clínica');
  assert.equal(parsedEs.result.ogLocale, 'es_ES');
  assert.equal(parsedEs.result.ogImage?.[0]?.type, 'image/png');
  assert.ok(parsedEs.result.ogImage?.[0]?.url.includes('/api/og?topic=peptides&lang=es'));

  const enMeta = buildAtlasSocialMetadata({
    title: 'GLOW — Clinical Technical Monograph',
    description: 'Verified clinical specifications and dosing parameters.',
    canonicalPath: '/p/glow',
    lang: 'en',
  });
  const parsedEn = await ogs({ html: metadataToHtml(enMeta) });
  assert.equal(parsedEn.result.ogLocale, 'en_US');
  assert.ok(parsedEn.result.ogImage?.[0]?.url.includes('/api/og?topic=peptides&lang=en'));

  assert.equal(
    resolveSafeSocialImageUrl({ imageUrl: '/images/og-peptides.png', lang: 'es', topic: 'peptides' }),
    'https://www.atlashealth-services.com/api/og?topic=peptides&lang=es'
  );
});

test('Schema.org JSON-LD & Blog SSR generateMetadata cover both blogPosts and blog_posts collections', () => {
  const jsonLd = generateBlogPostJsonLd(
    {
      slug: 'glow-clinical-guide',
      title: 'GLOW Clinical Protocol Guide',
      titleEs: 'Guía Clínica del Protocolo GLOW',
      excerptEs: 'Revisión clínica en español.',
    },
    'https://www.atlashealth-services.com',
    'es'
  );
  assert.equal(jsonLd['@context'], 'https://schema.org');
  assert.ok(jsonLd['@type'].includes('Article'));
  assert.equal(jsonLd.inLanguage, 'es-ES');
  assert.equal(jsonLd.headline, 'Guía Clínica del Protocolo GLOW');

  const blogSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/blog/[slug]/page.jsx'), 'utf8');
  assert.ok(blogSrc.includes('export async function generateMetadata'), 'Blog route must export SSR generateMetadata');
  assert.ok(blogSrc.includes('blogPosts') && blogSrc.includes('blog_posts'), 'Blog loader must resolve both blogPosts and blog_posts');
});

test('LinkedIn and Instagram integrations support EN/ES, configurable handles, and safe Bearer request bodies', () => {
  const esLinkText = insertLinkBeforeHashtags('Resumen clínico.\n\n#AtlasHealth', 'https://www.atlashealth-services.com/blog/test?lang=es', 'es');
  assert.ok(esLinkText.includes('https://www.atlashealth-services.com/blog/test?lang=es'));
  assert.equal(/Read the complete/i.test(esLinkText), false, 'Spanish LinkedIn CTA must not emit English prefix');

  const esCommentPointer = insertCommentPointerBeforeHashtags('Post clínico #AtlasHealth', 'es');
  assert.ok(esCommentPointer.includes('primer comentario'));

  const igPrompt = buildInstagramCopyPrompt({ titleEs: 'Guía GLOW' }, { handle: 'atlashealthservices', lang: 'es' });
  assert.ok(igPrompt.includes('in Spanish') && igPrompt.includes('@atlashealthservices'));
  assert.equal(igPrompt.includes('@mediluxegulf'), false, 'Custom IG handle must override default @mediluxegulf');

  const igCaption = formatInstagramCaption('', { titleEs: 'Guía GLOW' }, { lang: 'es', handle: 'atlashealthservices' });
  assert.ok(igCaption.includes('en el enlace de la bio • @atlashealthservices'));

  const igPubSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/social/instagramPublisher.server.js'), 'utf8');
  assert.ok(igPubSrc.includes('Authorization: `Bearer ${accessToken}`'), 'Instagram Graph API must send token via Authorization header');
  assert.equal(/params:\s*\{[^}]*access_token/i.test(igPubSrc), false, 'Instagram Graph API must not leak access_token in URL query params');

  const shareBarSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/shared/AtlasSocialShareBar.jsx'), 'utf8');
  assert.ok(shareBarSrc.includes("from 'next-share'"), 'AtlasSocialShareBar must delegate social triggers to next-share');

  const previewOgSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/admin/social-media/preview-og/route.js'), 'utf8');
  assert.ok(/auth:\s*'admin'/.test(previewOgSrc), 'Admin OG preview route must enforce auth: admin');
});

test('Social Admin Hub & Blog Footer wire preview-og, AtlasSocialShareBar, translations.es, and Tiptap MDX export', () => {
  const mdx = convertBlogBlocksToMdx([
    { type: 'heading', level: 2, content: 'Overview' },
    { type: 'paragraph', content: 'Clinical summary.' },
    { type: 'callout', text: 'Verify labs first.' },
    { type: 'list', ordered: false, items: ['CMP', 'CBC'] },
    { type: 'table', headers: ['Peptide', 'Dose'], rows: [['BPC-157', '10 mg']] },
  ]);
  assert.ok(mdx.includes('## Overview'));
  assert.ok(mdx.includes('> Verify labs first.'));
  assert.ok(mdx.includes('- CMP'));
  assert.ok(mdx.includes('| BPC-157 | 10 mg |'));

  const mktSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/admin/AdminMarketingTab.jsx'), 'utf8');
  assert.ok(mktSrc.includes('saveBlogPost('), 'Tiptap author drawer must persist via canonical blogRepository.saveBlogPost');
  const blogRepoSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/repositories/blogRepository.js'), 'utf8');
  assert.ok(blogRepoSrc.includes("const COLLECTION = 'blogPosts'"), 'blogRepository must target canonical blogPosts collection');
  assert.equal(mktSrc.includes("['blog_posts', slug]"), false, 'Tiptap author drawer must not orphan drafts in blog_posts');
  assert.ok(mktSrc.includes('convertBlogBlocksToMdx'), 'Tiptap author drawer must persist bodyMdx');

  const composerSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/admin/social/LinkedInComposer.jsx'), 'utf8');
  const shareOgSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/admin/social/ShareOgTab.jsx'), 'utf8');
  assert.ok(composerSrc.includes('/api/admin/social-media/preview-og'), 'LinkedInComposer must wire live preview-og scraper');
  assert.ok(composerSrc.includes('<ShareOgTab') && shareOgSrc.includes('<AtlasSocialShareBar') && shareOgSrc.includes('<AtlasSocialPreviewCard'));

  const footerSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/blog/ArticleContextualFooter.jsx'), 'utf8');
  assert.ok(footerSrc.includes('<AtlasSocialShareBar'), 'Public article dock must use AtlasSocialShareBar');
  assert.equal(footerSrc.includes('https://wa.me/'), false, 'Public article dock must not duplicate manual WhatsApp URLs');

  const layoutSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/blog/[slug]/layout.jsx'), 'utf8');
  assert.equal(layoutSrc.includes('generateMetadata'), false, 'layout.jsx must not duplicate page.jsx generateMetadata');

  const jsonLdEs = generateBlogPostJsonLd(
    {
      slug: 'bilingual-post',
      title: 'English Title',
      translations: { es: { title: 'Título en Español', excerpt: 'Resumen en español.' } },
    },
    'https://www.atlashealth-services.com',
    'es'
  );
  assert.equal(jsonLdEs.headline, 'Título en Español');
  assert.equal(jsonLdEs.description, 'Resumen en español.');
});

test('Facebook integration maps live fields, rejects expired tokens honestly, and uses 4:5 card priority', () => {
  const apiSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/admin/social-media/route.js'), 'utf8');
  for (const field of ['facebookShared', 'facebookPostId', 'facebookPageId', 'facebookScheduledAt', 'facebookPublishStatus']) {
    assert.ok(apiSrc.includes(field), `social-media API must map ${field}`);
  }
  assert.equal(/\.orderBy\(['"]createdAt['"]/.test(apiSrc), false, 'social-media API must not orderBy createdAt (silently drops docs missing createdAt)');

  const fbSettingsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/admin/social-media/facebook-settings/route.js'), 'utf8');
  assert.ok(fbSettingsSrc.includes('isPermanentPageToken'), 'facebook-settings API must recognize verified persisted Page Access Tokens');
  assert.ok(fbSettingsSrc.includes('Boolean(check?.valid)'), 'facebook-settings API must verify live token validity before reporting ready');

  const fbPubSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/social/facebookPublisher.server.js'), 'utf8');
  assert.ok(fbPubSrc.includes('post.instagramImageUrl'), 'Facebook publisher must prefer 4:5 Instagram card image');
  assert.ok(fbPubSrc.includes('pageAccessToken'), 'Facebook publisher must persist/reuse Page Access Token');

  const mktSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/admin/AdminMarketingTab.jsx'), 'utf8');
  assert.ok(mktSrc.includes('resolvePublishedChannelUrl'), 'AdminMarketingTab must link Published badges to live posts');
  assert.ok(mktSrc.includes('socialMediaRepository.getFacebookStatus'), 'AdminMarketingTab must load Facebook status via socialMediaRepository on mount');
});
