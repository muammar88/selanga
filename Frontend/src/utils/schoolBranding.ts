import { API_URL } from '@/config/config';

const PLATFORM_FALLBACK_ICONS = new Set(['', 'favicon.ico', 'default.webp', 'selanga.png']);
const PLATFORM_FALLBACK_LOGOS = new Set(['', 'default.webp', 'selanga.png']);

export const DEFAULT_SCHOOL_PRIMARY_COLOR = '#FFFFFF';
export const DEFAULT_SCHOOL_SECONDARY_COLOR = '#0D4F82';
const SCHOOL_DARK_FOREGROUND = '#000000';
const SCHOOL_LIGHT_FOREGROUND = '#FFFFFF';
const SCHOOL_DARK_SURFACE = '#111827';

export interface SchoolColors {
  primary: string;
  secondary: string;
}

export function normalizeSchoolColor(value: unknown): string | null {
  if (typeof value !== 'string') return null;

  let hex = value.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    hex = hex
      .split('')
      .map((character) => `${character}${character}`)
      .join('');
  }

  return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex.toUpperCase()}` : null;
}

export function resolveSchoolColors(
  primaryColor: unknown,
  secondaryColor: unknown,
  legacyColors?: { primary?: unknown; secondary?: unknown } | null,
): SchoolColors {
  return {
    primary:
      normalizeSchoolColor(primaryColor) ??
      normalizeSchoolColor(legacyColors?.primary) ??
      DEFAULT_SCHOOL_PRIMARY_COLOR,
    secondary:
      normalizeSchoolColor(secondaryColor) ??
      normalizeSchoolColor(legacyColors?.secondary) ??
      DEFAULT_SCHOOL_SECONDARY_COLOR,
  };
}

function hexToRgb(color: string): [number, number, number] {
  const normalized = normalizeSchoolColor(color);
  if (!normalized) return [0, 0, 0];

  return [
    Number.parseInt(normalized.slice(1, 3), 16),
    Number.parseInt(normalized.slice(3, 5), 16),
    Number.parseInt(normalized.slice(5, 7), 16),
  ];
}

function rgbToHex(red: number, green: number, blue: number): string {
  const channel = (value: number) =>
    Math.round(Math.min(255, Math.max(0, value)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${channel(red)}${channel(green)}${channel(blue)}`;
}

export function mixSchoolColors(color: string, target: string, targetWeight: number): string {
  const sourceRgb = hexToRgb(color);
  const targetRgb = hexToRgb(target);
  const weight = Math.min(1, Math.max(0, targetWeight));
  const mix = (source: number, destination: number) => source + (destination - source) * weight;

  return rgbToHex(
    mix(sourceRgb[0], targetRgb[0]),
    mix(sourceRgb[1], targetRgb[1]),
    mix(sourceRgb[2], targetRgb[2]),
  );
}

