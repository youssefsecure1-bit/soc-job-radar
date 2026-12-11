/**
 * Normalizes a job URL for identity comparisons across the verified and raw
 * feeds. Query strings are preserved because some job boards encode the
 * listing identifier there, but fragments and trailing slashes are ignored.
 */
export function canonicalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    parsed.protocol = parsed.protocol.toLowerCase();
    parsed.hostname = parsed.hostname.toLowerCase();
    parsed.hash = '';
    let result = parsed.toString();
    if (result.endsWith('/')) {
      result = result.slice(0, -1);
    }
    return result;
  } catch {
    return trimmed;
  }
}

interface JobIdentity {
  id: string;
  applyUrl: string;
}

export function isSameJob(a: JobIdentity, b: JobIdentity): boolean {
  if (a.id && a.id === b.id) return true;
  const aUrl = canonicalizeUrl(a.applyUrl);
  const bUrl = canonicalizeUrl(b.applyUrl);
  return aUrl.length > 0 && aUrl === bUrl;
}
