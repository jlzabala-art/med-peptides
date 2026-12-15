"use client";

import Link from 'next/link';
import FileText from "lucide-react/dist/esm/icons/file-text";
import UploadCloud from "lucide-react/dist/esm/icons/upload-cloud";
import CheckCircle from "lucide-react/dist/esm/icons/check-circle";
import Clock from "lucide-react/dist/esm/icons/clock";
import AlertCircle from "lucide-react/dist/esm/icons/alert-circle";
import X from "lucide-react/dist/esm/icons/x";
import ExternalLink from "lucide-react/dist/esm/icons/external-link";
import Database from "lucide-react/dist/esm/icons/database";
import Search from "lucide-react/dist/esm/icons/search";
import Filter from "lucide-react/dist/esm/icons/filter";
import Calendar from "lucide-react/dist/esm/icons/calendar";
import Trash2 from "lucide-react/dist/esm/icons/trash-2";
import Share2 from "lucide-react/dist/esm/icons/share-2";
import Mail from "lucide-react/dist/esm/icons/mail";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right";
import Download from "lucide-react/dist/esm/icons/download";
import Plus from "lucide-react/dist/esm/icons/plus";
import DataTable from '../ui/DataTable';
import Edit2 from "lucide-react/dist/esm/icons/edit-2";
import Archive from "lucide-react/dist/esm/icons/archive";
import ArchiveRestore from "lucide-react/dist/esm/icons/archive-restore";
import Eye from "lucide-react/dist/esm/icons/eye";
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Checkbox } from '../../components/ui';
import { db, storage, functions } from '../../firebase';



import { collection, query, orderBy, getDocs, addDoc, serverTimestamp, updateDoc, doc, deleteDoc } from '@/repositories/uiDataRepository';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';
import { useAuth } from '../../context/AuthContext';
import logger from '../../utils/logger.js';





















import notifier from '../../services/NotificationService';

