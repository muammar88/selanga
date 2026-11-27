import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';

const status = vi.fn();
const setup = vi.fn();
const enable = vi.fn();
const regenerate = vi.fn();
const disable = vi.fn();
vi.mock('@/service/administrator/mfa', () => ({
  adminMfaService: {
    status: (...args: unknown[]) => status(...args),
    setup: (...args: unknown[]) => setup(...args),
    enable: (...args: unknown[]) => enable(...args),
    regenerateRecovery: (...args: unknown[]) => regenerate(...args),
    disable: (...args: unknown[]) => disable(...args),
  },
}));
vi.mock('@/utils/qr-code', () => ({
  renderQrDataUrl: vi.fn().mockResolvedValue('data:image/png;base64,AAAA'),
}));

import ModalTwoFactor from '../ModalTwoFactor.vue';

let app: App | undefined;
let host: HTMLDivElement | undefined;
afterEach(() => {
  app?.unmount();
  host?.remove();
  app = undefined;
  host = undefined;
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('Admin 2FA modal', () => {
  it('enables only after password, first TOTP verification, and shows recovery once', async () => {
    status.mockResolvedValue({
      enabled: false,
      enabledAt: null,
      recoveryCodesRemaining: 0,
      lockedUntil: null,
    });
    setup.mockResolvedValue({
      setupId: '00000000-0000-4000-8000-000000000001',
      expiresAt: '2026-11-27T03:10:00.000Z',
      manualKey: 'MANUAL-KEY',
      otpauthUri: 'otpauth://totp/Selanga:admin?secret=TEST',
    });
    enable.mockResolvedValue({
      enabled: true,
      recoveryCodes: ['AAAA-BBBB-CCCC-DDDD', 'EEEE-FFFF-1111-2222'],
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(ModalTwoFactor, {
          isOpen: true,
          onClose: vi.fn(),
        }),
    });
    app.component('font-awesome-icon', { render: () => h('span') });
    app.mount(host);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    clickButton('Aktifkan 2FA');
    await nextTick();
    const password = document.querySelector<HTMLInputElement>(
      '#two-factor-password',
    )!;
    password.value = 'password';
    password.dispatchEvent(new Event('input'));
    clickButton('Lanjutkan');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(setup).toHaveBeenCalledWith('password');
    expect(document.querySelector('img[alt^="QR authenticator"]')).not.toBeNull();
    const code = document.querySelector<HTMLInputElement>(
      '#two-factor-setup-code',
    )!;
    code.value = '012345';
    code.dispatchEvent(new Event('input'));
    clickButton('Verifikasi dan Aktifkan');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(enable).toHaveBeenCalledWith(
      '00000000-0000-4000-8000-000000000001',
      '012345',
    );
    expect(document.body.textContent).toContain('AAAA-BBBB-CCCC-DDDD');
    expect(document.body.textContent).toContain('hanya ditampilkan sekali');
  });

  it('shows active status without exposing an old QR or manual secret', async () => {
    status.mockResolvedValue({
      enabled: true,
      enabledAt: '2026-11-20T03:00:00.000Z',
      recoveryCodesRemaining: 7,
      lockedUntil: null,
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () => h(ModalTwoFactor, { isOpen: true, onClose: vi.fn() }),
    });
    app.component('font-awesome-icon', { render: () => h('span') });
    app.mount(host);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(document.body.textContent).toContain('Aktif');
    expect(document.body.textContent).toContain('Sisa kode pemulihan: 7');
    expect(document.querySelector('img[alt^="QR authenticator"]')).toBeNull();
    expect(document.querySelector('#two-factor-manual-key')).toBeNull();
  });
});

function clickButton(label: string) {
  const button = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
    (item) => item.textContent?.trim() === label,
  );
  if (!button) throw new Error(`Button not found: ${label}`);
  button.click();
}
