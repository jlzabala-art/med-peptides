import React from 'react';
import { storage, ref, uploadBytes, getDownloadURL } from '../firebase.js';
import logger from '../utils/logger.js';
import {
  AtlasDoctorProtocolDocument,
  AtlasPatientWelcomeDocument,
  renderReactPdfBlob,
  downloadReactPdfBlob,
} from '../pdf/index.js';

export const getProtocolFilename = (protocol) => {
  const safeTitle = (protocol?.protocol_title || protocol?.title || 'protocol')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  return `atlas-health-protocol-${safeTitle}.pdf`;
};

export const getCachedProtocolPDF = async (protocol) => {
  if (!protocol || !protocol.id) return null;
  const version = protocol.metadata?.version || '1.0.0';
  const path = `protocols/${protocol.id}/${version}/protocol.pdf`;
  const storageRef = ref(storage, path);

  const originalError = console.error;
  try {
    console.error = (...args) => {
      const err = args[0];
      if (err) {
        const msg = typeof err === 'string' ? err : (err.message || '');
        const code = err.code || '';
        if (
          msg.includes('storage/unauthorized') ||
          msg.includes('storage/object-not-found') ||
          code.includes('storage/unauthorized') ||
          code.includes('storage/object-not-found')
        ) {
          return;
        }
      }
      originalError(...args);
    };
    const url = await getDownloadURL(storageRef);
    return url;
  } catch {
    return null;
  } finally {
    console.error = originalError;
  }
};

export const cacheProtocolPDF = async (protocol, blob) => {
  if (!protocol || !protocol.id || !blob) return null;
  const version = protocol.metadata?.version || '1.0.0';
  const path = `protocols/${protocol.id}/${version}/protocol.pdf`;
  const storageRef = ref(storage, path);

  try {
    await uploadBytes(storageRef, blob, { contentType: 'application/pdf' });
    const url = await getDownloadURL(storageRef);
    return url;
  } catch (e) {
    logger.error('[pdfService] Cache upload failed', e);
    return null;
  }
};

export const generateClinicalProtocol = async (rawProtocol, options = {}) => {
  const protocol = rawProtocol || {};
  const docEl = React.createElement(AtlasDoctorProtocolDocument, { protocol });
  if (options.returnBlob) {
    return renderReactPdfBlob(docEl);
  }
  await downloadReactPdfBlob(docEl, getProtocolFilename(protocol));
};

export const generatePatientGuide = async (rawProtocol, formData = {}, options = {}) => {
  const protocol = rawProtocol || {};
  const docEl = React.createElement(AtlasPatientWelcomeDocument, {
    patientName: formData?.patientName || formData?.name || 'Patient',
    protocolTitle: protocol.protocol_title || protocol.title || protocol.name || 'Personal Protocol Guide',
    subtitle: protocol.subtitle || protocol.description || 'Personalized Protocol & Administration Guide',
    rxCode: protocol.protocol_id || protocol.code || '',
    phases: Array.isArray(protocol.phases) ? protocol.phases : [],
    compounds: Array.isArray(protocol.compounds) ? protocol.compounds : [],
    safetyNotes: protocol.safety?.contraindications || [],
  });
  if (options.returnBlob) {
    return renderReactPdfBlob(docEl);
  }
  const slug = (protocol.protocol_slug || protocol.slug || 'protocol').toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
  await downloadReactPdfBlob(docEl, `atlas-${slug}-patient-guide.pdf`);
};

export const generateClinicalPDF = async (protocol, formData = {}, optionsOrTier = {}) => {
  const opts = typeof optionsOrTier === 'string' ? { localTier: optionsOrTier } : optionsOrTier;
  const cacheKey = protocol?.generated_protocol_id || protocol?.protocol_id || protocol?.id;

  if (cacheKey) {
    try {
      const cachedUrl = await getCachedProtocolPDF(protocol);
      if (cachedUrl) {
        logger.info('[pdfService] Cache hit! Downloading cached PDF from Storage...', cachedUrl);
        if (opts.returnBlob) {
          const res = await fetch(cachedUrl);
          return await res.blob();
        }
        window.open(cachedUrl, '_blank', 'noopener,noreferrer');
        return;
      }
    } catch (e) {
      logger.warn('[pdfService] Cache hit failed/skipped, falling back to client generation', e);
    }
  }

  const blob = await generateClinicalProtocol(
    { ...protocol, patientContext: formData, tier: opts.localTier },
    { returnBlob: true }
  );

  if (cacheKey && blob) {
    cacheProtocolPDF(protocol, blob).catch((e) => logger.error('[pdfService] Caching failed', e));
  }

  if (opts.returnBlob) return blob;
  await downloadReactPdfBlob(
    React.createElement(AtlasDoctorProtocolDocument, { protocol: { ...protocol, patientContext: formData } }),
    getProtocolFilename(protocol)
  );
};

export const generateDosageGuide = async (rawProtocol, formData = {}, options = {}) => {
  return generatePatientGuide(rawProtocol, formData, options);
};
