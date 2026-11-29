import {
  IconApi,
  IconBooks,
  IconBrandTelegram,
  IconBuildingBank,
  IconBuildingCommunity,
  IconCalendarCheck,
  IconCash,
  IconLogs,
  IconNews,
  IconQuestionMark,
  IconReport,
  IconReportAnalytics,
  IconSchool,
  IconSettings,
  IconUserCheck,
  IconUserPlus,
  IconUsers,
  IconUsersGroup,
} from '@tabler/icons-vue';
import { resolveTablerIcon } from '@/utils/tablerIcon';
import { describe, expect, it } from 'vitest';

describe('resolveTablerIcon', () => {
  it.each([
    ['user-check', IconUserCheck],
    ['calendar-check', IconCalendarCheck],
    ['users-group', IconUsersGroup],
    ['school', IconSchool],
    ['building-community', IconBuildingCommunity],
    ['books', IconBooks],
    ['cash', IconCash],
    ['news', IconNews],
    ['building-bank', IconBuildingBank],
    ['user-plus', IconUserPlus],
    ['report-analytics', IconReportAnalytics],
    ['report', IconReport],
    ['settings', IconSettings],
    ['users', IconUsers],
    ['logs', IconLogs],
    ['brand-telegram', IconBrandTelegram],
    ['api', IconApi],
  ])('maps submenu seed icon %s to its intended Tabler component', (iconName, expectedIcon) => {
    expect(resolveTablerIcon(iconName)).toBe(expectedIcon);
  });

  it('returns the same component reference for repeated tab renders', () => {
    const first = resolveTablerIcon('history');
    const second = resolveTablerIcon('history');

    expect(first).toBe(second);
  });

  it('uses the same cash icon for the money-bill navigation alias', () => {
    expect(resolveTablerIcon('money-bill')).toBe(IconCash);
    expect(resolveTablerIcon('money-bill')).toBe(resolveTablerIcon('cash'));
  });

  it('uses the stable question mark fallback for missing icons', () => {
    const missing = resolveTablerIcon('icon-yang-tidak-ada');

    expect(missing).toBe(resolveTablerIcon('icon-lain-yang-tidak-ada'));
    expect(missing).toBe(resolveTablerIcon(null));
    expect(resolveTablerIcon(undefined)).toBe(IconQuestionMark);
    expect(resolveTablerIcon('')).toBe(IconQuestionMark);
  });
});
