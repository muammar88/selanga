import { useAuthStore } from '@/stores/authStore';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import HeaderArea from '../HeaderArea.vue';

const IconStub = {
  name: 'FontAwesomeIcon',
  render: () => h('span', { 'aria-hidden': 'true' }),
};

describe('Administrator HeaderArea account menu', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  let onOpenLogout: ReturnType<typeof vi.fn>;
  let onOpenProfile: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onOpenLogout = vi.fn();
    onOpenProfile = vi.fn();
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
  });

  it('has no standalone logout button and forwards dropdown logout once', async () => {
    const pinia = createPinia();
    useAuthStore(pinia).user = {
      id: 1,
      name: 'Administrator Utama',
      fullname: 'Administrator Utama',
      username: 'admin-utama',
      role: 'Super Admin',
    };
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(HeaderArea, {
          onOpenProfile,
          onOpenLogout,
        }),
    });
    app.component('font-awesome-icon', IconStub);
    app.use(pinia);
    app.mount(host);
    await nextTick();

    expect(host.querySelectorAll('header button')).toHaveLength(2);
    expect(host.querySelector('button[title="Logout"]')).toBeNull();

    host.querySelector<HTMLButtonElement>('button[aria-label="Menu akun administrator"]')?.click();
    await nextTick();
    const logout = Array.from(
      host.querySelectorAll<HTMLButtonElement>('#administrator-account-panel button'),
    ).find((button) => button.textContent?.trim() === 'Logout');
    logout?.click();
    await nextTick();

    expect(onOpenLogout).toHaveBeenCalledTimes(1);
    expect(host.querySelector('#administrator-account-panel')).toBeNull();

    host
      .querySelector<HTMLButtonElement>(
        'button[aria-label="Menu akun administrator"]',
      )
      ?.click();
    await nextTick();
    const editProfile = Array.from(
      host.querySelectorAll<HTMLButtonElement>(
        '#administrator-account-panel button',
      ),
    ).find((button) => button.textContent?.trim() === 'Edit Profil');
    editProfile?.click();
    await nextTick();

    expect(onOpenProfile).toHaveBeenCalledTimes(1);
  });
});
