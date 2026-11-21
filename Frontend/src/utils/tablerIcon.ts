import * as TablerIcons from '@tabler/icons-vue';
import type { Component } from 'vue';

const iconComponents = TablerIcons as unknown as Record<string, Component | undefined>;
const iconCache = new Map<string, Component>();
const fallbackIcon = TablerIcons.IconQuestionMark;

function toPascalCase(iconName: string) {
  return (
    'Icon' +
    iconName
      .trim()
      .toLowerCase()
      .replace(/^fa-(?:solid|regular|brands)\s+/, '')
      .replace(/^fa[brs]?\s+/, '')
      .replace(/^fa-/, '')
      .replace(/^ti-/, '')
      .split(/[\s_-]+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join('')
  );
}

export function resolveTablerIcon(iconName?: string | null): Component {
  const cacheKey = iconName?.trim() || '__fallback__';
  const cachedIcon = iconCache.get(cacheKey);

  if (cachedIcon) return cachedIcon;

  const resolvedIcon =
    cacheKey === '__fallback__' ? fallbackIcon : iconComponents[toPascalCase(cacheKey)];
  const stableIcon = resolvedIcon ?? fallbackIcon;
  iconCache.set(cacheKey, stableIcon);

  return stableIcon;
}
