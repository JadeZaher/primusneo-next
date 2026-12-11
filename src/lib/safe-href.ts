const MAX_HREF_LENGTH = 2048;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/**
 * Validates and normalizes untrusted CMS link href values before rendering.
 * Allows safe site-relative paths and credential-free http/https/mailto URLs.
 */
export function safePortableHref(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_HREF_LENGTH || CONTROL_CHAR_RE.test(trimmed)) {
    return undefined;
  }

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('\\')) {
      return undefined;
    }
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return undefined;
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return undefined;
  }
  if (parsed.username || parsed.password) {
    return undefined;
  }
  if (parsed.protocol === 'mailto:' && (parsed.host || !parsed.pathname.trim())) {
    return undefined;
  }
  if (parsed.href.length > MAX_HREF_LENGTH) {
    return undefined;
  }

  return parsed.href;
}

export type ResolvedSafeLink = {
  kind: 'relative' | 'mailto' | 'external';
  href: string;
};

/**
 * Classifies sanitized links so UI callers can dispatch Next <Link>, plain mailto:,
 * or noopener external anchors without duplicating URL scheme inspection.
 */
export function resolveSafeLink(value: unknown): ResolvedSafeLink | null {
  const href = safePortableHref(value);
  if (!href) {
    return null;
  }
  if (href.startsWith('/')) {
    return { kind: 'relative', href };
  }
  if (href.startsWith('mailto:')) {
    return { kind: 'mailto', href };
  }
  return { kind: 'external', href };
}
