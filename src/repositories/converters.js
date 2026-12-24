/**
 * src/repositories/converters.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical Firestore DataConverters backed by Zod schemas (Golden Rule #2).
 *
 * Uses `strictWrite: false` by default so legacy Firestore records are never
 * broken during gradual schema adoption, while reads consistently normalize
 * `createdAt` / `updatedAt` timestamps and attach `id`.
 */
import { createZodFirestoreConverter } from '../schemas/firestoreConverters.js';
import { ProductSchema } from '../schemas/productSchema.zod.js';
import { PatientSchema } from '../schemas/patientSchema.zod.js';
import { PrescriptionSchema } from '../schemas/prescriptionSchema.zod.js';
import { OrderSchema } from '../schemas/orderSchema.zod.js';
import { QuotationSchema } from '../schemas/quotationSchema.zod.js';
import { ProtocolSchemaZod } from '../schemas/protocolSchema.zod.js';
import { AnyCustomerSchema } from '../schemas/customerSchema.zod.js';

export const productConverter = createZodFirestoreConverter(ProductSchema);
export const patientConverter = createZodFirestoreConverter(PatientSchema);
export const prescriptionConverter = createZodFirestoreConverter(PrescriptionSchema);
export const orderConverter = createZodFirestoreConverter(OrderSchema);
export const quotationConverter = createZodFirestoreConverter(QuotationSchema);
export const protocolConverter = createZodFirestoreConverter(ProtocolSchemaZod);
export const customerConverter = createZodFirestoreConverter(AnyCustomerSchema);

export const converters = {
  productConverter,
  patientConverter,
  prescriptionConverter,
  orderConverter,
  quotationConverter,
  protocolConverter,
  customerConverter,
};

export default converters;
