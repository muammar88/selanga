import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FindJadwalMataPelajaranDto } from './find-jadwal-mata-pelajaran.dto';

describe('FindJadwalMataPelajaranDto', () => {
  it('transforms numeric strings and strict boolean strings', async () => {
    const dto = plainToInstance(FindJadwalMataPelajaranDto, {
      tahun_ajaran_id: '4',
      kelas_id: '7',
      day: 'senin',
      page: '2',
      limit: '100',
      belum_tahun_ajaran: 'false',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto).toMatchObject({
      tahun_ajaran_id: 4,
      kelas_id: 7,
      day: 'senin',
      page: 2,
      limit: 100,
      belum_tahun_ajaran: false,
    });
  });

  it.each([
    ['non-positive IDs', { tahun_ajaran_id: '0', kelas_id: '7' }],
    ['loose booleans', { belum_tahun_ajaran: '1' }],
    ['unknown days', { day: 'Senin' }],
    ['array days', { day: ['senin', 'selasa'] }],
    ['object days', { day: { value: 'senin' } }],
    ['oversized limits', { limit: '101' }],
    ['non-integer pages', { page: '1.5' }],
  ])('rejects %s', async (_label, input) => {
    const dto = plainToInstance(FindJadwalMataPelajaranDto, input);
    await expect(validate(dto)).resolves.not.toHaveLength(0);
  });
});
