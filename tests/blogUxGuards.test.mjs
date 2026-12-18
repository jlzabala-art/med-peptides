import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

test('BlogPostPage renders heroImageUrl before ClinicalTakeawayBox and moves ArticleRelatedCatalog to unified footer', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/templates/BlogPostPage.jsx'), 'utf8');
  const heroIdx = src.indexOf('blog-post__featured-image-wrapper');
  const takeawayIdx = src.indexOf('<ClinicalTakeawayBox');
  assert.ok(heroIdx > -1 && takeawayIdx > -1, 'BlogPostPage must render hero image and ClinicalTakeawayBox');
  assert.ok(heroIdx < takeawayIdx, 'Featured hero image must appear before ClinicalTakeawayBox');
  assert.equal(src.includes('<ArticleRelatedCatalog'), false, 'ArticleRelatedCatalog must be unified into ArticleContextualFooter');
});

test('ArticleRelatedCatalog excludes raw APIs/bulk powders, reads bodyMdx, and InlineReferencedCompounds covers skin/blend peptides', () => {
  const catalogSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/ArticleRelatedCatalog.jsx'), 'utf8');
  assert.match(catalogSrc, /from '@\/utils\/strictFilterEngine'/);
  assert.match(catalogSrc, /export function isFinishedBlogCatalogProduct/);
  assert.match(catalogSrc, /raw_api/);
  assert.match(catalogSrc, /raw_material/);
  assert.match(catalogSrc, /startsWith\('api-'\)/);
  assert.match(catalogSrc, /bulk api/);
  assert.match(catalogSrc, /post\.bodyMdx/);

  const matchersSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/InlineReferencedCompounds.jsx'), 'utf8');
  for (const slug of ['/p/glow', '/p/ghk-cu', '/p/kpv', '/p/ll-37']) {
    assert.ok(matchersSrc.includes(slug), `COMPOUND_MATCHERS must include ${slug}`);
  }
});

test('ArticleContextualFooter unifies ArticleRelatedCatalog and Related Reading into Discovery Hub', () => {
  const footerSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/ArticleContextualFooter.jsx'), 'utf8');
  assert.match(footerSrc, /<ArticleRelatedCatalog[\s\S]*embedded/);
  assert.match(footerSrc, /className="arc-track"/);
  assert.match(footerSrc, /sendAlgoliaInsightsEvent/);
});

