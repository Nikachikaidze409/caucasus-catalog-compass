import { describe, expect, it } from 'vitest';
import { canOrderProduct, filterProducts, discoverySchema, formatPrice, parseBrands, toggleBrand, pageCount } from '@/lib/store';
import type { Product } from '@/lib/store';

const product: Product = { id: '1', slug: 'phone', sku: 'SKU-1', model: 'Galaxy S', brand: 'Samsung', category: 'phones', price: 1200, previousPrice: 1500, image: '', specs: '', available: true, featured: false, preview: true, translations: [{ locale: 'en', title: 'Galaxy phone', description: 'Smartphone' }] };
describe('store rules', () => {
  it('does not allow preview products to be ordered', () => { expect(canOrderProduct(product)).toBe(false); });
  it('finds products by model across combined filters', () => { expect(filterProducts([product], discoverySchema.parse({ q: 'galaxy s', category: 'phones', offers: true, max: 1300 }), 'en')).toHaveLength(1); });
  it('toggles brands in the shared URL list', () => { expect(toggleBrand('Apple,Samsung', 'Samsung')).toBe('Apple'); expect(parseBrands(toggleBrand('Apple', 'LG'))).toEqual(['Apple', 'LG']); });
  it('counts catalog pages with at least one page', () => { expect(pageCount(0, 24)).toBe(1); expect(pageCount(49, 24)).toBe(3); });
  it('formats lari prices consistently', () => { expect(formatPrice(2699, 'en')).toBe('2,699 ₾'); });
});
