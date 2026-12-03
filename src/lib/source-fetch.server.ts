import { z } from 'zod';
import { isPublicIp, publicSourceUrl } from './enrichment-safety';

export interface PublicDownload { url: string; contentType: string; bytes: Uint8Array }
const dnsSchema = z.object({ Answer: z.array(z.object({ type: z.number(), data: z.string() })).optional() });

async function resolvesPublicly(hostname: string): Promise<boolean> {
  const answers = await Promise.all([1, 28].map(async (type) => {
    const response = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`, { headers: { accept: 'application/dns-json' }, redirect: 'manual' }).catch(() => null);
    if (response === null || !response.ok) { return []; }
    const parsed = dnsSchema.safeParse(await response.json().catch(() => null));
    return (parsed.success ? parsed.data.Answer : undefined)?.filter((answer) => answer.type === type).map((answer) => answer.data) ?? [];
  }));
  const addresses = answers.flat();
  return addresses.length > 0 && addresses.every((address) => isPublicIp(address));
}

async function boundedBody(response: Response, maxBytes: number): Promise<Uint8Array> {
  const declared = Number(response.headers.get('content-length') ?? 0);
  if (declared > maxBytes) { throw new Error('The supplier response is too large'); }
  if (response.body === null) { return new Uint8Array(); }
  const reader = response.body.getReader();
  const chunks: Array<Uint8Array> = [];
  const readNext = async (seen: number): Promise<number> => {
    const next = await reader.read();
    if (next.done) { return seen; }
    const size = seen + next.value.byteLength;
    if (size > maxBytes) { await reader.cancel(); throw new Error('The supplier response is too large'); }
    chunks.push(next.value);
    return readNext(size);
  };
  const total = await readNext(0);
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}

// Fails closed: HTTPS only, public DNS answers only, no redirects/credentials/custom ports, bounded response bytes.
// DNS validation is intentionally separate from AI timeouts: an inconclusive resolution is never fetched.
export async function downloadPublicSource(rawUrl: string, accept: string, maxBytes: number): Promise<PublicDownload> {
  const url = publicSourceUrl(rawUrl);
  if (url === null || url.protocol !== 'https:') { throw new Error('The supplier URL is not a safe public HTTPS address'); }
  if (!(await resolvesPublicly(url.hostname))) { throw new Error('The supplier URL does not resolve to a public network address'); }
  const response = await fetch(url, { headers: { 'user-agent': 'CET-catalog-enrichment/1.0', accept }, redirect: 'manual' });
  if (response.status >= 300 && response.status < 400) { throw new Error('Supplier redirects are not followed'); }
  if (!response.ok) { throw new Error('The supplier source could not be downloaded'); }
  const contentType = (response.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  const bytes = await boundedBody(response, maxBytes);
  return { url: url.href, contentType, bytes };
}
