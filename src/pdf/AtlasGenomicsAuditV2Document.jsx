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
  metaGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  metaCard: {
    flex: 1,
    border: '1pt solid #dadce0',
    borderRadius: 4,
    padding: 8,
    backgroundColor: '#f8fafc',
  },
  metaLabel: {
    fontSize: 6.5,
    fontWeight: 'bold',
    color: '#003666',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  metaVal: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  metaSub: {
    fontSize: 7,
    color: '#64748b',
    marginTop: 2,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    border: '1pt solid #dadce0',
    borderRadius: 4,
    padding: 8,
    backgroundColor: '#ffffff',
    marginBottom: 12,
  },
  legendItem: {
    flex: 1,
    alignItems: 'center',
  },
  legendDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  legendDotText: {
    fontSize: 7,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  legendLabel: {
    fontSize: 6.2,
    color: '#334155',
    textAlign: 'center',
  },
  card: {
    border: '1pt solid #e2e8f0',
    borderRadius: 4,
    padding: 8,
    marginBottom: 6,
    backgroundColor: '#ffffff',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  cardDomain: {
    fontSize: 6.5,
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  cardBody: {
    fontSize: 8,
    color: '#334155',
    lineHeight: 1.35,
  },
  cardMeta: {
    fontSize: 6.5,
    color: '#64748b',
    marginTop: 3,
  },
  scaleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  scaleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  scaleText: {
    fontSize: 7.2,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  guidanceBox: {
    border: '1pt solid #bfdbfe',
    backgroundColor: '#eff6ff',
    borderRadius: 4,
    padding: 9,
    marginBottom: 6,
  },
  guidanceTitle: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#003666',
    marginBottom: 2,
  },
  guidanceText: {
    fontSize: 7.5,
    color: '#1e3a8a',
    lineHeight: 1.35,
  },
  bulletLine: {
    fontSize: 7.5,
    color: '#334155',
    lineHeight: 1.4,
    marginBottom: 2,
  },
});

function FivePointGauge({ category5, label, color }) {
  return (
    <View style={styles.scaleRow}>
      {[1, 2, 3, 4, 5].map((pos) => {
        const active = category5 === pos;
        return (
          <View
            key={String(pos)}
            style={[
              styles.scaleDot,
              active
                ? { backgroundColor: color, border: `1pt solid ${color}` }
                : { backgroundColor: '#f1f5f9', border: '0.75pt solid #cbd5e1' },
            ]}
          />
        );
      })}
      <Text style={[styles.scaleText, { color }]}>{label}</Text>
    </View>
  );
}

function TraitCard({ card, showAuditMeta }) {
  return (
    <View style={styles.card} wrap={false}>
      <View style={styles.cardTop}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.cardDomain}>{card.domain}</Text>
          <Text style={styles.cardTitle}>{card.title}</Text>
        </View>
        <FivePointGauge category5={card.category5} label={card.scaleLabel} color={card.color} />
      </View>
      <Text style={styles.cardBody}>{card.sourceText}</Text>
      <Text style={styles.cardMeta}>
        {card.genes?.length ? `Source genes: ${card.genes.join(', ')}` : 'Genes: see source table'}
        {card.sourcePage ? ` · 24Genetics p. ${card.sourcePage}` : ' · Source page: not assessed'}
        {showAuditMeta ? ` · rsID verified: ${card.rsIdVerified ? 'Yes' : 'No (omitted in table)'}` : ''}
        {card.printedRowCount ? ` · Printed rows: ${card.printedRowCount}` : ''}
      </Text>
      {card.note ? <Text style={[styles.cardMeta, { color: '#475569' }]}>Note: {card.note}</Text> : null}
    </View>
  );
}

/**
 * Declarative React-PDF document for **Atlas / 24Genetics V2 (Yusuf Hamadeh Scientific Audit)**.
 * Consumes the exact same pure `buildDnaReportViewModel` output used by Online portals.
 * Supports both `audience="patient"` and `audience="nutritionist"`.
 */
export function AtlasGenomicsAuditV2Document({ viewModel }) {
  const vm = viewModel || {};
  const meta = vm.meta || {};
  const isNutritionist = vm.audience === 'nutritionist';
  const scaleLegend = Array.isArray(meta.scaleDefinition) ? meta.scaleDefinition : [];
  const dietCards = Array.isArray(vm.dietCards) ? vm.dietCards : [];
  const coreCards = Array.isArray(vm.coreCards) ? vm.coreCards : [];
  const guidance = Array.isArray(vm.generalNutritionGuidance) ? vm.generalNutritionGuidance : [];
  const audit = vm.nutritionistAudit || null;

  const editionLabel = isNutritionist
    ? 'NUTRITIONIST EDITION · V2 SCIENTIFIC AUDIT'
    : 'PATIENT GUIDE · V2 SCIENTIFIC AUDIT';

  return (
    <AtlasPdfDocument
      title={`Atlas DNA Report V2 · ${meta.sampleId || 'Sample'}`}
      author="Atlas Health Services"
    >
      <AtlasPdfHeader
        eyebrow={`ATLAS HEALTH SERVICES · ${editionLabel}`}
        title={isNutritionist ? 'Clinical Nutrigenomic Dossier (V2)' : 'Personalized DNA & Nutrition Guide (V2)'}
        subtitle={`Prepared for ${meta.patientName || 'Patient'} · Sample ${meta.sampleId || 'N/A'} · 5-Point Categorical Scale (24Genetics)`}
      />

      <View style={styles.metaGrid}>
        <View style={styles.metaCard}>
          <Text style={styles.metaLabel}>Patient</Text>
          <Text style={styles.metaVal}>{meta.patientName || 'Patient'}</Text>
          {meta.clinicName ? <Text style={styles.metaSub}>{meta.clinicName}</Text> : null}
        </View>
        <View style={styles.metaCard}>
          <Text style={styles.metaLabel}>Sample ID</Text>
          <Text style={styles.metaVal}>{meta.sampleId || '—'}</Text>
          {meta.doctorName ? <Text style={styles.metaSub}>{meta.doctorName}</Text> : null}
        </View>
        <View style={styles.metaCard}>
          <Text style={styles.metaLabel}>Overview Coverage</Text>
          <Text style={styles.metaVal}>{meta.domainCount || 8} Domains</Text>
          <Text style={styles.metaSub}>
            {meta.assessedCount || 0} assessed · {meta.unassessedCount || 0} not assessed
          </Text>
        </View>
      </View>

      <AtlasPdfCallout title="Scope & Scientific Integrity Notice">
        <Text style={styles.cardBody}>{vm.scopeNotice}</Text>
      </AtlasPdfCallout>

      <AtlasPdfSection title="5-Point Source Category Scale (24Genetics Key · p. 25)">
        <View style={styles.legendRow}>
          {scaleLegend.map((item) => (
            <View key={String(item.value)} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]}>
                <Text style={styles.legendDotText}>{item.value}</Text>
              </View>
              <Text style={styles.legendLabel}>{item.label}</Text>
            </View>
          ))}
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#f1f5f9', border: '1pt solid #94a3b8' }]}>
              <Text style={[styles.legendDotText, { color: '#64748b' }]}>—</Text>
            </View>
            <Text style={styles.legendLabel}>Not assessed</Text>
          </View>
        </View>
      </AtlasPdfSection>

      <AtlasPdfSection title="1. What the Diet Results Show (pp. 28–31, 40)">
        {dietCards.map((card) => (
          <TraitCard key={card.id} card={card} showAuditMeta={isNutritionist} />
        ))}
      </AtlasPdfSection>

      <AtlasPdfSection title="2. What 24Genetics Reported — Separate Verified Outcomes">
        {coreCards.map((card) => (
          <TraitCard key={card.id} card={card} showAuditMeta={isNutritionist} />
        ))}
      </AtlasPdfSection>

      <AtlasPdfSection title="3. General Nutrition Guidance (Non-Genetic)">
        {guidance.map((g, idx) => (
          <View key={`g-${idx}`} style={styles.guidanceBox} wrap={false}>
            <Text style={styles.guidanceTitle}>{g.topic}</Text>
            <Text style={styles.guidanceText}>{g.text}</Text>
          </View>
        ))}
      </AtlasPdfSection>

      {isNutritionist && audit ? (
        <AtlasPdfSection title="4. Nutritionist Scientific Audit & Traceability">
          <AtlasPdfCallout title="Shared-Gene Methodology Warning">
            <Text style={styles.cardBody}>{audit.methodologyNote}</Text>
          </AtlasPdfCallout>
          <View style={{ marginTop: 6, marginBottom: 8 }}>
            <Text style={[styles.cardTitle, { marginBottom: 4 }]}>Synthetic Claims Removed vs. V1</Text>
            {(audit.unverifiedClaimsRemoved || []).map((line, i) => (
              <Text key={`rm-${i}`} style={styles.bulletLine}>• {line}</Text>
            ))}
          </View>
          <AtlasPdfTable
            columns={[
              { key: 'title', label: 'Outcome', flex: 2.2 },
              { key: 'page', label: 'Page', flex: 0.7 },
              { key: 'category', label: 'Category', flex: 1.4 },
              { key: 'rsid', label: 'rsID Verified', flex: 0.9 },
            ]}
            rows={[...dietCards, ...coreCards].map((c) => ({
              title: c.title,
              page: c.sourcePage ? `p. ${c.sourcePage}` : '—',
              category: c.scaleLabel,
              rsid: c.rsIdVerified ? 'Yes' : 'No',
            }))}
          />
        </AtlasPdfSection>
      ) : null}
    </AtlasPdfDocument>
  );
}
