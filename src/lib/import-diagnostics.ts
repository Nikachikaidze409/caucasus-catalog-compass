import type { AdminKey } from './admin-i18n';

export interface ImportIssueRow { classification: string; errors: ReadonlyArray<string> }

export function importIssueSuggestions(row: Readonly<ImportIssueRow>): Array<AdminKey> {
  const suggestions: Array<AdminKey> = [];
  if (row.errors.includes('Purchase price is missing or invalid')) {
    suggestions.push('Enter the supplier-confirmed regular purchase price. Keep the promotional price only when it is lower.');
    suggestions.push('If the supplier confirms that the promotional amount is the only purchase price, move it to Purchase price and clear Promotional purchase price.');
  }
  if (row.errors.includes('Brand is missing')) { suggestions.push('Enter the brand exactly as confirmed by the supplier.'); }
  if (row.errors.includes('Model is missing')) { suggestions.push('Enter the exact manufacturer model, including variant suffixes.'); }
  if (row.classification === 'duplicate') { suggestions.push('This brand and model occur more than once. Confirm the authoritative offer, consolidate it into one row and exclude the other.'); }
  if (row.classification === 'uncertain') { suggestions.push('Compare identifiers and the earlier matching product. Correct the identifier or model, or exclude this row.'); }
  return suggestions;
}
