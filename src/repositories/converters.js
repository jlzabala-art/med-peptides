/**
 * src/repositories/converters.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical Firestore DataConverters backed by Zod schemas (Golden Rule #2).
 *
 * Uses `strictWrite: false` by default so legacy Firestore records are never
 * broken during gradual schema adoption, while reads consistently normalize
 * `createdAt` / `updatedAt` timestamps and attach `id`.
 */
import { z } from 'zod';
import { createZodFirestoreConverter } from '../schemas/firestoreConverters.js';
import { ProductSchema } from '../schemas/productSchema.zod.js';
import { PatientSchema } from '../schemas/patientSchema.zod.js';
import { PrescriptionSchema } from '../schemas/prescriptionSchema.zod.js';
import { OrderSchema } from '../schemas/orderSchema.zod.js';
import { QuotationSchema } from '../schemas/quotationSchema.zod.js';
import { ProtocolSchemaZod } from '../schemas/protocolSchema.zod.js';
import { AnyCustomerSchema } from '../schemas/customerSchema.zod.js';

const SupplierQuotationSchema = z
  .object({
    id: z.string().optional(),
    quotationNumber: z.string().optional(),
    title: z.string().optional(),
    sourceQuoteId: z.string().optional(),
    supplierId: z.string().optional(),
    supplierName: z.string().optional(),
    supplierSlug: z.string().optional(),
    currency: z.string().optional(),
    status: z.string().optional(),
    totalQuantityGrams: z.number().optional(),
    items: z.array(z.record(z.any())).optional(),
    notes: z.string().optional(),
  })
  .passthrough();

const QuotationApprovalSchema = z
  .object({
    id: z.string().optional(),
    quoteId: z.string().optional(),
    clientSlug: z.string().optional(),
    status: z.string().optional(),
    deliveryStatus: z.enum(['draft', 'sent', 'approved']).optional(),
    lastSentAt: z.string().optional(),
    lastSentChannel: z.enum(['email_official', 'email_mailto', 'whatsapp']).optional(),
    lastSentTo: z.string().optional(),
    sentHistory: z
      .array(
        z.object({
          channel: z.string(),
          sentAt: z.string(),
          sentTo: z.string().optional(),
          sentBy: z.string().optional(),
        })
      )
      .optional(),
    approvedByName: z.string().optional(),
    approvedByEmail: z.string().optional(),
    poNumber: z.string().optional(),
    poId: z.string().optional(),
    notes: z.string().optional(),
    grandTotalUSD: z.number().nullable().optional(),
    approvedAt: z.string().optional(),
  })
  .passthrough();

export const GenomicTraitAuditSchema = z.object({
  traitId: z.string().optional(),
  outcomeName: z.string().optional(),
  sourcePage: z.number().int().positive().nullable().optional(),
  category5: z.number().int().min(1).max(5).nullable().optional(),
  sourceText: z.string().optional(),
  genes: z.array(z.string()).optional(),
  rsIdVerified: z.boolean().optional(),
  assessed: z.boolean().optional(),
});

const GenomicReportSchema = z
  .object({
    id: z.string().optional(),
    sampleId: z.string().optional(),
    sampleCode: z.string().optional(),
    patientName: z.string().optional(),
    doctor: z.string().optional(),
    clinic: z.string().optional(),
    nutritionPdfUrl: z.string().optional(),
    ancestryPdfUrl: z.string().optional(),
    originalPdfUrl: z.string().optional(),
    nativeTraits: z.record(z.string(), z.any()).optional(),
    snps: z.record(z.string(), z.any()).optional(),
  })
  .passthrough();

export const genomicReportConverter = createZodFirestoreConverter(GenomicReportSchema);

export const productConverter = createZodFirestoreConverter(ProductSchema);
export const patientConverter = createZodFirestoreConverter(PatientSchema);
export const prescriptionConverter = createZodFirestoreConverter(PrescriptionSchema);
export const orderConverter = createZodFirestoreConverter(OrderSchema);
export const quotationConverter = createZodFirestoreConverter(QuotationSchema);
export const protocolConverter = createZodFirestoreConverter(ProtocolSchemaZod);
export const customerConverter = createZodFirestoreConverter(AnyCustomerSchema);
export const supplierQuotationConverter = createZodFirestoreConverter(SupplierQuotationSchema);
export const quotationApprovalConverter = createZodFirestoreConverter(QuotationApprovalSchema);

export const converters = {
  productConverter,
  patientConverter,
  prescriptionConverter,
  orderConverter,
  quotationConverter,
  protocolConverter,
  customerConverter,
  supplierQuotationConverter,
  quotationApprovalConverter,
  genomicReportConverter,
};

export default converters;
