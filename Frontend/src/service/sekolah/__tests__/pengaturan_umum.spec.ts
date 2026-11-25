import api from '@/service/api_sekolah';
import { pengaturanUmumService } from '@/service/sekolah/pengaturan_umum';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/service/api_sekolah', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
  },
}));

vi.mock('@/utils/errorDiagnostics', () => ({
  getSafeErrorDiagnostics: vi.fn(() => ({ status: 500 })),
}));

describe('pengaturanUmumService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('rethrows update failures so the form can show an error', async () => {
    const failure = new Error('update failed');
    vi.mocked(api.put).mockRejectedValueOnce(failure);
    const formData = new FormData();

    await expect(pengaturanUmumService.update(formData)).rejects.toBe(failure);
  });

  it('rethrows reload failures separately from a successful save', async () => {
    const failure = new Error('reload failed');
    vi.mocked(api.get).mockRejectedValueOnce(failure);

    await expect(pengaturanUmumService.get()).rejects.toBe(failure);
  });

  it('returns the update response and performs a fresh GET for reloads', async () => {
    vi.mocked(api.put).mockResolvedValueOnce({
      data: { data: { primary_color: '#7C3AED' } },
    });
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { data: { primary_color: '#7C3AED' } },
    });

    const saved = await pengaturanUmumService.update(new FormData());
    const reloaded = await pengaturanUmumService.get();

    expect(saved.data.primary_color).toBe('#7C3AED');
    expect(reloaded.data.primary_color).toBe('#7C3AED');
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith('/pengaturan-umum');
  });
});
