import React from 'react';
import { Text, View, StyleSheet } from '@react-pdf/renderer';
import {
  AtlasPdfDocument,
  AtlasPdfHeader,
  AtlasPdfSection,
  AtlasPdfTable,
  AtlasPdfCallout,
} from './AtlasPdfKit.jsx';

const styles = StyleSheet.create({
  threeGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 4,
    padding: 9,
    borderWidth: 1,
  },
  statCount: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statTitle: {
    fontSize: 8.5,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 2,
  },
  statDesc: {
    fontSize: 7,
    color: '#334155',
    lineHeight: 1.3,
  },
  qCard: {
    border: '0.75pt solid #cbd5e1',
    borderRadius: 4,
    padding: 7,
    marginBottom: 5,
    backgroundColor: '#ffffff',
  },
  qTitle: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#003666',
    marginBottom: 2,
  },
  qBody: {
    fontSize: 7.4,
    color: '#334155',
    lineHeight: 1.3,
  },
  compareGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  compareBox: {
    flex: 1,
    border: '0.75pt solid #bbf7d0',
    backgroundColor: '#f0fdf4',
    borderRadius: 4,
    padding: 8,
  },
  compareTitle: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#166534',
    marginBottom: 2,
  },
  compareStats: {
    fontSize: 7.5,
    fontWeight: 'bold',
    color: '#003666',
    marginTop: 3,
  },
  bulletLine: {
    fontSize: 7.4,
    color: '#334155',
    lineHeight: 1.4,
    marginBottom: 2,
  },
  tinyNote: {
    fontSize: 6.7,
    color: '#64748b',
    lineHeight: 1.3,
    marginTop: 3,
  },
});

