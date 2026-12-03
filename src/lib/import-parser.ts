import { read, utils } from 'xlsx';
import type { WorkSheet } from 'xlsx';
import { z } from 'zod';

export const importFields = ['ignore', 'external_id', 'sku', 'barcode', 'name', 'brand', 'model', 'category', 'purchase_price', 'promo_price', 'currency', 'stock', 'specs', 'url', 'image'] as const;
export type ImportField = (typeof importFields)[number];
export const importFieldSchema = z.enum(importFields);
export const mappingSchema = z.record(z.string(), importFieldSchema);
export type ColumnMapping = z.infer<typeof mappingSchema>;

export const fieldLabels: Readonly<Record<ImportField, string>> = { ignore: 'Ignore', external_id: 'Supplier product ID', sku: 'Supplier SKU', barcode: 'Barcode', name: 'Product name', brand: 'Brand', model: 'Model', category: 'Supplier category', purchase_price: 'Purchase price', promo_price: 'Promotional purchase price', currency: 'Currency', stock: 'Stock / warehouse', specs: 'Specifications', url: 'Product URL', image: 'Image reference' };

const keywords: ReadonlyArray<readonly [ImportField, ReadonlyArray<string>]> = [
  ['promo_price', ['აქცია', 'promo', 'sale', 'акция', 'discount', 'ფასდაკლ']],
  ['barcode', ['barcode', 'შტრიხ', 'штрих', 'ean', 'upc']],
  ['sku', ['sku', 'კოდი', 'артикул', 'code']],
  ['category', ['კატეგორია', 'category', 'категория']],
  ['brand', ['ბრენდი', 'brand', 'бренд', 'მწარმოებ', 'производ']],
  ['model', ['მოდელი', 'model', 'модель']],
  ['name', ['დასახელება', 'name', 'наименование', 'title', 'product', 'название']],
  ['purchase_price', ['ფასი', 'price', 'цена', 'cost', 'ღირებ']],
  ['currency', ['currency', 'ვალუტა', 'валюта']],
  ['stock', ['საწყობი', 'stock', 'склад', 'მარაგ', 'наличие', 'warehouse']],
  ['specs', ['მახასიათებ', 'spec', 'характерист', 'description', 'აღწერ', 'описание']],
  ['url', ['link', 'url', 'ბმული', 'ссылка']],
  ['image', ['image', 'photo', 'სურათ', 'фото']],
  ['external_id', ['id']],
];

export function suggestField(header: string): ImportField {
  const value = header.trim().toLowerCase();
  if (value === '') { return 'ignore'; }
  for (const [field, words] of keywords) {
    if (field === 'external_id') { if (value === 'id' || value === 'product id') { return field; } continue; }
    if (words.some((word) => value.includes(word))) { return field; }
  }
  return 'ignore';
}

export function suggestMapping(headers: ReadonlyArray<string>): ColumnMapping {
  const mapping: ColumnMapping = {};
  const used = new Set<ImportField>();
  for (const header of headers) {
    const field = suggestField(header);
    mapping[header] = field !== 'ignore' && used.has(field) ? 'ignore' : field;
    used.add(field);
  }
  return mapping;
}

export function headerSignature(headers: ReadonlyArray<string>): string { return headers.flatMap((header) => { const value = header.trim().toLowerCase(); return value === '' ? [] : [value]; }).toSorted().join('|'); }

function normalizePart(value: string): string { return value.toLowerCase().normalize('NFKC').replaceAll(/[^\p{L}\p{N}]+/gu, ''); }
export function matchKey(brand: string, model: string): string { return `${normalizePart(brand)}|${normalizePart(model)}`; }

export function parsePrice(value: string): number | null {
  let text = value.replaceAll(/[^\d,.-]/gu, '');
  if (text === '') { return null; }
  if (text.includes(',') && !text.includes('.')) { text = text.replace(',', '.'); } else { text = text.replaceAll(',', ''); }
  const parsed = Number(text);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : null;
}

export function detectCurrency(values: ReadonlyArray<string>, fallback: string): string {
  const joined = values.join(' ').toLowerCase();
  if (joined.includes('$') || joined.includes('usd')) { return 'USD'; }
  if (joined.includes('€') || joined.includes('eur')) { return 'EUR'; }
  if (joined.includes('₾') || joined.includes('gel') || joined.includes('ლარ')) { return 'GEL'; }
  return fallback;
}

const cellSchema = z.union([z.string(), z.number().transform(String), z.boolean().transform(String), z.unknown().transform(() => '')]);
const matrixSchema = z.array(z.array(cellSchema));
const linkCellSchema = z.object({ l: z.object({ Target: z.string() }) });
export interface SheetRow { row: number; cells: Record<string, string>; links: Record<string, string> }
export interface ParsedSheet { name: string; headerRow: number; headers: Array<string>; rows: Array<SheetRow> }

function cellText(value: string | undefined): string { return (value ?? '').trim(); }

function headerScore(values: ReadonlyArray<string>): number { return values.filter((value) => suggestField(value) !== 'ignore').length; }

