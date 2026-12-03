import { describe, expect, it } from 'vitest';
import { checkoutSchema, grossFromNet, netFromGross, orderStatuses, vatFromGross } from '@/lib/commerce';

// These values are the confirmed Phase 6 VAT rule, not illustrative rates.
describe('commerce VAT rules', () => {
  it('extracts 18% VAT from a VAT-inclusive gross price', () => {
    expect(netFromGross(118)).toBe(100);
    expect(vatFromGross(118)).toBe(18);
  });
  it('uses gross × 18 / 118 for another amount', () => {
    expect(vatFromGross(250)).toBe(38.14);
    expect(netFromGross(250)).toBe(211.86);
  });
  it('adds VAT only when converting a net price', () => {
    expect(grossFromNet(100)).toBe(118);
  });
});

describe('checkout validation and statuses', () => {
  it('requires explicit terms acceptance', () => {
    const input = { contact_person: 'Nika Chikaidze', phone: '+995500000000', email: 'nika@example.test', company_name: '', company_id: '', delivery_method: 'pickup', city: '', region: '', address: '', comment: '' };
    expect(checkoutSchema.safeParse({ ...input, terms_accepted: false }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...input, terms_accepted: true }).success).toBe(true);
  });
  it('supports all eleven required order statuses', () => {
    expect(orderStatuses).toHaveLength(11);
    expect(orderStatuses).toContain('ready_for_pickup');
    expect(orderStatuses).toContain('cancelled');
  });
});
