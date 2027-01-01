import { useState, useEffect } from 'react';
import { fetchProductWithVariantsBySlug } from '@/repositories/productLookupRepository';

export function useProductBySlug(slug, { initialData = null, enabled = true } = {}) {
  const [product, setProduct] = useState(initialData || null);
  const [isLoading, setIsLoading] = useState(!initialData && enabled);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!enabled || initialData) {
      if (initialData) setProduct(initialData);
      setIsLoading(false);
      return;
    }
    async function fetchProduct() {
      if (!slug) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);

      try {
        const productData = await fetchProductWithVariantsBySlug(slug);
        if (productData) {
          setProduct(productData);
          return;
        }
        setProduct(null);
        setError(new Error('Product not found'));
      } catch (err) {
        console.error('Error fetching product by slug:', err);
        setError(err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchProduct();
  }, [slug]);

  return { product, isLoading, error };
}
