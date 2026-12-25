/**
 * src/repositories/productReadRepository.js
 * Focused read-only facade over productRepository (zero breaking changes).
 * Prefer importing from here in Server Components & read-only catalog views.
 */
export {
  invalidateProductsCache,
  invalidateCatalogCache,
  getFeaturedProductsServer,
  getProductsByCategoryServer,
  getAllProducts,
  getProductsByIds,
  getActiveProducts,
  getActiveProductsPaginated,
  getProduct,
  getProductByName,
  getVariants,
  getAvailableVariants,
  getVariant,
  getProductWithVariants,
  getCatalog,
  getTestingCatalog,
  getVariantsByRoute,
  getVariantsBySupplier,
  getDefaultVariantByRoute,
  getProtocolsForVariant,
  getSuppliers,
  getSupplier,
  getRelatedEngineData,
  getProductEnrichment,
  fetchProductsWithVariantsByIds,
  listRawProductsLimited,
  listProductsByCanonicalKey,
  listProductsByProductType,
} from './productRepository';
