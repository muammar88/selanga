import apiAdmin from '@/service/api_administrator';
import apiSekolah from '@/service/api_sekolah';
import { useAuthStore } from '@/stores/authStore';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/service/api_administrator', () => ({
  default: { get: vi.fn() },
}));

vi.mock('@/service/api_sekolah', () => ({
  default: { get: vi.fn() },
}));

describe('authStore', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    vi.mocked(apiAdmin.get).mockReset();
    vi.mocked(apiSekolah.get).mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses the role from the session profile instead of stale local storage', async () => {
    localStorage.setItem('user-role', 'pegawai');
    vi.mocked(apiSekolah.get).mockResolvedValue({
      data: {
        data: {
          id: 1,
          name: 'Administrator Uji',
          username: 'admin-uji',
          role: 'admin',
        },
      },
    } as any);
    const store = useAuthStore();

    await store.fetchUser(false);

    expect(store.user?.role).toBe('admin');
    expect(localStorage.getItem('user-role')).toBe('pegawai');
  });

  it('refreshes the profile instead of keeping a previous account', async () => {
    const store = useAuthStore();
    vi.mocked(apiSekolah.get)
      .mockResolvedValueOnce({
        data: { data: { id: 1, name: 'Admin', username: 'admin', role: 'admin' } },
      } as any)
      .mockResolvedValueOnce({
        data: { data: { id: 2, name: 'Pegawai', username: 'pegawai', role: 'pegawai' } },
      } as any);

    await store.fetchUser(false);
    await store.fetchUser(false);

    expect(apiSekolah.get).toHaveBeenCalledTimes(2);
    expect(store.user).toMatchObject({ id: 2, role: 'pegawai' });
  });

  it('does not let a late profile response restore a cleared session', async () => {
    let resolveProfile!: (value: unknown) => void;
    vi.mocked(apiSekolah.get).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveProfile = resolve;
        }) as any,
    );
    const store = useAuthStore();

    const pending = store.fetchUser(false);
    expect(store.user).toBeNull();

    store.clearUser();
    resolveProfile({
      data: { data: { id: 1, name: 'Admin Lama', username: 'admin', role: 'admin' } },
    });
    await pending;

    expect(store.user).toBeNull();
    expect(store.isLoading).toBe(false);
  });

  it('keeps the session message neutral when the profile request fails', async () => {
    vi.mocked(apiSekolah.get).mockRejectedValueOnce(new Error('network'));
    const store = useAuthStore();

    await store.fetchUser(false);

    expect(store.user).toBeNull();
    expect(store.isLoading).toBe(false);
  });
});
