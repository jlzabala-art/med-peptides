import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import {
  atlasPdfStyles,
  AtlasPdfCallout,
  AtlasPdfSection,
  AtlasPdfTable,
} from './AtlasPdfKit.jsx';

// Disable ugly mid-word hyphenation ("Car-rots", "yo-ghurt", "Al-monds") globally for V3
if (typeof Font?.registerHyphenationCallback === 'function') {
  Font.registerHyphenationCallback((word) => [word]);
}

function formatCleanMeal(str) {
  return String(str || '')
    .split(', ')
    .join(' · ');
}

const NAVY = '#003666';
const TEAL = '#0d9488';
const BLUE = '#1a73e8';
const SLATE = '#0f172a';
const MUTED = '#64748b';
const BORDER = '#dadce0';

const styles = StyleSheet.create({
  // ── Cover Page ─────────────────────────────────────────────────────────────
  coverPage: {
    padding: 0,
    fontFamily: 'Helvetica',
    color: SLATE,
    backgroundColor: '#ffffff',
  },
  coverTopStrip: {
    height: 6,
    backgroundColor: TEAL,
  },
  coverHero: {
    backgroundColor: NAVY,
    paddingTop: 34,
    paddingBottom: 30,
    paddingHorizontal: 38,
  },
  coverEyebrow: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#5eead4',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  coverTitle: {
    fontSize: 23,
    fontFamily: 'Helvetica-Bold',
    color: '#ffffff',
    lineHeight: 1.2,
    marginBottom: 8,
  },
  coverSubtitle: {
    fontSize: 10.5,
    color: '#cbd5e1',
    lineHeight: 1.45,
  },
  coverBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 14,
  },
  coverBadge: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 0.75,
    borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: '#ffffff',
  },
  coverBody: {
    paddingHorizontal: 38,
    paddingTop: 22,
    paddingBottom: 36,
  },
  metaCard: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 16,
  },
  metaCardHeader: {
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    paddingVertical: 6,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaCardTitle: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: NAVY,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  metaCell: {
    width: '33.33%',
    paddingVertical: 5,
    paddingRight: 8,
  },
  metaLabel: {
    fontSize: 6.8,
    fontFamily: 'Helvetica-Bold',
    color: MUTED,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 9.2,
    fontFamily: 'Helvetica-Bold',
    color: SLATE,
  },
  flagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  flagPill: {
    backgroundColor: '#eff6ff',
    borderWidth: 0.75,
    borderColor: '#bfdbfe',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontSize: 6.8,
    fontFamily: 'Helvetica-Bold',
    color: '#1d4ed8',
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  kpiCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 6,
    padding: 12,
  },
  kpiNum: {
    fontSize: 20,
    fontFamily: 'Helvetica-Bold',
    lineHeight: 1.1,
    marginBottom: 2,
  },
  kpiTag: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  kpiTitle: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: SLATE,
    marginBottom: 3,
  },
  kpiDesc: {
    fontSize: 7.2,
    color: '#334155',
    lineHeight: 1.35,
  },
  tocBox: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 6,
    padding: 12,
    backgroundColor: '#f8fafc',
    marginBottom: 16,
  },
  tocHeading: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: NAVY,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  tocRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3.5,
    borderBottomWidth: 0.5,
    borderBottomColor: '#e2e8f0',
  },
  tocNum: {
    fontSize: 7.8,
    fontFamily: 'Helvetica-Bold',
    color: TEAL,
    width: 24,
  },
  tocLabel: {
    flex: 1,
    fontSize: 8.2,
    color: SLATE,
  },
  tocTag: {
    fontSize: 7,
    color: MUTED,
  },
  coverFooter: {
    position: 'absolute',
    bottom: 20,
    left: 38,
    right: 38,
    borderTopWidth: 0.75,
    borderTopColor: '#e2e8f0',
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  coverFooterText: {
    fontSize: 7,
    color: MUTED,
  },

  // ── Content Pages ──────────────────────────────────────────────────────────
  pageHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingBottom: 6,
    marginBottom: 12,
  },
  pageEyebrow: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: TEAL,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  pageTitle: {
    fontSize: 13.5,
    fontFamily: 'Helvetica-Bold',
    color: NAVY,
  },
  pageLead: {
    fontSize: 8,
    color: '#475569',
    lineHeight: 1.4,
    marginBottom: 9,
  },
  qCard: {
    borderWidth: 0.75,
    borderColor: '#cbd5e1',
    borderLeftWidth: 3,
    borderLeftColor: TEAL,
    borderRadius: 4,
    padding: 8,
    marginBottom: 5.5,
    backgroundColor: '#ffffff',
  },
  qTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  qBadge: {
    fontSize: 6.5,
    fontFamily: 'Helvetica-Bold',
    color: TEAL,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  qTitle: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: NAVY,
    marginBottom: 2,
  },
  qBody: {
    fontSize: 7.4,
    color: '#334155',
    lineHeight: 1.35,
  },
  meanStrip: {
    flexDirection: 'row',
    gap: 5,
    marginBottom: 10,
  },
  meanTile: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 0.75,
    borderColor: '#e2e8f0',
    borderRadius: 4,
    paddingVertical: 6,
    paddingHorizontal: 5,
    alignItems: 'center',
  },
  meanLabel: {
    fontSize: 6,
    fontFamily: 'Helvetica-Bold',
    color: MUTED,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  meanVal: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: NAVY,
  },
  compareGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    marginBottom: 10,
  },
  compareBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 5,
    padding: 9,
  },
  compareTitle: {
    fontSize: 8.2,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 3,
  },
  compareStats: {
    fontSize: 7.8,
    fontFamily: 'Helvetica-Bold',
    color: NAVY,
    marginTop: 4,
  },
  // Custom trait matrix table with colored ASK / CONTEXT / REVIEW pills
  matrixWrap: {
    borderWidth: 0.75,
    borderColor: BORDER,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  matrixHead: {
    flexDirection: 'row',
    backgroundColor: NAVY,
    paddingVertical: 5,
    paddingHorizontal: 6,
  },
  matrixHeadCell: {
    fontSize: 6.8,
    fontFamily: 'Helvetica-Bold',
    color: '#ffffff',
  },
  matrixRow: {
    flexDirection: 'row',
    paddingVertical: 4.5,
    paddingHorizontal: 6,
    borderTopWidth: 0.5,
    borderTopColor: '#e2e8f0',
    alignItems: 'flex-start',
  },
  matrixRowAlt: {
    backgroundColor: '#f8fafc',
  },
  matrixCell: {
    fontSize: 6.9,
    color: '#1e293b',
    lineHeight: 1.32,
    paddingRight: 5,
  },
  matrixTraitTitle: {
    fontSize: 7.2,
    fontFamily: 'Helvetica-Bold',
    color: SLATE,
  },
  matrixSub: {
    fontSize: 6.2,
    color: MUTED,
    marginTop: 1,
  },
  pill: {
    borderRadius: 999,
    borderWidth: 0.75,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    fontSize: 6,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center',
    alignSelf: 'flex-start',
  },
  checklistGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  checkCard: {
    width: '48.5%',
    borderWidth: 0.75,
    borderColor: '#cbd5e1',
    borderRadius: 5,
    padding: 9,
    backgroundColor: '#f8fafc',
  },
  checkTitle: {
    fontSize: 7.8,
    fontFamily: 'Helvetica-Bold',
    color: NAVY,
    marginBottom: 3,
  },
  refGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  refItem: {
    width: '48.5%',
    flexDirection: 'row',
    gap: 4,
    paddingBottom: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f1f5f9',
  },
  refNum: {
    fontSize: 6.6,
    fontFamily: 'Helvetica-Bold',
    color: BLUE,
    width: 15,
  },
  refText: {
    flex: 1,
    fontSize: 6.5,
    color: '#334155',
    lineHeight: 1.3,
  },
  fdcBox: {
    marginTop: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 0.75,
    borderColor: '#e2e8f0',
    borderRadius: 4,
    padding: 8,
  },
  tinyNote: {
    fontSize: 6.5,
    color: MUTED,
    lineHeight: 1.32,
    marginTop: 3,
  },
});

