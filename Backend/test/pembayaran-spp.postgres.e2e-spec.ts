import { ConflictException } from '@nestjs/common';
import { Prisma, PrismaClient, SppSiswa } from '@prisma/client';
import { LaporanUmumService } from '../src/sekolah/laporan_umum/laporan_umum.service';
import { PembayaranSppService } from '../src/sekolah/pembayaran_spp/pembayaran-spp.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { RingkasanPembayaranSppService } from '../src/sekolah/ringkasan_pembayaran_spp/ringkasan-pembayaran-spp.service';

const integrationDatabaseUrl = process.env.DATABASE_URL_INTEGRATION;
const describePostgres = integrationDatabaseUrl ? describe : describe.skip;

type Fixture = {
  siteId: number;
  sekolahId: number;
  sekolahUuid: string;
  jabatanId: number;
  pegawaiId: number;
  tahunAjaranId: number;
  sppId: number;
  parentId: number;
  siswaId: number;
  tagihanIds: number[];
};

const createGate = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
};

describePostgres('Pembayaran SPP PostgreSQL isolation', () => {
  let prisma: PrismaClient;
  let service: PembayaranSppService;
  let ringkasanService: RingkasanPembayaranSppService;
  let laporanUmumService: LaporanUmumService;
  let createdFixtures: Fixture[] = [];

  beforeAll(async () => {
    prisma = new PrismaClient({
      datasources: { db: { url: integrationDatabaseUrl } },
    });

    await prisma.$connect();
    try {
      await prisma.$queryRaw(Prisma.sql`SELECT 1 FROM "Sekolah" LIMIT 1`);
    } catch {
      throw new Error(
        'DATABASE_URL_INTEGRATION must point to an isolated migrated PostgreSQL database.',
      );
    }

    const prismaService = prisma as unknown as PrismaService;
    service = new PembayaranSppService(prismaService);
    ringkasanService = new RingkasanPembayaranSppService(prismaService);
    laporanUmumService = new LaporanUmumService(prismaService);
  });

  afterEach(async () => {
    for (const fixture of createdFixtures.reverse()) {
      await prisma.sppPayment.deleteMany({
        where: { sekolah_id: fixture.sekolahId },
      });
      await prisma.sppSiswa.deleteMany({
        where: { id: { in: fixture.tagihanIds } },
      });
      await prisma.sppIntallmentInfo.deleteMany({
        where: { sekolah_id: fixture.sekolahId },
      });
      await prisma.siswa.delete({ where: { id: fixture.siswaId } });
      await prisma.parent.delete({ where: { id: fixture.parentId } });
      await prisma.spp.delete({ where: { id: fixture.sppId } });
      await prisma.tahunAjaran.delete({
        where: { id: fixture.tahunAjaranId },
      });
      await prisma.pegawai.delete({ where: { id: fixture.pegawaiId } });
      await prisma.jabatanSekolah.delete({ where: { id: fixture.jabatanId } });
      await prisma.sekolah.delete({ where: { id: fixture.sekolahId } });
      await prisma.site.delete({ where: { id: fixture.siteId } });
    }
    createdFixtures = [];
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  async function createFixture(amounts: number[]): Promise<Fixture> {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const site = await prisma.site.create({
      data: {
        name: `Issue 008 ${suffix}`,
        type: 'sekolah',
      },
    });
    const sekolah = await prisma.sekolah.create({
      data: {
        site_id: site.id,
        name: `Sekolah Issue 008 ${suffix}`,
        username: `issue008-${suffix}`,
        password: 'test-only',
      },
    });
    const jabatan = await prisma.jabatanSekolah.create({
      data: {
        sekolah_id: sekolah.id,
        name: 'Kasir',
      },
    });
    const pegawai = await prisma.pegawai.create({
      data: {
        sekolah_id: sekolah.id,
        name: 'Kasir Issue 008',
        jabatan_id: jabatan.id,
        gender: 'laki_laki',
        status_pegawai: 'honorer',
        status_aktif: 'aktif',
        username: `kasir-${suffix}`,
        password: 'test-only',
      },
    });
    const tahunAjaran = await prisma.tahunAjaran.create({
      data: {
        sekolah_id: sekolah.id,
        name: `2026/${suffix}`,
        start_date: new Date('2026-07-01'),
        end_date: new Date('2027-06-30'),
      },
    });
    const spp = await prisma.spp.create({
      data: {
        sekolah_id: sekolah.id,
        level: 10,
        amount: amounts[0] ?? 0,
        active: true,
      },
    });
    const parent = await prisma.parent.create({
      data: {
        sekolah_id: sekolah.id,
        name: 'Orang Tua Issue 008',
        gender: 'perempuan',
      },
    });
    const siswa = await prisma.siswa.create({
      data: {
        sekolah_id: sekolah.id,
        parent_id: parent.id,
        name: 'Siswa Issue 008',
        nis: `NIS-${suffix}`,
        gender: 'laki_laki',
        level: 10,
        status: 'aktif',
        tahun_ajaran_id: tahunAjaran.id,
        spp_id: spp.id,
      },
    });
    const tagihan: SppSiswa[] = [];
    for (let index = 0; index < amounts.length; index++) {
      tagihan.push(
        await prisma.sppSiswa.create({
          data: {
            siswa_id: siswa.id,
            spp_id: spp.id,
            sekolah_id: sekolah.id,
            amount_billed: amounts[index],
            billing_month: `${index + 1}`,
            billing_year: '2026',
          },
        }),
      );
    }

    const fixture: Fixture = {
      siteId: site.id,
      sekolahId: sekolah.id,
      sekolahUuid: sekolah.uuid,
      jabatanId: jabatan.id,
      pegawaiId: pegawai.id,
      tahunAjaranId: tahunAjaran.id,
      sppId: spp.id,
      parentId: parent.id,
      siswaId: siswa.id,
      tagihanIds: tagihan.map((item) => item.id),
    };
    createdFixtures.push(fixture);
    return fixture;
  }

  async function waitForBlockedSppUpdates(expectedCount: number) {
    const deadline = Date.now() + 4_000;

    while (Date.now() < deadline) {
      const [result] = await prisma.$queryRaw<Array<{ blocked: number }>>(
        Prisma.sql`
          SELECT COUNT(*)::int AS blocked
          FROM pg_stat_activity
          WHERE datname = current_database()
            AND pid <> pg_backend_pid()
            AND wait_event_type = 'Lock'
            AND query ILIKE 'UPDATE%SppSiswa%'
        `,
      );

      if (result.blocked >= expectedCount) {
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }

    throw new Error(
      `Timed out waiting for ${expectedCount} blocked SppSiswa updates.`,
    );
  }

  async function holdTagihanLock(
    tagihanId: number,
    onLocked: () => void,
    releaseGate: Promise<void>,
    afterRelease?: (tx: Prisma.TransactionClient) => Promise<void>,
  ) {
    return prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw(
          Prisma.sql`
            SELECT "id"
            FROM "SppSiswa"
            WHERE "id" = ${tagihanId}
            FOR UPDATE
          `,
        );
        onLocked();
        await releaseGate;
        await afterRelease?.(tx);
      },
      { timeout: 15_000 },
    );
  }

  it('settles exactly once and rejects a retry without another invoice or payment', async () => {
    const fixture = await createFixture([500_000]);
    const dto = {
      siswa_id: fixture.siswaId,
      spp_siswa_ids: fixture.tagihanIds,
      amount_paid: 500_000,
      payer_name: 'Pembayar Issue 008',
      payment_method: 'cash',
    };

    const first = await service.payment(
      fixture.sekolahId,
      fixture.pegawaiId,
      dto,
    );

    await expect(
      service.payment(fixture.sekolahId, fixture.pegawaiId, dto),
    ).rejects.toThrow('sudah berstatus lunas');

    expect(first.data.change_amount).toBe(0);
    expect(
      await prisma.sppIntallmentInfo.count({
        where: { sekolah_id: fixture.sekolahId },
      }),
    ).toBe(1);
    expect(
      await prisma.sppPayment.count({
        where: { sekolah_id: fixture.sekolahId },
      }),
    ).toBe(1);
  });

  it('reports net income for an overpaid multi-month payment without changing gross detail', async () => {
    const fixture = await createFixture([500_000, 500_000]);

    const payment = await service.payment(
      fixture.sekolahId,
      fixture.pegawaiId,
      {
        siswa_id: fixture.siswaId,
        spp_siswa_ids: fixture.tagihanIds,
        amount_paid: 1_200_000,
        payer_name: 'Pembayar Multi Bulan',
        payment_method: 'cash',
      },
    );

    const incomeReport = await ringkasanService.getIncomeReport(
      fixture.sekolahId,
    );
    const generalReport = await laporanUmumService.getLaporanUmum(
      fixture.sekolahUuid,
    );

    expect(payment.data).toEqual(
      expect.objectContaining({
        total_billed: 1_000_000,
        amount_paid: 1_200_000,
        change_amount: 200_000,
      }),
    );
    expect(incomeReport.data.total_income).toBe(1_000_000);
    expect(
      incomeReport.data.payments.find((item) => item.amount_paid > 0)
        ?.amount_paid,
    ).toBe(1_200_000);
    expect(generalReport.spp.total_amount).toBe(1_000_000);
    expect(generalReport.spp.total_transactions).toBe(2);
  });

  it('allows only one of two simultaneous requests to settle the same bill', async () => {
    const fixture = await createFixture([500_000]);
    const [tagihanId] = fixture.tagihanIds;
    const releaseGate = createGate();
    const lockedGate = createGate();
    const dto = {
      siswa_id: fixture.siswaId,
      spp_siswa_ids: fixture.tagihanIds,
      amount_paid: 500_000,
      payer_name: 'Pembayar Bersamaan',
      payment_method: 'cash',
    };

    const lockTransaction = holdTagihanLock(
      tagihanId,
      lockedGate.resolve,
      releaseGate.promise,
    );
    await lockedGate.promise;

    const requests = Promise.allSettled([
      service.payment(fixture.sekolahId, fixture.pegawaiId, dto),
      service.payment(fixture.sekolahId, fixture.pegawaiId, dto),
    ]);

    await waitForBlockedSppUpdates(2);
    releaseGate.resolve();
    await lockTransaction;
    const outcomes = await requests;

    expect(outcomes.filter((item) => item.status === 'fulfilled')).toHaveLength(
      1,
    );
    const rejected = outcomes.find((item) => item.status === 'rejected');
    expect(rejected?.status).toBe('rejected');
    if (rejected?.status === 'rejected') {
      expect(rejected.reason).toBeInstanceOf(ConflictException);
    }
    expect(
      await prisma.sppIntallmentInfo.count({
        where: { sekolah_id: fixture.sekolahId },
      }),
    ).toBe(1);
    expect(
      await prisma.sppPayment.count({
        where: { sekolah_id: fixture.sekolahId },
      }),
    ).toBe(1);
  });

  it('rolls back the full request when overlapping bill sets conflict', async () => {
    const fixture = await createFixture([500_000, 500_000, 500_000]);
    const [firstId, commonId, thirdId] = fixture.tagihanIds;
    const releaseGate = createGate();
    const lockedGate = createGate();

    const lockTransaction = holdTagihanLock(
      commonId,
      lockedGate.resolve,
      releaseGate.promise,
    );
    await lockedGate.promise;

    const requests = Promise.allSettled([
      service.payment(fixture.sekolahId, fixture.pegawaiId, {
        siswa_id: fixture.siswaId,
        spp_siswa_ids: [firstId, commonId],
        amount_paid: 1_000_000,
        payer_name: 'Pembayar A',
        payment_method: 'cash',
      }),
      service.payment(fixture.sekolahId, fixture.pegawaiId, {
        siswa_id: fixture.siswaId,
        spp_siswa_ids: [commonId, thirdId],
        amount_paid: 1_000_000,
        payer_name: 'Pembayar B',
        payment_method: 'cash',
      }),
    ]);

    await waitForBlockedSppUpdates(2);
    releaseGate.resolve();
    await lockTransaction;
    const outcomes = await requests;

    expect(outcomes.filter((item) => item.status === 'fulfilled')).toHaveLength(
      1,
    );
    const rejected = outcomes.find((item) => item.status === 'rejected');
    expect(rejected?.status).toBe('rejected');
    if (rejected?.status === 'rejected') {
      expect(rejected.reason).toBeInstanceOf(ConflictException);
    }

    const payments = await prisma.sppPayment.findMany({
      where: { sekolah_id: fixture.sekolahId },
      orderBy: { id: 'asc' },
    });
    const paidIds = payments.map((item) => item.spp_siswa_id);
    expect(payments).toHaveLength(2);
    expect(paidIds).toContain(commonId);
    expect(
      Number(paidIds.includes(firstId)) + Number(paidIds.includes(thirdId)),
    ).toBe(1);
    expect(
      await prisma.sppIntallmentInfo.count({
        where: { sekolah_id: fixture.sekolahId },
      }),
    ).toBe(1);

    const losingExclusiveId = paidIds.includes(firstId) ? thirdId : firstId;
    const losingExclusive = await prisma.sppSiswa.findUniqueOrThrow({
      where: { id: losingExclusiveId },
    });
    expect(losingExclusive.paid_at).toBeNull();
    expect(losingExclusive.installment_info_id).toBeNull();
  });

  it('rolls back invoice and bill update when payment insertion fails', async () => {
    const fixture = await createFixture([500_000]);
    await prisma.$executeRawUnsafe(`
      CREATE OR REPLACE FUNCTION issue_008_reject_payment()
      RETURNS trigger AS $$
      BEGIN
        IF NEW.payer_name = 'ISSUE_008_FORCE_INSERT_FAILURE' THEN
          RAISE EXCEPTION 'forced payment insert failure';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    await prisma.$executeRawUnsafe(`
      DROP TRIGGER IF EXISTS issue_008_reject_payment
      ON "SppPayment";
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER issue_008_reject_payment
      BEFORE INSERT ON "SppPayment"
      FOR EACH ROW EXECUTE FUNCTION issue_008_reject_payment();
    `);

    try {
      await expect(
        service.payment(fixture.sekolahId, fixture.pegawaiId, {
          siswa_id: fixture.siswaId,
          spp_siswa_ids: fixture.tagihanIds,
          amount_paid: 500_000,
          payer_name: 'ISSUE_008_FORCE_INSERT_FAILURE',
          payment_method: 'cash',
        }),
      ).rejects.toThrow(/forced payment insert failure/);
    } finally {
      await prisma.$executeRawUnsafe(`
        DROP TRIGGER IF EXISTS issue_008_reject_payment
        ON "SppPayment";
      `);
      await prisma.$executeRawUnsafe(
        'DROP FUNCTION IF EXISTS issue_008_reject_payment();',
      );
    }

    const tagihan = await prisma.sppSiswa.findUniqueOrThrow({
      where: { id: fixture.tagihanIds[0] },
    });
    expect(tagihan.amount_paid).toBe(0);
    expect(tagihan.paid_at).toBeNull();
    expect(tagihan.installment_info_id).toBeNull();
    expect(
      await prisma.sppIntallmentInfo.count({
        where: { sekolah_id: fixture.sekolahId },
      }),
    ).toBe(0);
    expect(
      await prisma.sppPayment.count({
        where: { sekolah_id: fixture.sekolahId },
      }),
    ).toBe(0);
  });

  it('rejects a bill whose amount changes after it was read', async () => {
    const fixture = await createFixture([500_000]);
    const [tagihanId] = fixture.tagihanIds;
    const releaseGate = createGate();
    const lockedGate = createGate();

    const lockTransaction = holdTagihanLock(
      tagihanId,
      lockedGate.resolve,
      releaseGate.promise,
      async (tx) => {
        await tx.sppSiswa.update({
          where: { id: tagihanId },
          data: { amount_billed: 700_000 },
        });
      },
    );
    await lockedGate.promise;

    const request = service.payment(fixture.sekolahId, fixture.pegawaiId, {
      siswa_id: fixture.siswaId,
      spp_siswa_ids: fixture.tagihanIds,
      amount_paid: 600_000,
      payer_name: 'Pembayar Nominal Berubah',
      payment_method: 'cash',
    });

    await waitForBlockedSppUpdates(1);
    releaseGate.resolve();
    await lockTransaction;

    await expect(request).rejects.toBeInstanceOf(ConflictException);
    const tagihan = await prisma.sppSiswa.findUniqueOrThrow({
      where: { id: tagihanId },
    });
    expect(tagihan.amount_billed).toBe(700_000);
    expect(tagihan.amount_paid).toBe(0);
    expect(tagihan.paid_at).toBeNull();
    expect(tagihan.installment_info_id).toBeNull();
    expect(
      await prisma.sppIntallmentInfo.count({
        where: { sekolah_id: fixture.sekolahId },
      }),
    ).toBe(0);
    expect(
      await prisma.sppPayment.count({
        where: { sekolah_id: fixture.sekolahId },
      }),
    ).toBe(0);
  });
});
