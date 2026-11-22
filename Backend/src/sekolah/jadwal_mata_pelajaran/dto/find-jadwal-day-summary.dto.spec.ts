import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FindJadwalDaySummaryDto } from './find-jadwal-day-summary.dto';

describe('FindJadwalDaySummaryDto', () => {
  it('accepts and transforms a positive year id', async () => {
    const dto = plainToInstance(FindJadwalDaySummaryDto, {
      tahun_ajaran_id: '4',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.tahun_ajaran_id).toBe(4);
  });

  it.each([undefined, '0', '-1', '1.5', 'invalid'])(
    'rejects invalid year value %s',
    async (value) => {
      const dto = plainToInstance(FindJadwalDaySummaryDto, {
        tahun_ajaran_id: value,
      });
      await expect(validate(dto)).resolves.not.toHaveLength(0);
    },
  );
});
