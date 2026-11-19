import { PendaftarPpdbLulusController } from './pendaftar_ppdb_lulus.controller';
import { PendaftarPpdbLulusService } from './pendaftar_ppdb_lulus.service';

describe('PendaftarPpdbLulusController', () => {
  it('passes the school UUID and applicant ID to the migration service', async () => {
    const migrated = {
      message: 'Berhasil migrasi pendaftar ke siswa',
      data: { id: 10 },
    };
    const service = {
      migrate: jest.fn().mockResolvedValue(migrated),
    } as unknown as PendaftarPpdbLulusService;
    const controller = new PendaftarPpdbLulusController(service);

    await expect(controller.migrate('school-uuid', 7)).resolves.toBe(migrated);
    expect(service.migrate).toHaveBeenCalledWith('school-uuid', 7);
  });
});