function ContentPageChrome({ brandHeader, documentCode, footerLeft, children }) {
  return (
    <Page size="A4" style={atlasPdfStyles.page}>
      <View style={atlasPdfStyles.topBar} fixed>
        <Text style={atlasPdfStyles.topBarBrand}>{brandHeader}</Text>
        <Text style={atlasPdfStyles.topBarMeta}>{documentCode}</Text>
      </View>
      {children}
      <View style={atlasPdfStyles.footer} fixed>
        <Text style={atlasPdfStyles.footerText}>{footerLeft}</Text>
        <Text
          style={atlasPdfStyles.footerText}
          render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
        />
      </View>
    </Page>
  );
}

function PageHeading({ eyebrow, title }) {
  return (
    <View style={styles.pageHeaderRow}>
      <View>
        <Text style={styles.pageEyebrow}>{eyebrow}</Text>
        <Text style={styles.pageTitle}>{title}</Text>
      </View>
    </View>
  );
}

/**
 * Executive-grade declarative React-PDF document for
 * **Atlas / 24Genetics V3 — Dietary Compatibility Matrix**.
 * Supports both `audience="patient"` and `audience="nutritionist"`.
 */
export function AtlasDietaryMatrixV3Document({ matrix }) {
  const m = matrix || {};
  const meta = m.meta || {};
  const isNutritionist = m.audience === 'nutritionist';
  const counts = meta.actionCounts || { ASK: 0, CONTEXT: 0, REVIEW: 0 };
  const labels = m.actionLabels || {};
  const rows = Array.isArray(m.matrixRows) ? m.matrixRows : [];
  const questions = Array.isArray(m.optionalQuestions) ? m.optionalQuestions : [];
  const families = Array.isArray(m.foodFamilies) ? m.foodFamilies : [];
  const planA = Array.isArray(m.planAWeek) ? m.planAWeek : [];
  const planB = Array.isArray(m.planBWeek) ? m.planBWeek : [];
  const daily = Array.isArray(m.dailyEstimatesAB) ? m.dailyEstimatesAB : [];
  const means = m.weeklyMeans || {};
  const alerts = Array.isArray(m.reviewAlerts) ? m.reviewAlerts : [];
  const refs = Array.isArray(m.evidenceReferences) ? m.evidenceReferences : [];
  const fdc = Array.isArray(m.usdaFdcIds) ? m.usdaFdcIds : [];
  const adj = m.wednesdayAdjustment || null;
  const safety = meta.appliedSafetyFlags || {};
  const activePlanRows = meta.selectedPlan === 'B' ? planB : planA;
  const activeSafetyPills = [
    safety.lactoseFree ? 'Lactose-Free Applied' : null,
    safety.glutenFree ? 'Gluten-Free Applied' : null,
    safety.nutFree ? 'Nut-Free Applied' : null,
    !safety.lactoseFree && !safety.glutenFree && !safety.nutFree ? 'Standard Tolerance (No Auto-Bans)' : null,
  ].filter(Boolean);

  const brandHeader = 'ATLAS HEALTH SERVICES  ·  DIETARY & GENOMICS SUITE (v3.0)';
  const documentCode = `v3.0  ·  Sample ${meta.sampleId || 'N/A'}  ·  Plan ${meta.selectedPlan || 'A'}  ·  ${isNutritionist ? 'Nutritionist' : 'Patient'}`;
  const footerLeft = 'https://www.atlashealth-services.com  ·  Atlas Engine v3.0 (Dynamic USDA · 5-Point Scale)';

  const tocItems = isNutritionist
    ? [
        { num: '01', label: 'Seven-Day Plan A (Baseline) & Five Optional Questions', tag: 'Weekly Setup' },
        { num: '02', label: 'Seven-Day Plan B (Adapted) & Live USDA Nutrition Comparison', tag: 'Plan A vs. B' },
        { num: '03', label: `Operational Trait Matrix (${rows.length} Findings · ASK / CONTEXT / REVIEW)`, tag: '24Genetics' },
        { num: '04', label: '17 Food Families, Kitchen Safety & Pre-Approval Checklist', tag: 'Governance' },
        { num: '05', label: `Evidence References (${refs.length}) & USDA Sources (${fdc.length} FDC IDs)`, tag: 'Citations' },
      ]
    : [
        { num: '01', label: `Your Seven-Day Menu (Plan ${meta.selectedPlan || 'A'}) & Five Optional Questions`, tag: 'Menu' },
        { num: '02', label: 'What Guides Our Nutrition Conversation (ASK / CONTEXT / REVIEW)', tag: 'Insights' },
        { num: '03', label: '17 Food Families & Everyday Safety Checks', tag: 'Food Guide' },
      ];

  const edition = isNutritionist
    ? 'NUTRITIONIST EDITION  ·  V3 DIETARY COMPATIBILITY MATRIX'
    : 'PATIENT GUIDE  ·  V3 WEEKLY MEAL PLANNING INDEX';

  return (
    <Document
      title={`Atlas Dietary Compatibility Matrix V3 · ${meta.sampleId || 'Sample'}`}
      author="Atlas Health Services"
    >
      {/* ── PAGE 1: EXECUTIVE COVER ─────────────────────────────────────────── */}
      <Page size="A4" style={styles.coverPage}>
        <View style={styles.coverTopStrip} />
        <View style={styles.coverHero}>
          <Text style={styles.coverEyebrow}>{edition}</Text>
          <Text style={styles.coverTitle}>
            {isNutritionist ? 'Weekly Meal Planning Index' : 'One Genetic Report,\nTwo Ways to Plan a Week'}
          </Text>
          <Text style={styles.coverSubtitle}>
            Dynamic nutrigenomic planning engine uniting written 24Genetics findings, operational nutrition review labels, optional routine preferences, and live USDA SR Legacy calculations.
          </Text>
          <View style={styles.coverBadgeRow}>
            <Text style={styles.coverBadge}>{`${counts.ASK} ASK`}</Text>
            <Text style={styles.coverBadge}>{`${counts.CONTEXT} CONTEXT`}</Text>
            <Text style={styles.coverBadge}>{`${counts.REVIEW} REVIEW`}</Text>
            <Text style={styles.coverBadge}>{`ACTIVE: PLAN ${meta.selectedPlan || 'A'}`}</Text>
            <Text style={styles.coverBadge}>LIVE USDA ENGINE</Text>
          </View>
        </View>

        <View style={styles.coverBody}>
          <View style={styles.metaCard}>
            <View style={styles.metaCardHeader}>
              <Text style={styles.metaCardTitle}>Specimen & Clinical Profile</Text>
              <Text style={styles.metaLabel}>V3 · ZERO HARDCODED TEMPLATES</Text>
            </View>
            <View style={styles.metaGrid}>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Patient</Text>
                <Text style={styles.metaValue}>{meta.patientName || 'Patient'}</Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Sample ID</Text>
                <Text style={styles.metaValue}>{meta.sampleId || '—'}</Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Coverage</Text>
                <Text style={styles.metaValue}>{`${meta.assessedCount || 0} Assessed · ${meta.unassessedCount || 0} N/A`}</Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Referring Clinician</Text>
                <Text style={styles.metaValue}>{meta.doctorName || 'Assigned Care Team'}</Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Clinic / Partner</Text>
                <Text style={styles.metaValue}>{meta.clinicName || 'Atlas Health Services'}</Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Selected Menu</Text>
                <Text style={styles.metaValue}>{`Plan ${meta.selectedPlan || 'A'} (${meta.hasPreferences ? 'Adapted' : 'Baseline'})`}</Text>
              </View>
            </View>
            <View style={styles.flagRow}>
              {activeSafetyPills.map((p, i) => (
                <Text key={`fl-${i}`} style={styles.flagPill}>{p}</Text>
              ))}
            </View>
          </View>

          <View style={styles.kpiGrid}>
            {['ASK', 'CONTEXT', 'REVIEW'].map((k) => {
              const info = labels[k] || { title: k, description: '', color: '#334155', bg: '#f8fafc', border: '#cbd5e1' };
              return (
                <View key={k} style={[styles.kpiCard, { backgroundColor: info.bg, borderColor: info.border }]}>
                  <Text style={[styles.kpiNum, { color: info.color }]}>{counts[k] || 0}</Text>
                  <Text style={[styles.kpiTag, { color: info.color }]}>{k}</Text>
                  <Text style={styles.kpiTitle}>{info.title}</Text>
                  <Text style={styles.kpiDesc}>{info.description}</Text>
                </View>
              );
            })}
          </View>

          <View style={styles.tocBox}>
            <Text style={styles.tocHeading}>Dossier Roadmap</Text>
            {tocItems.map((it) => (
              <View key={it.num} style={styles.tocRow}>
                <Text style={styles.tocNum}>{it.num}</Text>
                <Text style={styles.tocLabel}>{it.label}</Text>
                <Text style={styles.tocTag}>{it.tag}</Text>
              </View>
            ))}
          </View>

          <AtlasPdfCallout
            title="How to Use This Index"
            items={[String(m.scopeNotice || '')].filter(Boolean)}
          />
        </View>

        <View style={styles.coverFooter}>
          <Text style={styles.coverFooterText}>Atlas Health Services  ·  Precision Nutrition & Clinical Governance</Text>
          <Text style={styles.coverFooterText}>Page 1</Text>
        </View>
      </Page>

      {/* ── PAGE 2: PLAN A (OWN CLEAN PAGE, GENEROUS GUTTERS) ──────────────── */}
      <ContentPageChrome brandHeader={brandHeader} documentCode={documentCode} footerLeft={footerLeft}>
        <PageHeading
          eyebrow="Section 01  ·  Weekly Meal Foundation"
          title={isNutritionist ? 'Seven-Day Plan A (Baseline · Edible Grams)' : `Your Seven-Day Menu (Plan ${meta.selectedPlan || 'A'})`}
        />
        <Text style={styles.pageLead}>
          Milk (250 g) and plain yoghurt (170 g) are already counted in every day. Weigh oats dry, grains/pulses/meat/fish cooked, and eggs without shells. Offer water throughout the day.
        </Text>
        <View style={styles.matrixWrap}>
          <View style={styles.matrixHead} fixed>
            <Text style={[styles.matrixHeadCell, { flex: 0.42 }]}>Day</Text>
            <Text style={[styles.matrixHeadCell, { flex: 1.4, paddingRight: 8 }]}>Breakfast</Text>
            <Text style={[styles.matrixHeadCell, { flex: 1.45, paddingRight: 8 }]}>Lunch</Text>
            <Text style={[styles.matrixHeadCell, { flex: 1.45, paddingRight: 8 }]}>Dinner</Text>
            <Text style={[styles.matrixHeadCell, { flex: 0.95 }]}>Fruit + Yoghurt</Text>
          </View>
          {(isNutritionist ? planA : activePlanRows).map((r, idx) => (
            <View
              key={r.day}
              style={[styles.matrixRow, { paddingVertical: 8 }, idx % 2 === 1 ? styles.matrixRowAlt : null]}
              wrap={false}
            >
              <Text style={[styles.matrixTraitTitle, { flex: 0.42, color: TEAL }]}>{r.day}</Text>
              <Text style={[styles.matrixCell, { flex: 1.4, paddingRight: 9 }]}>{formatCleanMeal(r.breakfast)}</Text>
              <Text style={[styles.matrixCell, { flex: 1.45, paddingRight: 9 }]}>{formatCleanMeal(r.lunch)}</Text>
              <Text style={[styles.matrixCell, { flex: 1.45, paddingRight: 9 }]}>{formatCleanMeal(r.dinner)}</Text>
              <Text style={[styles.matrixCell, { flex: 0.95 }]}>{formatCleanMeal(r.extra)}</Text>
            </View>
          ))}
        </View>
      </ContentPageChrome>

      {/* ── PAGE 3: FIVE OPTIONAL QUESTIONS (NEVER ORPHANED) ────────────────── */}
      <ContentPageChrome brandHeader={brandHeader} documentCode={documentCode} footerLeft={footerLeft}>
        <PageHeading
          eyebrow="Optional Personalisation  ·  Plan B"
          title="Five Questions That Personalise a Week"
        />
        <Text style={styles.pageLead}>
          With no answers, use Plan A after assessing the client. With partial answers, update only the relevant meals. Allergies, intolerances, or clinical restrictions always override preferences.
        </Text>
        {questions.map((q, idx) => (
          <View key={q.id} style={[styles.qCard, { padding: 11, marginBottom: 8 }]} wrap={false}>
            <View style={styles.qTop}>
              <Text style={[styles.qTitle, { fontSize: 9.2 }]}>{`${idx + 1}. ${q.decision} — ${q.prompt}`}</Text>
              <Text style={styles.qBadge}>Optional</Text>
            </View>
            <Text style={[styles.qBody, { fontSize: 8, marginTop: 2 }]}>{`Example answer: ${q.exampleAnswer}`}</Text>
            <Text style={[styles.qBody, { fontSize: 8, marginTop: 2 }]}>{`Effect on Plan B: ${q.planBEffect}`}</Text>
          </View>
        ))}
      </ContentPageChrome>

      {/* ── PAGE 4 (NUTRITIONIST): PLAN B + LIVE USDA COMPARISON ────────────── */}
      {isNutritionist ? (
        <ContentPageChrome brandHeader={brandHeader} documentCode={documentCode} footerLeft={footerLeft}>
          <PageHeading
            eyebrow="Section 02  ·  Preference-Adapted Comparison"
            title="Plan B (Adapted) & Live Daily Nutrition Estimates (USDA)"
          />
          <View style={styles.matrixWrap}>
            <View style={styles.matrixHead} fixed>
              <Text style={[styles.matrixHeadCell, { flex: 0.42 }]}>Day</Text>
              <Text style={[styles.matrixHeadCell, { flex: 1.4, paddingRight: 8 }]}>Breakfast</Text>
              <Text style={[styles.matrixHeadCell, { flex: 1.45, paddingRight: 8 }]}>Lunch</Text>
              <Text style={[styles.matrixHeadCell, { flex: 1.45, paddingRight: 8 }]}>Dinner</Text>
              <Text style={[styles.matrixHeadCell, { flex: 0.95 }]}>Fruit + Yoghurt</Text>
            </View>
            {planB.map((r, idx) => (
              <View
                key={`b-${r.day}`}
                style={[styles.matrixRow, { paddingVertical: 6.5 }, idx % 2 === 1 ? styles.matrixRowAlt : null]}
                wrap={false}
              >
                <Text style={[styles.matrixTraitTitle, { flex: 0.42, color: TEAL }]}>{r.day}</Text>
                <Text style={[styles.matrixCell, { flex: 1.4, paddingRight: 9 }]}>{formatCleanMeal(r.breakfast)}</Text>
                <Text style={[styles.matrixCell, { flex: 1.45, paddingRight: 9 }]}>{formatCleanMeal(r.lunch)}</Text>
                <Text style={[styles.matrixCell, { flex: 1.45, paddingRight: 9 }]}>{formatCleanMeal(r.dinner)}</Text>
                <Text style={[styles.matrixCell, { flex: 0.95 }]}>{formatCleanMeal(r.extra)}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.metaCardTitle, { marginTop: 4, marginBottom: 4 }]}>
            Weekly Daily Means (Plan A / Plan B · Computed Live)
          </Text>
          <View style={styles.meanStrip}>
            <View style={styles.meanTile}>
              <Text style={styles.meanLabel}>Energy kcal</Text>
              <Text style={styles.meanVal}>{`${means.kcalA || 0}/${means.kcalB || 0}`}</Text>
            </View>
            <View style={styles.meanTile}>
              <Text style={styles.meanLabel}>Protein g</Text>
              <Text style={styles.meanVal}>{`${means.proA || 0}/${means.proB || 0}`}</Text>
            </View>
            <View style={styles.meanTile}>
              <Text style={styles.meanLabel}>Carb g</Text>
              <Text style={styles.meanVal}>{`${means.carbA || 0}/${means.carbB || 0}`}</Text>
            </View>
            <View style={styles.meanTile}>
              <Text style={styles.meanLabel}>Fat g</Text>
              <Text style={styles.meanVal}>{`${means.fatA || 0}/${means.fatB || 0}`}</Text>
            </View>
            <View style={styles.meanTile}>
              <Text style={styles.meanLabel}>Fibre g</Text>
              <Text style={styles.meanVal}>{`${means.fibA || 0}/${means.fibB || 0}`}</Text>
            </View>
            <View style={styles.meanTile}>
              <Text style={styles.meanLabel}>Ca mg</Text>
              <Text style={styles.meanVal}>{`${means.caA || 0}/${means.caB || 0}`}</Text>
            </View>
            <View style={styles.meanTile}>
              <Text style={styles.meanLabel}>Na mg</Text>
              <Text style={styles.meanVal}>{`${means.naA || 0}/${means.naB || 0}`}</Text>
            </View>
          </View>

          <AtlasPdfTable
            columns={[
              { key: 'day', label: 'Day', flex: 0.45 },
              { key: 'kcal', label: 'kcal', flex: 0.9 },
              { key: 'pro', label: 'Protein g', flex: 0.78 },
              { key: 'carb', label: 'Carb g', flex: 0.78 },
              { key: 'fat', label: 'Fat g', flex: 0.72 },
              { key: 'fib', label: 'Fibre g', flex: 0.72 },
              { key: 'ca', label: 'Ca mg', flex: 0.8 },
              { key: 'na', label: 'Na mg', flex: 0.8 },
            ]}
            rows={daily.map((d) => ({
              day: d.day,
              kcal: `${d.kcalA}/${d.kcalB}`,
              pro: `${d.proA}/${d.proB}`,
              carb: `${d.carbA}/${d.carbB}`,
              fat: `${d.fatA}/${d.fatB}`,
              fib: `${d.fibA}/${d.fibB}`,
              ca: `${d.caA}/${d.caB}`,
              na: `${d.naA}/${d.naB}`,
            }))}
          />

          {alerts.length > 0 ? (
            <AtlasPdfCallout
              title="Automatic Nutritionist Review Alerts"
              items={alerts.map((a) => a.message)}
            />
          ) : null}

          {adj ? (
            <View style={styles.compareGrid} wrap={false}>
              <View style={[styles.compareBox, { backgroundColor: '#f8fafc', borderColor: '#cbd5e1' }]}>
                <Text style={[styles.compareTitle, { color: SLATE }]}>{adj.asWritten.label}</Text>
                <Text style={styles.qBody}>{adj.asWritten.desc}</Text>
                <Text style={styles.compareStats}>
                  {`${adj.asWritten.kcal} kcal  ·  ${adj.asWritten.proteinG} g protein  ·  ${adj.asWritten.fatG} g fat`}
                </Text>
              </View>
              <View style={[styles.compareBox, { backgroundColor: '#f0fdf4', borderColor: '#86efac' }]}>
                <Text style={[styles.compareTitle, { color: '#166534' }]}>{adj.alternative.label}</Text>
                <Text style={styles.qBody}>{adj.alternative.desc}</Text>
                <Text style={styles.compareStats}>
                  {`${adj.alternative.kcal} kcal  ·  ${adj.alternative.proteinG} g protein  ·  ${adj.alternative.fatG} g fat`}
                </Text>
              </View>
            </View>
          ) : null}
          {adj?.deltaNote ? <Text style={styles.tinyNote}>{adj.deltaNote}</Text> : null}
        </ContentPageChrome>
      ) : null}

      {/* ── TRAIT MATRIX (COLOR-CODED ASK / CONTEXT / REVIEW PILLS) ─────────── */}
      <ContentPageChrome brandHeader={brandHeader} documentCode={documentCode} footerLeft={footerLeft}>
        <PageHeading
          eyebrow={isNutritionist ? 'Section 03  ·  24Genetics Source Traceability' : 'Section 02  ·  Personalized Discussion Guide'}
          title={isNutritionist ? `Operational Trait Matrix (${rows.length} Findings)` : 'What Guides Our Nutrition Conversation'}
        />
        <Text style={styles.pageLead}>
          Operational tags (ASK / CONTEXT / REVIEW) carry no points and do not grade genetic risk. Confirm symptoms, lab results, medications, and allergies separately before modifying any meal.
        </Text>

        <View style={styles.matrixWrap}>
          <View style={styles.matrixHead} fixed>
            <Text style={[styles.matrixHeadCell, { flex: 1.55 }]}>Trait & Source</Text>
            <Text style={[styles.matrixHeadCell, { flex: 0.65 }]}>Tag</Text>
            {isNutritionist ? <Text style={[styles.matrixHeadCell, { flex: 0.85 }]}>Category</Text> : null}
            <Text style={[styles.matrixHeadCell, { flex: 1.5 }]}>Ask If Relevant</Text>
            {isNutritionist ? <Text style={[styles.matrixHeadCell, { flex: 1.45 }]}>Interpretation Limit</Text> : null}
          </View>
          {rows.map((r, idx) => {
            const am = r.actionMeta || labels[r.actionKey] || { color: '#334155', bg: '#f1f5f9', border: '#cbd5e1' };
            return (
              <View key={r.id} style={[styles.matrixRow, idx % 2 === 1 ? styles.matrixRowAlt : null]} wrap={false}>
                <View style={{ flex: 1.55, paddingRight: 5 }}>
                  <Text style={styles.matrixTraitTitle}>{r.title}</Text>
                  <Text style={styles.matrixSub}>
                    {`${r.sourcePage ? `p. ${r.sourcePage}` : 'N/A'}${r.printedRowCount ? ` · ${r.printedRowCount} rows` : ''}${r.genes?.length ? ` · ${r.genes.slice(0, 3).join(', ')}` : ''}`}
                  </Text>
                </View>
                <View style={{ flex: 0.65, paddingRight: 4 }}>
                  <Text style={[styles.pill, { color: am.color, backgroundColor: am.bg, borderColor: am.border }]}>
                    {r.actionKey}
                  </Text>
                </View>
                {isNutritionist ? (
                  <View style={{ flex: 0.85, paddingRight: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 2 }}>
                      {[1, 2, 3, 4, 5].map((pos) => (
                        <View
                          key={String(pos)}
                          style={{
                            width: 5.5,
                            height: 5.5,
                            borderRadius: 3,
                            backgroundColor: r.category5 === pos ? r.color : '#e2e8f0',
                          }}
                        />
                      ))}
                    </View>
                    <Text style={[styles.matrixSub, { color: r.color, fontFamily: 'Helvetica-Bold' }]}>
                      {r.scaleLabel}
                    </Text>
                  </View>
                ) : null}
                <Text style={[styles.matrixCell, { flex: 1.5 }]}>{r.askIfRelevant}</Text>
                {isNutritionist ? (
                  <Text style={[styles.matrixCell, { flex: 1.45, color: '#475569' }]}>{r.interpretationLimit}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </ContentPageChrome>

      {/* ── FOOD FAMILIES & PRE-APPROVAL CHECKLIST ──────────────────────────── */}
      <ContentPageChrome brandHeader={brandHeader} documentCode={documentCode} footerLeft={footerLeft}>
        <PageHeading
          eyebrow={isNutritionist ? 'Section 04  ·  Kitchen Safety & Governance' : 'Section 03  ·  Food Families & Safety'}
          title="17 Food Families & Kitchen Verification Checks"
        />
        <AtlasPdfTable
          columns={[
            { key: 'name', label: 'Family', flex: 1.4 },
            { key: 'examples', label: 'Examples', flex: 1.4 },
            { key: 'check', label: 'Kitchen / Safety Check', flex: 2.0 },
          ]}
          rows={families.map((f) => ({
            name: `${f.num} ${f.name}`,
            examples: f.examples,
            check: f.kitchenCheck,
          }))}
        />

        {isNutritionist ? (
          <AtlasPdfSection title="Pre-Approval Nutritionist Checklist" wrap={false}>
            <View style={styles.checklistGrid}>
              {(m.preApprovalChecklist || []).map((item, idx) => {
                const [head, ...rest] = String(item).split(':');
                return (
                  <View key={`chk-${idx}`} style={styles.checkCard}>
                    <Text style={styles.checkTitle}>{`[ ]  ${head}`}</Text>
                    <Text style={styles.qBody}>{rest.join(':').trim()}</Text>
                  </View>
                );
              })}
            </View>
          </AtlasPdfSection>
        ) : null}
      </ContentPageChrome>

      {/* ── EVIDENCE REFERENCES & USDA SOURCES (NUTRITIONIST) ───────────────── */}
      {isNutritionist ? (
        <ContentPageChrome brandHeader={brandHeader} documentCode={documentCode} footerLeft={footerLeft}>
          <PageHeading
            eyebrow="Section 05  ·  Scientific Basis & Food Composition"
            title={`Evidence References (${refs.length}) & USDA Sources (${fdc.length} FDC IDs)`}
          />
          <View style={styles.refGrid}>
            {refs.map((r) => (
              <View key={r.num} style={styles.refItem} wrap={false}>
                <Text style={styles.refNum}>{`[${r.num}]`}</Text>
                <Text style={styles.refText}>
                  <Text style={{ fontFamily: 'Helvetica-Bold', color: SLATE }}>{`${r.source}: `}</Text>
                  {r.note}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.fdcBox} wrap={false}>
            <Text style={[styles.metaCardTitle, { marginBottom: 4 }]}>
              {`USDA FoodData Central SR Legacy (${fdc.length} Generic Foods · per 100 g Edible)`}
            </Text>
            <Text style={styles.tinyNote}>
              {fdc.map(([name, id]) => `${name} (${id})`).join('  ·  ')}
            </Text>
            <Text style={[styles.tinyNote, { marginTop: 4 }]}>
              Actual brands, cooking methods, seasoning, sauces, and yields alter final values. Recalculate from kitchen recipes before clinical release.
            </Text>
          </View>
        </ContentPageChrome>
      ) : null}
    </Document>
  );
}