/**
 * Declarative React-PDF document for **Atlas / 24Genetics V3 — Dietary Compatibility Matrix**.
 * Supports both `audience="patient"` and `audience="nutritionist"`.
 * Uses exact `AtlasPdfKit` contracts (`AtlasPdfCallout` receives `items: string[]`).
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
  const alerts = Array.isArray(m.reviewAlerts) ? m.reviewAlerts : [];
  const refs = Array.isArray(m.evidenceReferences) ? m.evidenceReferences : [];
  const fdc = Array.isArray(m.usdaFdcIds) ? m.usdaFdcIds : [];
  const adj = m.wednesdayAdjustment || null;
  const activePlanRows = meta.selectedPlan === 'B' ? planB : planA;

  const edition = isNutritionist
    ? 'NUTRITIONIST EDITION · V3 DIETARY COMPATIBILITY MATRIX'
    : 'PATIENT GUIDE · V3 WEEKLY MEAL PLANNING INDEX';

  return (
    <AtlasPdfDocument
      title={`Atlas Dietary Compatibility Matrix V3 · ${meta.sampleId || 'Sample'}`}
      brandHeader="ATLAS HEALTH SERVICES  ·  DIETARY COMPATIBILITY MATRIX (V3)"
      documentCode={`Sample: ${meta.sampleId || 'N/A'} · Plan ${meta.selectedPlan || 'A'}`}
    >
      <AtlasPdfHeader
        eyebrow={edition}
        title={isNutritionist ? 'Weekly Meal Planning Index (V3)' : 'One Genetic Report, Two Ways to Plan a Week (V3)'}
        subtitle={`Prepared for ${meta.patientName || 'Patient'} · Sample ${meta.sampleId || 'N/A'} · Active menu: Plan ${meta.selectedPlan || 'A'}`}
        badges={[
          `${counts.ASK} ASK`,
          `${counts.CONTEXT} CONTEXT`,
          `${counts.REVIEW} REVIEW`,
          `Plan ${meta.selectedPlan || 'A'}`,
        ]}
      />

      <AtlasPdfCallout
        title="How to Use This Index"
        items={[String(m.scopeNotice || '')].filter(Boolean)}
      />

      <View style={styles.threeGrid} wrap={false}>
        {['ASK', 'CONTEXT', 'REVIEW'].map((k) => {
          const info = labels[k] || { title: k, description: '', color: '#334155', bg: '#f8fafc', border: '#cbd5e1' };
          return (
            <View
              key={k}
              style={[styles.statCard, { backgroundColor: info.bg, borderColor: info.border }]}
            >
              <Text style={[styles.statCount, { color: info.color }]}>
                {counts[k] || 0} / {k}
              </Text>
              <Text style={styles.statTitle}>{info.title}</Text>
              <Text style={styles.statDesc}>{info.description}</Text>
            </View>
          );
        })}
      </View>

      <AtlasPdfSection title={isNutritionist ? '1. Seven-Day Plan A (Without Questionnaire · Edible Grams)' : `1. Your Seven-Day Menu (Plan ${meta.selectedPlan || 'A'})`}>
        <AtlasPdfTable
          columns={[
            { key: 'day', label: 'Day', flex: 0.45 },
            { key: 'breakfast', label: 'Breakfast', flex: 1.4 },
            { key: 'lunch', label: 'Lunch', flex: 1.45 },
            { key: 'dinner', label: 'Dinner', flex: 1.45 },
            { key: 'extra', label: 'Fruit + Yoghurt', flex: 1.0 },
          ]}
          rows={isNutritionist ? planA : activePlanRows}
        />
        <Text style={styles.tinyNote}>
          Milk (250 g) and plain yoghurt (170 g) are already counted. Weigh oats dry, grains/pulses/meat/fish cooked, eggs without shells. Offer water throughout the day.
        </Text>
      </AtlasPdfSection>

      <AtlasPdfSection title="2. Five Optional Questions That Personalise a Week (Plan B)">
        {questions.map((q) => (
          <View key={q.id} style={styles.qCard} wrap={false}>
            <Text style={styles.qTitle}>{q.decision}: {q.prompt}</Text>
            <Text style={styles.qBody}>Example answer: {q.exampleAnswer}</Text>
            <Text style={styles.qBody}>How Plan B changes: {q.planBEffect}</Text>
          </View>
        ))}
      </AtlasPdfSection>

      {isNutritionist ? (
        <AtlasPdfSection title="3. Seven-Day Plan B (With Five Optional Answers · Edible Grams)">
          <AtlasPdfTable
            columns={[
              { key: 'day', label: 'Day', flex: 0.45 },
              { key: 'breakfast', label: 'Breakfast', flex: 1.4 },
              { key: 'lunch', label: 'Lunch', flex: 1.45 },
              { key: 'dinner', label: 'Dinner', flex: 1.45 },
              { key: 'extra', label: 'Fruit + Yoghurt', flex: 1.0 },
            ]}
            rows={planB}
          />
        </AtlasPdfSection>
      ) : null}

      {isNutritionist ? (
        <AtlasPdfSection title="4. Daily Nutrition Estimates — Plan A / Plan B (USDA SR Legacy)">
          <AtlasPdfTable
            columns={[
              { key: 'day', label: 'Day', flex: 0.5 },
              { key: 'kcal', label: 'kcal', flex: 0.9 },
              { key: 'pro', label: 'Protein g', flex: 0.8 },
              { key: 'carb', label: 'Carb g', flex: 0.8 },
              { key: 'fat', label: 'Fat g', flex: 0.7 },
              { key: 'fib', label: 'Fibre g', flex: 0.7 },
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
                <Text style={[styles.compareTitle, { color: '#0f172a' }]}>{adj.asWritten.label}</Text>
                <Text style={styles.qBody}>{adj.asWritten.desc}</Text>
                <Text style={styles.compareStats}>
                  {adj.asWritten.kcal} kcal · {adj.asWritten.proteinG} g protein · {adj.asWritten.fatG} g fat
                </Text>
              </View>
              <View style={styles.compareBox}>
                <Text style={styles.compareTitle}>{adj.alternative.label}</Text>
                <Text style={styles.qBody}>{adj.alternative.desc}</Text>
                <Text style={styles.compareStats}>
                  {adj.alternative.kcal} kcal · {adj.alternative.proteinG} g protein · {adj.alternative.fatG} g fat
                </Text>
              </View>
            </View>
          ) : null}
        </AtlasPdfSection>
      ) : null}

      <AtlasPdfSection title={isNutritionist ? '5. Trait Matrix & Operational Planning Decisions' : '3. What Guides Our Conversation'}>
        <AtlasPdfTable
          columns={
            isNutritionist
              ? [
                  { key: 'trait', label: 'Trait', flex: 1.4 },
                  { key: 'label', label: 'Tag', flex: 0.65 },
                  { key: 'cat', label: 'Category', flex: 0.9 },
                  { key: 'ask', label: 'Ask If Relevant', flex: 1.4 },
                  { key: 'limit', label: 'Interpretation Limit', flex: 1.55 },
                ]
              : [
                  { key: 'trait', label: 'Topic', flex: 1.5 },
                  { key: 'label', label: 'Tag', flex: 0.7 },
                  { key: 'ask', label: 'What to Discuss Together', flex: 2.3 },
                ]
          }
          rows={rows.map((r) => ({
            trait: `${r.title}${r.sourcePage ? ` (p. ${r.sourcePage})` : ''}`,
            label: r.actionKey,
            cat: r.scaleLabel,
            ask: r.askIfRelevant,
            limit: r.interpretationLimit,
          }))}
        />
      </AtlasPdfSection>

      <AtlasPdfSection title={isNutritionist ? '6. 17 Food Families & Kitchen Checks' : '4. 17 Food Families & Safety Checks'}>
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
      </AtlasPdfSection>

      {isNutritionist ? (
        <AtlasPdfSection title="7. Pre-Approval Nutritionist Checklist">
          <AtlasPdfCallout
            title="Before Approving a Week"
            items={m.preApprovalChecklist || []}
          />
        </AtlasPdfSection>
      ) : null}

      {isNutritionist ? (
        <AtlasPdfSection title={`8. Evidence References (${refs.length}) & USDA Sources (${fdc.length} FDC IDs)`}>
          {refs.map((r) => (
            <Text key={r.num} style={styles.bulletLine}>
              [{r.num}] {r.source} — {r.note}
            </Text>
          ))}
          <Text style={[styles.tinyNote, { marginTop: 6 }]}>
            USDA FoodData Central SR Legacy IDs: {fdc.map(([name, id]) => `${name} (${id})`).join(' · ')}
          </Text>
        </AtlasPdfSection>
      ) : null}
    </AtlasPdfDocument>
  );
}
