import { useAuthStore } from '@/stores/authStore';
import { createPinia, type Pinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App, type Component } from 'vue';
import DropdownUser from '../DropdownUser.vue';

const IconStub = {
  name: 'FontAwesomeIcon',
  render: () => h('span', { 'aria-hidden': 'true' }),
};

describe('Administrator DropdownUser', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  let pinia: Pinia;
  let onOpenProfile: ReturnType<typeof vi.fn>;
  let onOpenTwoFactor: ReturnType<typeof vi.fn>;
  let onLogout: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    pinia = createPinia();
    useAuthStore(pinia).user = {
      id: 1,
      name: 'Administrator Utama',
      fullname: 'Administrator Utama',
      username: 'admin-utama',
      role: 'Super Admin',
    };
    onOpenProfile = vi.fn();
    onOpenTwoFactor = vi.fn();
    onLogout = vi.fn();
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
  });

  const mountDropdown = async (component: Component = DropdownUser) => {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(component, {
          onOpenProfile,
          onOpenTwoFactor,
          onLogout,
        }),
    });
    app.component('font-awesome-icon', IconStub);
    app.use(pinia);
    app.mount(host);
    await nextTick();
  };

  const trigger = () =>
    host?.querySelector<HTMLButtonElement>('button[aria-label="Menu akun administrator"]');
  const panel = () => host?.querySelector<HTMLElement>('#administrator-account-panel');
  const action = (label: string) =>
    Array.from(panel()?.querySelectorAll<HTMLButtonElement>('button') ?? []).find(
      (button) => button.textContent?.trim() === label,
    );

  it('shows identity and the platform profile, 2FA, and logout actions', async () => {
    await mountDropdown();

    expect(trigger()?.type).toBe('button');
    expect(trigger()?.getAttribute('aria-expanded')).toBe('false');
    trigger()?.click();
    await nextTick();

    expect(trigger()?.getAttribute('aria-expanded')).toBe('true');
    expect(trigger()?.getAttribute('aria-controls')).toBe('administrator-account-panel');
    expect(panel()).not.toBeNull();
    expect(panel()?.hasAttribute('role')).toBe(false);
    expect(panel()?.textContent).toContain('Administrator Utama');
    expect(panel()?.textContent).toContain('@admin-utama');
    expect(panel()?.textContent).toContain('Super Admin');
    expect(panel()?.textContent).not.toContain('Security Settings');
    expect(
      Array.from(panel()?.querySelectorAll('button') ?? []).map((button) =>
        button.textContent?.trim(),
      ),
    ).toEqual(['Edit Profil', 'Keamanan 2FA', 'Logout']);
    for (const button of panel()?.querySelectorAll('button') ?? []) {
      expect(button.type).toBe('button');
    }
  });

  it('closes before emitting profile, 2FA, and logout events', async () => {
    await mountDropdown();

    trigger()?.click();
    await nextTick();
    action('Edit Profil')?.click();
    await nextTick();

    expect(onOpenProfile).toHaveBeenCalledTimes(1);
    expect(onLogout).not.toHaveBeenCalled();
    expect(panel()).toBeNull();

    trigger()?.click();
    await nextTick();
    action('Keamanan 2FA')?.click();
    await nextTick();

    expect(onOpenTwoFactor).toHaveBeenCalledTimes(1);
    expect(panel()).toBeNull();

    trigger()?.click();
    await nextTick();
    action('Logout')?.click();
    await nextTick();

    expect(onOpenProfile).toHaveBeenCalledTimes(1);
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(panel()).toBeNull();
  });

  it('closes with Escape and returns focus to the trigger', async () => {
    await mountDropdown();
    trigger()?.click();
    await nextTick();
    action('Edit Profil')?.focus();

    action('Edit Profil')?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await nextTick();

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('closes when the user clicks outside', async () => {
    await mountDropdown();
    trigger()?.click();
    await nextTick();

    const outside = document.createElement('button');
    document.body.append(outside);
    outside.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(panel()).toBeNull();
  });

  it('uses safe fallback identity and omits an empty username', async () => {
    useAuthStore(pinia).user = {
      id: 1,
      name: '   ',
      fullname: '   ',
      username: '   ',
      role: '',
    };
    await mountDropdown();

    trigger()?.click();
    await nextTick();

    expect(panel()?.textContent).toContain('Administrator');
    expect(panel()?.textContent).toContain('Administrator Platform');
    expect(panel()?.textContent).not.toContain('@undefined');
    expect(panel()?.querySelector('.truncate')?.textContent?.trim()).toBe('Administrator');
  });

  it('falls back to name when fullname contains only whitespace', async () => {
    useAuthStore(pinia).user = {
      id: 1,
      name: '  Admin   Cadangan  ',
      fullname: '   ',
      username: 'admin-cadangan',
      role: 'Super Admin',
    };
    await mountDropdown();

    trigger()?.click();
    await nextTick();

    expect(panel()?.textContent).toContain('Admin Cadangan');
    expect(panel()?.textContent).not.toContain('Administrator Platform');
  });

  it('truncates long names without changing their source text', async () => {
    const longName = 'Administrator Platform Dengan Nama Yang Sangat Panjang';
    useAuthStore(pinia).user = {
      id: 1,
      name: longName,
      fullname: longName,
      username: 'admin-panjang',
      role: 'Super Administrator Platform',
    };
    await mountDropdown();

    trigger()?.click();
    await nextTick();

    const names = Array.from(panel()?.querySelectorAll('.truncate') ?? []);
    expect(names[0]?.textContent?.trim()).toBe(longName);
    expect(names[0]?.classList.contains('truncate')).toBe(true);
  });
});
