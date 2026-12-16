'use client';

import React, { useState } from 'react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import BrandLogo from '@/components/common/BrandLogo';
import AtlasHealthLogo from '@/components/brand/AtlasHealthLogo';
import StatusBadge from '@/components/ui/StatusBadge';
import CopyableId from '@/components/ui/CopyableId';
import BRAND_CONFIG from '@/config/brandConfig';
import {
  Download,
  Copy,
  Check,
  Printer,
  Palette,
  Type,
  ShieldCheck,
  Sparkles,
  Mail,
  Layers,
  Globe,
  ExternalLink,
  Package,
  CheckCircle2,
  XCircle,
} from '@/lib/icons';

const PRIMARY_SWATCHES = [
  {
    nameEn: 'Atlas Deep Navy',
    nameEs: 'Atlas Deep Navy (Principal)',
    roleEn: 'Primary Brand · Headers · Key Headings',
    roleEs: 'Color Principal · Cabeceras · Títulos',
    hex: '#003666',
    rgb: '0, 54, 102',
    cmyk: '100, 47, 0, 60',
    pantone: '295 C',
    contrast: '11.8:1 AAA',
    token: '--atlas-brand-navy',
    darkText: false,
  },
  {
    nameEn: 'Atlas Clinical Blue',
    nameEs: 'Atlas Clinical Blue (Secundario)',
    roleEn: 'Secondary · Primary Interactive CTAs · Links',
    roleEs: 'Color Secundario · Botones CTA · Enlaces',
    hex: '#1A73E8',
    rgb: '26, 115, 232',
    cmyk: '89, 50, 0, 9',
    pantone: '2727 C',
    contrast: '4.5:1 AA',
    token: '--atlas-brand-blue',
    darkText: false,
  },
  {
    nameEn: 'Medical Teal',
    nameEs: 'Medical Teal (Acento Clínico)',
    roleEn: 'Doctor Portal · BHRT & Clinical Guides',
    roleEs: 'Portal Médico · Guías Clínicas y BHRT',
    hex: '#0D9488',
    rgb: '13, 148, 136',
    cmyk: '91, 0, 8, 42',
    pantone: '3282 C',
    contrast: '3.8:1 AA Large',
    token: '--atlas-brand-teal',
    darkText: false,
  },
  {
    nameEn: 'EKG Pulse Cyan',
    nameEs: 'EKG Pulse Cyan (Trazo Logo)',
    roleEn: 'Logo Heartbeat Crossbar · Micro-Highlights',
    roleEs: 'Trazo EKG del Isotipo · Detalles Técnicos',
    hex: '#00BCD4',
    rgb: '0, 188, 212',
    cmyk: '100, 11, 0, 17',
    pantone: '3125 C',
    contrast: 'Accent',
    token: '--atlas-brand-cyan',
    darkText: true,
  },
  {
    nameEn: 'Clinical Sky',
    nameEs: 'Clinical Sky (Acento Oscuro)',
    roleEn: 'Dark Surfaces · Inverted Wordmark Accent',
    roleEs: 'Fondos Oscuros · Acento sobre Navy',
    hex: '#38BDF8',
    rgb: '56, 189, 248',
    cmyk: '77, 24, 0, 3',
    pantone: '298 C',
    contrast: 'On Navy AAA',
    token: '--atlas-brand-sky',
    darkText: true,
  },
];

const NEUTRAL_SWATCHES = [
  { name: 'Ink Primary', hex: '#0F172A', rgb: '15, 23, 42', token: '--atlas-ink-primary' },
  { name: 'Ink Secondary', hex: '#475569', rgb: '71, 85, 105', token: '--atlas-ink-secondary' },
  { name: 'Ink Control', hex: '#5F6368', rgb: '95, 99, 104', token: '--atlas-ink-control' },
  { name: 'Border Control', hex: '#DADCE0', rgb: '218, 220, 224', token: '--atlas-border-control' },
  { name: 'Surface Muted', hex: '#F1F5F9', rgb: '241, 245, 249', token: '--atlas-surface-muted' },
  { name: 'Surface Page', hex: '#F8FAFC', rgb: '248, 250, 252', token: '--atlas-surface-page' },
  { name: 'Surface Card', hex: '#FFFFFF', rgb: '255, 255, 255', token: '--atlas-surface-card' },
];

const LOGO_FILES = [
  {
    id: 'horiz-svg',
    format: 'SVG',
    titleEn: 'Primary Horizontal (Light BG)',
    titleEs: 'Horizontal Principal (Fondo Claro)',
    descEn: 'Master vector SVG for web, decks, print & agencies.',
    descEs: 'Vector maestro SVG para web, presentaciones e imprenta.',
    href: '/brand/atlas-logo-horizontal.svg',
    fileName: 'atlas-health-logo-horizontal.svg',
    darkBg: false,
    preview: 'horizontal-light',
  },
  {
    id: 'horiz-dark-svg',
    format: 'SVG',
    titleEn: 'Inverted Horizontal (Navy / Dark BG)',
    titleEs: 'Horizontal Invertido (Fondo Navy)',
    descEn: 'Master vector SVG for dark headers, covers & video.',
    descEs: 'Vector maestro SVG para cabeceras oscuras y portadas.',
    href: '/brand/atlas-logo-horizontal-dark.svg',
    fileName: 'atlas-health-logo-horizontal-dark.svg',
    darkBg: true,
    preview: 'horizontal-dark',
  },
  {
    id: 'icon-svg',
    format: 'SVG',
    titleEn: 'Standalone Isotype ("A" EKG)',
    titleEs: 'Isotipo Solo ("A" EKG)',
    descEn: 'Pure vector mark for favicons, stamps & watermarks.',
    descEs: 'Marca vectorial pura para favicons, sellos y marcas de agua.',
    href: '/brand/atlas-icon.svg',
    fileName: 'atlas-health-icon.svg',
    darkBg: false,
    preview: 'icon-only',
  },
  {
    id: 'badge-svg',
    format: 'SVG',
    titleEn: 'App Icon Badge (Dark Squircle)',
    titleEs: 'Icono App / Avatar (Squircle)',
    descEn: 'Official app icon & browser tab favicon vector.',
    descEs: 'Icono oficial de aplicación y favicon vectorial.',
    href: '/favicon.svg',
    fileName: 'atlas-health-app-icon.svg',
    darkBg: true,
    preview: 'badge-svg',
  },
  {
    id: 'mono-black-svg',
    format: 'SVG',
    titleEn: 'Monochrome 1-Ink Black (Print)',
    titleEs: 'Monocromo 1 Tinta Negro (Imprenta)',
    descEn: 'Pure #000000 vector for thermal labels, stamps & 1-ink packaging.',
    descEs: 'Vector puro #000000 para etiquetas térmicas, sellos y packaging 1 tinta.',
    href: '/brand/atlas-logo-mono-black.svg',
    fileName: 'atlas-health-logo-mono-black.svg',
    darkBg: false,
    preview: 'mono-black',
  },
  {
    id: 'mono-white-svg',
    format: 'SVG',
    titleEn: 'Monochrome 1-Ink White (Dark Print)',
    titleEs: 'Monocromo 1 Tinta Blanco (Oscuro)',
    descEn: 'Pure #FFFFFF vector for dark packaging, foil & watermarks.',
    descEs: 'Vector puro #FFFFFF para cajas oscuras, estampado y marcas de agua.',
    href: '/brand/atlas-logo-mono-white.svg',
    fileName: 'atlas-health-logo-mono-white.svg',
    darkBg: true,
    preview: 'mono-white',
  },
  {
    id: 'horiz-png',
    format: 'PNG',
    titleEn: 'Horizontal PNG (Email & Docs)',
    titleEs: 'Horizontal PNG (Email y Docs)',
    descEn: 'High-res raster fallback when SVG is not supported.',
    descEs: 'Respaldo PNG alta resolución para email y documentos.',
    href: '/atlas-health-logo.png',
    fileName: 'atlas-health-logo.png',
    darkBg: false,
    preview: 'horizontal-light',
  },
  {
    id: 'wa-png',
    format: 'PNG',
    titleEn: 'Square PNG (WhatsApp / Social)',
    titleEs: 'Cuadrado PNG (WhatsApp / RRSS)',
    descEn: 'Optimized square avatar for WhatsApp Business & LinkedIn.',
    descEs: 'Avatar cuadrado optimizado para WhatsApp Business y LinkedIn.',
    href: '/atlas-health-logo-wa.png',
    fileName: 'atlas-health-logo-square.png',
    darkBg: false,
    preview: 'icon-only',
  },
];

