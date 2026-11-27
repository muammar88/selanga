import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/service/api_administrator', () => ({
  default: {
    get: vi.fn(),
    delete: vi.fn(),
  },
}));

import api from '@/service/api_administrator';
import { sekolahService } from '../sekolah';

const apiMock = api as unknown as {
  get: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

describe('sekolahService deletion responses', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('unwraps the deletion job returned by DELETE', async () => {
    const job = { id: 'job-1', status: 'REQUESTED', phase: 'REQUESTED' };
    apiMock.delete.mockResolvedValue({
      data: { message: 'Success', error: null, data: job },
    });

    await expect(sekolahService.delete(1)).resolves.toBe(job);
  });

  it('unwraps deletion status so polling sees COMPLETED', async () => {
    const job = { id: 'job-1', status: 'COMPLETED', phase: 'COMPLETED' };
    apiMock.get.mockResolvedValue({
      data: { message: 'Success', error: null, data: job },
    });

    await expect(sekolahService.getDeletionStatus('job-1')).resolves.toBe(job);
  });
});
