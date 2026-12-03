// Only public DNS hostnames; never credentials, IP literals or internal hostnames.
export function publicSourceUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') { return null; }
    if (url.username !== '' || url.password !== '' || url.port !== '') { return null; }
    const host = url.hostname.toLowerCase();
    if (!host.includes('.') || /^[\d.]+$/u.test(host) || host.includes(':') || /(?:^|\.)(?:localhost|local|internal|test|invalid)$/u.test(host)) { return null; }
    return url;
  } catch { return null; }
}

export interface SourcedFact { name: string; value: string; quote: string; source_url: string }
export interface SourceText { url: string; text: string }

export function verifyFact(fact: Readonly<SourcedFact>, sources: ReadonlyArray<SourceText>): boolean {
  const quote = fact.quote.trim().toLowerCase();
  const value = fact.value.trim().toLowerCase();
  if (quote === '' || value === '' || !quote.includes(value)) { return false; }
  return sources.some((s) => s.url === fact.source_url && s.text.toLowerCase().includes(quote));
}
