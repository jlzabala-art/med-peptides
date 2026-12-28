import React from 'react';
import { Image, StyleSheet, Text, View } from '@react-pdf/renderer';
import {
  AtlasPdfDocument,
  AtlasPdfHeader,
  AtlasPdfSection,
  AtlasPdfTable,
} from './AtlasPdfKit.jsx';

const styles = StyleSheet.create({
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  kpiBox: {
    flex: 1,
    border: '1pt solid #cbd5e1',
    borderRadius: 4,
    padding: 8,
    backgroundColor: '#f8fafc',
  },
  kpiValue: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#003666',
  },
  kpiLabel: {
    fontSize: 6.5,
    fontWeight: 'bold',
    color: '#64748b',
    textTransform: 'uppercase',
    marginTop: 2,
  },
  layerBox: {
    border: '1pt solid #cbd5e1',
    borderLeft: '3pt solid #0284c7',
    borderRadius: 4,
    padding: 6,
    marginBottom: 5,
    backgroundColor: '#f8fafc',
  },
  layerTitle: {
    fontSize: 7,
    fontWeight: 'bold',
    color: '#003666',
    textTransform: 'uppercase',
  },
  layerBody: {
    fontSize: 7.5,
    color: '#334155',
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    padding: 8,
    borderRadius: 4,
    backgroundColor: '#eff6ff',
    border: '1pt solid #bfdbfe',
  },
  qrImage: {
    width: 64,
    height: 64,
  },
  footerLegal: {
    marginTop: 8,
    fontSize: 6.5,
    color: '#64748b',
    lineHeight: 1.35,
  },
});

