import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { matchKey, normalizeRow, parsePrice, parseWorkbook, suggestMapping } from '@/lib/import-parser';
import { computePricing, rulePrice, suggestRetailPrice } from '@/lib/pricing';

const uploads = '/mnt/user-uploads/projects/a6d789e0-8f39-4bd4-b710-b608775aa1bc';
const workbookName = existsSync(uploads) ? readdirSync(uploads).find((name) => name.endsWith('.xlsx')) : undefined;

describe('pricing', () => {
  it('distinguishes markup from gross margin', () => {
    const result = computePricing({ purchasePrice: 75, promoPurchasePrice: null, exchangeRate: 1, additionalCosts: 0, retailPrice: 118 });
    expect(result.markupPercent).toBe(33.33);
    expect(result.marginPercent).toBe(25);
    expect(result.grossProfit).toBe(25);
  });
  it('uses promotional purchase price, exchange rate and extra costs', () => {
    expect(computePricing({ purchasePrice: 100, promoPurchasePrice: 80, exchangeRate: 2.7, additionalCosts: 10, retailPrice: null }).totalCost).toBe(226);
  });
  it('suggests a price for a target margin', () => { expect(suggestRetailPrice(80, 20)).toBe(118); });
});

describe('import normalization', () => {
  it('keeps colour and capacity variants separate', () => { expect(matchKey('DIXI', 'WMDXF60W')).not.toBe(matchKey('DIXI', 'WMDXF60S')); });
  it('matches the same model regardless of spacing and case', () => { expect(matchKey('Hisense', 'WF1I6022BWTU2/A')).toBe(matchKey('hisense', 'wf1i6022bwtu2 a')); });
  it('parses localized prices', () => { expect(parsePrice('1 299,50 ₾')).toBe(1299.5); });
  it('flags rows without a price as invalid', () => {
    const result = normalizeRow({ row: 2, cells: { Brand: 'LG', Model: 'X1', Price: '' }, links: {} }, { Brand: 'brand', Model: 'model', Price: 'purchase_price' }, 'GEL');
    expect(result.errors).toContain('Purchase price is missing or invalid');
  });
});

describe.skipIf(workbookName === undefined)('Megatechnica workbook', () => {
  const sheets = parseWorkbook(readFileSync(`${uploads}/${workbookName ?? ''}`));
  it('reads all seven worksheets', () => { expect(sheets).toHaveLength(7); });
  it('extracts embedded hyperlinks rather than visible text', () => {
    const links = sheets.flatMap((sheet) => sheet.rows.flatMap((row) => Object.values(row.links)));
    expect(links.length).toBeGreaterThan(700);
    expect(links.every((link) => link.startsWith('http'))).toBe(true);
  });
  it('maps Georgian headers and normalizes the first product', () => {
    const [first] = sheets;
    expect(first).toBeDefined();
    if (first === undefined) { return; }
    const mapping = suggestMapping(first.headers);
    expect(mapping['ფასი']).toBe('purchase_price');
    expect(mapping['აქცია']).toBe('promo_price');
    const [row] = first.rows;
    if (row === undefined) { return; }
    const normalized = normalizeRow(row, mapping, 'GEL');
    expect(normalized.incoming.model).toBe('AD8051');
    expect(normalized.incoming.purchase_price).toBe(230);
    expect(normalized.incoming.promo_price).toBe(180);
    expect(normalized.incoming.url).toContain('megatechnica.ge');
  });
});

describe('pricing rules', () => {
  it('fixed profit adds the amount to total cost', () => { expect(rulePrice(100, 'fixed_profit', 25, 'none')).toBe(147.5); });
  it('markup multiplies total cost', () => { expect(rulePrice(100, 'markup', 30, 'none')).toBe(153.4); });
  it('target gross margin divides by (1 − margin)', () => { expect(rulePrice(80, 'target_margin', 20, 'none')).toBe(118); });
  it('whole rounding rounds up to the next lari', () => { expect(rulePrice(100, 'markup', 10.5, 'whole')).toBe(131); });
  it('nine rounding ends prices in 9', () => { expect(rulePrice(100, 'markup', 30, 'nine')).toBe(159); expect(rulePrice(100, 'fixed_profit', 29, 'nine')).toBe(159); });
  it('rejects a target margin of 100% or more', () => { expect(rulePrice(100, 'target_margin', 100, 'none')).toBeNull(); });
});
