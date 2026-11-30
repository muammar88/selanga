import { createApp, h, nextTick, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { schoolAppBuildsService, type SchoolAppConfig } from '@/service/administrator/schoolAppBuilds';
import SchoolAppBuildModal from '../SchoolAppBuildModal.vue';

vi.mock('@/service/administrator/schoolAppBuilds', () => ({
  schoolAppBuildsService: {
    config: vi.fn(),
    history: vi.fn(),
    saveConfig: vi.fn(),
    uploadAsset: vi.fn(),
    enqueue: vi.fn(),
  },
}));

const config: SchoolAppConfig = {
  id: 'config-2', schoolId: 2, appName: 'Aplikasi Sekolah',
  appId: 'com.selanga.school2', versionName: '1.0.0',
  primaryColor: '#075BCB', secondaryColor: '#0F2155',
  logoAvailable: false, iconAvailable: false,
  signingIdentity: null, signingFingerprint: null, signingReady: false,
  identityLockedAt: null, nextVersionCode: 1, revision: 1,
};
let app: App | undefined;
let errors: unknown[];

async function settle() {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

function mount() {
  const host = document.body.appendChild(document.createElement('div'));
  app = createApp({ render: () => h(SchoolAppBuildModal, {
    open: true, school: { id: 2, uuid: 'school-2', name: 'Sekolah 2' },
  }) });
  app.component('font-awesome-icon', { render: () => null });
  app.config.errorHandler = (error) => errors.push(error);
  app.mount(host);
}

beforeEach(() => {
  vi.resetAllMocks();
  errors = [];
  vi.mocked(schoolAppBuildsService.config).mockResolvedValue(config);
  vi.mocked(schoolAppBuildsService.history).mockResolvedValue({
    list: [], total: 0, active: null, lastSuccessful: null,
  });
});

afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.replaceChildren();
});

describe('SchoolAppBuildModal initial opening', () => {
  it('loads configuration and renders the form when mounted already open', async () => {
    mount();
    await settle();
    expect(errors).toEqual([]);
    expect(schoolAppBuildsService.config).toHaveBeenCalledWith(2);
    expect(schoolAppBuildsService.history).toHaveBeenCalledWith(2);
    expect(schoolAppBuildsService.saveConfig).not.toHaveBeenCalled();
    expect(schoolAppBuildsService.uploadAsset).not.toHaveBeenCalled();
    expect(schoolAppBuildsService.enqueue).not.toHaveBeenCalled();
    expect(document.querySelector('form')).not.toBeNull();
    expect((document.querySelector('form input') as HTMLInputElement).value).toBe(config.appName);
    expect(document.body.textContent).toContain('Simpan & Build');
  });

  it('shows loading while configuration is pending, then displays the form', async () => {
    let resolve!: (value: SchoolAppConfig) => void;
    vi.mocked(schoolAppBuildsService.config).mockReturnValue(new Promise((done) => { resolve = done; }));
    mount();
    await nextTick();
    expect(document.body.textContent).toContain('Memuat konfigurasi...');
    expect(document.querySelector('form')).toBeNull();
    resolve(config);
    await settle();
    expect(errors).toEqual([]);
    expect(document.querySelector('form')).not.toBeNull();
  });

  it('displays an API error instead of an empty modal', async () => {
    vi.mocked(schoolAppBuildsService.config).mockRejectedValue({
      response: { data: { message: 'Konfigurasi belum tersedia.' } },
    });
    mount();
    await settle();
    expect(errors).toEqual([]);
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('Konfigurasi belum tersedia.');
    expect(document.body.textContent).not.toContain('Memuat konfigurasi...');
  });
});
