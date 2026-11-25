import { describe, expect, it } from 'vitest';
import { getSistemLogActorLabel } from '../sistemLogs.utils';

describe('getSistemLogActorLabel', () => {
  it('uses the admin name and role stored in log metadata', () => {
    expect(
      getSistemLogActorLabel({
        user_id: null,
        meta: {
          actor: {
            name: 'Admin A',
            role: 'Admin Sekolah',
          },
        },
      }),
    ).toBe('Admin A (Admin Sekolah)');
  });

  it('uses employee metadata before falling back to the user id', () => {
    expect(
      getSistemLogActorLabel({
        user_id: 29,
        meta: {
          actor: {
            name: 'Pegawai A',
            role: 'Pegawai',
          },
        },
      }),
    ).toBe('Pegawai A (Pegawai)');
  });

  it('falls back to user id and then Sistem for legacy logs', () => {
    expect(getSistemLogActorLabel({ user_id: 29, meta: null })).toBe('User ID: 29');
    expect(getSistemLogActorLabel({ user_id: null, meta: {} })).toBe('Sistem');
    expect(
      getSistemLogActorLabel({
        user_id: null,
        meta: { actor: { name: '   ', role: 123 } },
      }),
    ).toBe('Sistem');
  });
});
