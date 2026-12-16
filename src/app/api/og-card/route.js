import { ImageResponse } from 'next/og';
import { BRAND_CONFIG } from '../../../config/brandConfig';

export const runtime = 'nodejs';

/**
 * GET /api/og-card?type=product|protocol|verify&title=...&badge=...&subtitle=...&lang=en|es
 *
 * Bilingual PNG OG card generator (1200x630) using next/og ImageResponse.
 * Outputs real image/png so WhatsApp, Telegram, LinkedIn, and iMessage render cards reliably.
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || 'product';
  const isEs = String(searchParams.get('lang') || 'en').toLowerCase().startsWith('es');
  const title = (searchParams.get('title') || `${BRAND_CONFIG.name} Clinical`).substring(0, 68);
  const badge = (
    searchParams.get('badge') ||
    (type === 'protocol'
      ? (isEs ? 'PROTOCOLO CLÍNICO' : 'CLINICAL PROTOCOL')
      : type === 'verify'
        ? (isEs ? 'LOTE VERIFICADO' : 'AUTHENTIC BATCH')
        : (isEs ? 'MONOGRAFÍA CLÍNICA' : 'PEPTIDE MONOGRAPH'))
  ).substring(0, 32);
  const subtitle = (
    searchParams.get('subtitle') ||
    (type === 'protocol'
      ? (isEs ? 'Plan Terapéutico Escalonado y Dosificación' : 'Phased Clinical Treatment Plan')
      : type === 'verify'
        ? (isEs ? 'Certificado de Análisis (CoA) y Trazabilidad' : 'Analytical CoA & Quality Release')
        : (isEs ? 'Ficha Técnica Clínica y Reconstitución' : 'Clinical Technical Monograph'))
  ).substring(0, 76);

  let accentColor = '#0d9488';
  let pills = isEs
    ? ['Mecanismo de Acción', 'Guía Reconstitución', 'Estabilidad y Lote', 'Pauta de Dosificación']
    : ['Mechanism of Action', 'Reconstitution Guide', 'Storage Conditions', 'Dosage Reference'];

  if (type === 'protocol') {
    accentColor = '#0284c7';
    pills = isEs
      ? ['Cronograma por Fases', 'Sinergias Clínicas', 'Monitorización', 'Seguridad y Dosis']
      : ['Phased Timeline', 'Compound Synergies', 'Monitoring Cadence', 'Safety Guidelines'];
  } else if (type === 'verify') {
    accentColor = '#16a34a';
    pills = isEs
      ? ['Pureza HPLC >= 99%', 'Espectrometría ESI-MS', 'Esterilidad y LAL', 'Liberación Verificada']
      : ['HPLC >= 99% Purity', 'ESI-MS Confirmed', 'Sterility & LAL Pass', 'Certified Release'];
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #071426 0%, #002244 100%)',
          padding: '54px 64px',
          color: '#ffffff',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            background: 'linear-gradient(135deg, #0f2038 0%, #091629 100%)',
            border: '1.5px solid #1e3a5f',
            borderLeft: `10px solid ${accentColor}`,
            borderRadius: '24px',
            padding: '44px 48px',
            height: '522px',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span
                style={{
                  background: accentColor,
                  color: '#ffffff',
                  fontSize: '15px',
                  fontWeight: 800,
                  padding: '6px 16px',
                  borderRadius: '999px',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                {badge}
              </span>
            </div>

            <div
              style={{
                fontSize: title.length > 34 ? '40px' : '50px',
                fontWeight: 800,
                lineHeight: 1.15,
                color: '#ffffff',
              }}
            >
              {title}
            </div>

            <div
              style={{
                fontSize: '22px',
                fontWeight: 500,
                color: '#cbd5e1',
                lineHeight: 1.35,
              }}
            >
              {subtitle}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {pills.map((pill) => (
              <span
                key={pill}
                style={{
                  background: '#172b45',
                  border: '1px solid #254366',
                  color: '#e2e8f0',
                  fontSize: '16px',
                  fontWeight: 600,
                  padding: '9px 16px',
                  borderRadius: '999px',
                }}
              >
                {pill}
              </span>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid #1e293b',
              paddingTop: '18px',
            }}
          >
            <span style={{ fontSize: '22px', fontWeight: 800, color: '#ffffff' }}>
              {BRAND_CONFIG.name || 'Atlas Health Services'}
            </span>
            <span style={{ fontSize: '16px', color: '#94a3b8' }}>
              {isEs
                ? 'atlashealth-services.com · Referencia Clínica Verificada'
                : 'atlashealth-services.com · Verified Clinical Reference'}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    }
  );
}
