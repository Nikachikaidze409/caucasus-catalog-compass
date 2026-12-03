import { describe, expect, it } from 'vitest';
import { publicSourceUrl, verifyFact } from '@/lib/enrichment-safety';

describe('supplier source safety', () => {
  it.each(['http://127.0.0.1/a','http://10.0.0.1/a','http://[::1]/','http://metadata.internal/a','file:///etc/passwd','https://user:password@example.com/a','http://localhost/a'])('blocks private source %s', (url) => { expect(publicSourceUrl(url)).toBeNull(); });
  it('accepts public product pages', () => { expect(publicSourceUrl('https://example.com/products/123')?.hostname).toBe('example.com'); });
  it('requires the value to be quoted in the claimed source', () => {
    const fact = { name: 'RAM', value: '16GB', quote: 'RAM: 16GB', source_url: 'supplier-file' };
    expect(verifyFact(fact, [{ url: 'supplier-file', text: 'RAM: 16GB; display 15 inch' }])).toBe(true);
    expect(verifyFact({ ...fact, value: '32GB' }, [{ url: 'supplier-file', text: 'RAM: 16GB' }])).toBe(false);
    expect(verifyFact(fact, [{ url: 'different-source', text: 'RAM: 16GB' }])).toBe(false);
  });
});
