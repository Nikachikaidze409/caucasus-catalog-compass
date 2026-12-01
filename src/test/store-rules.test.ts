import { describe, expect, it } from 'vitest';
import { canOrderProduct, filterProducts, discoverySchema, formatPrice } from '@/lib/store';
import type { Product } from '@/lib/store';

const product: Product = { id: '1', slug: 'phone', sku: 'SKU-1', model: 'Galaxy S', brand: 'Samsung', category: 'phones', price: 1200, previousPrice: 1500, image: '', available: true, featured: false, preview: true, translations: [{ locale: 'en', title: 'Galaxy phone', description: 'Smartphone' }] };
describe('store rules', () => {
  it('does not allow preview products to be ordered', () => { expect(canOrderProduct(product)).toBe(false); });
  it('finds products by model across combined filters', () => { expect(filterProducts([product], discoverySchema.parse({ q: 'galaxy s', category: 'phones', offers: true, max: 1300 }), 'en')).toHaveLength(1); });
  it('formats lari prices consistently', () => { expect(formatPrice(2699, 'en')).toBe('2,699 ₾'); });
});
