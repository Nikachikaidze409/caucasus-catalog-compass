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

function publicIpv4(bytes: ReadonlyArray<number>): boolean {
  if (bytes.length !== 4 || bytes.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) { return false; }
  const [a = 0, b = 0] = bytes;
  if (a === 0 || a === 10 || a === 127 || a >= 224) { return false; }
  if (a === 100 && b >= 64 && b <= 127) { return false; }
  if (a === 169 && b === 254) { return false; }
  if (a === 172 && b >= 16 && b <= 31) { return false; }
  if (a === 192 && (b === 0 || b === 168)) { return false; }
  if (a === 192 && b === 0 && bytes[2] === 2) { return false; }
  if (a === 198 && (b === 18 || b === 19)) { return false; }
  if (a === 198 && b === 51 && bytes[2] === 100) { return false; }
  if (a === 203 && b === 0 && bytes[2] === 113) { return false; }
  return true;
}

function ipv6Bytes(input: string): Array<number> | null {
  let value = input.toLowerCase().split('%')[0] ?? '';
  if (value.includes('.')) {
    const position = value.lastIndexOf(':');
    const ipv4 = value.slice(position + 1).split('.').map(Number);
    if (!publicIpv4(ipv4)) { return null; }
    const high = ((ipv4[0] ?? 0) << 8) | (ipv4[1] ?? 0);
    const low = ((ipv4[2] ?? 0) << 8) | (ipv4[3] ?? 0);
    value = `${value.slice(0, position)}:${high.toString(16)}:${low.toString(16)}`;
  }
  const halves = value.split('::');
  if (halves.length > 2) { return null; }
  const left = (halves[0] ?? '').split(':').filter((part) => part !== '');
  const right = (halves[1] ?? '').split(':').filter((part) => part !== '');
  const groups = halves.length === 1 ? left : [...left, ...Array.from({ length: 8 - left.length - right.length }, () => '0'), ...right];
  if (groups.length !== 8 || groups.some((part) => !/^[\da-f]{1,4}$/u.test(part))) { return null; }
  return groups.flatMap((part) => { const group = Number.parseInt(part, 16); return [group >> 8, group & 255]; });
}

// DNS answers must be globally routable unicast addresses; private, loopback, metadata and reserved ranges fail closed.
export function isPublicIp(input: string): boolean {
  const value = input.trim().replaceAll(/^\[|\]$/gu, '');
  if (/^[\d.]+$/u.test(value)) { return publicIpv4(value.split('.').map(Number)); }
  const bytes = ipv6Bytes(value);
  if (bytes === null) { return false; }
  const [a = 0, b = 0, c = 0, d = 0] = bytes;
  if (bytes.every((part) => part === 0) || bytes.slice(0, 15).every((part) => part === 0)) { return false; }
  if ((a & 254) === 252 || (a === 254 && (b & 192) === 128) || a === 255) { return false; }
  if (a === 32 && b === 1 && (c === 0 || c === 2 || c === 16 || (c === 13 && d === 184))) { return false; }
  if ((a === 1 && b === 0) || (a === 32 && b === 2)) { return false; }
  if (bytes.slice(0, 10).every((part) => part === 0) && bytes[10] === 255 && bytes[11] === 255) { return publicIpv4(bytes.slice(12)); }
  return true;
}

export function hasImageSignature(bytes: Readonly<Uint8Array>, contentType: string): boolean {
  const type = contentType.split(';')[0]?.trim().toLowerCase() ?? '';
  if (bytes.byteLength < 100) { return false; }
  if (type === 'image/jpeg') { return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255; }
  if (type === 'image/png') { return bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10; }
  if (type === 'image/webp') { return String.fromCodePoint(...bytes.slice(0, 4)) === 'RIFF' && String.fromCodePoint(...bytes.slice(8, 12)) === 'WEBP'; }
  return false;
}

export interface SourcedFact { name: string; value: string; quote: string; source_url: string }
export interface SourceText { url: string; text: string }

export function verifyFact(fact: Readonly<SourcedFact>, sources: ReadonlyArray<SourceText>): boolean {
  const quote = fact.quote.trim().toLowerCase();
  const value = fact.value.trim().toLowerCase();
  if (quote === '' || value === '' || !quote.includes(value)) { return false; }
  return sources.some((s) => s.url === fact.source_url && s.text.toLowerCase().includes(quote));
}
