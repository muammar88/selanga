import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { MobileReportAccessService } from './mobile-report-access.service';
import { MobileReportService } from './mobile-report.service';
import { EmployeeAttendanceReportService } from '../../sekolah/laporan_presensi/employee-attendance-report.service';

describe('MobileReportService access boundary', () => {
  const prisma = {
    sekolah: { findFirst: jest.fn() },
    pegawai: { findMany: jest.fn() },
    $transaction: jest.fn(),
  };
  const tx = {
    sekolah: { findFirst: jest.fn() },
    tahunAjaran: { findMany: jest.fn() },
    siswa: { count: jest.fn(), groupBy: jest.fn() },
    pegawai: { count: jest.fn(), findMany: jest.fn(), findFirst: jest.fn() },
    kelas: { findMany: jest.fn() },
    subjectSchedule: { findMany: jest.fn() },
    oneTimeHolliday: { findFirst: jest.fn(), findMany: jest.fn() },
    annualHolliday: { findFirst: jest.fn(), findMany: jest.fn() },
    workDay: { findMany: jest.fn() },
    workTime: { findUnique: jest.fn(), findMany: jest.fn() },
    presensi: { findMany: jest.fn() },
    permit: { findMany: jest.fn() },
    presensiSiswa: { findMany: jest.fn(), groupBy: jest.fn() },
  };
  const access = {
    assertCanViewReports: jest.fn(),
  };
  let service: MobileReportService;
  const identity = {
    pegawai_id: 7,
    sekolah_id: 10,
    sekolah_uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MobileReportService(
      prisma as unknown as PrismaService,
      access as unknown as MobileReportAccessService,
      new EmployeeAttendanceReportService(prisma as unknown as PrismaService),
    );
    access.assertCanViewReports.mockResolvedValue(undefined);
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
    });
    tx.tahunAjaran.findMany.mockResolvedValue([]);
    tx.siswa.count.mockResolvedValue(0);
    tx.siswa.groupBy.mockResolvedValue([]);
    tx.pegawai.count.mockResolvedValue(0);
    tx.pegawai.findMany.mockResolvedValue([]);
    tx.pegawai.findFirst.mockResolvedValue(null);
    tx.kelas.findMany.mockResolvedValue([]);
    tx.subjectSchedule.findMany.mockResolvedValue([]);
    tx.oneTimeHolliday.findFirst.mockResolvedValue(null);
    tx.oneTimeHolliday.findMany.mockResolvedValue([]);
    tx.annualHolliday.findFirst.mockResolvedValue(null);
    tx.annualHolliday.findMany.mockResolvedValue([]);
    tx.workDay.findMany.mockResolvedValue([]);
    tx.workTime.findMany.mockResolvedValue([]);
    tx.presensi.findMany.mockResolvedValue([]);
    tx.permit.findMany.mockResolvedValue([]);
    tx.presensiSiswa.findMany.mockResolvedValue([]);
    prisma.$transaction.mockImplementation(
      async (run: (client: typeof tx) => Promise<unknown>, _options: unknown) =>
        run(tx),
    );
  });

  it('checks fresh report permission before reading summary or detail data', async () => {
    access.assertCanViewReports.mockRejectedValue(
      new ForbiddenException('Laporan hanya untuk kepala sekolah.'),
    );

    await expect(service.getSummary(identity, {})).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(
      service.getDetails(identity, {
        jenis: 'pegawai',
        status: 'TERLAMBAT',
        page: 1,
        limit: 20,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(access.assertCanViewReports).toHaveBeenCalledTimes(2);
    expect(access.assertCanViewReports).toHaveBeenCalledWith(identity);
    expect(prisma.sekolah.findFirst).not.toHaveBeenCalled();
  });

  it('reads the complete summary inside one repeatable-read transaction', async () => {
    const result = await service.getSummary(
      identity,
      {},
      new Date('2026-11-22T01:00:00.000Z'),
    );

    expect(result.summary).toEqual({
      students_active: 0,
      employees_active: 0,
      classes: 0,
      classes_label: 'Kelas',
    });
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      maxWait: 5_000,
      timeout: 15_000,
    });
    expect(tx.sekolah.findFirst).toHaveBeenCalled();
    expect(tx.siswa.count).toHaveBeenCalled();
    expect(tx.pegawai.findMany).toHaveBeenCalled();
    expect(prisma.sekolah.findFirst).not.toHaveBeenCalled();
  });

  it('builds recap and filtered history from normalized employee-day rows', async () => {
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
      alamat: 'Jalan Sekolah',
      kabupaten_kota: 'Aceh Barat Daya',
      logo: null,
      meta: {
        contact: { email: 'sekolah@example.test' },
      },
    });
    tx.pegawai.findFirst.mockResolvedValue({
      name: 'Kepala Sekolah',
      nip: '19800101',
      jabatanSekolah: { name: 'Kepala Sekolah' },
    });
    tx.pegawai.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Guru Hadir',
        nip: '001',
        status_pegawai: 'pns',
        created_at: new Date('2020-01-01T00:00:00.000Z'),
        jabatanSekolah: { name: 'Guru' },
      },
      {
        id: 2,
        name: 'Guru Dinas',
        nip: '002',
        status_pegawai: 'pppk',
        created_at: new Date('2020-01-01T00:00:00.000Z'),
        jabatanSekolah: { name: 'Guru' },
      },
    ]);
    tx.workDay.findMany.mockResolvedValue([{ id: 1, name: 'Rabu' }]);
    tx.workTime.findMany.mockResolvedValue([
      {
        id: 1,
        work_day_id: 1,
        start_check_in: '07:00',
        end_check_in: '08:00',
        start_check_out: '15:00',
        end_check_out: '16:00',
        scheduled_start_time: '07:15',
        late_tolerance_minutes: 15,
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);
    tx.presensi.findMany.mockResolvedValue([
      {
        id: 1,
        pegawai_id: 1,
        presensi_date: new Date('2026-11-25T00:00:00.000Z'),
        check_in_time: new Date('2026-11-25T00:30:00.000Z'),
        check_out_time: null,
        attendance_evaluation: 'LATE',
        evaluation_reason: null,
        evaluation_timezone_snapshot: 'Asia/Jakarta',
      },
    ]);
    tx.permit.findMany.mockResolvedValue([
      {
        id: 1,
        pegawai_id: 2,
        start_permit_date: new Date('2026-11-25T00:00:00.000Z'),
        end_permit_date: new Date('2026-11-25T00:00:00.000Z'),
        type: 'dinas_luar',
      },
    ]);
    const now = new Date('2026-11-25T03:00:00.000Z');
    const query = {
      jenis: 'rekap' as const,
      tanggal_mulai: '2026-11-25',
      tanggal_selesai: '2026-11-25',
      status: 'semua' as const,
    };

    const recap = await service.getEmployeeAttendanceReport(
      identity,
      query,
      now,
    );
    expect(recap.summary).toMatchObject({
      hadir: 1,
      dinas_luar: 1,
      izin: 0,
      total_hari: 2,
      total_records: 2,
    });
    expect(recap.employees).toHaveLength(2);
    expect(recap.items).toEqual([]);
    expect(recap.tanggal_cetak_label).toBe('25 November 2026');

    const history = await service.getEmployeeAttendanceReport(
      identity,
      { ...query, jenis: 'riwayat', status: 'hadir' },
      now,
    );
    expect(history.items).toHaveLength(1);
    expect(history.items[0]).toMatchObject({
      nama: 'Guru Hadir',
      status: 'hadir',
      check_in: '07:30',
      keterangan: 'Terlambat',
    });
    expect(history.summary.total_records).toBe(1);
    expect(access.assertCanViewReports).toHaveBeenCalledTimes(2);
  });

  it('keeps a check-out-only record as TK with check-in explicitly missing', async () => {
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
      alamat: null,
      kabupaten_kota: null,
      logo: null,
      meta: null,
    });
    tx.pegawai.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Guru Pulang Saja',
        nip: '001',
        status_pegawai: 'pns',
        created_at: new Date('2020-01-01T00:00:00.000Z'),
        jabatanSekolah: { name: 'Guru' },
      },
    ]);
    tx.workDay.findMany.mockResolvedValue([{ id: 1, name: 'Rabu' }]);
    tx.workTime.findMany.mockResolvedValue([
      {
        id: 1,
        work_day_id: 1,
        start_check_in: '07:00',
        end_check_in: '08:00',
        start_check_out: '15:00',
        end_check_out: '16:00',
        scheduled_start_time: '07:15',
        late_tolerance_minutes: 15,
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);
    tx.presensi.findMany.mockResolvedValue([
      {
        id: 2,
        pegawai_id: 1,
        presensi_date: new Date('2026-11-25T00:00:00.000Z'),
        check_in_time: null,
        check_out_time: new Date('2026-11-25T09:00:00.000Z'),
        attendance_evaluation: 'NOT_EVALUATED',
        evaluation_reason: 'Absen masuk belum tercatat',
        evaluation_timezone_snapshot: 'Asia/Jakarta',
      },
    ]);

    const result = await service.getEmployeeAttendanceReport(
      identity,
      {
        jenis: 'riwayat',
        tanggal_mulai: '2026-11-25',
        tanggal_selesai: '2026-11-25',
        status: 'semua',
      },
      new Date('2026-11-25T03:00:00.000Z'),
    );

    expect(result.items[0]).toMatchObject({
      status: 'tk',
      check_in: null,
      check_out: '16:00',
      attendance_evaluation: 'NOT_EVALUATED',
      keterangan:
        'Tanpa keterangan - belum/tidak absen masuk; hanya waktu keluar tercatat',
    });
    expect(result.summary).toMatchObject({
      hadir: 0,
      izin: 0,
      tk: 1,
      total_hari: 1,
      total_records: 1,
    });
  });

  it('does not classify a legacy overlapping schedule as a complete obligation', async () => {
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
      alamat: null,
      kabupaten_kota: null,
      logo: null,
      meta: null,
    });
    tx.pegawai.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Guru Jadwal Lama',
        nip: '001',
        status_pegawai: 'pns',
        created_at: new Date('2020-01-01T00:00:00.000Z'),
        jabatanSekolah: { name: 'Guru' },
      },
    ]);
    tx.workDay.findMany.mockResolvedValue([{ id: 1, name: 'Rabu' }]);
    tx.workTime.findMany.mockResolvedValue([
      {
        id: 1,
        work_day_id: 1,
        start_check_in: '07:00',
        end_check_in: '08:00',
        start_check_out: '07:30',
        end_check_out: '16:00',
        scheduled_start_time: '07:15',
        late_tolerance_minutes: 15,
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);

    const result = await service.getEmployeeAttendanceReport(
      identity,
      {
        jenis: 'riwayat',
        tanggal_mulai: '2026-11-25',
        tanggal_selesai: '2026-11-25',
        status: 'semua',
      },
      new Date('2026-11-25T03:00:00.000Z'),
    );

    expect(result.items[0]).toMatchObject({
      status: 'belum_dapat_ditentukan',
      hari_wajib_dapat_ditentukan: false,
    });
    expect(result.summary).toMatchObject({
      tk: 0,
      total_hari: 0,
      total_records: 1,
    });
  });

  it('does not add a recorded attendance day to Total Hari when the work obligation changed later', async () => {
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
      alamat: null,
      kabupaten_kota: null,
      logo: null,
      meta: null,
    });
    tx.pegawai.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Guru Hadir',
        nip: '001',
        status_pegawai: 'pns',
        created_at: new Date('2020-01-01T00:00:00.000Z'),
        jabatanSekolah: { name: 'Guru' },
      },
    ]);
    tx.workDay.findMany.mockResolvedValue([{ id: 1, name: 'Rabu' }]);
    tx.workTime.findMany.mockResolvedValue([
      {
        id: 1,
        work_day_id: 1,
        start_check_in: '07:00',
        end_check_in: '08:00',
        start_check_out: '15:00',
        end_check_out: '16:00',
        scheduled_start_time: '07:15',
        late_tolerance_minutes: 15,
        updated_at: new Date('2026-11-26T00:00:00.000Z'),
      },
    ]);
    tx.presensi.findMany.mockResolvedValue([
      {
        id: 1,
        pegawai_id: 1,
        presensi_date: new Date('2026-11-25T00:00:00.000Z'),
        check_in_time: new Date('2026-11-25T00:30:00.000Z'),
        check_out_time: null,
        attendance_evaluation: 'ON_TIME',
        evaluation_reason: null,
        evaluation_timezone_snapshot: 'Asia/Jakarta',
      },
    ]);

    const result = await service.getEmployeeAttendanceReport(
      identity,
      {
        jenis: 'riwayat',
        tanggal_mulai: '2026-11-25',
        tanggal_selesai: '2026-11-25',
        status: 'hadir',
      },
      new Date('2026-11-25T03:00:00.000Z'),
    );

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      status: 'hadir',
      hari_wajib_dapat_ditentukan: false,
    });
    expect(result.summary).toMatchObject({
      hadir: 1,
      total_hari: 0,
      hari_wajib_belum_dapat_ditentukan: 1,
      total_records: 1,
    });
  });

  it('counts the same known mandatory day before and after check-in', async () => {
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
      alamat: null,
      kabupaten_kota: null,
      logo: null,
      meta: null,
    });
    tx.pegawai.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Guru Wajib Hadir',
        nip: '001',
        status_pegawai: 'pns',
        created_at: new Date('2020-01-01T00:00:00.000Z'),
        jabatanSekolah: { name: 'Guru' },
      },
    ]);
    tx.workDay.findMany.mockResolvedValue([{ id: 1, name: 'Rabu' }]);
    tx.workTime.findMany.mockResolvedValue([
      {
        id: 1,
        work_day_id: 1,
        start_check_in: '07:00',
        end_check_in: '08:00',
        start_check_out: '15:00',
        end_check_out: '16:00',
        scheduled_start_time: '07:15',
        late_tolerance_minutes: 15,
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);
    const query = {
      jenis: 'riwayat' as const,
      tanggal_mulai: '2026-11-25',
      tanggal_selesai: '2026-11-25',
      status: 'semua' as const,
    };
    const beforeCheckIn = await service.getEmployeeAttendanceReport(
      identity,
      query,
      new Date('2026-11-25T00:30:00.000Z'),
    );

    expect(beforeCheckIn.items[0].status).toBe('belum_dapat_ditentukan');
    expect(beforeCheckIn.summary).toMatchObject({
      hadir: 0,
      total_hari: 1,
      hari_wajib_belum_dapat_ditentukan: 1,
    });

    tx.presensi.findMany.mockResolvedValue([
      {
        id: 1,
        pegawai_id: 1,
        presensi_date: new Date('2026-11-25T00:00:00.000Z'),
        check_in_time: new Date('2026-11-25T00:31:00.000Z'),
        check_out_time: null,
        attendance_evaluation: 'ON_TIME',
        evaluation_reason: null,
        evaluation_timezone_snapshot: 'Asia/Jakarta',
      },
    ]);
    const afterCheckIn = await service.getEmployeeAttendanceReport(
      identity,
      query,
      new Date('2026-11-25T00:31:00.000Z'),
    );

    expect(afterCheckIn.items[0].status).toBe('hadir');
    expect(afterCheckIn.summary).toMatchObject({
      hadir: 1,
      total_hari: 1,
      hari_wajib_belum_dapat_ditentukan: 0,
    });
  });

  it('treats a permit on a known holiday as known, not undetermined', async () => {
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
      alamat: null,
      kabupaten_kota: null,
      logo: null,
      meta: null,
    });
    tx.pegawai.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Guru Izin',
        nip: '001',
        status_pegawai: 'pns',
        created_at: new Date('2020-01-01T00:00:00.000Z'),
        jabatanSekolah: { name: 'Guru' },
      },
    ]);
    tx.workDay.findMany.mockResolvedValue([{ id: 1, name: 'Rabu' }]);
    tx.workTime.findMany.mockResolvedValue([
      {
        id: 1,
        work_day_id: 1,
        start_check_in: '07:00',
        end_check_in: '08:00',
        start_check_out: '15:00',
        end_check_out: '16:00',
        scheduled_start_time: '07:15',
        late_tolerance_minutes: 15,
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);
    tx.oneTimeHolliday.findMany.mockResolvedValue([
      {
        holiday: new Date('2026-11-25T00:00:00.000Z'),
        desc: 'Hari libur resmi',
      },
    ]);
    tx.permit.findMany.mockResolvedValue([
      {
        id: 1,
        pegawai_id: 1,
        start_permit_date: new Date('2026-11-25T00:00:00.000Z'),
        end_permit_date: new Date('2026-11-25T00:00:00.000Z'),
        type: 'izin',
      },
    ]);

    const result = await service.getEmployeeAttendanceReport(
      identity,
      {
        jenis: 'riwayat',
        tanggal_mulai: '2026-11-25',
        tanggal_selesai: '2026-11-25',
        status: 'semua',
      },
      new Date('2026-11-25T03:00:00.000Z'),
    );

    expect(result.items[0]).toMatchObject({
      status: 'izin',
      kewajiban_diketahui: true,
      hari_wajib_dapat_ditentukan: false,
    });
    expect(result.summary).toMatchObject({
      izin: 1,
      total_hari: 0,
      hari_wajib_belum_dapat_ditentukan: 0,
    });
  });

  it('does not create an undetermined row for a holiday before check-in closes', async () => {
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
      alamat: null,
      kabupaten_kota: null,
      logo: null,
      meta: null,
    });
    tx.pegawai.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Guru Libur',
        nip: '001',
        status_pegawai: 'pns',
        created_at: new Date('2020-01-01T00:00:00.000Z'),
        jabatanSekolah: { name: 'Guru' },
      },
    ]);
    tx.workDay.findMany.mockResolvedValue([{ id: 1, name: 'Rabu' }]);
    tx.workTime.findMany.mockResolvedValue([
      {
        id: 1,
        work_day_id: 1,
        start_check_in: '07:00',
        end_check_in: '08:00',
        start_check_out: '15:00',
        end_check_out: '16:00',
        scheduled_start_time: '07:15',
        late_tolerance_minutes: 15,
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);
    tx.oneTimeHolliday.findMany.mockResolvedValue([
      {
        holiday: new Date('2026-11-25T00:00:00.000Z'),
        desc: 'Hari libur resmi',
      },
    ]);

    const result = await service.getEmployeeAttendanceReport(
      identity,
      {
        jenis: 'riwayat',
        tanggal_mulai: '2026-11-25',
        tanggal_selesai: '2026-11-25',
        status: 'semua',
      },
      new Date('2026-11-25T00:30:00.000Z'),
    );

    expect(result.items).toEqual([]);
    expect(result.summary).toMatchObject({
      total_hari: 0,
      hari_wajib_belum_dapat_ditentukan: 0,
      total_records: 0,
    });
  });

  it('never turns a date before the latest schedule configuration into TK', async () => {
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
      alamat: null,
      kabupaten_kota: null,
      logo: null,
      meta: null,
    });
    tx.pegawai.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Guru Tanpa Catatan',
        nip: '001',
        status_pegawai: 'pns',
        created_at: new Date('2020-01-01T00:00:00.000Z'),
        jabatanSekolah: { name: 'Guru' },
      },
    ]);
    tx.workDay.findMany.mockResolvedValue([{ id: 1, name: 'Rabu' }]);
    tx.workTime.findMany.mockResolvedValue([
      {
        id: 1,
        work_day_id: 1,
        start_check_in: '07:00',
        end_check_in: '08:00',
        start_check_out: '15:00',
        end_check_out: '16:00',
        scheduled_start_time: '07:15',
        late_tolerance_minutes: 15,
        updated_at: new Date('2026-11-26T00:00:00.000Z'),
      },
    ]);

    const result = await service.getEmployeeAttendanceReport(
      identity,
      {
        jenis: 'riwayat',
        tanggal_mulai: '2026-11-25',
        tanggal_selesai: '2026-11-25',
        status: 'semua',
      },
      new Date('2026-11-25T03:00:00.000Z'),
    );

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      status: 'belum_dapat_ditentukan',
      hari_wajib_dapat_ditentukan: false,
    });
    expect(result.summary).toMatchObject({
      tk: 0,
      total_hari: 0,
      hari_wajib_belum_dapat_ditentukan: 1,
    });
  });

  it('rejects invalid, reversed, and future report ranges on the server', async () => {
    const base = {
      jenis: 'rekap' as const,
      tanggal_mulai: '2026-11-20',
      tanggal_selesai: '2026-11-22',
      status: 'semua' as const,
    };
    const now = new Date('2026-11-22T03:00:00.000Z');

    await expect(
      service.getEmployeeAttendanceReport(
        identity,
        { ...base, tanggal_mulai: '2026-02-30' },
        now,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.getEmployeeAttendanceReport(
        identity,
        { ...base, tanggal_mulai: '2026-11-23' },
        now,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.getEmployeeAttendanceReport(
        identity,
        { ...base, tanggal_selesai: '2026-11-23' },
        now,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an employee id outside the active school scope', async () => {
    await expect(
      service.getEmployeeAttendanceReport(
        identity,
        {
          jenis: 'rekap',
          tanggal_mulai: '2026-11-22',
          tanggal_selesai: '2026-11-22',
          pegawai_id: 999,
          status: 'semua',
        },
        new Date('2026-11-22T03:00:00.000Z'),
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(tx.pegawai.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          sekolah_id: identity.sekolah_id,
          id: 999,
        }),
      }),
    );
  });

  it('uses the school timezone for today and accepts inclusive leap-day ranges', async () => {
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jayapura',
      name: 'Sekolah A',
      alamat: null,
      kabupaten_kota: null,
      logo: null,
      meta: null,
    });
    const jayapuraResult = await service.getEmployeeAttendanceReport(
      identity,
      {
        jenis: 'rekap',
        tanggal_mulai: '2026-11-25',
        tanggal_selesai: '2026-11-25',
        status: 'semua',
      },
      new Date('2026-11-24T15:30:00.000Z'),
    );
    expect(jayapuraResult.timezone).toBe('Asia/Jayapura');
    expect(jayapuraResult.hari_ini).toBe('2026-11-25');
    expect(jayapuraResult.tanggal_cetak_label).toBe('25 November 2026');

    const leapDayResult = await service.getEmployeeAttendanceReport(
      identity,
      {
        jenis: 'rekap',
        tanggal_mulai: '2024-02-29',
        tanggal_selesai: '2024-02-29',
        status: 'semua',
      },
      new Date('2026-11-24T03:00:00.000Z'),
    );
    expect(leapDayResult.periode.hari_kalender).toBe(1);
  });
});
