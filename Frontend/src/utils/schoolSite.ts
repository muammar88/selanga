export interface SchoolSite {
  id: number;
  name: string | null;
  url: string | null;
  ssl: string | null;
}

export type SchoolSiteAddressStatus =
  | 'available'
  | 'missing'
  | 'invalid';

export interface SchoolSiteAddress {
  href: string | null;
  host: string | null;
  status: SchoolSiteAddressStatus;
}

export function resolveSchoolSiteAddress(
  site: SchoolSite | null | undefined,
): SchoolSiteAddress {
  const candidates = [site?.ssl, site?.url];
  let hasAddressText = false;

  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const value = candidate.trim();
    if (!value) continue;
    hasAddressText = true;

    try {
      const parsed = new URL(value);
      if (
        !['http:', 'https:'].includes(parsed.protocol) ||
        !parsed.hostname ||
        parsed.username ||
        parsed.password
      ) {
        continue;
      }
      return {
        href: parsed.href,
        host: parsed.host,
        status: 'available',
      };
    } catch {
      // Try the next supported candidate.
    }
  }

  return {
    href: null,
    host: null,
    status: hasAddressText ? 'invalid' : 'missing',
  };
}
