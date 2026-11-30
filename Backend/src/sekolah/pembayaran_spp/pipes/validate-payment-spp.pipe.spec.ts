import { BadRequestException } from '@nestjs/common';
import { ValidatePaymentSppPipe } from './validate-payment-spp.pipe';

describe('ValidatePaymentSppPipe tenant isolation', () => {
  const metadata = { type: 'body' } as const;
  const value = {
    siswa_id: 10,
    spp_siswa_ids: [20],
    amount_paid: 100_000,
    payer_name: 'Wali Murid',
  };

  function createPrisma() {
    return {
      siswa: { findFirst: jest.fn() },
      sppSiswa: { findMany: jest.fn() },
      pegawai: { findFirst: jest.fn() },
    };
  }

  it('uses the employee session school id for every nested lookup', async () => {
    const prisma = createPrisma();
    prisma.siswa.findFirst.mockResolvedValue({
      sekolah_id: 7,
      name: 'Siswa Uji',
    });
    prisma.sppSiswa.findMany.mockResolvedValue([
      { id: 20, sekolah_id: 7, siswa_id: 10 },
    ]);
    prisma.pegawai.findFirst.mockResolvedValue({ id: 55 });
    const request = {
      user: { role: 'pegawai', id: 55, sekolah_id: 7 },
    };
    const pipe = new ValidatePaymentSppPipe(request as any, prisma as any);

    await expect(pipe.transform(value, metadata as any)).resolves.toEqual(value);

    expect(prisma.siswa.findFirst).toHaveBeenCalledWith({
      where: { id: 10, sekolah_id: 7 },
      select: { sekolah_id: true, name: true },
    });
    expect(prisma.sppSiswa.findMany).toHaveBeenCalledWith({
      where: {
        id: { in: [20] },
        sekolah_id: 7,
        siswa_id: 10,
      },
      select: { id: true, sekolah_id: true, siswa_id: true },
    });
    expect(prisma.pegawai.findFirst).toHaveBeenCalledWith({
      where: { id: 55, sekolah_id: 7 },
    });
  });

  it('rejects a student from another school before loading bills', async () => {
    const prisma = createPrisma();
    prisma.siswa.findFirst.mockResolvedValue(null);
    const request = {
      user: { role: 'pegawai', id: 55, sekolah_id: 7 },
    };
    const pipe = new ValidatePaymentSppPipe(request as any, prisma as any);

    await expect(pipe.transform(value, metadata as any)).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.sppSiswa.findMany).not.toHaveBeenCalled();
  });
});
