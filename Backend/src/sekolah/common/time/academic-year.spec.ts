import { ConflictException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  resolveAcademicYearForDate,
  resolveCurrentAcademicYear,
} from './academic-year';

describe('academic year resolution', () => {
  const school = { timezone: 'Asia/Jakarta' };
  const currentYear = {
    id: 2,
    name: '2026/2027',
    start_date: new Date('2026-07-01T00:00:00.000Z'),
    end_date: new Date('2027-06-30T00:00:00.000Z'),
  };
  let prisma: any;

  beforeEach(() => {
    prisma = {
      sekolah: {
        findUnique: jest.fn().mockResolvedValue(school),
      },
      tahunAjaran: {
        findMany: jest.fn(),
      },
    };
  });

  it('uses the explicit active year as the default outside its date range', async () => {
    prisma.tahunAjaran.findMany.mockResolvedValue([currentYear]);

    const result = await resolveCurrentAcademicYear(
      prisma as PrismaService,
      10,
      new Date('2026-11-22T17:30:00.000Z'),
    );

    expect(result.date).toBe('2026-11-23');
    expect(result.academic_year).toEqual({
      id: 2,
      name: '2026/2027',
      start_date: '2026-07-01',
      end_date: '2027-06-30',
    });
    expect(prisma.tahunAjaran.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          sekolah_id: 10,
          active: true,
        },
        take: 2,
      }),
    );
  });

  it('returns no year instead of falling back to the latest year', async () => {
    prisma.tahunAjaran.findMany.mockResolvedValue([]);

    const result = await resolveCurrentAcademicYear(
      prisma as PrismaService,
      10,
      new Date('2026-11-22T01:00:00.000Z'),
    );

    expect(result.academic_year).toBeNull();
  });

  it('fails clearly when multiple years overlap the selected date', async () => {
    prisma.tahunAjaran.findMany.mockResolvedValue([
      currentYear,
      { ...currentYear, id: 3, name: '2026/2027 cadangan' },
    ]);

    await expect(
      resolveAcademicYearForDate(
        prisma as PrismaService,
        10,
        '2026-11-23',
        'Asia/Jakarta',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('keeps date-based resolution tied to the selected date', async () => {
    prisma.tahunAjaran.findMany.mockResolvedValue([currentYear]);

    const result = await resolveAcademicYearForDate(
      prisma as PrismaService,
      10,
      '2026-11-23',
      'Asia/Jakarta',
    );

    expect(result.academic_year).toMatchObject({ id: 2 });
    expect(prisma.tahunAjaran.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          sekolah_id: 10,
          start_date: { lte: new Date('2026-11-23T00:00:00.000Z') },
          end_date: { gte: new Date('2026-11-23T00:00:00.000Z') },
        },
      }),
    );
  });
});
