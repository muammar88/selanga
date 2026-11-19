import { BadRequestException } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/prisma/prisma.mock';
import { UpdatePipe } from './update.pipe';

describe('UpdatePipe', () => {
  it('accepts a partial update without requiring all create fields', async () => {
    const prisma = createPrismaMock();
    const moduleRef = await Test.createTestingModule({
      providers: [
        UpdatePipe,
        { provide: PrismaService, useValue: prisma },
        {
          provide: REQUEST,
          useValue: { params: { uuid: 'school-uuid' } },
        },
      ],
    }).compile();
    const pipe = moduleRef.get(UpdatePipe);

    await expect(pipe.transform({ name: 'PPDB Diperbarui' })).resolves.toEqual(
      expect.objectContaining({ name: 'PPDB Diperbarui' }),
    );
    expect(prisma.tahunAjaran.findFirst).not.toHaveBeenCalled();
  });

  it('checks ownership when tahun_ajaran_id is updated', async () => {
    const prisma = createPrismaMock();
    prisma.tahunAjaran.findFirst.mockResolvedValue({ id: 5 } as any);
    const moduleRef = await Test.createTestingModule({
      providers: [
        UpdatePipe,
        { provide: PrismaService, useValue: prisma },
        {
          provide: REQUEST,
          useValue: { params: { uuid: 'school-uuid' } },
        },
      ],
    }).compile();
    const pipe = moduleRef.get(UpdatePipe);

    await pipe.transform({ tahun_ajaran_id: 5 });

    expect(prisma.tahunAjaran.findFirst).toHaveBeenCalledWith({
      where: {
        id: 5,
        sekolah: { uuid: 'school-uuid' },
      },
    });
  });

  it('rejects an impossible date-only value', async () => {
    const prisma = createPrismaMock();
    const moduleRef = await Test.createTestingModule({
      providers: [
        UpdatePipe,
        { provide: PrismaService, useValue: prisma },
        {
          provide: REQUEST,
          useValue: { params: { uuid: 'school-uuid' } },
        },
      ],
    }).compile();
    const pipe = moduleRef.get(UpdatePipe);

    await expect(
      pipe.transform({ start_date: '2026-02-30' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