test('AtlasMdxRenderer avoids next-mdx-remote/rsc React version mismatches and sets slugified heading IDs', () => {
  const mdxSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/AtlasMdxRenderer.jsx'), 'utf8');
  assert.equal(/from\s+['"]next-mdx-remote/.test(mdxSrc), false, 'AtlasMdxRenderer must not import next-mdx-remote/rsc');
  assert.match(mdxSrc, /slugifyHeading/);
});

test('Editorial 16:9 image API route enforces admin auth and canonical blog-assets/atlas-v2 path', () => {
  const routeSrc = fs.readFileSync(
    path.join(ROOT, 'src/app/api/admin/social-media/generate-image/route.js'),
    'utf8'
  );
  assert.match(routeSrc, /auth:\s*['"]admin['"]/);
  assert.match(routeSrc, /generateEditorialHeroBuffer/);
  assert.match(routeSrc, /blog-assets\/atlas-v2\//);
});

test('AdminMarketingTab uses /api/admin/social-media/generate-image and never defaults heroImageUrl to /api/og-card', () => {
  const adminSrc = fs.readFileSync(path.join(ROOT, 'src/components/admin/AdminMarketingTab.jsx'), 'utf8');
  assert.match(adminSrc, /\/api\/admin\/social-media\/generate-image/);
  assert.equal(/\/api\/og-card\?/.test(adminSrc), false, 'AdminMarketingTab must not default heroImageUrl to /api/og-card');
});

test('ArticleRelatedCatalog deduplicates BPC aliases and uses uniform clinical icons without product <img> tags', () => {
  const catalogSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/ArticleRelatedCatalog.jsx'), 'utf8');
  assert.match(catalogSrc, /canonicalProductDedupeKey/);
  assert.match(catalogSrc, /bpc:\s*['"]bpc157['"]/);
  assert.match(catalogSrc, /bpc157:\s*['"]bpc157['"]/);
  assert.equal(/<img\b/.test(catalogSrc), false, 'ArticleRelatedCatalog must render uniform clinical icons, not <img> photos');
});

test('GlobalClientWrapper resets scroll to top on route change and Discovery Hub links do not disable scroll (Rule #80)', () => {
  const wrapperSrc = fs.readFileSync(path.join(ROOT, 'src/app/GlobalClientWrapper.jsx'), 'utf8');
  const catalogSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/ArticleRelatedCatalog.jsx'), 'utf8');
  const footerSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/ArticleContextualFooter.jsx'), 'utf8');
  assert.match(wrapperSrc, /window\.scrollTo\(0,\s*0\)/);
  assert.match(wrapperSrc, /\[pathname\]/);
  assert.equal(/scroll=\{false\}/.test(catalogSrc), false, 'ArticleRelatedCatalog must not disable scroll-to-top');
  assert.equal(/scroll=\{false\}/.test(footerSrc), false, 'ArticleContextualFooter must not disable scroll-to-top');
});

test('Canonical registry normalizes bare BPC to bpc-157 and /p/bpc permanently redirects to /p/bpc-157', async () => {
  const { deriveCanonicalIdentity } = await import('../src/utils/canonicalProductRegistry.js');
  const bareBpc = deriveCanonicalIdentity({ id: 'bpc', name: 'BPC' });
  const bpcCaps = deriveCanonicalIdentity({ name: 'BPC 200mcg Capsules' });
  const combo = deriveCanonicalIdentity({ name: 'BPC + TB-500' });
  assert.equal(bareBpc.canonicalKey, 'bpc-157');
  assert.equal(bareBpc.canonicalName, 'BPC-157');
  assert.equal(bpcCaps.canonicalKey, 'bpc-157');
  assert.equal(combo.canonicalKey, 'bpc-157-tb-500');

  const nextConfigSrc = fs.readFileSync(path.join(ROOT, 'next.config.mjs'), 'utf8');
  assert.match(nextConfigSrc, /source:\s*['"]\/p\/bpc['"]/);
  assert.match(nextConfigSrc, /destination:\s*['"]\/p\/bpc-157['"]/);
});

test('Discovery Hub uses large 60px clinical icons, omits TOPIC tags strip, and AtlasMdxRenderer renders GCP Further Reading cards', () => {
  const catalogSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/ArticleRelatedCatalog.jsx'), 'utf8');
  const footerSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/ArticleContextualFooter.jsx'), 'utf8');
  const mdxSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/AtlasMdxRenderer.jsx'), 'utf8');

  assert.match(catalogSrc, /size=\{28\}/);
  assert.match(catalogSrc, /width:\s*60px;\s*height:\s*60px;/);
  assert.equal(/visibleTags/.test(footerSrc), false, 'ArticleContextualFooter must not render the redundant TOPIC/tags strip');
  assert.match(mdxSrc, /further_reading/);
  assert.match(mdxSrc, /NEXT STEPS · CLINICAL RESOURCES/);
  assert.match(mdxSrc, /scroll=\{true\}/);
});

test('BlogPostPage safely parses Firestore updatedAt timestamps and standardizes author to Atlas Editorial Board', () => {
  const postPageSrc = fs.readFileSync(path.join(ROOT, 'src/templates/BlogPostPage.jsx'), 'utf8');
  const adminSrc = fs.readFileSync(path.join(ROOT, 'src/components/admin/AdminMarketingTab.jsx'), 'utf8');
  assert.match(postPageSrc, /function parseBlogDate\(/);
  assert.match(postPageSrc, /function normalizeBlogAuthor\(/);
  assert.equal(/new Date\(post\.updatedAt\)/.test(postPageSrc), false, 'BlogPostPage must use parseBlogDate instead of raw new Date(post.updatedAt)');
  assert.equal(/Atlas Clinical Editorial/.test(adminSrc), false, 'AdminMarketingTab must use Atlas Editorial Board');
});

test('Atlas skills for AI resilience, social metadata and supplier onboarding exist and are routed from AGENTS.md', () => {
  const agents = fs.readFileSync(path.join(ROOT, '.agents/AGENTS.md'), 'utf8');
  for (const name of ['atlas-ai-resilience', 'atlas-social-metadata', 'atlas-supplier-onboarding']) {
    const skillPath = path.join(ROOT, `.agents/skills/${name}/SKILL.md`);
    assert.ok(fs.existsSync(skillPath), `${name} SKILL.md must exist`);
    assert.match(fs.readFileSync(skillPath, 'utf8'), new RegExp(`name: ${name}`));
    assert.match(agents, new RegExp(name));
  }
});

test('Peptide monograph workspace exposes a main landmark', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/product/monograph/PeptideMonographWorkspace.jsx'), 'utf8');
  assert.match(src, /pds-monograph-workspace-root"\s+role="main"/);
});

test('PeptideStructureViewer redraws 2D SmilesDrawer on tab remount and layout/wrapper enforce scrollRestoration manual', () => {
  const viewerSrc = fs.readFileSync(path.join(ROOT, 'src/components/product/PeptideStructureViewer.jsx'), 'utf8');
  const layoutSrc = fs.readFileSync(path.join(ROOT, 'src/app/layout.jsx'), 'utf8');
  const wrapperSrc = fs.readFileSync(path.join(ROOT, 'src/app/GlobalClientWrapper.jsx'), 'utf8');

  assert.match(viewerSrc, /function TwoDSmilesCanvas\(/);
  assert.match(viewerSrc, /<TwoDSmilesCanvas\s+smiles=\{structure\.smiles\}/);
  assert.match(layoutSrc, /scrollRestoration\s*=\s*['"]manual['"]/);
  assert.match(wrapperSrc, /scrollRestoration\s*=\s*['"]manual['"]/);
});

test('findTopMatchingPosts ranks up to 3 relevant published posts and SidebarBlogLink renders GCP Related Posts list', async () => {
  const { findTopMatchingPosts } = await import('../src/config/blogCategories.js');
  const sample = [
    { slug: 'draft-glow', title: 'GLOW Draft', status: 'draft', tags: ['glow'], publishDate: '2026-12-18' },
    { slug: 'glow-post', title: 'Triple-Peptide Synergy GLOW BPC-157', status: 'published', tags: ['glow', 'bpc-157'], publishDate: '2026-12-15' },
    { slug: 'bpc-post', title: 'BPC-157 Recovery Science', status: 'published', tags: ['bpc-157'], publishDate: '2026-12-10' },
    { slug: 'tb500-post', title: 'TB-500 Tissue Repair', status: 'published', tags: ['tb-500'], publishDate: '2026-12-08' },
    { slug: 'unrelated-post', title: 'Lipid Panel Basics', status: 'published', tags: ['lipids'], publishDate: '2026-12-17' },
  ];
  const res = findTopMatchingPosts(sample, ['GLOW', 'bpc-157', 'tb-500'], { limit: 3, excludeSlug: 'tb500-post' });
  assert.equal(res.posts.length, 3);
  assert.equal(res.posts[0].slug, 'glow-post');
  assert.equal(res.posts[1].slug, 'bpc-post');
  assert.equal(res.posts.some((p) => p.slug === 'draft-glow' || p.slug === 'tb500-post'), false);

  const sidebarSrc = fs.readFileSync(path.join(ROOT, 'src/components/blog/SidebarBlogLink.jsx'), 'utf8');
  assert.match(sidebarSrc, /blogRepository/);
  assert.match(sidebarSrc, /findTopMatchingPosts/);
  assert.match(sidebarSrc, /aria-expanded=\{isOpen\}/);
  assert.match(sidebarSrc, /scroll=\{true\}/);
});
