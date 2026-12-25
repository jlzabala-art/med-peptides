/**
 * src/repositories/productWriteRepository.js
 * Focused write/mutation facade over productRepository (zero breaking changes).
 * Prefer importing from here in Admin CRUD modules and import pipelines.
 */
export {
  invalidateProductsCache,
  importCoAs,
  importCatalogs,
  createProduct,
  updateProduct,
  updateProductPriceField,
  deleteProduct,
  createVariant,
  updateVariant,
  deleteVariant,
  batchCreateProducts,
  updateProductNestedField,
  mergeProductVariantsGroup,
  bulkUpdateCatalogRecords,
  batchUpdateSupplierProductCosts,
  updateVariantPricingFields,
} from './productRepository';
