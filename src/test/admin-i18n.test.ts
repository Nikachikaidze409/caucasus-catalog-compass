import { describe, expect, it } from 'vitest';
import { formatAdminDate, formatAdminNumber, statusLabel, translateAdmin, translateDynamic } from '@/lib/admin-i18n';
import { parseWorkbook } from '@/lib/import-parser';

describe('admin localization', () => {
  it('shows Georgian by default text and English source text', () => {
    expect(translateAdmin('ka', 'Dashboard')).toBe('მთავარი დაფა');
    expect(translateAdmin('en', 'Dashboard')).toBe('Dashboard');
  });
  it('fills values into translated sentences', () => {
    expect(translateAdmin('ka', '{n} rows', { n: 12 })).toBe('12 სტრიქონი');
  });
  it('translates messages returned by the database and keeps unknown ones', () => {
    expect(translateDynamic('ka', 'Choose a category before publishing')).toBe('გამოქვეყნებამდე აირჩიეთ კატეგორია');
    expect(translateDynamic('ka', 'unexpected text')).toBe('unexpected text');
  });
  it('labels statuses in both languages', () => {
    expect(statusLabel('ka', 'published')).toBe('გამოქვეყნებული');
    expect(statusLabel('en', 'rolled_back')).toBe('Rolled back');
  });
  it('uses Georgian number and date formatting', () => {
    expect(formatAdminNumber('ka', 12_345.5)).toMatch(/^12\s345,5$/u);
    expect(formatAdminDate('ka', '2026-12-03T10:00:00Z')).toBe('03.12.2026');
  });
  it('reads Georgian text from a UTF-8 CSV import', () => {
    const csv = new TextEncoder().encode('ბრენდი,მოდელი,ფასი\nსამსუნგი,Galaxy S25,1200\n');
    const [sheet] = parseWorkbook(csv.buffer);
    expect(sheet?.headers).toContain('ბრენდი');
    expect(sheet?.rows[0]?.cells['ბრენდი']).toBe('სამსუნგი');
  });
});

describe('approved Georgian financial terminology', () => {
  it.each([
    ['Markup', 'ფასნამატი'],
    ['Gross margin', 'მთლიანი მოგების მარჟა'],
    ['Gross profit', 'მთლიანი მოგება'],
    ['Purchase price', 'შესყიდვის ფასი'],
    ['Total acquisition cost', 'შეძენის თვითღირებულება'],
    ['Total cost (₾)', 'სრული თვითღირებულება (₾)'],
    ['Additional costs (₾)', 'დამატებითი ხარჯები (₾)'],
    ['Retail selling price (₾)', 'საცალო ფასი (₾)'],
    ['Corporate selling price (₾)', 'კორპორაციული ფასი (₾)'],
    ['Promotional selling price (₾)', 'აქციის ფასი (₾)'],
    ['Preferred', 'პრიორიტეტული მომწოდებელი'],
    ['Roll back', 'ცვლილებების გაუქმება'],
    ['Commit approved rows', 'იმპორტის საბოლოო დადასტურება'],
  ] as const)('%s → %s', (key, expected) => {
    expect(translateAdmin('ka', key)).toBe(expected);
  });
  it('labels pending rows as pending approval', () => {
    expect(statusLabel('ka', 'pending')).toBe('დამტკიცების მოლოდინში');
  });
});
