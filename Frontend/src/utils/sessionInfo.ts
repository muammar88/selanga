import type { Navigation } from '@/types/navigation';
import { findNavigationLocation } from '@/utils/tabNavigation';

export type SessionRole = 'admin' | 'pegawai';

export interface SessionMessage {
  opening: string;
  detail: string;
}

export interface BreadcrumbItem {
  label: string;
}

const SESSION_MESSAGES: Record<SessionRole, SessionMessage> = {
  admin: {
    opening: 'Sesi administrator aktif.',
    detail: 'Seluruh aksi Anda pada panel ini tercatat dalam audit log sistem.',
  },
  pegawai: {
    opening: 'Sesi pegawai aktif.',
    detail: 'Selamat datang di panel pegawai. Silakan akses layanan sesuai hak akses Anda.',
  },
};

const NEUTRAL_SESSION_MESSAGE: SessionMessage = {
  opening: 'Informasi sesi belum tersedia.',
  detail: '',
};

export function normalizeSessionRole(value: unknown): SessionRole | null {
  if (typeof value !== 'string') return null;

  const role = value.trim().toLowerCase();
  return role === 'admin' || role === 'pegawai' ? role : null;
}

export function getSessionMessage(value: unknown): SessionMessage {
  const role = normalizeSessionRole(value);
  return role ? SESSION_MESSAGES[role] : NEUTRAL_SESSION_MESSAGE;
}

function normalizeLabel(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function buildNavigationBreadcrumb(
  navigation: Navigation | undefined,
  activePath: string,
  activeTabName?: string | null,
): BreadcrumbItem[] {
  const currentTabName = normalizeLabel(activeTabName);
  const location = findNavigationLocation(navigation, activePath);

  if (!location) {
    return currentTabName ? [{ label: currentTabName }] : [];
  }

  const navigationTabName = normalizeLabel(
    location.tabs.find((tab) => tab.path === activePath)?.name,
  );
  const currentName = currentTabName || navigationTabName;
  const labels = [
    normalizeLabel(location.menu.name),
    normalizeLabel(location.submenu?.name),
    currentName,
  ];
  const result: BreadcrumbItem[] = [];

  for (const label of labels) {
    if (!label) continue;

    const previous = result.at(-1)?.label;
    if (previous?.toLocaleLowerCase() === label.toLocaleLowerCase()) continue;

    result.push({ label });
  }

  return result;
}
