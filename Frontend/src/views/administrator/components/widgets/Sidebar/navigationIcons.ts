import type { Component } from 'vue';
import {
  IconBuilding,
  IconBuildingCommunity,
  IconCash,
  IconCashBanknote,
  IconChartBar,
  IconChartLine,
  IconChartPie,
  IconCloudUpload,
  IconDeviceDesktop,
  IconHome,
  IconInfoCircle,
  IconLayoutGrid,
  IconListSearch,
  IconLogs,
  IconSchool,
  IconSettings,
  IconShield,
  IconTools,
  IconUsers,
} from '@tabler/icons-vue';

const navigationIcons: Record<string, Component> = {
  'building-columns': IconBuildingCommunity,
  building: IconBuilding,
  'chart-bar': IconChartBar,
  'chart-line': IconChartLine,
  'chart-pie': IconChartPie,
  'cloud-arrow-up': IconCloudUpload,
  cogs: IconSettings,
  computer: IconDeviceDesktop,
  dashboard: IconHome,
  home: IconHome,
  logs: IconLogs,
  'list-search': IconListSearch,
  house: IconHome,
  'info-circle': IconInfoCircle,
  'layout-dashboard': IconHome,
  'money-bill': IconCash,
  'money-bill-wave': IconCashBanknote,
  school: IconSchool,
  'screwdriver-wrench': IconTools,
  settings: IconSettings,
  shield: IconShield,
  user: IconUsers,
  users: IconUsers,
};

export const navigationFallbackIcon: Component = IconLayoutGrid;

function normalizeIconName(iconName: string) {
  return iconName
    .trim()
    .toLowerCase()
    .replace(/^fa-(?:solid|regular|brands)\s+/, '')
    .replace(/^fa[brs]?\s+/, '')
    .replace(/^fa-/, '')
    .replace(/^ti-/, '')
    .replace(/[\s_]+/g, '-');
}

export function resolveNavigationIcon(iconName?: string | null): Component {
  if (!iconName) return navigationFallbackIcon;

  return navigationIcons[normalizeIconName(iconName)] ?? navigationFallbackIcon;
}
