/**
 * src/app/d/[code]/page.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Short Link Redirection & Read Tracking Engine (Read Receipts).
 * 
 * FEATURES:
 * - Detects every opening and marks readStatus: 'read'.
 * - Records timestamps, viewCount, IP, and UserAgent.
 * - Synchronizes with central CRM shared_records collection.
 * - Handles link revocation securely.
 * - Preserves discreet social preview metadata for WhatsApp/Telegram.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { redirect } from 'next/navigation';
import { headers, cookies } from 'next/headers';
import { adminDb } from '@/lib/firebaseAdmin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';

import { resolveSocialImage, resolveSocialContent, resolveMetadataLang } from '@/utils/socialImageResolver';
import { KNOWN_DOCTORS_DIRECTORY } from '@/services/doctorDirectoryService';
import { sanitizePrescriptionCode } from '@/lib/prescriptionSanitizer';

/**
 * Dynamic OpenGraph & Twitter Metadata for WhatsApp / Telegram / Social Previews.
 * Resolves exact compound, doctor practice portal, prescription, and localized language (EN/ES).
 */
export async function generateMetadata({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  const code = resolvedParams?.code;

  const [headersList, cookieStore] = await Promise.all([
    headers().catch(() => null),
    cookies().catch(() => null),
  ]);
  const acceptLanguage = headersList?.get?.('accept-language') || '';
  const cookieLang = cookieStore?.get?.('atlas_lang')?.value || '';

  let linkData = null;
  if (adminDb && code) {
    try {
      const snap = await adminDb.collection('datasheet_short_links').doc(code).get();
      if (snap.exists) {
        linkData = snap.data();
      }
    } catch (err) {
      console.warn('[d/[code]/generateMetadata] Error resolving short link metadata:', err.message);
    }
  }

  const lang = resolveMetadataLang({
    searchParams: resolvedSearch,
    linkData,
    targetUrl: linkData?.targetUrl,
    cookieLang,
    acceptLanguage,
  });
  const isEs = lang === 'es';

  let title = isEs
    ? 'Monografía Técnica Clínica y Referencia de Protocolos'
    : 'Clinical Technical Monograph & Protocol Reference';
  let description = isEs
    ? 'Referencia analítica verificada, especificaciones estandarizadas de dosificación y pautas de administración clínica. Documentación médica confidencial.'
    : 'Verified analytical reference, standardized dosing specifications, and clinical administration guidelines. Confidential medical reference.';
  let previewImage = `${BASE_URL}/api/og?topic=peptides&lang=${lang}`;
  let siteName = isEs ? 'Biblioteca de Referencia Clínica · Atlas Health' : 'Atlas Health Services';
  let ogType = 'article';

  if (linkData) {
    try {
      const targetUrl = linkData.targetUrl || '';
      const isDoctorLink = targetUrl.includes('/dr/') || targetUrl.includes('/doctor/') || linkData.assetType === 'doctor_portal' || Boolean(linkData.doctorName);
      const isRxLink = targetUrl.includes('/rx/') || linkData.assetType === 'prescription';

      if (isDoctorLink) {
        ogType = 'profile';
        title = isEs
          ? 'Portal Clínico de Práctica Médica · Atlas Health Services'
          : 'Physician Clinical Practice Portal · Atlas Health Services';
        description = isEs
          ? 'Portal digital oficial de consulta clínica. Los profesionales médicos autorizados pueden iniciar sesión para revisar dossiers y formulaciones.'
          : 'Official digital clinical practice portal. Authorized medical practitioners can sign in to view dossiers and compounding formulations.';
        previewImage = linkData.clinicLogo || linkData.logoUrl || `${BASE_URL}/api/og?topic=doctors&lang=${lang}`;
        siteName = isEs ? 'Plataforma Clínica Atlas Health' : 'Atlas Health Platform';
      } else if (isRxLink) {
        const rawRxCode = targetUrl.match(/\/rx\/([^/?#]+)/)?.[1] || code;
        const cleanRxCode = sanitizePrescriptionCode(rawRxCode);
        title = isEs
          ? `Prescripción Médica #${cleanRxCode} · Dossier Clínico de Tratamiento`
          : `Medical Prescription #${cleanRxCode} · Clinical Treatment Dossier`;
        description = isEs
          ? 'Monografía de formulación clínica verificada y protocolo posológico farmacéutico. Acceso autorizado para práctica médica.'
          : 'Verified clinical formulation monograph and pharmaceutical posology protocol. Authorized medical practice access.';
        previewImage = `${BASE_URL}/api/og?topic=rx&lang=${lang}`;
        siteName = isEs ? 'Prescripciones Clínicas Atlas Health' : 'Atlas Health Clinical Prescriptions';
      } else {
        const slug = linkData.slug || linkData.variant?.productId || '';
        let productData = null;

        if (adminDb && slug) {
          const prodSnap = await adminDb.collection('products').doc(slug).get().catch(() => null);
          if (prodSnap?.exists) {
            productData = { id: prodSnap.id, ...prodSnap.data() };
          }
        }

        const resolved = resolveSocialContent({
          product: productData,
          variant: linkData.variant,
          code,
          recipient: linkData.recipient,
          lang,
        });

        title = resolved.title || title;
        description = resolved.description || description;
        previewImage = resolveSocialImage(productData || slug, linkData.format || linkData.variant?.format, lang);
        siteName = isEs ? 'Biblioteca de Referencia Clínica' : 'Clinical Reference Library';
      }
    } catch (err) {
      console.warn('[d/[code]/generateMetadata] Error formatting short link metadata:', err.message);
    }
  }

  const isPng = previewImage.toLowerCase().endsWith('.png') || previewImage.includes('/api/og');
  const imageType = isPng ? 'image/png' : 'image/jpeg';
  const canonicalUrl = `${BASE_URL}/d/${code}${resolvedSearch?.lang ? `?lang=${lang}` : ''}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: `${BASE_URL}/d/${code}?lang=en`,
        es: `${BASE_URL}/d/${code}?lang=es`,
      },
    },
    openGraph: {
      title,
      description,
      type: ogType || 'article',
      siteName: siteName || 'Atlas Health Services',
      url: canonicalUrl,
      locale: isEs ? 'es_ES' : 'en_US',
      images: [
        {
          url: previewImage,
          secureUrl: previewImage,
          width: 1200,
          height: 630,
          type: imageType,
          alt: title
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [previewImage]
    },
    robots: { index: false, follow: true }
  };
}

export default async function ShortDatasheetPage({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  const code = resolvedParams?.code;

  const [headersList, cookieStore] = await Promise.all([
    headers().catch(() => null),
    cookies().catch(() => null),
  ]);
  const userAgent = headersList?.get?.('user-agent') || '';
  const isSocialCrawler = /whatsapp|facebookexternalhit|telegrambot|twitterbot|linkedinbot|slackbot|applebot/i.test(userAgent);
  const acceptLanguage = headersList?.get?.('accept-language') || '';
  const cookieLang = cookieStore?.get?.('atlas_lang')?.value || '';

  let targetUrl = `${BASE_URL}/catalog`;
  let isRevoked = false;
  let linkDocData = null;

  if (adminDb && code) {
    try {
      const docRef = adminDb.collection('datasheet_short_links').doc(code);
      const snap = await docRef.get();
      if (snap.exists) {
        const data = snap.data();
        linkDocData = data;

        if (data.status === 'revoked') {
          isRevoked = true;
        } else if (data?.targetUrl) {
          targetUrl = data.targetUrl;

          if (!isSocialCrawler) {
            // Extract client request headers for audit logging (exclude link-preview bots)
            const ip = headersList?.get?.('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
            const referer = headersList?.get?.('referer') || null;

            const now = new Date().toISOString();
            const viewCount = (data.viewCount || data.hits || 0) + 1;
            const viewEntry = {
              timestamp: now,
              userAgent,
              ip,
              referer
            };

            const updatePayload = {
              hits: viewCount,
              viewCount,
              readStatus: 'read',
              firstViewedAt: data.firstViewedAt || now,
              lastViewedAt: now,
              lastAccessedAt: now,
              views: [...(data.views || []).slice(-49), viewEntry]
            };

            docRef.update(updatePayload).catch((err) => {
              console.warn('[ShortDatasheetPage] Failed to update short link tracking:', err.message);
            });

            adminDb.collection('shared_records').doc(code).update({
              status: 'read',
              readStatus: 'read',
              viewCount,
              firstViewedAt: data.firstViewedAt || now,
              lastViewedAt: now,
              views: [...(data.views || []).slice(-49), viewEntry]
            }).catch(() => {});

            adminDb.collection('shared_catalog_links').doc(code).update({
              status: 'read',
              readStatus: 'read',
              visitsCount: viewCount,
              viewCount,
              lastViewedAt: now,
              lastVisitedAt: now
            }).catch(() => {});

            if (data.recipient?.id) {
              adminDb.collection('users').doc(data.recipient.id).collection('shared_datasheets').doc(code).update({
                status: 'read',
                readStatus: 'read',
                viewCount,
                firstViewedAt: data.firstViewedAt || now,
                lastViewedAt: now,
              }).catch(() => {});
            }

            if (!data.firstViewedAt) {
              const recipientName = data.recipient?.name || 'Un cliente';
              const recipientOrg = data.recipient?.company ? ` (${data.recipient.company})` : '';
              const compoundName = data.variant?.productName || data.productName || data.slug || 'la ficha técnica';
              const doseText = data.variant?.dose || data.dose ? ` ${data.variant?.dose || data.dose}` : '';

              adminDb.collection('notifications').add({
                title: 'Confirmación de Lectura',
                message: `${recipientName}${recipientOrg} ha abierto la ficha técnica de ${compoundName}${doseText}.`,
                type: 'read_receipt',
                link: `/d/${code}`,
                targetRoles: ['admin', 'account_manager'],
                read: false,
                createdAt: now,
                metadata: {
                  code,
                  recipientId: data.recipient?.id || null,
                  recipientType: data.recipient?.type || 'client',
                  compound: compoundName,
                  dose: doseText.trim(),
                }
              }).catch(err => console.warn('[ReadNotification /d] Note:', err.message));
            }
          }
        }
      }
    } catch (err) {
      console.error('[ShortDatasheetPage] Error fetching short link:', err);
    }
  }

  const effectiveLang = resolveMetadataLang({
    searchParams: resolvedSearch,
    linkData: linkDocData,
    targetUrl,
    cookieLang,
    acceptLanguage,
  });
  const isEs = effectiveLang === 'es';

  if (isRevoked) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f8fafc',
        padding: '24px',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}>
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #fee2e2',
          padding: '40px',
          maxWidth: '500px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05)'
        }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            backgroundColor: '#fef2f2',
            color: '#dc2626',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px',
            fontSize: '24px'
          }}>
            ⚠️
          </div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
            Datasheet Link Revoked
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: '1.5', margin: 0 }}>
            This technical documentation access link has been revoked or updated by the medical affairs desk. Please contact your account representative to request an updated specification link.
          </p>
        </div>
      </div>
    );
  }

  // Modernize legacy URLs: seamlessly route /product/ to /p/ for clinical monograph
  if (targetUrl && targetUrl.includes('/product/')) {
    targetUrl = targetUrl.replace('/product/', '/p/');
  }

  let effectiveRedirectUrl = targetUrl;
  if (targetUrl.includes('/rx/')) {
    const rxMatch = targetUrl.match(/\/rx\/([^/?#]+)/);
    if (rxMatch && rxMatch[1]) {
      const clean = sanitizePrescriptionCode(rxMatch[1]);
      effectiveRedirectUrl = targetUrl.replace(`/rx/${rxMatch[1]}`, `/rx/${clean}`);
    }
  }

  if (effectiveRedirectUrl) {
    try {
      const parsed = new URL(effectiveRedirectUrl, BASE_URL);
      // Shared datasheet links (/d/[code]) NEVER grant unauthenticated pricing tiers or currency locks
      for (const blockedParam of [
        'share_token',
        'tier',
        'priceSource',
        'markup',
        'cur',
        'currency',
        'unlockPricing',
        'showPrices',
      ]) {
        parsed.searchParams.delete(blockedParam);
      }
      if (code) {
        parsed.searchParams.set('tc', code);
      }
      if (/^\/(?:p|raw|proto|c|collection|dr|rx)\//.test(parsed.pathname)) {
        parsed.searchParams.set('pricing', '0');
      }
      if (isEs && !parsed.searchParams.get('lang')) {
        parsed.searchParams.set('lang', 'es');
      }
      effectiveRedirectUrl = /^https?:\/\//i.test(effectiveRedirectUrl)
        ? parsed.toString()
        : `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      if (code) {
        const sep = effectiveRedirectUrl.includes('?') ? '&' : '?';
        effectiveRedirectUrl = `${effectiveRedirectUrl}${sep}tc=${encodeURIComponent(code)}&pricing=0${isEs ? '&lang=es' : ''}`;
      }
    }
  }

  if (isSocialCrawler) {
    return (
      <main lang={effectiveLang} style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', textAlign: 'center', backgroundColor: '#f8fafc', minHeight: '100vh' }}>
        <p style={{ color: '#475569', fontSize: '0.95rem' }}>
          {isEs ? 'Documentación técnica clínica verificada — Atlas Health Services' : 'Verified Clinical Technical Reference — Atlas Health Services'}
        </p>
        <a href={effectiveRedirectUrl} style={{ color: '#0d9488', fontWeight: 600 }}>
          {isEs ? 'Abrir ficha técnica clínica' : 'Open Clinical Datasheet'}
        </a>
      </main>
    );
  }

  // Redirect instantly to the complete target URL for regular browser visitors
  redirect(effectiveRedirectUrl);
}
