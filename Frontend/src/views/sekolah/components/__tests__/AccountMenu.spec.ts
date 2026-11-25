import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, ref, type App } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useSekolahStore } from '@/stores/sekolahStore';
import api from '@/service/api_sekolah';
import HeaderArea from '../widgets/Header/HeaderArea.vue';
import ModalLogout from '../widgets/Header/ModalLogout.vue';

vi.mock('@/service/api_sekolah', () => ({ default: { post: vi.fn() } }));

describe('School account menu', () => {
  let app: App | undefined;
  let host: HTMLDivElement;
  afterEach(() => {
    app?.unmount();
    host?.remove();
    document.body.replaceChildren();
    vi.clearAllMocks();
  });

  it('forwards profile/logout, keeps the school session on cancel and restores trigger focus', async () => {
    const pinia = createPinia();
    const user = { id: 1, name: 'Admin Sekolah', username: 'sekolah', role: 'Admin Sekolah' };
    useAuthStore(pinia).user = user;
    const school = useSekolahStore(pinia);
    school.setThemeColors('#FFFFFF', '#0F766E');
    const open = ref(false);
    const profile = vi.fn();
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h('div', [
          h(HeaderArea, {
            onOpenProfile: profile,
            onOpenLogout: () => {
              open.value = true;
            },
          }),
          h(ModalLogout, {
            isOpen: open.value,
            onClose: () => {
              open.value = false;
            },
          }),
        ]),
    });
    app.use(pinia);
    app.use(
      createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/', component: { render: () => h('div') } }],
      }),
    );
    app.component('font-awesome-icon', { render: () => h('span') });
    app.mount(host);
    await nextTick();
    const trigger = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Menu akun administrator sekolah"]',
    )!;
    expect(host.querySelectorAll('header button')).toHaveLength(2);
    expect(host.querySelector('button[title="Logout"]')).toBeNull();
    trigger.click();
    await nextTick();
    const actions = () =>
      Array.from(host.querySelectorAll<HTMLButtonElement>('#school-account-panel button'));
    expect(actions().map((b) => b.textContent?.trim())).toEqual(['Edit Profil', 'Logout']);
    expect(host.querySelector('.school-account')).not.toBeNull();
    actions()[0].click();
    await nextTick();
    expect(profile).toHaveBeenCalledOnce();
    expect(host.querySelector('#school-account-panel')).toBeNull();
    trigger.click();
    await nextTick();
    actions()[1].focus();
    actions()[1].click();
    await nextTick();
    await nextTick();
    expect(open.value).toBe(true);
    expect(document.activeElement?.getAttribute('role')).toBe('dialog');
    expect(api.post).not.toHaveBeenCalled();
    const cancel = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent?.trim() === 'BATAL',
    )!;
    cancel.focus();
    cancel.click();
    await nextTick();
    expect(open.value).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(api.post).not.toHaveBeenCalled();
    expect(useAuthStore(pinia).user).toEqual(user);
    expect(school.pageMeta.secondary_color).toBe('#0F766E');
  });
});