export function getSchoolColorLuminance(color: string): number {
  const channels = hexToRgb(color).map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function getSchoolColorContrast(first: string, second: string): number {
  const firstLuminance = getSchoolColorLuminance(first);
  const secondLuminance = getSchoolColorLuminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getSchoolReadableTextColor(background: string): string {
  const lightContrast = getSchoolColorContrast(SCHOOL_LIGHT_FOREGROUND, background);
  const darkContrast = getSchoolColorContrast(SCHOOL_DARK_FOREGROUND, background);

  return lightContrast >= darkContrast ? SCHOOL_LIGHT_FOREGROUND : SCHOOL_DARK_FOREGROUND;
}

function ensureSchoolColorContrast(
  color: string,
  background: string,
  minimumContrast = 4.5,
): string {
  if (getSchoolColorContrast(color, background) >= minimumContrast) {
    return color;
  }

  const whiteContrast = getSchoolColorContrast(SCHOOL_LIGHT_FOREGROUND, background);
  const darkContrast = getSchoolColorContrast(SCHOOL_DARK_FOREGROUND, background);
  const target = whiteContrast >= darkContrast ? SCHOOL_LIGHT_FOREGROUND : SCHOOL_DARK_FOREGROUND;

  let lowerBound = 0;
  let upperBound = 1;
  let candidate = mixSchoolColors(color, target, 1);

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const middle = (lowerBound + upperBound) / 2;
    candidate = mixSchoolColors(color, target, middle);

    if (getSchoolColorContrast(candidate, background) >= minimumContrast) {
      upperBound = middle;
    } else {
      lowerBound = middle;
    }
  }

  return mixSchoolColors(color, target, upperBound);
}

function shiftBackgroundForContrast(
  background: string,
  foreground: string,
  weight: number,
): string {
  const awayFromForeground =
    foreground === SCHOOL_LIGHT_FOREGROUND ? '#000000' : SCHOOL_LIGHT_FOREGROUND;
  const preferred = mixSchoolColors(background, awayFromForeground, weight);

  if (preferred !== background && getSchoolColorContrast(foreground, preferred) >= 4.5) {
    return preferred;
  }

  const fallback = mixSchoolColors(background, foreground, weight);
  if (getSchoolColorContrast(foreground, fallback) >= 4.5) {
    return fallback;
  }

  return awayFromForeground;
}

export function createSchoolThemeStyle(
  primaryColor: unknown,
  secondaryColor: unknown,
  legacyColors?: { primary?: unknown; secondary?: unknown } | null,
): Record<string, string> {
  const colors = resolveSchoolColors(primaryColor, secondaryColor, legacyColors);
  const onPrimary = getSchoolReadableTextColor(colors.primary);
  const onSecondary = getSchoolReadableTextColor(colors.secondary);
  const sidebarContrastTarget =
    onSecondary === SCHOOL_LIGHT_FOREGROUND ? '#000000' : SCHOOL_LIGHT_FOREGROUND;
  const secondaryShiftTarget =
    getSchoolColorLuminance(colors.secondary) < 0.4 ? '#FFFFFF' : '#000000';
  const primaryEnd = shiftBackgroundForContrast(colors.primary, onPrimary, 0.08);
  const secondaryHover = shiftBackgroundForContrast(colors.secondary, onSecondary, 0.12);
  const secondaryActive = shiftBackgroundForContrast(colors.secondary, onSecondary, 0.14);

  return {
    '--school-primary': colors.primary,
    '--school-primary-end': primaryEnd,
    '--school-on-primary': onPrimary,
    '--school-secondary': colors.secondary,
    '--school-on-secondary': onSecondary,
    '--school-secondary-hover': secondaryHover,
    '--school-secondary-active': secondaryActive,
    '--school-secondary-sidebar-start': mixSchoolColors(
      colors.secondary,
      sidebarContrastTarget,
      0.35,
    ),
    '--school-secondary-sidebar-end': mixSchoolColors(
      colors.secondary,
      sidebarContrastTarget,
      0.12,
    ),
    '--school-secondary-ink': ensureSchoolColorContrast(colors.secondary, '#FFFFFF'),
    '--school-secondary-ink-dark': ensureSchoolColorContrast(colors.secondary, SCHOOL_DARK_SURFACE),
    '--school-secondary-border': mixSchoolColors(colors.secondary, secondaryShiftTarget, 0.18),
    '--school-sidebar-muted': `${onSecondary}BF`,
    '--school-sidebar-subtle': `${onSecondary}14`,
    '--school-sidebar-hover': `${onSecondary}0D`,
    '--school-sidebar-border': `${onSecondary}12`,
    '--school-sidebar-glow': `${onSecondary}29`,
    '--school-header-glow': `${colors.secondary}24`,
  };
}

export function getSchoolLogoUrl(logo: string | null | undefined, fallback = ''): string {
  const normalizedLogo = logo?.trim() ?? '';

  if (PLATFORM_FALLBACK_LOGOS.has(normalizedLogo)) {
    return fallback;
  }

  if (normalizedLogo.startsWith('/public/')) {
    return `${API_URL}${normalizedLogo}`;
  }

  if (
    /^(https?:)?\/\//i.test(normalizedLogo) ||
    normalizedLogo.startsWith('data:') ||
    normalizedLogo.startsWith('blob:')
  ) {
    return normalizedLogo;
  }

  if (normalizedLogo.startsWith('/')) {
    return `${API_URL}${normalizedLogo}`;
  }

  return `${API_URL}/public/sekolah/logo/${normalizedLogo}`;
}

export function getSchoolIconUrl(
  icon: string | null | undefined,
  fallback = '/favicon.ico',
): string {
  const normalizedIcon = icon?.trim() ?? '';

  if (PLATFORM_FALLBACK_ICONS.has(normalizedIcon)) {
    return fallback;
  }

  if (normalizedIcon.startsWith('/public/')) {
    return `${API_URL}${normalizedIcon}`;
  }

  if (
    /^(https?:)?\/\//i.test(normalizedIcon) ||
    normalizedIcon.startsWith('data:') ||
    normalizedIcon.startsWith('blob:') ||
    normalizedIcon.startsWith('/')
  ) {
    return normalizedIcon;
  }

  return `${API_URL}/public/sekolah/icon/${normalizedIcon}`;
}