export default function DocumentUploadModule() {
  const { user } = useAuth();
  // Data states
  const [documents, setDocuments] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  // Upload states
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [documentType, setDocumentType] = useState('COA');
  const fileInputRef = useRef(null);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Selection & Bulk Ops
  const [selectedDocs, setSelectedDocs] = useState(new Set());
  const [expandedGroups, setExpandedGroups] = useState(new Set());
  const [showArchived, setShowArchived] = useState(false);
  // Inline Edit
  const [editingDocId, setEditingDocId] = useState(null);
  const [editingName, setEditingName] = useState('');

  // Drawer
  const [drawerDoc, setDrawerDoc] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [docsSnap, prodsSnap] = await Promise.all([
          getDocs(query(collection(db, 'uploaded_documents'), orderBy('createdAt', 'desc'))),
          getDocs(query(collection(db, 'products'), orderBy('name')))
        ]);
        const prods = prodsSnap.docs.map(d => ({ id: d.id, ...d.data(), variants: [] }));
        await Promise.all(prods.map(async (prod) => {
          try {
            const vSnap = await getDocs(collection(db, 'products', prod.id, 'variants'));
            prod.variants = vSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          } catch(e) { logger.warn("[DocumentUploadModule] Failed to fetch product variants:", e); }
        }));

        setDocuments(docsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        setProducts(prods);
      } catch (err) {
        logger.error("[DocumentUploadModule] Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // -- Upload Logic --
  const handleDrag = (e) => {
    e.preventDefault(); e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      uploadFile(e.target.files[0]);
    }
  };

  const uploadFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setProgress(0);

    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const storageRef = ref(storage, `uploads/admin/documents/${Date.now()}_${safeName}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      'state_changed',
      (snapshot) => { setProgress((snapshot.bytesTransferred / snapshot.totalBytes) * 100); },
      (error) => {
        logger.error('[DocumentUploadModule] Upload failed:', error);
        setUploading(false);
        notifier.info('File upload failed: ' + error.message);
      },
      async () => {
        try {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          const newDocData = {
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
            url: downloadURL,
            storagePath: storageRef.fullPath,
            uploadedBy: user.uid,
            uploaderName: user.displayName || user.email,
            status: 'processing',
            documentType: documentType,
            createdAt: serverTimestamp(),
            extractedData: null
          };
          const docRef = await addDoc(collection(db, 'uploaded_documents'), newDocData);
          setDocuments(prev => [{ id: docRef.id, ...newDocData, createdAt: { toDate: () => new Date() } }, ...prev]);
          // Trigger AI COA Parser if it's a PDF
          if (file.type === 'application/pdf' && documentType === 'COA') {
            try {
              const parseCOA = httpsCallable(functions, 'parseCOADocument');
              const aiResult = await parseCOA({ docId: docRef.id, storagePath: storageRef.fullPath });
              if (aiResult.data?.success) {
                const extracted = aiResult.data.extractedData;
                setDocuments(prev => prev.map(d => 
                  d.id === docRef.id ? { ...d, status: 'processed', extractedData: extracted } : d
                ));
                await updateDoc(doc(db, 'uploaded_documents', docRef.id), { status: 'processed', extractedData: extracted });
              }
            } catch (aiErr) {
              logger.error("[DocumentUploadModule] AI Parsing failed:", aiErr);
              setDocuments(prev => prev.map(d => 
                d.id === docRef.id ? { ...d, status: 'failed_ai' } : d
              ));
              await updateDoc(doc(db, 'uploaded_documents', docRef.id), { status: 'failed_ai' });
            }
          } else if (documentType === 'PRICING_LIST' && file.type.startsWith('image/')) {
            try {
              const reader = new FileReader();
              reader.onloadend = async () => {
                try {
                  const parsePriceListImage = httpsCallable(functions, 'parsePriceListImage');
                  const aiResult = await parsePriceListImage({
                    imageBase64: reader.result,
                    mimeType: file.type
                  });
                  if (aiResult.data?.success) {
                    setDocuments(prev => prev.map(d => 
                      d.id === docRef.id ? { ...d, status: 'processed', extractedData: aiResult.data.items } : d
                    ));
                    await updateDoc(doc(db, 'uploaded_documents', docRef.id), { status: 'processed', extractedData: aiResult.data.items });
                  } else {
                    setDocuments(prev => prev.map(d => d.id === docRef.id ? { ...d, status: 'failed_ai' } : d));
                    await updateDoc(doc(db, 'uploaded_documents', docRef.id), { status: 'failed_ai' });
                  }
                } catch (e) {
                  logger.error("[DocumentUploadModule] AI Price Parsing failed:", e);
                  setDocuments(prev => prev.map(d => d.id === docRef.id ? { ...d, status: 'failed_ai' } : d));
                  await updateDoc(doc(db, 'uploaded_documents', docRef.id), { status: 'failed_ai' });
                }
              };
              reader.readAsDataURL(file);
            } catch (e) {
              logger.error("[DocumentUploadModule] FileReader failed:", e);
            }
          }
        } catch (dbError) {
          logger.error("[DocumentUploadModule] Error adding to Firestore:", dbError);
        } finally {
          setUploading(false);
          setProgress(0);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      }
    );
  };

  // -- Grouping Logic --
  const getBaseName = (fileName) => {
    return fileName.replace(/\(\d+\)/g, '').replace(/\.pdf$/i, '').trim();
  };

  const guessProductVariantId = (fileName, extractedData) => {
    if (!products || products.length === 0) return { productId: null, variantId: null };
    // If AI extracted data, use it directly to find the exact variant
    if (extractedData?.peptide_name) {
      const pepName = extractedData.peptide_name.toLowerCase();
      const dosageStr = extractedData.dosage ? extractedData.dosage.toLowerCase().replace(/\s+/g, '') : null;
      const prodMatch = products.find(p => p.name.toLowerCase().includes(pepName) || pepName.includes(p.name.toLowerCase()));
      if (prodMatch) {
        if (dosageStr && prodMatch.variants?.length > 0) {
          const varMatch = prodMatch.variants.find(v => {
            const vLabel = (v.label || v.dosage || '').toLowerCase().replace(/\s+/g, '');
            return vLabel.includes(dosageStr) || dosageStr.includes(vLabel);
          });
          if (varMatch) return { productId: prodMatch.id, variantId: varMatch.id };
        }
        return { productId: prodMatch.id, variantId: null };
      }
    }

    const lowerName = fileName.toLowerCase();
    const sortedProducts = [...products].sort((a, b) => b.name.length - a.name.length);
    const match = sortedProducts.find(p => lowerName.includes(p.name.toLowerCase()));
    if (match) {
      // Try to guess variant from filename if AI didn't provide it
      if (match.variants?.length > 0) {
        const varMatch = match.variants.find(v => lowerName.includes((v.label || v.dosage || '').toLowerCase()));
        if (varMatch) return { productId: match.id, variantId: varMatch.id };
      }
      return { productId: match.id, variantId: null };
    }
    return { productId: null, variantId: null };
  };

  const groupedDocuments = useMemo(() => {
    const groups = {};
    documents.forEach(doc => {
       const base = getBaseName(doc.fileName);
       if (!groups[base]) groups[base] = [];
       groups[base].push(doc);
    });
    return Object.values(groups).map(group => {
       group.sort((a,b) => {
         const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt?.toDate?.()?.getTime?.() || 0);
         const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt?.toDate?.()?.getTime?.() || 0);
         return timeB - timeA;
       });
       const base = getBaseName(group[0].fileName);
       return { baseName: base, main: group[0], variants: group, allIds: group.map(g => g.id) };
    });
  }, [documents]);

  // -- Filtering Logic --
  const filteredGroups = useMemo(() => {
    return groupedDocuments.filter(({ main }) => {
       if (!showArchived && main.isArchived) return false;
       if (showArchived && !main.isArchived) return false;
       if (filterType !== 'ALL' && main.documentType !== filterType) return false;
       if (dateFrom) {
         const d = main.createdAt?.toDate?.() || new Date();
         if (d < new Date(dateFrom)) return false;
       }
       if (dateTo) {
         const d = main.createdAt?.toDate?.() || new Date();
         // Add 1 day to dateTo to include the whole day
         const end = new Date(dateTo);
         end.setDate(end.getDate() + 1);
         if (d > end) return false;
       }
       if (searchQuery) {
         const q = searchQuery.toLowerCase();
         const matchName = main.fileName.toLowerCase().includes(q);
         const productName = main.productId ? products.find(p => p.id === main.productId)?.name?.toLowerCase() || '' : '';
         const matchProduct = productName.includes(q);
         const matchExtracted = main.extractedData ? JSON.stringify(main.extractedData).toLowerCase().includes(q) : false;
         if (!matchName && !matchProduct && !matchExtracted) return false;
       }
       return true;
    });
  }, [groupedDocuments, searchQuery, filterType, dateFrom, dateTo, products]);

  // -- Pagination --
  const totalPages = Math.ceil(filteredGroups.length / itemsPerPage);
  const paginatedGroups = filteredGroups.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // -- Event Handlers --
  const handleAssignProduct = async (docId, compoundId) => {
    try {
      let productId = null;
      let variantId = null;
      if (compoundId && compoundId !== 'rejected') {
        const parts = compoundId.split('::');
        productId = parts[0];
        variantId = parts[1] === 'master' ? null : parts[1];
      }

      await updateDoc(doc(db, 'uploaded_documents', docId), { productId, variantId });
      setDocuments(prev => prev.map(d => d.id === docId ? { ...d, productId, variantId } : d));
    } catch(err) {
      logger.error("[DocumentUploadModule] Error assigning product:", err);
      notifier.info("Error assigning product");
    }
  };

  const handleBulkDelete = async () => {
    notifier.confirmCritical(`Are you sure you want to delete ${selectedDocs.size} documents?`, async () => {
      try {
        for (const docId of selectedDocs) {
          const d = documents.find(x => x.id === docId);
          if (d) {
            if (d.storagePath) await deleteObject(ref(storage, d.storagePath)).catch(e => logger.warn("[DocumentUploadModule] Delete storage object warning:", e));
            await deleteDoc(doc(db, 'uploaded_documents', docId));
          }
        }
        setDocuments(prev => prev.filter(d => !selectedDocs.has(d.id)));
        setSelectedDocs(new Set());
      } catch(err) {
        logger.error("[DocumentUploadModule] Error bulk deleting:", err);
      }
    });
  };

  const handleBulkArchive = async (archive) => {
    try {
      for (const docId of selectedDocs) {
        await updateDoc(doc(db, 'uploaded_documents', docId), { isArchived: archive });
      }
      setDocuments(prev => prev.map(d => selectedDocs.has(d.id) ? { ...d, isArchived: archive } : d));
      setSelectedDocs(new Set());
    } catch(err) {
      logger.error("[DocumentUploadModule] Error archiving:", err);
    }
  };

  const handleArchiveSingle = async (docId, currentState) => {
    try {
      await updateDoc(doc(db, 'uploaded_documents', docId), { isArchived: !currentState });
      setDocuments(prev => prev.map(d => d.id === docId ? { ...d, isArchived: !currentState } : d));
    } catch(err) {
      logger.error("[DocumentUploadModule] Error archiving single doc:", err);
    }
  };

  const toggleSelection = (id) => {
    const newSet = new Set(selectedDocs);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedDocs(newSet);
  };

  const toggleGroupSelection = (allIds) => {
    const newSet = new Set(selectedDocs);
    const allSelected = allIds.every(id => newSet.has(id));
    if (allSelected) {
      allIds.forEach(id => newSet.delete(id));
    } else {
      allIds.forEach(id => newSet.add(id));
    }
    setSelectedDocs(newSet);
  };

  const toggleGroupExpand = (baseName) => {
    const newSet = new Set(expandedGroups);
    if (newSet.has(baseName)) newSet.delete(baseName);
    else newSet.add(baseName);
    setExpandedGroups(newSet);
  };

  // WhatsApp/Email Sharing logic
  const handleShareWhatsApp = (docsToShare) => {
    const docsText = docsToShare.map(d => {
      const prodName = d.productId ? products.find(p => p.id === d.productId)?.name || 'Unknown' : 'Unassigned';
      return `- ${d.fileName} (Product: ${prodName}): ${d.url}`;
    }).join('%0A');
    const text = `Hello! Please find attached the requested document(s):%0A%0A${docsText}%0A%0ABest regards.`;
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleShareEmail = (docsToShare) => {
    const docsText = docsToShare.map(d => {
      const prodName = d.productId ? products.find(p => p.id === d.productId)?.name || 'Unknown' : 'Unassigned';
      return `- ${d.fileName} (Product: ${prodName}):%0A${d.url}`;
    }).join('%0A%0A');
    const subject = encodeURIComponent("Requested Documents / Certificates of Analysis");
    const body = `Hello!%0A%0APlease find attached the requested document(s):%0A%0A${docsText}%0A%0ABest regards.`;
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const startEditing = (docId, currentName, e) => {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    setEditingDocId(docId);
    setEditingName(currentName);
  };

  const saveEditing = async () => {
    if (!editingDocId) return;
    const newName = editingName.trim();
    if (newName !== '') {
      try {
        await updateDoc(doc(db, 'uploaded_documents', editingDocId), { fileName: newName });
        setDocuments(prev => prev.map(d => d.id === editingDocId ? { ...d, fileName: newName } : d));
        if (drawerDoc && drawerDoc.id === editingDocId) {
          setDrawerDoc(prev => ({ ...prev, fileName: newName }));
        }
      } catch (err) {
        logger.error("[DocumentUploadModule] Error renaming document:", err);
        notifier.info("Failed to rename document.");
      }
    }
    setEditingDocId(null);
  };

  const handleRename = async (docId, currentName) => {
    startEditing(docId, currentName);
  };

  const [isApplyingPrices, setIsApplyingPrices] = useState(false);

  const handleApplyPrices = async (extractedData, docId) => {
    if (!extractedData || !Array.isArray(extractedData)) return;
    setIsApplyingPrices(true);
    try {
      const promises = extractedData
        .filter(item => item.productId && !item.requires_creation && item.new_cost)
        .map(item => {
          const productRef = doc(db, 'products', item.productId);
          return updateDoc(productRef, {
            guestVialPrice: parseFloat(item.new_cost),
            updatedAt: new Date().toISOString()
          });
        });
      await Promise.all(promises);
      notifier.info('¡Precios actualizados correctamente en el catálogo!');
      setDrawerDoc(null);
    } catch (err) {
      logger.error("[DocumentUploadModule] Failed to apply prices:", err);
      notifier.info("Error al guardar algunos precios.");
    } finally {
      setIsApplyingPrices(false);
    }
  };

  return (
    <div style={{ position: 'relative', minHeight: '80vh' }}>
      {/* Upload Header Area */}
      <div style={{ maxWidth: '1000px', margin: '0 auto 2rem auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div 
          style={{
            padding: '2rem',
            backgroundColor: dragActive ? 'rgba(0,113,189,0.05)' : 'var(--surface)',
            border: `2px dashed ${dragActive ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: '24px',
            textAlign: 'center',
            transition: 'all 0.2s',
          }}
          onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
        >
          <input ref={fileInputRef} type="file" onChange={handleChange} style={{ display: 'none' }} accept=".pdf,.csv,.xlsx,.xls,.png,.jpg,.jpeg" />
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
            <div style={{ padding: '1rem', backgroundColor: 'rgba(0,113,189,0.1)', borderRadius: '50%', color: 'var(--primary)' }}>
              <UploadCloud size={32} />
            </div>
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>Upload Documents for AI Processing</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
            Drag and drop PDF Certificates of Analysis (CoA) or Pricing Lists.
          </p>
          <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Tipo de Documento:</label>
            <select value={documentType} onChange={(e) => setDocumentType(e.target.value)} style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <option value="COA">Certificado de Análisis (CoA)</option>
              <option value="CLINICAL_STUDY">Estudio Clínico</option>
              <option value="OTHER">Otro</option>
            </select>
          </div>
          <button onClick={() => fileInputRef.current?.click()} disabled={uploading} style={{ padding: '0.75rem 2rem', backgroundColor: 'var(--primary)', color: 'white', borderRadius: '12px', border: 'none', fontWeight: 700, cursor: uploading ? 'not-allowed' : 'pointer' }}>
            {uploading ? `Uploading... ${Math.round(progress)}%` : 'Browse Files'}
          </button>
        </div>
        {/* AI Cost Notification */}
        <div style={{ padding: '1rem 1.5rem', borderRadius: '12px', border: '1px solid rgba(59, 130, 246, 0.2)', background: 'rgba(59, 130, 246, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Database size={20} color="#3b82f6" />
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)' }}>AI Data Extraction enabled</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Files uploaded are automatically routed to the Document Processing Agent. <b>Monthly Cost (GCP Vertex/Gemini): ~$4.50</b> | Est. ~$0.0025 per page.</div>
            </div>
          </div>
          <Link to="/admin/agents" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 600, color: '#3b82f6', textDecoration: 'none' }}>
            Manage Agents <ExternalLink size={14} />
          </Link>
        </div>
      </div>

      {/* Main Table Section */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', backgroundColor: 'white', borderRadius: '16px', border: '1px solid var(--border)', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
        {/* Sticky Bulk Action Bar */}
        {selectedDocs.size > 0 && (
          <div style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: 'rgba(239, 246, 255, 0.95)', backdropFilter: 'blur(8px)', borderBottom: '1px solid var(--primary)', padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{selectedDocs.size} item(s) selected</span>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button onClick={() => handleShareWhatsApp(documents.filter(d => selectedDocs.has(d.id)))} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', border: '1px solid #25D366', color: '#25D366', backgroundColor: 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
                <Share2 size={16} /> WhatsApp
              </button>
              <button onClick={() => handleShareEmail(documents.filter(d => selectedDocs.has(d.id)))} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', border: '1px solid var(--border)', backgroundColor: 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
                <Mail size={16} /> Email
              </button>
              {showArchived ? (
                <button onClick={() => handleBulkArchive(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', backgroundColor: '#e2e8f0', color: '#475569', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
                  <ArchiveRestore size={16} /> Restore
                </button>
              ) : (
                <button onClick={() => handleBulkArchive(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', backgroundColor: '#e2e8f0', color: '#475569', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
                  <Archive size={16} /> Archive
                </button>
              )}
              <button onClick={handleBulkDelete} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', backgroundColor: 'var(--error)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </div>
        )}

        {/* Toolbar (Filters) */}
        <div style={{ padding: '1.2rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', backgroundColor: 'white' }}>
          <div style={{ flex: '1 1 300px', position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem' }} />
            <input 
              type="text" 
              placeholder="Search by file name, product, lab, batch..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', padding: '0.6rem 1rem 0.6rem 2.5rem', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '0.95rem', outlineColor: 'var(--primary)' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#f8fafc', padding: '0.3rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <Filter size={16} color="var(--text-muted)" style={{ marginLeft: '0.5rem' }} />
            <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ border: 'none', backgroundColor: 'transparent', padding: '0.5rem', outline: 'none' }}>
              <option value="ALL">All Types</option>
              <option value="COA">COA</option>
              <option value="PRICING_LIST">Pricing List</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#f8fafc', padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <Calendar size={16} color="var(--text-muted)" />
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ border: 'none', backgroundColor: 'transparent', outline: 'none' }} />
            <span style={{ color: 'var(--text-muted)' }}>-</span>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={{ border: 'none', backgroundColor: 'transparent', outline: 'none' }} />
          </div>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={() => setShowArchived(!showArchived)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: showArchived ? '#f1f5f9' : 'white', cursor: 'pointer', fontWeight: 600, color: 'var(--text-muted)' }}>
              {showArchived ? <ArchiveRestore size={16} /> : <Archive size={16} />} 
              {showArchived ? 'View Active' : 'View Archived'}
            </button>
          </div>
        </div>

        {/* Table Body */}
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading documents...</div>
        ) : paginatedGroups.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>No documents match your filters.</div>
        ) : (
          <div>
            {/* Headers */}
            <div style={{ display: 'grid', gridTemplateColumns: '40px 3fr 2fr 1.5fr 40px', padding: '1rem 1.5rem', backgroundColor: '#f8fafc', borderBottom: '1px solid var(--border)', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              <div></div>
              <div>Document</div>
              <div>Associated Product</div>
              <div>AI Status</div>
              <div></div>
            </div>

            {/* Rows */}
            {paginatedGroups.map(({ baseName, main, variants, allIds }) => {
              const isExpanded = expandedGroups.has(baseName);
              const allSelected = allIds.every(id => selectedDocs.has(id));
              const someSelected = allIds.some(id => selectedDocs.has(id));

              return (
                <div key={baseName} style={{ borderBottom: '1px solid var(--border)' }}>
                  {/* Master Row (Folder/Group) */}
                  <div style={{ display: 'grid', gridTemplateColumns: '40px 3fr 2fr 1.5fr 40px', padding: '1rem 1.5rem', alignItems: 'center', backgroundColor: someSelected && !allSelected ? 'rgba(0,113,189,0.02)' : allSelected ? 'rgba(0,113,189,0.05)' : 'white' }}>
                    <div>
                      <Checkbox checked={allSelected} indeterminate={someSelected && !allSelected} onChange={() => toggleGroupSelection(allIds)} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <button onClick={() => toggleGroupExpand(baseName)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.2rem', color: 'var(--text-muted)' }}>
                        {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                      </button>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <FileText size={18} color="var(--primary)" />
                            <span onClick={() => toggleGroupExpand(baseName)} style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--primary)' }}>{baseName}</span>
                          </div>
                          <span onClick={() => toggleGroupExpand(baseName)} style={{ cursor: 'pointer', fontSize: '0.75rem', padding: '0.1rem 0.5rem', backgroundColor: '#e2e8f0', borderRadius: '12px', color: '#475569', fontWeight: 700 }}>
                            {variants.length} archivo(s)
                          </span>
                        </div>
                      </div>
                    </div>
                    <div>{/* Empty Associated Product for group */}</div>
                    <div>{/* Empty AI Status for group */}</div>
                    <div>{/* Empty Actions for group */}</div>
                  </div>

                  {/* Variants Dropdown */}
                  {isExpanded && variants.map((variant, index) => {
                    const guessed = (!variant.productId && !variant.variantId) ? guessProductVariantId(variant.fileName, variant.extractedData) : null;
                    const suggestedProduct = guessed?.productId ? products.find(p => p.id === guessed.productId) : null;
                    const suggestedVariant = guessed?.variantId && suggestedProduct ? suggestedProduct.variants?.find(v => v.id === guessed.variantId) : null;
                    const currentVal = variant.productId ? (variant.variantId ? `${variant.productId}::${variant.variantId}` : `${variant.productId}::master`) : "";

                    return (
                      <div key={variant.id} style={{ display: 'grid', gridTemplateColumns: '40px 3fr 2fr 1.5fr 40px', padding: '1rem 1.5rem 1rem 3rem', alignItems: 'center', backgroundColor: '#f8fafc', borderTop: '1px dashed var(--border)' }}>
                        <div>
                          <Checkbox checked={selectedDocs.has(variant.id)} onChange={() => toggleSelection(variant.id)} />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              {editingDocId === variant.id ? (
                                <input 
                                  autoFocus 
                                  value={editingName} 
                                  onChange={(e) => setEditingName(e.target.value)} 
                                  onBlur={saveEditing}
                                  onKeyDown={(e) => e.key === 'Enter' && saveEditing()}
                                  style={{ padding: '0.2rem', borderRadius: '4px', border: '1px solid var(--primary)', outline: 'none', fontWeight: 600, color: 'var(--text-main)', fontSize: '0.85rem' }}
                                />
                              ) : (
                                <span onClick={() => !editingDocId && setDrawerDoc(variant)} style={{ fontSize: '0.85rem', color: 'var(--text-main)', fontWeight: 600, cursor: 'pointer' }}>{variant.fileName}</span>
                              )}
                              {!editingDocId && (
                                <button onClick={(e) => startEditing(variant.id, variant.fileName, e)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0.1rem' }} title="Rename Variant">
                                  <Edit2 size={12} />
                                </button>
                              )}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                              {new Date(variant.createdAt?.toDate?.() || Date.now()).toLocaleDateString()} • {variant.fileSize ? (variant.fileSize / 1024 / 1024).toFixed(2) : '0.00'} MB
                            </div>
                          </div>
                        </div>
                        <div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {(variant.productId || variant.variantId) ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <select 
                                  value={currentVal} 
                                  onChange={(e) => handleAssignProduct(variant.id, e.target.value)}
                                  style={{ padding: '0.3rem', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '0.8rem', maxWidth: '180px' }}
                                >
                                  <option value="">-- Unassigned --</option>
                                  {products.map(p => (
                                    <optgroup key={p.id} label={p.name}>
                                      <option value={`${p.id}::master`}>Base Product (No Variant)</option>
                                      {p.variants?.map(v => (
                                        <option key={v.id} value={`${p.id}::${v.id}`}>
                                          {v.label || v.dosage || v.id}
                                        </option>
                                      ))}
                                    </optgroup>
                                  ))}
                                </select>
                                <Link to={`/admin/products/${variant.productId}`} style={{ color: 'var(--primary)' }} title="Go to Product">
                                  <ExternalLink size={14} />
                                </Link>
                              </div>
                            ) : suggestedProduct ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#f0fdf4', padding: '0.3rem', borderRadius: '6px', border: '1px dashed #4ade80' }}>
                                <span style={{ fontSize: '0.75rem', color: '#166534' }}>
                                  Link to: <b>{suggestedProduct.name} {suggestedVariant ? `(${suggestedVariant.label || suggestedVariant.dosage})` : ''}</b>?
                                </span>
                                <button onClick={() => handleAssignProduct(variant.id, `${guessed.productId}::${guessed.variantId || 'master'}`)} style={{ background: '#22c55e', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', padding: '0.15rem', display: 'flex', alignItems: 'center' }} title="Confirm">
                                  <CheckCircle size={12} />
                                </button>
                                <button onClick={() => handleAssignProduct(variant.id, 'rejected')} style={{ background: 'transparent', color: '#64748b', border: 'none', cursor: 'pointer', padding: '0.15rem', display: 'flex', alignItems: 'center' }} title="Reject">
                                  <X size={12} />
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <select 
                                  value="" 
                                  onChange={(e) => handleAssignProduct(variant.id, e.target.value)}
                                  style={{ padding: '0.3rem', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '0.8rem', maxWidth: '180px' }}
                                >
                                  <option value="">-- Unassigned --</option>
                                  {products.map(p => (
                                    <optgroup key={p.id} label={p.name}>
                                      <option value={`${p.id}::master`}>Base Product (No Variant)</option>
                                      {p.variants?.map(v => (
                                        <option key={v.id} value={`${p.id}::${v.id}`}>
                                          {v.label || v.dosage || v.id}
                                        </option>
                                      ))}
                                    </optgroup>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        </div>
                        {/* AI Status Column */}
                        <div>
                          {variant.status === 'processing' && (
                            <span style={{ fontSize: '0.75rem', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <Clock size={12} className="spin" /> Procesando IA...
                            </span>
                          )}
                          {variant.status === 'processed' && variant.extractedData && variant.documentType === 'COA' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
                                <CheckCircle size={12} /> Extracción Exitosa
                              </span>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', backgroundColor: 'white', padding: '0.3rem', borderRadius: '4px', border: '1px solid var(--border)' }}>
                                <div><b>Péptido:</b> {variant.extractedData.peptide_name || 'N/A'}</div>
                                <div><b>Dosis:</b> {variant.extractedData.dosage || 'N/A'}</div>
                                <div><b>Pureza:</b> {variant.extractedData.purity_percentage || 'N/A'}</div>
                              </div>
                            </div>
                          )}
                          {variant.status === 'processed' && variant.extractedData && variant.documentType === 'PRICING_LIST' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
                                <CheckCircle size={12} /> Precios Extraídos
                              </span>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', backgroundColor: 'white', padding: '0.3rem', borderRadius: '4px', border: '1px solid var(--border)' }}>
                                <div><b>Items Encontrados:</b> {Array.isArray(variant.extractedData) ? variant.extractedData.length : 0}</div>
                                <div style={{ color: 'var(--primary)', cursor: 'pointer', marginTop: '0.2rem', fontWeight: 600 }} onClick={() => setDrawerDoc(variant)}>
                                  Ver Validación <ChevronRight size={10} style={{ verticalAlign: 'middle' }} />
                                </div>
                              </div>
                            </div>
                          )}
                          {variant.status === 'failed_ai' && (
                            <span style={{ fontSize: '0.75rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <AlertCircle size={12} /> Error en IA
                            </span>
                          )}
                        </div>

                        {/* Actions Column */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', alignItems: 'center' }}>
                          <button onClick={() => handleArchiveSingle(variant.id, variant.isArchived)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: variant.isArchived ? 'var(--text-muted)' : 'var(--text-main)' }} title={variant.isArchived ? "Restore" : "Archive"}>
                            {variant.isArchived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                          </button>
                          <button onClick={() => setDrawerDoc(variant)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)' }} title="Preview">
                            <Eye size={16} />
                          </button>
                          <a href={variant.url} download={variant.fileName} style={{ color: 'var(--text-muted)' }} title="Download">
                            <Download size={16} />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Page {currentPage} of {totalPages}</span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: currentPage === 1 ? '#e2e8f0' : 'white', cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}>Previous</button>
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: currentPage === totalPages ? '#e2e8f0' : 'white', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}>Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Right Drawer PDF Preview */}
      {drawerDoc && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: '800px', maxWidth: '90vw', backgroundColor: 'var(--background)', height: '100%', display: 'flex', flexDirection: 'column', boxShadow: '-4px 0 24px rgba(0,0,0,0.1)', animation: 'slideInRight 0.3s ease-out' }}>
            {/* Drawer Header */}
            <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', backgroundColor: 'white' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  {editingDocId === drawerDoc.id ? (
                    <input 
                      autoFocus 
                      value={editingName} 
                      onChange={(e) => setEditingName(e.target.value)} 
                      onBlur={saveEditing}
                      onKeyDown={(e) => e.key === 'Enter' && saveEditing()}
                      style={{ padding: '0.2rem', borderRadius: '4px', border: '1px solid var(--primary)', outline: 'none', fontSize: '1.25rem', fontWeight: 800 }}
                    />
                  ) : (
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>{drawerDoc.fileName}</h2>
                  )}
                  {!editingDocId && (
                    <button onClick={() => startEditing(drawerDoc.id, drawerDoc.fileName)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }} title="Rename Document">
                      <Edit2 size={16} />
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  <span>{new Date(drawerDoc.createdAt?.toDate?.() || Date.now()).toLocaleString()}</span>
                  <span>{drawerDoc.fileSize ? (drawerDoc.fileSize / 1024 / 1024).toFixed(2) : '0.00'} MB</span>
                  <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{drawerDoc.documentType}</span>
                </div>
              </div>
              <button onClick={() => setDrawerDoc(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem', backgroundColor: '#f1f5f9', borderRadius: '50%' }}>
                <X size={20} />
              </button>
            </div>

            {/* Drawer Actions */}
            <div style={{ padding: '1rem 1.5rem', display: 'flex', gap: '1rem', backgroundColor: '#f8fafc', borderBottom: '1px solid var(--border)' }}>
              <a href={drawerDoc.url} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.2rem', backgroundColor: 'var(--primary)', color: 'white', borderRadius: '8px', fontWeight: 600, textDecoration: 'none' }}>
                <Download size={16} /> Download PDF
              </a>
              <button onClick={() => handleShareWhatsApp([drawerDoc])} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.2rem', border: '1px solid #25D366', color: '#25D366', backgroundColor: 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
                <Share2 size={16} /> Share via WhatsApp
              </button>
              <button onClick={() => handleShareEmail([drawerDoc])} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.2rem', border: '1px solid var(--border)', color: 'var(--text-main)', backgroundColor: 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
                <Mail size={16} /> Email
              </button>
            </div>

            {/* PDF Viewer */}
            <div style={{ flex: 1, backgroundColor: '#e2e8f0', padding: '1rem', overflow: 'hidden' }}>
              {drawerDoc.documentType === 'PRICING_LIST' && drawerDoc.extractedData ? (
                <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '1.5rem', height: '100%', overflowY: 'auto' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-main)' }}>Validación de Precios</h3>
                    <button 
                      onClick={() => handleApplyPrices(drawerDoc.extractedData, drawerDoc.id)}
                      disabled={isApplyingPrices}
                      style={{ padding: '0.6rem 1.2rem', backgroundColor: 'var(--primary)', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: isApplyingPrices ? 'not-allowed' : 'pointer', opacity: isApplyingPrices ? 0.7 : 1 }}
                    >
                      {isApplyingPrices ? 'Aplicando...' : 'Aplicar al Sistema'}
                    </button>
                  </div>
                  <DataTable
                    data={drawerDoc.extractedData.map((item, idx) => ({ ...item, _idx: idx }))}
                    keyField="_idx"
                    columns={[
                      {
                        key: 'original',
                        header: 'Texto Original (Imagen)',
                        render: (r) => (
                          <div>
                            <div style={{ fontWeight: 600 }}>{r.peptide_name || 'Desconocido'}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.original_text || '-'}</div>
                          </div>
                        )
                      },
                      {
                        key: 'product',
                        header: 'Producto Asociado',
                        render: (r) => {
                          const matchedProduct = r.productId ? products.find(p => p.id === r.productId) : null;
                          return matchedProduct ? (
                            <span style={{ color: 'var(--color-success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <CheckCircle size={14} /> {matchedProduct.name}
                            </span>
                          ) : (
                            <span style={{ color: '#f59e0b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <AlertCircle size={14} /> Requiere Creación
                            </span>
                          );
                        }
                      },
                      {
                        key: 'cost',
                        header: <div style={{ textAlign: 'right' }}>Nuevo Coste</div>,
                        render: (r) => (
                          <div style={{ textAlign: 'right', fontWeight: 800, color: 'var(--text-main)' }}>
                            ${r.new_cost || '0.00'}
                          </div>
                        )
                      }
                    ]}
                  />
                </div>
              ) : (
                <>
                  {(drawerDoc.fileType?.includes('pdf') || drawerDoc.fileName?.toLowerCase().endsWith('.pdf')) && drawerDoc.url ? (
                    <object data={drawerDoc.url} type="application/pdf" width="100%" height="100%" style={{ border: 'none', borderRadius: '8px', backgroundColor: 'white' }}>
                      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: 'white', borderRadius: '8px', color: 'var(--text-muted)' }}>
                        <p style={{ marginBottom: '1rem' }}>El navegador no permite previsualizar este archivo online (quizás porque los permisos de descarga bloquean el visor de Chrome).</p>
                        <a href={drawerDoc.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', padding: '0.6rem 1.2rem', backgroundColor: 'var(--primary)', color: 'white', borderRadius: '8px', fontWeight: 600, textDecoration: 'none' }}>
                          <Download size={16} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} /> Descargar PDF
                        </a>
                      </div>
                    </object>
                  ) : (
                    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                      {drawerDoc.url ? 'Preview no disponible para este formato.' : 'Enlace de descarga no encontrado para este documento.'}
                      {drawerDoc.url && (
                        <a href={drawerDoc.url} target="_blank" rel="noopener noreferrer" style={{ marginTop: '1rem', padding: '0.6rem 1.2rem', backgroundColor: 'white', border: '1px solid var(--border)', color: 'var(--primary)', borderRadius: '8px', fontWeight: 600, textDecoration: 'none' }}>
                          Descargar archivo
                        </a>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Required CSS for slide animation */}
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}