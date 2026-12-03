export const AI_INPUT_CREDIT_PER_TOKEN = 0.00004;
export const AI_OUTPUT_CREDIT_PER_TOKEN = 0.0002;

export interface AiEstimate { inputTokens: number; outputTokens: number; credits: number }

export function estimateAiUsage(inputCharacters: number, items: number, locales: number): AiEstimate {
  const safeItems = Math.max(1, items);
  const calls = Math.max(1, safeItems * Math.max(1, locales));
  const inputTokens = Math.ceil(Math.max(0, inputCharacters) / 4) + calls * 900;
  const outputTokens = calls * 1_200;
  return { inputTokens, outputTokens, credits: inputTokens * AI_INPUT_CREDIT_PER_TOKEN + outputTokens * AI_OUTPUT_CREDIT_PER_TOKEN };
}

export function actualAiCredits(inputTokens: number, outputTokens: number): number {
  return Math.max(0, inputTokens) * AI_INPUT_CREDIT_PER_TOKEN + Math.max(0, outputTokens) * AI_OUTPUT_CREDIT_PER_TOKEN;
}
