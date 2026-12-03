import { describe, expect, it } from 'vitest';
import { hasImageSignature, isPublicIp } from '@/lib/enrichment-safety';
import { importIssueSuggestions } from '@/lib/import-diagnostics';
import { estimateAiUsage } from '@/lib/ai-usage';

describe('outbound network safety', () => {
  it.each(['10.1.2.3', '127.0.0.1', '169.254.169.254', '172.16.0.1', '192.168.1.1', '100.64.0.1', '0.0.0.0', '::1', 'fc00::1', 'fe80::1', '::ffff:10.0.0.1'])('blocks non-public address %s', (ip) => { expect(isPublicIp(ip)).toBe(false); });
  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111'])('allows public address %s', (ip) => { expect(isPublicIp(ip)).toBe(true); });
});

function pad(head: ReadonlyArray<number>): Uint8Array { const bytes = new Uint8Array(200); bytes.set(head); return bytes; }

describe('acquired image validation', () => {
  it('accepts matching JPEG and PNG signatures', () => {
    expect(hasImageSignature(pad([255, 216, 255]), 'image/jpeg')).toBe(true);
    expect(hasImageSignature(pad([137, 80, 78, 71, 13, 10, 26, 10]), 'image/png')).toBe(true);
  });
  it('rejects content that does not match its declared type', () => {
    expect(hasImageSignature(pad([60, 104, 116, 109, 108]), 'image/jpeg')).toBe(false);
    expect(hasImageSignature(pad([255, 216, 255]), 'image/svg+xml')).toBe(false);
  });
});

describe('import diagnostics', () => {
  it('suggests confirming the regular price when only a promotional price exists', () => {
    expect(importIssueSuggestions({ classification: 'invalid', errors: ['Purchase price is missing or invalid'] })).toHaveLength(2);
  });
  it('explains duplicates', () => { expect(importIssueSuggestions({ classification: 'duplicate', errors: [] })).toHaveLength(1); });
});

describe('AI usage estimate', () => {
  it('scales with products and languages before execution', () => {
    const one = estimateAiUsage(4000, 1, 1);
    const many = estimateAiUsage(4000, 10, 3);
    expect(many.outputTokens).toBe(one.outputTokens * 30);
    expect(many.credits).toBeGreaterThan(one.credits);
  });
});
