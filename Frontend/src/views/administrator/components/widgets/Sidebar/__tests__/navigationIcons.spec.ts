import {
  IconBuilding,
  IconCash,
  IconDeviceDesktop,
  IconLayoutGrid,
  IconTools,
} from '@tabler/icons-vue';
import { describe, expect, it } from 'vitest';
import { navigationFallbackIcon, resolveNavigationIcon } from '../navigationIcons';

describe('resolveNavigationIcon', () => {
  it.each([
    ['building', IconBuilding],
    ['money-bill', IconCash],
    ['computer', IconDeviceDesktop],
    ['screwdriver-wrench', IconTools],
  ])('maps submenu seed icon %s to its intended component', (iconName, expectedIcon) => {
    expect(resolveNavigationIcon(iconName)).toBe(expectedIcon);
  });

  it.each([undefined, null, '', 'icon-yang-tidak-ada'])(
    'uses the navigation fallback for %s',
    (iconName) => {
      expect(resolveNavigationIcon(iconName)).toBe(navigationFallbackIcon);
      expect(navigationFallbackIcon).toBe(IconLayoutGrid);
    },
  );
});