function parseSheet(name: string, sheet: Readonly<WorkSheet>): ParsedSheet | null {
  const ref = sheet['!ref'];
  if (ref === undefined) { return null; }
  const range = utils.decode_range(ref);
  const matrix = matrixSchema.parse(utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '', blankrows: true }));
  let headerIndex = -1;
  let best = 1;
  for (let index = 0; index < Math.min(matrix.length, 30); index += 1) {
    const score = headerScore(matrix[index] ?? []);
    if (score > best) { best = score; headerIndex = index; }
  }
  if (headerIndex === -1) { return null; }
  const headerValues = matrix[headerIndex] ?? [];
  const headers: Array<string> = [];
  for (let column = 0; column <= range.e.c - range.s.c; column += 1) {
    const label = cellText(headerValues[column]);
    headers.push(label === '' ? `Column ${column + 1}` : label);
  }
  const rows: Array<SheetRow> = [];
  for (let index = headerIndex + 1; index < matrix.length; index += 1) {
    const values = matrix[index] ?? [];
    if (values.every((value) => cellText(value) === '')) { continue; }
    const cells: Record<string, string> = {};
    const links: Record<string, string> = {};
    headers.forEach((header, column) => {
      cells[header] = cellText(values[column]);
      const address = utils.encode_cell({ r: range.s.r + index, c: range.s.c + column });
      const cell: unknown = sheet[address];
      const linked = linkCellSchema.safeParse(cell);
      if (linked.success && linked.data.l.Target !== '') { links[header] = linked.data.l.Target; }
    });
    rows.push({ row: range.s.r + index + 1, cells, links });
  }
  return { name, headerRow: range.s.r + headerIndex + 1, headers, rows };
}

export function parseWorkbook(data: Readonly<ArrayBuffer> | Readonly<Uint8Array>): Array<ParsedSheet> {
  const workbook = read(data, { type: 'array', cellDates: false, codepage: 65_001 });
  const sheets: Array<ParsedSheet> = [];
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    if (sheet === undefined) { continue; }
    const parsed = parseSheet(name, sheet);
    if (parsed !== null) { sheets.push(parsed); }
  }
  return sheets;
}

export const normalizedSchema = z.object({ external_id: z.string(), sku: z.string(), barcode: z.string(), name: z.string(), brand: z.string(), model: z.string(), category: z.string(), purchase_price: z.number().nullable(), promo_price: z.number().nullable(), currency: z.string(), stock: z.string(), specs: z.string(), url: z.string(), image: z.string(), warnings: z.array(z.string()).default([]) });
export type NormalizedRow = z.infer<typeof normalizedSchema>;

export interface NormalizedResult { incoming: NormalizedRow; errors: Array<string>; key: string }
export function normalizeRow(row: Readonly<SheetRow>, mapping: Readonly<ColumnMapping>, defaultCurrency: string): NormalizedResult {
  const values: Partial<Record<ImportField, string>> = {};
  const linkFor: Partial<Record<ImportField, string>> = {};
  for (const [header, field] of Object.entries(mapping)) {
    if (field === 'ignore') { continue; }
    if (values[field] === undefined || cellText(values[field]) === '') { values[field] = row.cells[header] ?? ''; }
    const link = row.links[header];
    if (link !== undefined) { linkFor[field] = link; }
  }
  const text = (field: ImportField): string => cellText(values[field]);
  const firstLink = Object.values(row.links)[0] ?? '';
  const brand = text('brand');
  const model = text('model');
  const category = text('category');
  const name = text('name') === '' ? [category, brand, model].filter((part) => part !== '').join(' ') : text('name');
  const purchase = parsePrice(text('purchase_price'));
  const promo = parsePrice(text('promo_price'));
  const urlCell = text('url');
  const url = urlCell.startsWith('http') ? urlCell : linkFor.url ?? linkFor.model ?? linkFor.name ?? firstLink;
  const currencyText = text('currency');
  const currency = currencyText === '' ? detectCurrency([text('purchase_price'), text('promo_price')], defaultCurrency) : currencyText.toUpperCase();
  const errors: Array<string> = [];
  const warnings: Array<string> = [];
  if (brand === '') { errors.push('Brand is missing'); }
  if (model === '') { errors.push('Model is missing'); }
  if (purchase === null || purchase <= 0) { errors.push('Purchase price is missing or invalid'); }
  if (promo !== null && purchase !== null && promo >= purchase) { warnings.push('Promotional price is not lower than the regular price'); }
  if (url === '') { warnings.push('No product link'); }
  const incoming: NormalizedRow = { external_id: text('external_id'), sku: text('sku'), barcode: text('barcode'), name, brand, model, category, purchase_price: purchase, promo_price: promo, currency, stock: text('stock'), specs: text('specs'), url, image: text('image'), warnings };
  const result: NormalizedResult = { incoming, errors, key: brand === '' || model === '' ? '' : matchKey(brand, model) };
  return result;
}
