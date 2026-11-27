import { useAuthStore } from '@/stores/authStore';
import { useSekolahStore } from '@/stores/sekolahStore';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, type App } from 'vue';

const getMainData = vi.fn().mockResolvedValue({ data: [] });
vi.mock('@/service/administrator', () => ({
  get_main_data: (...args: unknown[]) => getMainData(...args),
}));
vi.mock('../components/AdministratorArea.vue', () => ({
  default: {
    render: () => h('div', { 'data-administrator-area': 'true' }),
  },
}));
vi.mock('@vueuse/head', () => ({
  useHead: vi.fn(),
}));

import DashboardView from '../DashboardView.vue';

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

describe('Administrator DashboardView', () => {
  it('clears a previous school profile synchronously before requesting the platform profile', async () => {
    const pinia = createPinia();
    const auth = useAuthStore(pinia);
    auth.user = {
      id: 9,
      name: 'Admin Sekolah Lama',
      username: 'sekolah-lama',
      role: 'admin',
    };
    const fetchUser = vi.spyOn(auth, 'fetchUser').mockResolvedValue();
    const sekolah = useSekolahStore(pinia);
    vi.spyOn(sekolah, 'adminPageMeta').mockImplementation(() => undefined);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(DashboardView) });
    app.use(pinia);
    app.mount(host);

    expect(auth.user).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getMainData).toHaveBeenCalledTimes(1);
    expect(fetchUser).toHaveBeenCalledWith(true);
    expect(host.querySelector('[data-administrator-area]')).not.toBeNull();
  });
});