export function AtlasEternaSummaryDocument({ lang = 'en', qrDataUrl = null }) {
  const isEs = lang === 'es';

  const kpis = [
    { value: '~700k', label: isEs ? 'Variantes ADN' : 'DNA Variants' },
    { value: '48', label: isEs ? 'Biomarcadores sangre' : 'Blood Biomarkers' },
    { value: '8+', label: isEs ? 'Wearables sync' : 'Wearables Synced' },
    { value: 'GDPR', label: isEs ? 'Flujo anónimo UE' : 'EU Anonymous Flow' },
  ];

  const layers = [
    {
      title: isEs ? '01 · Base fija (1 vez en la vida)' : '01 · Fixed Baseline (Once)',
      body: 'GEN age (saliva · ~700k variants · raw .TXT) · Whole Exome (B2B)',
    },
    {
      title: isEs ? '02 · Fotos dinámicas (cada 6–12 meses)' : '02 · Dynamic Snapshots (6–12m)',
      body: 'ProAge™ (5 proteomic organ clocks) · AgeScan 35 / 48 (blood) · Gut Microbiota (species-level)',
    },
    {
      title: isEs ? '03 · Telemetría diaria (24/7)' : '03 · Daily Telemetry (24/7)',
      body: 'ETERNAi Ring (mic) · Health Ring (slim 7 mm) · Apple Health · Health Connect · Garmin · Oura · Fitbit · Polar · Withings · Dexcom',
    },
    {
      title: isEs ? '04 · Inteligencia y seguimiento' : '04 · Intelligence & Care',
      body: 'ETERNA App + Eternity AI · White-label B2B Dashboard (free Beta until 31 Jan 2027)',
    },
  ];

  const tableRows = [
    { name: 'GEN age (DNA)', sample: isEs ? 'Saliva (en casa)' : 'Saliva (at home)', cadence: isEs ? '1 vez' : 'Once', focus: isEs ? 'Nutrición, deporte, longevidad' : 'Nutrition, sport, longevity' },
    { name: 'AgeScan 35 / 48', sample: isEs ? 'Sangre (lab UE)' : 'Blood (EU lab)', cadence: '3–6m', focus: isEs ? 'Analítica metabólica y hormonal' : 'Metabolic & hormone labs' },
    { name: 'ProAge™', sample: isEs ? 'Sangre (lab UE)' : 'Blood (EU lab)', cadence: '6–12m', focus: isEs ? 'Ritmo biológico (5 sistemas)' : 'Biological aging pace' },
    { name: 'Gut Microbiota', sample: isEs ? 'Heces (en casa)' : 'Stool (at home)', cadence: isEs ? 'Anual' : 'Yearly', focus: isEs ? 'Flora especie a especie' : 'Species-level gut balance' },
    { name: 'Smart Rings', sample: isEs ? 'Wearable (24/7)' : 'Ring (24/7)', cadence: isEs ? 'Diario' : 'Daily', focus: isEs ? 'Sueño, pulso, SpO2, notas voz' : 'Sleep, HR, SpO2, voice notes' },
    { name: 'ETERNAi 360', sample: isEs ? 'Programa completo' : 'Full bundle', cadence: isEs ? '1 año' : '1 year', focus: isEs ? 'ADN + sangre + micro + anillo + 4 rev.' : 'DNA + labs + gut + ring + 4 reviews' },
  ];

  return (
    <AtlasPdfDocument
      title="ETERNA Wellness Ecosystem — Executive Summary"
      subject="Preventive Wellness & Longevity Overview (18+)"
      author="Atlas Health Services"
    >
      <AtlasPdfHeader
        eyebrow={isEs ? 'RESUMEN EJECUTIVO · 1 PÁGINA' : '1-PAGE EXECUTIVE SUMMARY'}
        title="ETERNA® Wellness & Longevity Ecosystem"
        subtitle={isEs
          ? 'Bienestar preventivo e informativo para adultos (18+). No es un producto sanitario ni diagnóstico.'
          : 'Informational preventive wellness for adults (18+). Not a medical device or diagnosis.'}
      />

      <View style={styles.kpiRow}>
        {kpis.map((k) => (
          <View key={k.label} style={styles.kpiBox}>
            <Text style={styles.kpiValue}>{k.value}</Text>
            <Text style={styles.kpiLabel}>{k.label}</Text>
          </View>
        ))}
      </View>

      <AtlasPdfSection title={isEs ? 'Arquitectura en 4 Capas' : '4-Layer Ecosystem Architecture'}>
        {layers.map((l) => (
          <View key={l.title} style={styles.layerBox}>
            <Text style={styles.layerTitle}>{l.title}</Text>
            <Text style={styles.layerBody}>{l.body}</Text>
          </View>
        ))}
      </AtlasPdfSection>

      <AtlasPdfSection title={isEs ? 'Comparativa Rápida' : 'At-a-Glance Comparison'}>
        <AtlasPdfTable
          columns={[
            { key: 'name', label: isEs ? 'Modalidad' : 'Modality', width: '24%' },
            { key: 'sample', label: isEs ? 'Formato' : 'Format', width: '22%' },
            { key: 'cadence', label: isEs ? 'Ritmo' : 'Cadence', width: '14%' },
            { key: 'focus', label: isEs ? 'Enfoque principal' : 'Core Focus', width: '40%' },
          ]}
          rows={tableRows}
        />
      </AtlasPdfSection>

      <View style={styles.bottomRow}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={{ fontSize: 9, fontWeight: 'bold', color: '#003666' }}>
            {isEs ? 'Explora la versión interactiva completa' : 'Explore the Interactive Hub'}
          </Text>
          <Text style={{ fontSize: 7.5, color: '#334155', marginTop: 3 }}>
            https://www.atlashealth-services.com/eterna
          </Text>
          <Text style={{ fontSize: 7, color: '#475569', marginTop: 4 }}>
            {isEs
              ? 'Escanea el QR para ver capturas reales en Español/Inglés, logos de wearables y fichas de cada modalidad.'
              : 'Scan the QR code for real EN/ES app previews, wearable compatibility, and detailed module specs.'}
          </Text>
        </View>
        {qrDataUrl ? <Image src={qrDataUrl} style={styles.qrImage} /> : null}
      </View>

      <Text style={styles.footerLegal}>
        Startquake, S.L. (CIF B16802118 · Gijón, Spain) · Partner Labs: Eurofins / IBIAN · Unilabs Barcelona · Lab Dra. Teresa Marín Valencia.{' '}
        {isEs
          ? 'Flujo de muestras seudonimizado bajo GDPR / LOPDGDD (UE). Contenido estrictamente informativo para bienestar (18+), no sustituye diagnóstico ni consulta médica.'
          : 'Pseudonymized sample flow under EU GDPR / LOPDGDD. Strictly informational wellness insights (18+); does not diagnose conditions or replace medical care.'}
      </Text>
    </AtlasPdfDocument>
  );
}
