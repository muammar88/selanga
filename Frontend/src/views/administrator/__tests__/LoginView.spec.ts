import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';

const post = vi.fn();
vi.mock('axios', () => ({
  default: {
    post: (...args: unknown[]) => post(...args),
    isAxiosError: vi.fn().mockReturnValue(false),
  },
}));
vi.mock('@/components/LoadingScreen.vue', () => ({
  default: { render: () => h('div') },
}));
vi.mock('@/components/Modal/Notification.vue', () => ({
  default: { render: () => h('div') },
}));
vi.mock('@vueuse/head', () => ({ useHead: vi.fn() }));

import LoginView from '../LoginView.vue';

let app: App | undefined;
let host: HTMLDivElement | undefined;
afterEach(() => {
  app?.unmount();
  host?.remove();
  app = undefined;
  host = undefined;
  document.body.replaceChildren();
  localStorage.clear();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe('Administrator LoginView', () => {
  it('does not mark a password-only response as authenticated before 2FA verification', async () => {
    post
      .mockResolvedValueOnce({
        data: {
          data: {
            status: 'two_factor_required',
            expiresAt: '2026-11-27T03:05:00.000Z',
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: {
            status: 'authenticated',
            user: { id: 1, username: 'admin', fullname: 'Admin' },
          },
        },
      });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(LoginView) });
    app.use(createPinia());
    app.use({
      install() {
        app?.component('router-link', { render: () => h('a') });
      },
    });
    app.mount(host);
    await nextTick();

    setInput('#admin-username', 'admin');
    setInput('#admin-password', 'secret');
    host.querySelector<HTMLFormElement>('form')?.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(post).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('/auth/login'),
      { username: 'admin', password: 'secret' },
      { withCredentials: true },
    );
    expect(localStorage.getItem('user-role')).toBeNull();
    expect(host.textContent).toContain('Verifikasi 2FA');
    expect(host.querySelector('#admin-two-factor-code')).not.toBeNull();

    setInput('#admin-two-factor-code', '012345');
    host.querySelector<HTMLFormElement>('form')?.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(post).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('/auth/2fa/verify'),
      { totp: '012345' },
      { withCredentials: true },
    );
    expect(localStorage.getItem('user-role')).toBe('superadmin');
  });
});

function setInput(selector: string, value: string) {
  const input = document.querySelector<HTMLInputElement>(selector)!;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