export default function BrandbookClient({ initialLang = 'es', partnerName = '' }) {
  const [lang, setLang] = useState(initialLang === 'en' ? 'en' : 'es');
  const [copiedKey, setCopiedKey] = useState(null);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [sigName, setSigName] = useState('José Luis Zabala');
  const [sigRole, setSigRole] = useState('Managing Director · Clinical & B2B Supply');
  const [sigEmail, setSigEmail] = useState(BRAND_CONFIG.supportEmail);
  const [sigPhone, setSigPhone] = useState('+34 600 000 000');

  const isEs = lang === 'es';
  const partnerLabel = partnerName || 'Mediluxe';

  const buildCoBrandedLockupSvg = (dark = false) => {
    const safePartner = partnerLabel.replace(/[<>&"']/g, '').toUpperCase();
    const textMain = dark ? '#FFFFFF' : '#003666';
    const textPartner = dark ? '#FFFFFF' : '#0F172A';
    const textSecondary = dark ? '#38BDF8' : '#0284C7';
    const crossColor = dark ? '#38BDF8' : '#94A3B8';
    const bgRect = dark ? '<rect width="540" height="72" rx="10" fill="#003666" />' : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 72" width="540" height="72" role="img" aria-label="${safePartner} × Atlas Health Services">
  ${bgRect}
  <text x="24" y="45" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="800" letter-spacing="1.2" fill="${textPartner}">${safePartner}</text>
  <text x="176" y="44" font-family="Inter, sans-serif" font-size="22" font-weight="600" fill="${crossColor}">×</text>
  <g transform="translate(206, 12)">
    <path d="M10 40 L24 8 L38 40" stroke="${textMain}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    <path d="M15 27 L18 27 L20 22 L22 32 L24 20 L26 30 L28 27 L33 27" stroke="#00BCD4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    <circle cx="24" cy="8" r="2.1" fill="${textMain}" opacity="0.75" />
  </g>
  <text x="262" y="45" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="23" letter-spacing="-0.5">
    <tspan font-weight="800" fill="${textMain}">Atlas Health</tspan>
    <tspan font-weight="600" fill="${textSecondary}"> Services</tspan>
  </text>
</svg>`;
  };

  const handleDownloadLockupSvg = (dark = false) => {
    const svg = buildCoBrandedLockupSvg(dark);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = partnerLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `${slug}-x-atlas-health-lockup-${dark ? 'dark' : 'light'}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(isEs ? 'Lockup SVG descargado' : 'Lockup SVG downloaded');
  };

  const handleCopy = async (text, key, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(isEs ? `${label || text} copiado` : `${label || text} copied`);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      toast.error(isEs ? 'No se pudo copiar al portapapeles' : 'Could not copy to clipboard');
    }
  };

  const handleCopyLink = () => {
    const partnerQuery = partnerName ? `&partner=${encodeURIComponent(partnerName)}` : '';
    const shareUrl = `${BRAND_CONFIG.url}/brand?lang=${lang}${partnerQuery}`;
    handleCopy(shareUrl, 'share-url', isEs ? 'Enlace del Brandbook' : 'Brandbook link');
  };

  const handleDownloadBrandKitZip = async () => {
    if (downloadingZip) return;
    setDownloadingZip(true);
    const toastId = toast.loading(
      isEs ? 'Empaquetando Kit de Marca oficial (.ZIP)...' : 'Bundling official Brand Kit (.ZIP)...'
    );
    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      const logosFolder = zip.folder('logos');
      const tokensFolder = zip.folder('tokens');

      await Promise.all(
        LOGO_FILES.map(async (item) => {
          const res = await fetch(item.href);
          if (res.ok) {
            const blob = await res.blob();
            logosFolder.file(item.fileName, blob);
          }
        })
      );

      // Include vector co-branded lockups (light & dark) directly in the ZIP
      const partnerSlug = partnerLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      logosFolder.file(`${partnerSlug}-x-atlas-health-lockup-light.svg`, buildCoBrandedLockupSvg(false));
      logosFolder.file(`${partnerSlug}-x-atlas-health-lockup-dark.svg`, buildCoBrandedLockupSvg(true));

      // Include editable vector corporate templates (16:9 Deck Cover, A4 Letterhead & 85x55mm Business Card)
      const templatesFolder = zip.folder('templates');
      const templateFiles = [
        { href: '/brand/templates/atlas-slide-cover-16x9.svg', name: 'atlas-slide-cover-16x9.svg' },
        { href: '/brand/templates/atlas-letterhead-a4.svg', name: 'atlas-letterhead-a4.svg' },
      ];
      await Promise.all(
        templateFiles.map(async (tpl) => {
          const res = await fetch(tpl.href);
          if (res.ok) {
            templatesFolder.file(tpl.name, await res.blob());
          }
        })
      );
      templatesFolder.file('atlas-business-card-85x55mm.svg', buildBusinessCardSvg());

      const cssTokens = `:root {
  /* Atlas Health Services — Official Brand Tokens */
  --atlas-brand-navy: #003666;
  --atlas-brand-navy-dark: #002244;
  --atlas-brand-blue: #1A73E8;
  --atlas-brand-blue-hover: #1557B0;
  --atlas-brand-teal: #0D9488;
  --atlas-brand-cyan: #00BCD4;
  --atlas-brand-sky: #38BDF8;
  --atlas-surface-page: #F8FAFC;
  --atlas-surface-card: #FFFFFF;
  --atlas-surface-muted: #F1F5F9;
  --atlas-border-subtle: #E2E8F0;
  --atlas-border-control: #DADCE0;
  --atlas-ink-primary: #0F172A;
  --atlas-ink-secondary: #475569;
  --atlas-ink-control: #5F6368;
  --atlas-font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --atlas-font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
}
`;
      tokensFolder.file('atlas-brand-tokens.css', cssTokens);

      const jsonTokens = {
        brand: BRAND_CONFIG.name,
        domain: BRAND_CONFIG.domain,
        supportEmail: BRAND_CONFIG.supportEmail,
        coBrandingLockup: `${partnerLabel} × ${BRAND_CONFIG.name}`,
        colors: Object.fromEntries(
          PRIMARY_SWATCHES.map((s) => [
            s.token.replace('--atlas-', ''),
            { hex: s.hex, rgb: s.rgb, cmyk: s.cmyk, pantoneRef: s.pantone },
          ])
        ),
        neutrals: Object.fromEntries(
          NEUTRAL_SWATCHES.map((n) => [n.token.replace('--atlas-', ''), { hex: n.hex, rgb: n.rgb }])
        ),
        typography: {
          primarySans: { family: 'Inter', weights: [400, 500, 600, 700, 800], url: 'https://fonts.google.com/specimen/Inter' },
          technicalMono: { family: 'JetBrains Mono', weights: [400, 500, 600, 700], url: 'https://fonts.google.com/specimen/JetBrains+Mono' },
        },
      };
      tokensFolder.file('atlas-brand-tokens.json', JSON.stringify(jsonTokens, null, 2));

      const readme = `ATLAS HEALTH SERVICES — OFFICIAL BRAND KIT (V2.0)
====================================================================
Platform URL  : https://www.atlashealth-services.com
Brandbook URL : https://www.atlashealth-services.com/brand?lang=es
Contact Email : info@atlashealth-services.com
Co-Branding   : ${partnerLabel} × Atlas Health Services

1. PRIMARY & SECONDARY COLORS
- Primary   : Atlas Deep Navy    | HEX #003666 | RGB(0, 54, 102)    | CMYK(100, 47, 0, 60) | Pantone 295 C
- Secondary : Atlas Clinical Blue| HEX #1A73E8 | RGB(26, 115, 232)  | CMYK(89, 50, 0, 9)   | Pantone 2727 C
- Clinical  : Medical Teal       | HEX #0D9488 | RGB(13, 148, 136)  | CMYK(91, 0, 8, 42)   | Pantone 3282 C
- EKG Mark  : EKG Pulse Cyan     | HEX #00BCD4 | RGB(0, 188, 212)   | CMYK(100, 11, 0, 17) | Pantone 3125 C
- Dark UI   : Clinical Sky       | HEX #38BDF8 | RGB(56, 189, 248)  | CMYK(77, 24, 0, 3)   | Pantone 298 C

2. TYPOGRAPHY (Google Fonts — Open Source)
- Primary Sans-Serif : Inter (400, 500, 600, 700, 800) -> https://fonts.google.com/specimen/Inter
- Technical Monospace: JetBrains Mono (400, 500, 600, 700) -> https://fonts.google.com/specimen/JetBrains+Mono

3. LOGOS INCLUDED (/logos/)
- Always prefer SVG vectors for web, presentations, and print.
- Use PNG files only for email signatures, WhatsApp Business, and tools that block SVG.
`;
      zip.file('README-BRAND-SPEC.txt', readme);

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = partnerName
        ? `Atlas-Health-Services-x-${partnerName.replace(/\s+/g, '-')}-Brand-Kit.zip`
        : 'Atlas-Health-Services-Brand-Kit.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(
        isEs ? 'Kit de Marca (.ZIP) descargado con SVG, PNG y tokens' : 'Brand Kit (.ZIP) downloaded with SVG, PNG & tokens',
        { id: toastId }
      );
    } catch {
      toast.error(isEs ? 'Error al generar el archivo ZIP' : 'Could not generate ZIP archive', { id: toastId });
    } finally {
      setDownloadingZip(false);
    }
  };

  const buildBusinessCardSvg = () => {
    const safeName = (sigName.trim() || 'Atlas Health Services').replace(/[<>&"']/g, '');
    const safeRole = (sigRole.trim() || 'Institutional Clinical & B2B Supply').replace(/[<>&"']/g, '');
    const safeEmail = (sigEmail.trim() || BRAND_CONFIG.supportEmail).replace(/[<>&"']/g, '');
    const safePhone = (sigPhone.trim() || '').replace(/[<>&"']/g, '');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 220" width="340" height="220" role="img" aria-label="Atlas Health Services Business Card 85x55mm">
  <rect width="340" height="220" rx="10" fill="#003666" />
  <rect x="0" y="0" width="8" height="220" fill="#1A73E8" />
  <g transform="translate(24, 22) scale(0.75)">
    <path d="M10 40 L24 8 L38 40" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    <path d="M15 27 L18 27 L20 22 L22 32 L24 20 L26 30 L28 27 L33 27" stroke="#00BCD4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    <circle cx="24" cy="8" r="2.1" fill="#FFFFFF" opacity="0.85" />
    <text x="56" y="34" font-family="Inter, -apple-system, sans-serif" font-size="22" letter-spacing="-0.5">
      <tspan font-weight="800" fill="#FFFFFF">Atlas Health</tspan>
      <tspan font-weight="600" fill="#38BDF8"> Services</tspan>
    </text>
  </g>
  <line x1="24" y1="74" x2="316" y2="74" stroke="rgba(148,163,184,0.28)" stroke-width="1" />
  <text x="24" y="108" font-family="Inter, -apple-system, sans-serif" font-size="16" font-weight="800" fill="#FFFFFF">${safeName}</text>
  <text x="24" y="128" font-family="Inter, -apple-system, sans-serif" font-size="10.5" font-weight="500" fill="#CBD5E1">${safeRole}</text>
  <text x="24" y="168" font-family="JetBrains Mono, monospace" font-size="10" fill="#38BDF8">${safeEmail}</text>
  ${safePhone ? `<text x="24" y="184" font-family="JetBrains Mono, monospace" font-size="10" fill="#E2E8F0">${safePhone}</text>` : ''}
  <text x="24" y="202" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#94A3B8">www.atlashealth-services.com</text>
</svg>`;
  };

  const handleDownloadBusinessCardSvg = () => {
    const svg = buildBusinessCardSvg();
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'atlas-health-business-card-85x55mm.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(isEs ? 'Tarjeta de Visita 85×55 mm (SVG) descargada' : 'Business Card 85×55 mm (SVG) downloaded');
  };

  const buildEmailSignatureHtml = () => {
    const safeName = sigName.trim() || 'Atlas Health Services';
    const safeRole = sigRole.trim();
    const safeEmail = sigEmail.trim() || BRAND_CONFIG.supportEmail;
    const safePhone = sigPhone.trim();
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #0F172A; border-collapse: collapse;">
  <tr>
    <td style="padding-right: 16px; border-right: 3px solid #003666; vertical-align: middle;">
      <img src="https://www.atlashealth-services.com/atlas-health-logo-wa.png" alt="Atlas Health Services" width="56" height="56" style="display: block; border-radius: 10px;" />
    </td>
    <td style="padding-left: 16px; vertical-align: middle;">
      <div style="font-size: 15px; font-weight: 800; color: #003666; line-height: 1.25;">${safeName}</div>
      ${safeRole ? `<div style="font-size: 12px; font-weight: 600; color: #475569; margin-top: 2px;">${safeRole}</div>` : ''}
      <div style="font-size: 12px; font-weight: 700; color: #1A73E8; margin-top: 6px;">Atlas Health Services</div>
      <div style="font-size: 11.5px; color: #5F6368; margin-top: 3px;">
        <a href="mailto:${safeEmail}" style="color: #003666; text-decoration: none;">${safeEmail}</a>${safePhone ? ` &nbsp;·&nbsp; ${safePhone}` : ''} &nbsp;·&nbsp; <a href="https://www.atlashealth-services.com" style="color: #1A73E8; text-decoration: none;">atlashealth-services.com</a>
      </div>
    </td>
  </tr>
</table>`;
  };

  const handleCopySignatureHtml = async () => {
    const html = buildEmailSignatureHtml();
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const blobHtml = new Blob([html], { type: 'text/html' });
        const blobText = new Blob([`${sigName} — ${sigRole}\nAtlas Health Services · ${sigEmail} · ${BRAND_CONFIG.url}`], { type: 'text/plain' });
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': blobHtml, 'text/plain': blobText })]);
      } else {
        await navigator.clipboard.writeText(html);
      }
      setCopiedKey('email-sig');
      toast.success(isEs ? 'Firma HTML copiada (pega directo en Gmail / Outlook)' : 'HTML Signature copied (paste directly into Gmail / Outlook)');
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      await handleCopy(html, 'email-sig', isEs ? 'Código HTML de firma' : 'Signature HTML code');
    }
  };

  return (
    <div className="atlas-page-bg">
      <style>{`
        .bb-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
        .bb-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
        .bb-grid-5 { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.85rem; }
        .bb-grid-7 { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.65rem; }
        @media (max-width: 1024px) {
          .bb-grid-5 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .bb-grid-7 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
          .bb-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 768px) {
          .bb-grid-2, .bb-grid-3, .bb-grid-5 { grid-template-columns: 1fr; }
          .bb-grid-7 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media print {
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          .bb-no-print, header, footer, nav { display: none !important; }
          .atlas-page-bg { background: #ffffff !important; }
          .atlas-page-shell { max-width: 100% !important; padding: 0 !important; }
          .atlas-card { break-inside: avoid; box-shadow: none !important; border: 1px solid #cbd5e1 !important; }
          @page { size: A4 portrait; margin: 12mm; }
        }
      `}</style>

      <div className="bb-no-print">
        <PublicUnifiedHeader />
      </div>

      <main className="atlas-page-shell" style={{ paddingTop: '1.25rem', paddingBottom: '4rem' }}>
        {/* Compact GCP Hero Header */}
        <section className="atlas-hero-card" style={{ marginBottom: '1.25rem' }}>
          <div className="atlas-hero-row">
            <div className="atlas-hero-identity">
              <div className="atlas-hero-eyebrow">
                <span className="atlas-hero-pill-primary">
                  <ShieldCheck size={11} />
                  {isEs ? 'BRANDBOOK OFICIAL · V2.0' : 'OFFICIAL BRANDBOOK · V2.0'}
                </span>
                {partnerName && (
                  <span className="atlas-hero-pill-secondary">
                    {partnerName} × Atlas Health Services
                  </span>
                )}
                <span className="atlas-hero-pill-meta">
                  <span className="atlas-hero-pill-meta-lbl">SSOT</span>
                  {BRAND_CONFIG.domain}
                </span>
              </div>
              <h1 className="atlas-hero-title">
                {partnerName
                  ? (isEs
                      ? `Manual de Identidad Visual — ${partnerName} × Atlas Health Services`
                      : `Visual Identity & Brandbook — ${partnerName} × Atlas Health Services`)
                  : (isEs
                      ? 'Manual de Identidad Visual — Atlas Health Services'
                      : 'Visual Identity & Brandbook — Atlas Health Services')}
              </h1>
              <p className="atlas-hero-subtitle">
                {isEs
                  ? 'Logotipos vectoriales SVG, paleta principal y secundaria (HEX · RGB · CMYK · Pantone), tipografía oficial Inter y JetBrains Mono, kit descargable en ZIP y PDF A4 listo para diseño, web e imprenta.'
                  : 'Master SVG vector logos, primary & secondary color palette (HEX · RGB · CMYK · Pantone), official Inter & JetBrains Mono typography, 1-click ZIP Brand Kit, and A4 PDF ready for digital & print.'}
              </p>
            </div>

            <div className="atlas-hero-actions bb-no-print">
              <button
                type="button"
                className="gcp-btn-secondary"
                onClick={() => setLang(isEs ? 'en' : 'es')}
                style={{ minHeight: '36px', padding: '0 12px' }}
              >
                <Globe size={15} />
                {isEs ? 'EN' : 'ES'}
              </button>
              <button
                type="button"
                className="gcp-btn-secondary"
                onClick={handleCopyLink}
                style={{ minHeight: '36px', padding: '0 12px' }}
              >
                {copiedKey === 'share-url' ? <Check size={15} /> : <Copy size={15} />}
                {isEs ? 'Copiar enlace' : 'Copy link'}
              </button>
              <button
                type="button"
                className="gcp-btn-secondary"
                onClick={() => window.print()}
                style={{ minHeight: '36px', padding: '0 12px' }}
              >
                <Printer size={15} />
                {isEs ? 'PDF A4' : 'A4 PDF'}
              </button>
              <button
                type="button"
                className="gcp-btn-primary"
                disabled={downloadingZip}
                onClick={handleDownloadBrandKitZip}
                style={{ minHeight: '36px', padding: '0 14px', backgroundColor: '#003666' }}
              >
                <Package size={15} />
                {downloadingZip
                  ? (isEs ? 'Generando ZIP...' : 'Bundling ZIP...')
                  : (isEs ? 'Descargar Kit Completo (.ZIP)' : 'Download Full Kit (.ZIP)')}
              </button>
            </div>
          </div>
        </section>

        {/* Quick Executive Spec Strip (4 KPI Cards) */}
        <section className="atlas-kpi-grid" style={{ marginBottom: '1.5rem' }}>
          <div className="atlas-card" style={{ padding: '0.9rem 1rem' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em' }}>
              {isEs ? 'Color Principal' : 'Primary Color'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
              <span style={{ width: 16, height: 16, borderRadius: 4, background: '#003666', display: 'inline-block', border: '1px solid #002244' }} />
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', fontFamily: 'var(--atlas-font-mono)' }}>#003666</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '4px' }}>Atlas Deep Navy · Pantone 295 C</div>
          </div>

          <div className="atlas-card" style={{ padding: '0.9rem 1rem' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em' }}>
              {isEs ? 'Color Secundario' : 'Secondary Color'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
              <span style={{ width: 16, height: 16, borderRadius: 4, background: '#1A73E8', display: 'inline-block' }} />
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', fontFamily: 'var(--atlas-font-mono)' }}>#1A73E8</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '4px' }}>Atlas Clinical Blue · Pantone 2727 C</div>
          </div>

          <div className="atlas-card" style={{ padding: '0.9rem 1rem' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em' }}>
              {isEs ? 'Tipografía Oficial' : 'Official Typography'}
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginTop: '6px' }}>Inter + JetBrains Mono</div>
            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '4px' }}>Google Fonts · Open Source</div>
          </div>

          <div className="atlas-card" style={{ padding: '0.9rem 1rem' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.05em' }}>
              {isEs ? 'Formato Maestro Logo' : 'Master Logo Format'}
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginTop: '6px' }}>SVG Vector + PNG</div>
            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '4px' }}>
              {isEs ? '6 logos + CSS/JSON tokens en .ZIP' : '6 logos + CSS/JSON tokens in .ZIP'}
            </div>
          </div>
        </section>

        <div className="atlas-section-stack">
          {/* SECTION 1: OFFICIAL SVG LOGO KIT */}
          <section className="atlas-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={18} color="#003666" />
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#003666' }}>
                  {isEs ? '1. Logotipo Oficial y Kit Vectorial (SVG)' : '1. Official Logo & Vector Kit (SVG)'}
                </h2>
              </div>
              <StatusBadge status="active" customLabel={isEs ? 'Prioridad SVG Vectorial' : 'SVG Vector First'} />
            </div>

            <div className="bb-grid-3">
              {LOGO_FILES.map((item) => (
                <div
                  key={item.id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    background: '#ffffff',
                  }}
                >
                  <div
                    style={{
                      height: '112px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '1rem',
                      background: item.darkBg
                        ? 'linear-gradient(135deg, #002244 0%, #003666 100%)'
                        : '#f8fafc',
                      borderBottom: '1px solid #e2e8f0',
                    }}
                  >
                    {item.preview === 'horizontal-light' && <BrandLogo variant="dark" size="compact" />}
                    {item.preview === 'horizontal-dark' && <BrandLogo variant="light" size="compact" />}
                    {item.preview === 'icon-only' && <AtlasHealthLogo size={54} variant="dark" />}
                    {item.preview === 'badge-svg' && (
                      <img src="/favicon.svg" alt="Atlas App Icon SVG" width={54} height={54} style={{ display: 'block' }} />
                    )}
                    {item.preview === 'mono-black' && (
                      <img src="/brand/atlas-logo-mono-black.svg" alt="Atlas Monochrome Black SVG" style={{ maxWidth: '100%', height: '38px' }} />
                    )}
                    {item.preview === 'mono-white' && (
                      <img src="/brand/atlas-logo-mono-white.svg" alt="Atlas Monochrome White SVG" style={{ maxWidth: '100%', height: '38px' }} />
                    )}
                  </div>

                  <div style={{ padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <strong style={{ fontSize: '0.84rem', color: '#0f172a' }}>
                        {isEs ? item.titleEs : item.titleEn}
                      </strong>
                      <span
                        className={`gcp-pill-base gcp-pill-sm ${item.format === 'SVG' ? 'gcp-pill-blue' : 'gcp-pill-slate'}`}
                      >
                        {item.format}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b', lineHeight: 1.4, flex: 1 }}>
                      {isEs ? item.descEs : item.descEn}
                    </p>
                    <a
                      href={item.href}
                      download={item.fileName}
                      className="gcp-btn-secondary bb-no-print"
                      style={{ marginTop: '0.5rem', minHeight: '34px', fontSize: '0.76rem', width: '100%', textDecoration: 'none' }}
                    >
                      <Download size={14} />
                      {isEs ? `Descargar ${item.format}` : `Download ${item.format}`}
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {/* Visual Do / Don't Governance */}
            <div className="bb-grid-2" style={{ marginTop: '1rem' }}>
              <div style={{ padding: '0.85rem 1rem', borderRadius: '8px', background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: '0.78rem', color: '#14532d', lineHeight: 1.5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, marginBottom: '4px' }}>
                  <CheckCircle2 size={15} color="#15803d" />
                  {isEs ? 'Uso Correcto (Do)' : 'Correct Usage (Do)'}
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                  <li>{isEs ? 'Usar siempre los archivos SVG en web, decks e imprenta.' : 'Always use master SVG files for web, decks, and print.'}</li>
                  <li>{isEs ? 'Respetar un margen libre mínimo igual a la altura del isotipo "A".' : 'Maintain clear space equal to at least the height of the "A" isotype.'}</li>
                  <li>{isEs ? 'Aplicar la versión invertida sobre fondos Navy (#003666) u oscuros.' : 'Use the inverted light version on Navy (#003666) or dark surfaces.'}</li>
                </ul>
              </div>
              <div style={{ padding: '0.85rem 1rem', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', fontSize: '0.78rem', color: '#7f1d1d', lineHeight: 1.5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, marginBottom: '4px' }}>
                  <XCircle size={15} color="#b91c1c" />
                  {isEs ? 'Uso Incorrecto (Don’t)' : 'Incorrect Usage (Don’t)'}
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                  <li>{isEs ? 'No recolorear el isotipo ni sustituir el cyan EKG (#00BCD4).' : 'Never recolor the isotype or alter the EKG cyan crossbar (#00BCD4).'}</li>
                  <li>{isEs ? 'No estirar, rotar ni aplicar sombras difusas o contornos externos.' : 'Never stretch, rotate, or add drop shadows or outer glows.'}</li>
                  <li>{isEs ? 'No colocar la versión oscura sobre fotografías sin contraste suficiente.' : 'Never place the dark wordmark on low-contrast photography.'}</li>
                </ul>
              </div>
            </div>
          </section>

          {/* SECTION 2: COLOR SYSTEM (DIGITAL + PRINT) */}
          <section className="atlas-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Palette size={18} color="#003666" />
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#003666' }}>
                  {isEs ? '2. Paleta de Colores Digital e Imprenta (Clic para copiar HEX)' : '2. Digital & Print Color Palette (Click to copy HEX)'}
                </h2>
              </div>
              <span style={{ fontSize: '0.74rem', color: '#64748b' }}>HEX · RGB · CMYK · Pantone Ref · WCAG</span>
            </div>

            <div className="bb-grid-5">
              {PRIMARY_SWATCHES.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => handleCopy(swatch.hex, swatch.hex, swatch.nameEn)}
                  style={{
                    textAlign: 'left',
                    padding: 0,
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    background: '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    style={{
                      height: '76px',
                      backgroundColor: swatch.hex,
                      padding: '10px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      color: swatch.darkText ? '#0f172a' : '#ffffff',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <span style={{ fontFamily: 'var(--atlas-font-mono)', fontSize: '0.82rem', fontWeight: 700 }}>
                        {swatch.hex}
                      </span>
                      {copiedKey === swatch.hex ? <Check size={15} /> : <Copy size={14} style={{ opacity: 0.8 }} />}
                    </div>
                    <span style={{ fontSize: '0.62rem', fontWeight: 700, opacity: 0.9 }}>
                      {swatch.contrast}
                    </span>
                  </div>
                  <div style={{ padding: '0.7rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <strong style={{ fontSize: '0.8rem', color: '#0f172a' }}>
                      {isEs ? swatch.nameEs : swatch.nameEn}
                    </strong>
                    <span style={{ fontSize: '0.69rem', color: '#64748b', lineHeight: 1.35, marginBottom: '4px' }}>
                      {isEs ? swatch.roleEs : swatch.roleEn}
                    </span>
                    <span style={{ fontSize: '0.65rem', color: '#475569', fontFamily: 'var(--atlas-font-mono)' }}>
                      RGB: {swatch.rgb}
                    </span>
                    <span style={{ fontSize: '0.65rem', color: '#475569', fontFamily: 'var(--atlas-font-mono)' }}>
                      CMYK: {swatch.cmyk}
                    </span>
                    <span style={{ fontSize: '0.65rem', color: '#003666', fontFamily: 'var(--atlas-font-mono)', fontWeight: 700 }}>
                      PMS: {swatch.pantone}
                    </span>
                    <span style={{ fontSize: '0.63rem', color: '#1A73E8', fontFamily: 'var(--atlas-font-mono)', marginTop: '2px' }}>
                      var({swatch.token})
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div style={{ marginTop: '1.1rem' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? 'Escala Neutra y Superficies' : 'Neutral & Surface Scale'}
              </div>
              <div className="bb-grid-7">
                {NEUTRAL_SWATCHES.map((n) => (
                  <button
                    key={n.hex}
                    type="button"
                    onClick={() => handleCopy(n.hex, n.hex, n.name)}
                    style={{
                      textAlign: 'left',
                      padding: 0,
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      background: '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ height: '38px', background: n.hex, borderBottom: '1px solid #e2e8f0' }} />
                    <div style={{ padding: '6px 8px' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0f172a' }}>{n.name}</div>
                      <div style={{ fontSize: '0.66rem', fontFamily: 'var(--atlas-font-mono)', color: '#64748b' }}>{n.hex}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 3: TYPOGRAPHY */}
          <section className="atlas-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Type size={18} color="#003666" />
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#003666' }}>
                  {isEs ? '3. Tipografía Oficial' : '3. Official Typography'}
                </h2>
              </div>
              <div className="bb-no-print" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <a
                  href="https://fonts.google.com/specimen/Inter"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gcp-btn-secondary"
                  style={{ minHeight: '30px', padding: '0 10px', fontSize: '0.74rem', textDecoration: 'none' }}
                >
                  Inter (Google Fonts) <ExternalLink size={12} />
                </a>
                <a
                  href="https://fonts.google.com/specimen/JetBrains+Mono"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gcp-btn-secondary"
                  style={{ minHeight: '30px', padding: '0 10px', fontSize: '0.74rem', textDecoration: 'none' }}
                >
                  JetBrains Mono <ExternalLink size={12} />
                </a>
              </div>
            </div>

            <div className="bb-grid-2">
              <div style={{ padding: '1rem', border: '1px solid #e2e8f0', borderRadius: '10px', background: '#f8fafc' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: '#1A73E8', letterSpacing: '0.06em' }}>
                  {isEs ? 'Tipografía Primaria · Inter (Pesos 400–800)' : 'Primary Sans-Serif · Inter (Weights 400–800)'}
                </div>
                <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#003666', letterSpacing: '-0.025em', margin: '0.35rem 0' }}>
                  Aa Bb Cc 123
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '0.75rem' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                    Heading 800 — Precision Peptide & Clinical Intelligence
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#334155' }}>
                    Subheading 600 — Institutional EU GMP & cGMP Formularies
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 400, color: '#475569', lineHeight: 1.5 }}>
                    Body 400 — Standardized clinical protocols, analytical purity verification, and direct supply schedules for licensed clinics.
                  </div>
                </div>
              </div>

              <div style={{ padding: '1rem', border: '1px solid #e2e8f0', borderRadius: '10px', background: '#f8fafc' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: '#0D9488', letterSpacing: '0.06em' }}>
                  {isEs ? 'Tipografía Técnica · JetBrains Mono (400–700)' : 'Technical Monospace · JetBrains Mono (400–700)'}
                </div>
                <div style={{ fontSize: '1.85rem', fontWeight: 700, color: '#0f172a', fontFamily: 'var(--atlas-font-mono)', margin: '0.45rem 0' }}>
                  AS-MED-BP02-2611
                </div>
                <p style={{ margin: '0.5rem 0 0.75rem 0', fontSize: '0.8rem', color: '#475569', lineHeight: 1.45 }}>
                  {isEs
                    ? 'Reservada para códigos SKU, lotes de fabricación, números CAS, tarifas numéricas tabulares (tabular-nums) e IDs copiables.'
                    : 'Reserved for SKU codes, batch/lot numbers, CAS registries, tabular pricing figures (tabular-nums), and copyable technical IDs.'}
                </p>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <CopyableId value="AS-MED-BP02-2611" />
                  <CopyableId value="CAS 137525-51-0" />
                  <CopyableId value="RX-2026-0148" />
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 4: GOOGLE CLOUD UX COMPONENTS & BRAND ARCHITECTURE (ATLAS x MEDILUXE) */}
          <section className="atlas-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <Layers size={18} color="#003666" />
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#003666' }}>
                {isEs ? '4. Sistema UI (Google Cloud UX) y Co-Branding Institucional' : '4. UI Component Standards (Google Cloud UX) & Institutional Co-Branding'}
              </h2>
            </div>

            <div className="bb-grid-2">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: '0.45rem', textTransform: 'uppercase' }}>
                    {isEs ? 'Botones Monocromáticos (Reglas #40 y #57)' : 'Monochrome Buttons (Rules #40 & #57)'}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button type="button" className="gcp-btn-primary" style={{ minHeight: '36px' }}>
                      {isEs ? 'Acción Primaria (1 por vista)' : 'Primary CTA (1 per view)'}
                    </button>
                    <button type="button" className="gcp-btn-secondary" style={{ minHeight: '36px' }}>
                      {isEs ? 'Acción Secundaria' : 'Secondary Action'}
                    </button>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: '0.45rem', textTransform: 'uppercase' }}>
                    {isEs ? 'Taxonomía Semántica de Estados (Regla #8)' : 'Semantic Status Badges (Rule #8)'}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <StatusBadge status="active" />
                    <StatusBadge status="pending" />
                    <StatusBadge status="po_created" customLabel="Synced / PO" />
                    <StatusBadge status="rejected" />
                    <StatusBadge status="archived" />
                  </div>
                </div>
              </div>

              <div style={{ padding: '1rem', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#003666', marginBottom: '0.4rem' }}>
                  {isEs ? `Arquitectura de Marca · ${partnerLabel} × Atlas Health Services` : `Brand Architecture · ${partnerLabel} × Atlas Health Services`}
                </div>
                <p style={{ margin: '0 0 0.7rem 0', fontSize: '0.78rem', color: '#475569', lineHeight: 1.5 }}>
                  {isEs
                    ? `Atlas Health Services es la plataforma institucional de inteligencia clínica, protocolos y suministro B2B (atlashealth-services.com). En materiales comerciales junto a ${partnerLabel}, Atlas actúa como marca matriz técnica y de trazabilidad bajo este lockup oficial:`
                    : `Atlas Health Services is the institutional clinical intelligence, protocol, and B2B supply platform (atlashealth-services.com). Across commercial materials alongside ${partnerLabel}, Atlas serves as the master technical & traceability brand under this official lockup:`}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '0.65rem', borderRadius: '8px', background: '#ffffff', border: '1px solid #dadce0' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a', letterSpacing: '0.02em' }}>{partnerLabel.toUpperCase()}</span>
                    <span style={{ color: '#94a3b8', fontWeight: 600 }}>×</span>
                    <BrandLogo variant="dark" size="compact" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '0.65rem', borderRadius: '8px', background: '#003666', border: '1px solid #002244' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#ffffff', letterSpacing: '0.02em' }}>{partnerLabel.toUpperCase()}</span>
                    <span style={{ color: '#38bdf8', fontWeight: 600 }}>×</span>
                    <BrandLogo variant="light" size="compact" />
                  </div>
                </div>
                <div className="bb-no-print" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '0.65rem' }}>
                  <button
                    type="button"
                    className="gcp-btn-secondary"
                    onClick={() => handleDownloadLockupSvg(false)}
                    style={{ minHeight: '32px', padding: '0 10px', fontSize: '0.73rem', flex: 1 }}
                  >
                    <Download size={13} />
                    {isEs ? 'Lockup Claro (SVG)' : 'Light Lockup (SVG)'}
                  </button>
                  <button
                    type="button"
                    className="gcp-btn-secondary"
                    onClick={() => handleDownloadLockupSvg(true)}
                    style={{ minHeight: '32px', padding: '0 10px', fontSize: '0.73rem', flex: 1 }}
                  >
                    <Download size={13} />
                    {isEs ? 'Lockup Oscuro (SVG)' : 'Dark Lockup (SVG)'}
                  </button>
                </div>
                <div style={{ marginTop: '0.6rem', fontSize: '0.74rem', color: '#64748b' }}>
                  {isEs ? 'Contacto institucional oficial:' : 'Official institutional contact:'}{' '}
                  <strong style={{ color: '#003666' }}>{BRAND_CONFIG.supportEmail}</strong> · {BRAND_CONFIG.domain}
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 5: TONE OF VOICE & PRINT / PACKAGING MINIMUM SIZES */}
          <section className="atlas-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <ShieldCheck size={18} color="#003666" />
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#003666' }}>
                {isEs ? '5. Tono de Voz Editorial y Especificaciones de Imprenta / Packaging' : '5. Editorial Tone of Voice & Print / Packaging Specs'}
              </h2>
            </div>

            <div className="bb-grid-2">
              <div style={{ padding: '0.95rem 1rem', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '0.79rem', color: '#334155', lineHeight: 1.55 }}>
                <div style={{ fontWeight: 800, color: '#003666', marginBottom: '6px' }}>
                  {isEs ? 'Voz Clínica e Institucional' : 'Clinical & Institutional Voice'}
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                  <li><strong>{isEs ? 'Sí usar:' : 'Use:'}</strong> {isEs ? 'Precisión analítica, trazabilidad EU GMP / cGMP, evidencia clínica, suministro institucional verificado.' : 'Analytical precision, EU GMP / cGMP traceability, clinical evidence, verified institutional supply.'}</li>
                  <li><strong>{isEs ? 'Evitar:' : 'Avoid:'}</strong> {isEs ? 'Reclamos comerciales agresivos ("milagroso", "oferta flash"), emojis en documentos técnicos o promesas terapéuticas no respaldadas.' : 'Aggressive marketing claims ("miracle", "flash sale"), emojis in technical documents, or unsupported therapeutic promises.'}</li>
                  <li><strong>{isEs ? 'Formato numérico:' : 'Numeric format:'}</strong> {isEs ? 'Usar JetBrains Mono y cifras tabulares para dosis (mg/mcg), pureza (≥99.0% HPLC) y lotes.' : 'Use JetBrains Mono and tabular numerals for dosages (mg/mcg), purity (≥99.0% HPLC), and batch codes.'}</li>
                </ul>
              </div>

              <div style={{ padding: '0.95rem 1rem', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '0.79rem', color: '#334155', lineHeight: 1.55 }}>
                <div style={{ fontWeight: 800, color: '#003666', marginBottom: '6px' }}>
                  {isEs ? 'Tamaños Mínimos e Imprenta (Packaging / Etiquetas)' : 'Minimum Sizes & Print Specs (Packaging / Labels)'}
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                  <li><strong>{isEs ? 'Logo horizontal mínimo:' : 'Min horizontal logo:'}</strong> {isEs ? '24 mm en imprenta / 120 px en digital.' : '24 mm in print / 120 px digital.'}</li>
                  <li><strong>{isEs ? 'Isotipo solo ("A" EKG):' : 'Min isotype ("A" EKG):'}</strong> {isEs ? '10 mm en imprenta / 24 px en digital.' : '10 mm in print / 24 px digital.'}</li>
                  <li><strong>{isEs ? 'Etiquetas térmicas / 1 tinta:' : 'Thermal labels / 1-ink:'}</strong> {isEs ? 'Usar exclusivamente atlas-health-logo-mono-black.svg (incluido en el .ZIP).' : 'Use atlas-health-logo-mono-black.svg exclusively (included in the .ZIP).'}</li>
                  <li><strong>{isEs ? 'Resolución y color:' : 'Resolution & color:'}</strong> {isEs ? 'Vector SVG preferente; si se rasteriza, mínimo 300 DPI en CMYK (Pantone 295 C / 2727 C).' : 'Vector SVG preferred; if rasterized, minimum 300 DPI CMYK (Pantone 295 C / 2727 C).'}</li>
                </ul>
              </div>
            </div>
          </section>

          {/* SECTION 6: INTERACTIVE EMAIL SIGNATURE GENERATOR */}
          <section className="atlas-card bb-no-print" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Mail size={18} color="#003666" />
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#003666' }}>
                  {isEs ? '6. Generador de Firma de Email Institucional' : '6. Institutional Email Signature Generator'}
                </h2>
              </div>
              <div className="bb-no-print" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <a
                  href="/brand/templates/atlas-slide-cover-16x9.svg"
                  download="atlas-slide-cover-16x9.svg"
                  className="gcp-btn-secondary"
                  style={{ minHeight: '34px', padding: '0 12px', fontSize: '0.76rem', textDecoration: 'none' }}
                >
                  <Download size={14} />
                  {isEs ? 'Portada Deck 16:9 (SVG)' : '16:9 Deck Cover (SVG)'}
                </a>
                <a
                  href="/brand/templates/atlas-letterhead-a4.svg"
                  download="atlas-letterhead-a4.svg"
                  className="gcp-btn-secondary"
                  style={{ minHeight: '34px', padding: '0 12px', fontSize: '0.76rem', textDecoration: 'none' }}
                >
                  <Download size={14} />
                  {isEs ? 'Membrete A4 (SVG)' : 'A4 Letterhead (SVG)'}
                </a>
                <button
                  type="button"
                  className="gcp-btn-secondary"
                  onClick={handleDownloadBusinessCardSvg}
                  style={{ minHeight: '34px', padding: '0 12px', fontSize: '0.76rem' }}
                >
                  <Download size={14} />
                  {isEs ? 'Tarjeta 85×55 mm (SVG)' : 'Business Card (SVG)'}
                </button>
                <button
                  type="button"
                  className="gcp-btn-primary"
                  onClick={handleCopySignatureHtml}
                  style={{ minHeight: '34px', padding: '0 14px', fontSize: '0.78rem', backgroundColor: '#003666' }}
                >
                  {copiedKey === 'email-sig' ? <Check size={14} /> : <Copy size={14} />}
                  {isEs ? 'Copiar Firma Email' : 'Copy Email Signature'}
                </button>
              </div>
            </div>

            <div className="bb-grid-2">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.65rem' }}>
                <input
                  type="text"
                  value={sigName}
                  onChange={(e) => setSigName(e.target.value)}
                  placeholder={isEs ? 'Nombre completo' : 'Full Name'}
                  style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #dadce0', fontSize: '0.84rem' }}
                />
                <input
                  type="text"
                  value={sigRole}
                  onChange={(e) => setSigRole(e.target.value)}
                  placeholder={isEs ? 'Cargo / Departamento' : 'Role / Title'}
                  style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #dadce0', fontSize: '0.84rem' }}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                  <input
                    type="email"
                    value={sigEmail}
                    onChange={(e) => setSigEmail(e.target.value)}
                    placeholder="info@atlashealth-services.com"
                    style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #dadce0', fontSize: '0.84rem' }}
                  />
                  <input
                    type="text"
                    value={sigPhone}
                    onChange={(e) => setSigPhone(e.target.value)}
                    placeholder="+34 600 000 000"
                    style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #dadce0', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div
                style={{
                  padding: '1rem 1.25rem',
                  borderRadius: '10px',
                  border: '1px dashed #cbd5e1',
                  background: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                }}
                dangerouslySetInnerHTML={{ __html: buildEmailSignatureHtml() }}
              />
            </div>
          </section>

          {/* PHARMACEUTICAL DOCUMENT CONTROL BLOCK (VISIBLE ON SCREEN & PRINT A4) */}
          <section
            style={{
              padding: '0.85rem 1.1rem',
              borderRadius: '10px',
              background: '#ffffff',
              border: '1px solid #dadce0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
              fontSize: '0.73rem',
              color: '#475569',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'var(--atlas-font-mono)', fontWeight: 700, color: '#003666' }}>
                DOC ID: AHS-BRAND-2026-V2
              </span>
              <span>·</span>
              <span>{isEs ? 'Estado: Aprobado para Distribución Externa' : 'Status: Approved for External Distribution'}</span>
              <span>·</span>
              <span>{BRAND_CONFIG.supportEmail}</span>
            </div>
            <div style={{ fontFamily: 'var(--atlas-font-mono)', fontSize: '0.7rem', color: '#64748b' }}>
              SSOT · {BRAND_CONFIG.url}/brand
            </div>
          </section>
        </div>
      </main>

      <div className="bb-no-print">
        <PublicUnifiedFooter lang={lang} />
      </div>
    </div>
  );
}
