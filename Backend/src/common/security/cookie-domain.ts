const INDONESIAN_MULTI_LABEL_SUFFIXES = new Set([
  'ac.id',
  'biz.id',
  'co.id',
  'desa.id',
  'go.id',
  'mil.id',
  'my.id',
  'net.id',
  'or.id',
  'ponpes.id',
  'sch.id',
  'web.id',
]);

const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/**
 * Returns the narrowest shared cookie domain for a configured Site origin.
 * It avoids public multi-label suffixes such as sch.id and returns an empty
 * string for localhost, IP addresses, and invalid values.
 */
export function normalizeCookieDomain(value: string | null | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return '';

  try {
    const parsed = new URL(
      /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`,
    );
    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
    if (!hostname.includes('.') || IPV4.test(hostname)) {
      return '';
    }

    const parts = hostname.split('.');
    const suffix = parts.slice(-2).join('.');
    const suffixLength = INDONESIAN_MULTI_LABEL_SUFFIXES.has(suffix) ? 2 : 1;
    if (parts.length <= suffixLength) return '';
    return parts.slice(-(suffixLength + 1)).join('.');
  } catch {
    return '';
  }
}
