import { ConflictException, NotFoundException } from '@nestjs/common';
import { lockWritableSchool } from './school-tenant-policy';

describe('school tenant write policy', () => {
  const baseTx = {
    $executeRaw: jest.fn().mockResolvedValue(1),
  };

  it('rejects writes after a deletion request has been committed', async () => {
    await expect(
      lockWritableSchool(
        {
          ...baseTx,
          $queryRaw: jest.fn().mockResolvedValue([
            {
              id: 7,
              name: 'Sekolah Uji',
              deletion_requested_at: new Date(),
            },
          ]),
        } as any,
        7,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects a writer whose school row no longer exists', async () => {
    await expect(
      lockWritableSchool(
        {
          ...baseTx,
          $queryRaw: jest.fn().mockResolvedValue([]),
        } as any,
        8,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('locks and returns an active school', async () => {
    await expect(
      lockWritableSchool(
        {
          ...baseTx,
          $queryRaw: jest.fn().mockResolvedValue([
            { id: 9, name: 'Aktif', deletion_requested_at: null },
          ]),
        } as any,
        9,
      ),
    ).resolves.toMatchObject({ id: 9, name: 'Aktif' });
  });
});
