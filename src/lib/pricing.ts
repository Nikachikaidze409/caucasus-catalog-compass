export interface PricingInput { purchasePrice: number | null; promoPurchasePrice: number | null; exchangeRate: number; additionalCosts: number; retailPrice: number | null }
export interface PricingResult { purchaseCostGel: number | null; totalCost: number | null; markupPercent: number | null; marginPercent: number | null; grossProfit: number | null }

function round(value: number): number { return Math.round(value * 100) / 100; }

// Effective purchase cost uses the supplier's promotional purchase price when one exists.
export function computePricing(input: Readonly<PricingInput>): PricingResult {
  const base = input.promoPurchasePrice ?? input.purchasePrice;
  if (base === null || input.exchangeRate <= 0) { return { purchaseCostGel: null, totalCost: null, markupPercent: null, marginPercent: null, grossProfit: null }; }
  const purchaseCostGel = round(base * input.exchangeRate);
  const totalCost = round(purchaseCostGel + input.additionalCosts);
  if (input.retailPrice === null || input.retailPrice <= 0) { return { purchaseCostGel, totalCost, markupPercent: null, marginPercent: null, grossProfit: null }; }
  const grossProfit = round(input.retailPrice - totalCost);
  return { purchaseCostGel, totalCost, grossProfit, markupPercent: totalCost > 0 ? round((grossProfit / totalCost) * 100) : null, marginPercent: round((grossProfit / input.retailPrice) * 100) };
}

// Selling price that reaches a target gross margin: cost / (1 - margin).
export function suggestRetailPrice(totalCost: number, targetMarginPercent: number): number | null {
  if (targetMarginPercent >= 100 || targetMarginPercent < 0 || totalCost <= 0) { return null; }
  return Math.ceil(totalCost / (1 - targetMarginPercent / 100));
}

export type RuleMethod = 'fixed_profit' | 'markup' | 'target_margin';
export type RuleRounding = 'none' | 'whole' | 'nine';

// Mirrors the database function rule_price, which is authoritative for bulk calculation.
export function rulePrice(totalCost: number, method: RuleMethod, value: number, rounding: RuleRounding): number | null {
  if (totalCost <= 0 || value < 0 || (method === 'target_margin' && value >= 100)) { return null; }
  const raw = method === 'fixed_profit' ? totalCost + value : method === 'markup' ? totalCost * (1 + value / 100) : totalCost / (1 - value / 100);
  if (rounding === 'none') { return round(raw); }
  if (rounding === 'whole') { return Math.ceil(raw - 1e-9); }
  return Math.ceil((raw + 1) / 10 - 1e-9) * 10 - 1;
}
