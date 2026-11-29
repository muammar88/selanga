import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { MemoryCacheService } from 'src/common/service/memory-cache.service';

const nativeDescribe = process.env.SCHOOL_DELETION_TEST_DATABASE_URL
  ? describe
  : describe.skip;
const runSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

nativeDescribe('Issue 075 school deletion on native PostgreSQL', () => {
  let prisma: any;
  let service: any;
  let root: string;
  let siteId: number;
  let workDayId: number;
  let adminId: number;
  let schoolA: any;
  let schoolB: any;
  let fixtureA: any;
  let fixtureB: any;
  let previousDatabaseUrl: string | undefined;
  let previousPrivateRoot: string | undefined;
  let previousPpdbRoot: string | undefined;
  let cwdSpy: jest.SpyInstance;

  beforeAll(async () => {
    previousDatabaseUrl = process.env.DATABASE_URL;
    previousPrivateRoot = process.env.PRIVATE_STORAGE_ROOT;
    previousPpdbRoot = process.env.PPDB_PRIVATE_UPLOAD_DIR;
    process.env.DATABASE_URL = process.env.SCHOOL_DELETION_TEST_DATABASE_URL;
    root = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'selanga-issue075-native-'),
    );
    process.env.PRIVATE_STORAGE_ROOT = path.join(root, 'private-storage');
    process.env.PPDB_PRIVATE_UPLOAD_DIR = path.join(root, 'ppdb-private');
    cwdSpy = jest.spyOn(process, 'cwd').mockReturnValue(root);
    const clientPath =
      process.env.SCHOOL_DELETION_TEST_PRISMA_CLIENT ||
      '../../../node_modules/.prisma/client-075';
    const { PrismaClient: NativePrismaClient } = require(clientPath) as {
      PrismaClient: new (options?: any) => any;
    };
    await Promise.all([
      fs.promises.mkdir(path.join(root, 'uploads', 'sekolah'), {
        recursive: true,
      }),
      fs.promises.mkdir(path.join(root, 'private-uploads'), {
        recursive: true,
      }),
      fs.promises.mkdir(process.env.PRIVATE_STORAGE_ROOT, {
        recursive: true,
      }),
      fs.promises.mkdir(process.env.PPDB_PRIVATE_UPLOAD_DIR, {
        recursive: true,
      }),
    ]);

    prisma = new NativePrismaClient({
      datasources: {
        db: { url: process.env.SCHOOL_DELETION_TEST_DATABASE_URL },
      },
    });
    const { SchoolDeletionService } = await import('./school-deletion.service');
    service = new SchoolDeletionService(
      prisma as any,
      new AuditLogService(prisma as any),
      new MemoryCacheService(),
      {
        get: (key: string) =>
          key === 'PRIVATE_STORAGE_ROOT'
            ? process.env.PRIVATE_STORAGE_ROOT
            : undefined,
      } as unknown as ConfigService,
    );

    siteId = (
      await prisma.site.create({
        data: { name: 'Site Uji 075', type: 'sekolah' },
      })
    ).id;
    workDayId = (await prisma.workDay.create({ data: { name: 'Senin' } })).id;
    adminId = (
      await prisma.admin.create({
        data: {
          fullname: 'Admin Issue 075',
          username: `admin-075-${runSuffix}`,
          password: 'not-used',
        },
      })
    ).id;
    schoolA = await prisma.sekolah.create({
      data: {
        site_id: siteId,
        name: 'Sekolah A 075',
        username: `sekolah-a-075-${runSuffix}`,
        password: 'not-used',
        logo: 'shared-075.webp',
        icon: 'icon-shared-075.webp',
      },
    });
    schoolB = await prisma.sekolah.create({
      data: {
        site_id: siteId,
        name: 'Sekolah B 075',
        username: `sekolah-b-075-${runSuffix}`,
        password: 'not-used',
        logo: '/public/sekolah/logo/shared-075.webp',
        icon: '/public/sekolah/icon/icon-shared-075.webp',
      },
    });
    await fs.promises.writeFile(
      path.join(root, 'uploads', 'sekolah', 'shared-075.webp'),
      'shared',
    );
    await fs.promises.writeFile(
      path.join(root, 'uploads', 'sekolah', 'icon-shared-075.webp'),
      'shared-icon',
    );
    fixtureA = await seedTenant('A', schoolA, siteId, workDayId, adminId);
    fixtureB = await seedTenant('B', schoolB, siteId, workDayId, adminId);
  }, 60_000);

  afterAll(async () => {
    await prisma?.$disconnect();
    cwdSpy?.mockRestore();
    restoreEnv('DATABASE_URL', previousDatabaseUrl);
    restoreEnv('PRIVATE_STORAGE_ROOT', previousPrivateRoot);
    restoreEnv('PPDB_PRIVATE_UPLOAD_DIR', previousPpdbRoot);
    if (root?.startsWith(os.tmpdir())) {
      await fs.promises.rm(root, { recursive: true, force: true });
    }
  });

  async function seedTenant(
    label: string,
    school: any,
    site: number,
    workDay: number,
    admin: number,
  ) {
    const jabatan = await prisma.jabatanSekolah.create({
      data: { sekolah_id: school.id, name: `Jabatan ${label}` },
    });
    const pegawai = await prisma.pegawai.create({
      data: {
        sekolah_id: school.id,
        name: `Pegawai ${label}`,
        jabatan_id: jabatan.id,
        gender: 'laki_laki',
        status_pegawai: 'honorer',
        status_aktif: 'aktif',
        username: `pegawai-${label}-075-${runSuffix}`,
        password: 'not-used',
      },
    });
    const group = await prisma.groupSekolah.create({
      data: { sekolah_id: school.id, name: `Grup ${label}` },
    });
    const user = await prisma.userSekolah.create({
      data: {
        sekolah_id: school.id,
        pegawai_id: pegawai.id,
        group_id: group.id,
      },
    });
    const mobileSession = await prisma.mobileSession.create({
      data: {
        pegawai_id: pegawai.id,
        sekolah_id: school.id,
        jti: crypto.randomUUID(),
        refresh_token_hash: 'a'.repeat(64),
        expires_at: new Date(Date.now() + 86_400_000),
      },
    });
    const year = await prisma.tahunAjaran.create({
      data: {
        sekolah_id: school.id,
        name: `Tahun ${label}`,
        start_date: new Date('2026-01-01'),
        end_date: new Date('2026-12-31'),
        active: true,
      },
    });
    const stream = await prisma.stream.create({
      data: { sekolah_id: school.id, name: `Stream ${label}` },
    });
    const kelas = await prisma.kelas.create({
      data: {
        sekolah_id: school.id,
        stream_id: stream.id,
        level: 7,
        name: `Kelas ${label}`,
      },
    });
    const parent = await prisma.parent.create({
      data: {
        sekolah_id: school.id,
        name: `Ortu ${label}`,
        gender: 'perempuan',
      },
    });
    const spp = await prisma.spp.create({
      data: { sekolah_id: school.id, level: 7, amount: 100_000 },
    });
    const siswa = await prisma.siswa.create({
      data: {
        sekolah_id: school.id,
        parent_id: parent.id,
        kelas_id: kelas.id,
        name: `Siswa ${label}`,
        gender: 'laki_laki',
        level: 7,
        status: 'aktif',
        tahun_ajaran_id: year.id,
        spp_id: spp.id,
      },
    });
    const subject = await prisma.subject.create({
      data: { sekolah_id: school.id, name: `Mapel ${label}` },
    });
    const room = await prisma.room.create({
      data: { sekolah_id: school.id, name: `Ruang ${label}` },
    });
    const schedule = await prisma.subjectSchedule.create({
      data: {
        sekolah_id: school.id,
        tahun_ajaran_id: year.id,
        subject_id: subject.id,
        pegawai_id: pegawai.id,
        kelas_id: kelas.id,
        room_id: room.id,
        day: 'senin',
        start_time: '07:00',
        end_time: '08:00',
      },
    });
    const workTime = await prisma.workTime.create({
      data: {
        sekolah_id: school.id,
        work_day_id: workDay,
        start_check_in: '07:00',
        end_check_in: '08:00',
      },
    });
    const attendanceType = await prisma.jenisAbsensiUmum.create({
      data: {
        sekolah_id: school.id,
        name: `Jenis ${label}`,
        name_normalized: `jenis-${label.toLowerCase()}`,
      },
    });
    const attendanceGroup = await prisma.jadwalAbsensiUmumGroup.create({
      data: { sekolah_id: school.id },
    });
    const attendanceSchedule = await prisma.jadwalAbsensiUmum.create({
      data: {
        sekolah_id: school.id,
        group_id: attendanceGroup.id,
        jenis_absensi_umum_id: attendanceType.id,
        day_of_week: 1,
        name: `Absensi ${label}`,
        name_normalized: `absensi-${label.toLowerCase()}`,
        start_time: '07:00',
        end_time: '08:00',
      },
    });
    const presensi = await prisma.presensi.create({
      data: {
        sekolah_id: school.id,
        pegawai_id: pegawai.id,
        presensi_date: new Date('2026-07-01'),
        attendance_evaluation: 'ON_TIME',
      },
    });
    const presensiSiswa = await prisma.presensiSiswa.create({
      data: {
        sekolah_id: school.id,
        siswa_id: siswa.id,
        subject_schedule_id: schedule.id,
        presensi_date: new Date('2026-07-01'),
        status: 'HADIR',
        recorded_by_pegawai_id: pegawai.id,
      },
    });
    const presensiSiswaUmum = await prisma.presensiSiswaUmum.create({
      data: {
        sekolah_id: school.id,
        siswa_id: siswa.id,
        tahun_ajaran_id: year.id,
        jenis_absensi_umum_id: attendanceType.id,
        status: 'HADIR',
        presensi_date: new Date('2026-07-01'),
        scanned_at: new Date('2026-07-01T00:00:00Z'),
        recorded_by_pegawai_id: pegawai.id,
      },
    });
    const permit = await prisma.permit.create({
      data: {
        sekolah_id: school.id,
        pegawai_id: pegawai.id,
        start_permit_date: new Date('2026-07-02'),
        end_permit_date: new Date('2026-07-02'),
        type: 'izin',
      },
    });
    const annual = await prisma.annualHolliday.create({
      data: { sekolah_id: school.id, day: 1, month: 1 },
    });
    const oneTime = await prisma.oneTimeHolliday.create({
      data: { sekolah_id: school.id, holiday: new Date('2026-08-17') },
    });
    const installment = await prisma.sppIntallmentInfo.create({
      data: {
        sekolah_id: school.id,
        installment_number: `INST-${label}`,
      },
    });
    const sppSiswa = await prisma.sppSiswa.create({
      data: {
        sekolah_id: school.id,
        siswa_id: siswa.id,
        spp_id: spp.id,
        installment_info_id: installment.id,
      },
    });
    const sppPayment = await prisma.sppPayment.create({
      data: {
        sekolah_id: school.id,
        spp_siswa_id: sppSiswa.id,
        installment_info_id: installment.id,
        payer_name: `Pembayar ${label}`,
        amount_paid: 100_000,
        change_amount: 0,
        received_by_id: pegawai.id,
      },
    });
    const ppdb = await prisma.ppdb.create({
      data: {
        sekolah_id: school.id,
        tahun_ajaran_id: year.id,
        name: `PPDB ${label}`,
        start_date: new Date('2026-01-01'),
        end_date: new Date('2026-12-31'),
      },
    });
    const jalur = await prisma.ppdbJalur.create({
      data: { ppdb_id: ppdb.id, name: `Jalur ${label}` },
    });
    const ppdbJadwal = await prisma.ppdbJadwal.create({
      data: {
        ppdb_id: ppdb.id,
        jalur_id: jalur.id,
        kegiatan: `Jadwal ${label}`,
        tgl: '2026-01-01',
      },
    });
    const ppdbSyarat = await prisma.ppdbSyarat.create({
      data: { ppdb_id: ppdb.id, jalur_id: jalur.id, description: 'Syarat' },
    });
    const ppdbSyaratUmum = await prisma.ppdbSyaratUmum.create({
      data: { ppdb_id: ppdb.id, description: 'Syarat umum' },
    });
    const ppdbAlur = await prisma.ppdbAlur.create({
      data: {
        ppdb_id: ppdb.id,
        num: 1,
        title: `Alur ${label}`,
        description: 'Alur',
      },
    });
    const ppdbFaq = await prisma.ppdbFaq.create({
      data: {
        sekolah_id: school.id,
        question: `FAQ ${label}`,
        answer: 'Jawaban',
      },
    });
    const ppdbFile = `${crypto.randomUUID()}.pdf`;
    await fs.promises.writeFile(
      path.join(process.env.PPDB_PRIVATE_UPLOAD_DIR!, ppdbFile),
      '%PDF-1.4\n%%EOF\n',
    );
    const pendaftar = await prisma.pendaftarPpdb.create({
      data: {
        sekolah_id: school.id,
        ppdb_id: ppdb.id,
        ppdb_jalur_id: jalur.id,
        name: `Pendaftar ${label}`,
        status_lulus: 'pending',
        files: { berkas_syarat: [ppdbFile] },
      },
    });
    const gallery = await prisma.gallery.create({
      data: {
        sekolah_id: school.id,
        title: `Galeri ${label}`,
        description: 'Galeri',
      },
    });
    const image = await prisma.imagePhoto.create({
      data: {
        gallery_id: gallery.id,
        file_name: `${label}.webp`,
        file_path: `/public/sekolah/${school.id}/gallery/${label}.webp`,
        name: label,
        description: label,
      },
    });
    const tag = await prisma.tag.create({
      data: {
        sekolah_id: school.id,
        name: `Tag ${label}`,
        slug: `tag-${label.toLowerCase()}`,
      },
    });
    const berita = await prisma.berita.create({
      data: {
        sekolah_id: school.id,
        title: `Berita ${label}`,
        slug: `berita-${label.toLowerCase()}-075-${runSuffix}`,
        content: 'Isi',
      },
    });
    const beritaTag = await prisma.beritaTag.create({
      data: { berita_id: berita.id, tag_id: tag.id },
    });
    const agenda = await prisma.agenda.create({
      data: {
        sekolah_id: school.id,
        title: `Agenda ${label}`,
        start_date: new Date('2026-09-01'),
      },
    });
    const agendaTag = await prisma.agendaTag.create({
      data: { agenda_id: agenda.id, tag_id: tag.id },
    });
    const pengumuman = await prisma.pengumuman.create({
      data: {
        sekolah_id: school.id,
        title: `Pengumuman ${label}`,
        slug: `pengumuman-${label.toLowerCase()}-075-${runSuffix}`,
      },
    });
    const ekstrakurikuler = await prisma.ekstrakurikuler.create({
      data: { sekolah_id: school.id, name: `Ekskul ${label}` },
    });
    const struktur = await prisma.strukturOrganisasi.create({
      data: {
        sekolah_id: school.id,
        pegawai_id: pegawai.id,
        title: `Struktur ${label}`,
      },
    });
    const payment = await prisma.schoolSubscriptionPayment.create({
      data: {
        transaction_number: `TRX-${label}-075-${runSuffix}`,
        sekolah_id: school.id,
        school_name_snapshot: school.name,
        amount: 100_000,
        duration_months: 1,
        paid_at: new Date(),
        method: 'CASH',
        recorded_by_admin_id: admin,
        recorded_by_name_snapshot: 'Admin Issue 075',
        request_key: `payment-${label}-075`,
        request_payload_hash: 'b'.repeat(64),
        proof_storage_name: `${label}.pdf`,
      },
    });
    const change = await prisma.schoolSubscriptionChange.create({
      data: {
        sekolah_id: school.id,
        type: 'PAYMENT',
        payment_id: payment.id,
        actor_admin_id: admin,
        actor_name_snapshot: 'Admin Issue 075',
        effective_from: new Date(),
        resulting_start_at: new Date(),
        resulting_end_at: new Date(Date.now() + 2_592_000_000),
        duration_months: 1,
      },
    });
    const config = await prisma.schoolAppConfig.create({
      data: {
        sekolah_id: school.id,
        app_name: `App ${label}`,
        app_id: `id.selanga.test.s075${label.toLowerCase()}${runSuffix.replace(/[^a-z0-9]/gi, '')}`,
        version_name: '1.0.0',
        logo_storage_name: `${school.id}/logo.png`,
        icon_storage_name: `${school.id}/icon.png`,
      },
    });
    const build = await prisma.schoolAppBuild.create({
      data: {
        sekolah_id: school.id,
        requested_by_admin_id: admin,
        request_key: `build-${label}-075`,
        request_payload_hash: 'c'.repeat(64),
        status: 'COMPLETED',
        snapshot: { schoolUuid: school.uuid },
        source_manifest: 'd'.repeat(64),
        version_name: '1.0.0',
        version_code: 1,
        phase: 'COMPLETED',
        log_storage_name: `build-${label}.log`,
        artifact_storage_name: `build-${label}.apk`,
        artifact_size: 4,
        artifact_sha256: 'e'.repeat(64),
        finished_at: new Date(),
      },
    });
    const logs = await prisma.logs.create({
      data: {
        sekolah_id: school.id,
        scope: 'SCHOOL',
        actor_type: 'SYSTEM',
        outcome: 'SUCCESS',
        action: `TENANT_${label}`,
      },
    });
    const card = await prisma.pengaturanKartuSiswa.create({
      data: {
        sekolah_id: school.id,
        layout_config: {},
        konten_belakang: '',
      },
    });

    await createTenantFiles(label, school.id, build.id, ppdbFile);
    return {
      jabatan,
      site,
      year,
      stream,
      kelas,
      parent,
      siswa,
      pegawai,
      group,
      user,
      mobileSession,
      subject,
      room,
      schedule,
      workTime,
      attendanceType,
      attendanceGroup,
      attendanceSchedule,
      presensi,
      presensiSiswa,
      presensiSiswaUmum,
      permit,
      annual,
      oneTime,
      spp,
      installment,
      sppSiswa,
      sppPayment,
      ppdb,
      jalur,
      ppdbJadwal,
      ppdbSyarat,
      ppdbSyaratUmum,
      ppdbAlur,
      ppdbFaq,
      pendaftar,
      gallery,
      image,
      tag,
      berita,
      beritaTag,
      agenda,
      agendaTag,
      pengumuman,
      ekstrakurikuler,
      struktur,
      payment,
      change,
      config,
      build,
      logs,
      card,
      ppdbFile,
    };
  }

  async function createTenantFiles(
    label: string,
    schoolId: number,
    buildId: string,
    ppdbFile: string,
  ) {
    const publicRoot = path.join(root, 'uploads', 'sekolah', String(schoolId));
    await fs.promises.mkdir(publicRoot, { recursive: true });
    await fs.promises.writeFile(path.join(publicRoot, `${label}.webp`), label);
    await writeFile(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'school-app-config-assets',
        String(schoolId),
        'logo.png',
      ),
    );
    await writeFile(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'subscription-payment-proofs',
        `${label}.pdf`,
      ),
    );
    await writeFile(
      path.join(
        root,
        'private-uploads',
        'pengaturan-kartu-siswa',
        String(schoolId),
        'card.png',
      ),
    );
    await writeFile(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'app-build-sources',
        buildId,
        'manifest.json',
      ),
    );
    await writeFile(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'app-build-workspaces',
        buildId,
        'workspace.txt',
      ),
    );
    await writeFile(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'school-app-build-logs',
        `build-${label}.log`,
      ),
    );
    await writeFile(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'school-app-build-artifacts',
        `build-${label}.apk`,
      ),
    );
    expect(ppdbFile).toBeTruthy();
  }

  it('deletes all tenant A rows/files and preserves school B, admin, site, and shared assets', async () => {
    const job = await service.request(
      { id: schoolA.id, uuid: schoolA.uuid },
      { id: adminId, fullname: 'Admin Issue 075' },
    );
    expect(job.status).toBe('REQUESTED');

    let result = await service.runOnce();
    expect(result).not.toBeNull();
    if (result.status !== 'COMPLETED') {
      throw new Error(`Deletion stopped at ${result.phase}: ${result.error}`);
    }

    expect(
      await prisma.sekolah.findUnique({ where: { id: schoolA.id } }),
    ).toBeNull();
    expect(
      await prisma.sekolah.findUnique({ where: { id: schoolB.id } }),
    ).not.toBeNull();
    expect(
      await prisma.admin.findUnique({ where: { id: adminId } }),
    ).not.toBeNull();
    expect(
      await prisma.site.findUnique({ where: { id: siteId } }),
    ).not.toBeNull();
    expect(
      await prisma.workDay.findUnique({ where: { id: workDayId } }),
    ).not.toBeNull();
    expect(
      await fs.promises.stat(
        path.join(root, 'uploads', 'sekolah', 'shared-075.webp'),
      ),
    ).toBeTruthy();
    expect(
      await fs.promises.stat(
        path.join(root, 'uploads', 'sekolah', 'icon-shared-075.webp'),
      ),
    ).toBeTruthy();

    const audit = await prisma.logs.findFirst({
      where: {
        action: 'SCHOOL_DELETED',
        target_id: job.id,
        sekolah_id: null,
      },
    });
    expect(audit).not.toBeNull();
    expect(JSON.stringify(audit?.meta)).toContain('Sekolah A 075');

    const directModels = PrismaClientDmmfModels().filter(
      (model) =>
        model !== 'SchoolDeletionJob' &&
        model !== 'Admin' &&
        model !== 'Site' &&
        model !== 'WorkDay',
    );
    const intentionallyUnseeded = new Set([
      'BrokerFeeAccrual',
      'SchoolBroker',
      'SchoolBroadcastRecipient',
    ]);
    for (const model of directModels) {
      if (intentionallyUnseeded.has(model)) continue;
      const modelInfo = (prisma as any)._runtimeDataModel.models[model];
      if (!modelInfo.fields.some((field: any) => field.name === 'sekolah_id')) {
        continue;
      }
      const delegate = (prisma as any)[lowerFirst(model)];
      if (!delegate?.count) continue;
      await expect(
        delegate.count({ where: { sekolah_id: schoolA.id } }),
      ).resolves.toBe(0);
      await expect(
        delegate.count({ where: { sekolah_id: schoolB.id } }),
      ).resolves.toBeGreaterThan(0);
    }

    await expect(
      prisma.imagePhoto.count({ where: { id: fixtureA.image.id } }),
    ).resolves.toBe(0);
    await expect(
      prisma.imagePhoto.count({ where: { id: fixtureB.image.id } }),
    ).resolves.toBe(1);
    await expect(
      prisma.beritaTag.count({ where: { berita_id: fixtureA.berita.id } }),
    ).resolves.toBe(0);
    await expect(
      prisma.agendaTag.count({ where: { agenda_id: fixtureA.agenda.id } }),
    ).resolves.toBe(0);
    await expect(
      prisma.ppdbJadwal.count({ where: { id: fixtureA.ppdbJadwal.id } }),
    ).resolves.toBe(0);
    await expect(
      prisma.ppdbSyarat.count({ where: { id: fixtureA.ppdbSyarat.id } }),
    ).resolves.toBe(0);

    await expectExists(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'subscription-payment-proofs',
        'B.pdf',
      ),
    );
    await expectExists(
      path.join(root, 'uploads', 'sekolah', String(schoolB.id), 'B.webp'),
    );
    await expectExists(
      path.join(process.env.PPDB_PRIVATE_UPLOAD_DIR!, fixtureB.ppdbFile),
    );
    await expectMissing(
      path.join(root, 'uploads', 'sekolah', String(schoolA.id)),
    );
    await expectMissing(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'school-app-config-assets',
        String(schoolA.id),
      ),
    );
    await expectMissing(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'school-app-build-artifacts',
        'build-A.apk',
      ),
    );
    await expectMissing(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'school-app-build-logs',
        'build-A.log',
      ),
    );
    await expectMissing(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'app-build-sources',
        fixtureA.build.id,
      ),
    );
    await expectMissing(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'app-build-workspaces',
        fixtureA.build.id,
      ),
    );
    await expectMissing(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'subscription-payment-proofs',
        'A.pdf',
      ),
    );
    await expectMissing(
      path.join(
        root,
        'private-uploads',
        'pengaturan-kartu-siswa',
        String(schoolA.id),
      ),
    );
    await expectMissing(
      path.join(process.env.PPDB_PRIVATE_UPLOAD_DIR!, fixtureA.ppdbFile),
    );

    expect(fixtureA.build.id).toBeDefined();
    expect(fixtureB.build.id).toBeDefined();
  }, 60_000);

  it('rolls back database deletion on a constraint failure and resumes after restart', async () => {
    const schoolC = await prisma.sekolah.create({
      data: {
        site_id: siteId,
        name: 'Sekolah C 075',
        username: `sekolah-c-075-${runSuffix}`,
        password: 'not-used',
        logo: '/public/sekolah/shared-075.webp',
        icon: '/public/sekolah/shared-075.webp',
      },
    });
    const schoolD = await prisma.sekolah.create({
      data: {
        site_id: siteId,
        name: 'Sekolah D 075',
        username: `sekolah-d-075-${runSuffix}`,
        password: 'not-used',
      },
    });
    const fixtureC = await seedTenant('C', schoolC, siteId, workDayId, adminId);
    const fixtureD = await seedTenant('D', schoolD, siteId, workDayId, adminId);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "Issue075DeleteBlocker" (
        "id" INTEGER PRIMARY KEY,
        "sekolah_id" INTEGER NOT NULL REFERENCES "Sekolah"("id")
      )
    `);
    await prisma.$executeRawUnsafe(
      `INSERT INTO "Issue075DeleteBlocker" ("id", "sekolah_id") VALUES (1, ${schoolC.id})`,
    );

    const job = await service.request(
      { id: schoolC.id, uuid: schoolC.uuid },
      { id: adminId, fullname: 'Admin Issue 075' },
    );
    let result = await service.runOnce();
    expect(result.status).toBe('RETRY');
    expect(result.phase).toBe('DELETING_DATABASE');
    expect(
      await prisma.sekolah.findUnique({ where: { id: schoolC.id } }),
    ).not.toBeNull();
    expect(
      await prisma.tahunAjaran.findUnique({ where: { id: fixtureC.year.id } }),
    ).not.toBeNull();
    expect(
      await prisma.logs.count({
        where: { action: 'SCHOOL_DELETED', target_id: job.id },
      }),
    ).toBe(0);
    await expectExists(
      path.join(root, 'uploads', 'sekolah', String(schoolC.id), 'C.webp'),
    );

    await prisma.$executeRawUnsafe('DROP TABLE "Issue075DeleteBlocker"');
    await prisma.schoolDeletionJob.update({
      where: { id: job.id },
      data: { next_attempt_at: new Date(0) },
    });
    result = await service.runOnce();
    if (result.status !== 'COMPLETED') {
      throw new Error(`Retry stopped at ${result.phase}: ${result.error}`);
    }

    expect(
      await prisma.sekolah.findUnique({ where: { id: schoolC.id } }),
    ).toBeNull();
    expect(
      await prisma.sekolah.findUnique({ where: { id: schoolD.id } }),
    ).not.toBeNull();
    expect(
      await prisma.tahunAjaran.findUnique({ where: { id: fixtureD.year.id } }),
    ).not.toBeNull();
    await expectMissing(
      path.join(root, 'uploads', 'sekolah', String(schoolC.id)),
    );
    await expectExists(
      path.join(root, 'uploads', 'sekolah', String(schoolD.id), 'D.webp'),
    );
  }, 60_000);

  it('blocks a new request before markers or build cancellation when a foreign employee references the target positions', async () => {
    const schoolG = await prisma.sekolah.create({
      data: {
        site_id: siteId,
        name: 'Sekolah G 081',
        username: `sekolah-g-081-${runSuffix}`,
        password: 'not-used',
      },
    });
    const schoolH = await prisma.sekolah.create({
      data: {
        site_id: siteId,
        name: 'Sekolah H 081',
        username: `sekolah-h-081-${runSuffix}`,
        password: 'not-used',
      },
    });
    const fixtureG = await seedTenant(
      'G081',
      schoolG,
      siteId,
      workDayId,
      adminId,
    );
    const fixtureH = await seedTenant(
      'H081',
      schoolH,
      siteId,
      workDayId,
      adminId,
    );
    const foreignEmployee = await prisma.pegawai.create({
      data: {
        sekolah_id: schoolH.id,
        name: 'Pegawai H081',
        jabatan_id: fixtureG.jabatan.id,
        gender: 'laki_laki',
        status_pegawai: 'honorer',
        status_aktif: 'aktif',
        username: `foreign-h081-${runSuffix}`,
        password: 'not-used',
      },
    });

    await expect(
      service.request(
        { id: schoolG.id, uuid: schoolG.uuid },
        { id: adminId, fullname: 'Admin Issue 081' },
      ),
    ).rejects.toMatchObject({
      response: {
        reason_code: 'SCHOOL_DELETION_CROSS_TENANT_REFERENCE',
      },
    });

    expect(
      await prisma.schoolDeletionJob.count({
        where: { school_id: schoolG.id },
      }),
    ).toBe(0);
    await expect(
      prisma.sekolah.findUnique({
        where: { id: schoolG.id },
        select: { deletion_requested_at: true },
      }),
    ).resolves.toEqual({ deletion_requested_at: null });
    await expect(
      prisma.pegawai.findUnique({ where: { id: foreignEmployee.id } }),
    ).resolves.not.toBeNull();
    await expect(
      prisma.tahunAjaran.findUnique({ where: { id: fixtureG.year.id } }),
    ).resolves.not.toBeNull();
    await expect(
      prisma.tahunAjaran.findUnique({ where: { id: fixtureH.year.id } }),
    ).resolves.not.toBeNull();
  }, 60_000);

  it('keeps a legacy deletion job safe, then resumes it after the mapped employee relation is corrected', async () => {
    const schoolI = await prisma.sekolah.create({
      data: {
        site_id: siteId,
        name: 'Sekolah I 081',
        username: `sekolah-i-081-${runSuffix}`,
        password: 'not-used',
      },
    });
    const schoolJ = await prisma.sekolah.create({
      data: {
        site_id: siteId,
        name: 'Sekolah J 081',
        username: `sekolah-j-081-${runSuffix}`,
        password: 'not-used',
      },
    });
    const fixtureI = await seedTenant(
      'I081',
      schoolI,
      siteId,
      workDayId,
      adminId,
    );
    const fixtureJ = await seedTenant(
      'J081',
      schoolJ,
      siteId,
      workDayId,
      adminId,
    );
    const foreignEmployee = await prisma.pegawai.create({
      data: {
        sekolah_id: schoolJ.id,
        name: 'Pegawai J081',
        jabatan_id: fixtureI.jabatan.id,
        gender: 'laki_laki',
        status_pegawai: 'honorer',
        status_aktif: 'aktif',
        username: `foreign-j081-${runSuffix}`,
        password: 'not-used',
      },
    });
    await prisma.sekolah.update({
      where: { id: schoolI.id },
      data: { deletion_requested_at: new Date() },
    });
    const job = await prisma.schoolDeletionJob.create({
      data: {
        school_id: schoolI.id,
        school_uuid: schoolI.uuid,
        school_name_snapshot: schoolI.name,
        actor_admin_id: adminId,
        actor_name_snapshot: 'Admin Issue 081',
        status: 'RETRY',
        phase: 'DELETING_DATABASE',
      },
    });

    let result = await service.runJob(job.id);
    expect(result.status).toBe('RETRY');
    expect(result.errorCode).toBe('SCHOOL_DELETION_CROSS_TENANT_REFERENCE');
    expect(result.error).toBe(
      'Penghapusan tertunda karena ada relasi pegawai–jabatan lintas sekolah. Administrator perlu memperbaiki data terkait terlebih dahulu.',
    );
    await expect(
      prisma.sekolah.findUnique({ where: { id: schoolI.id } }),
    ).resolves.not.toBeNull();
    await expect(
      prisma.pegawai.findUnique({ where: { id: foreignEmployee.id } }),
    ).resolves.not.toBeNull();
    await expect(
      prisma.tahunAjaran.findUnique({ where: { id: fixtureI.year.id } }),
    ).resolves.not.toBeNull();
    await expectExists(
      path.join(root, 'uploads', 'sekolah', String(schoolI.id), 'I081.webp'),
    );
    await expectExists(
      path.join(root, 'uploads', 'sekolah', String(schoolJ.id), 'J081.webp'),
    );

    await prisma.pegawai.update({
      where: { id: foreignEmployee.id },
      data: { jabatan_id: fixtureJ.jabatan.id },
    });
    await prisma.schoolDeletionJob.update({
      where: { id: job.id },
      data: { next_attempt_at: new Date(0) },
    });
    result = await service.runJob(job.id);
    if (result.status !== 'COMPLETED') {
      throw new Error(`Resume stopped at ${result.phase}: ${result.error}`);
    }

    await expect(
      prisma.sekolah.findUnique({ where: { id: schoolI.id } }),
    ).resolves.toBeNull();
    await expect(
      prisma.pegawai.findUnique({ where: { id: foreignEmployee.id } }),
    ).resolves.not.toBeNull();
    await expect(
      prisma.tahunAjaran.findUnique({ where: { id: fixtureJ.year.id } }),
    ).resolves.not.toBeNull();
    await expectMissing(
      path.join(root, 'uploads', 'sekolah', String(schoolI.id)),
    );
    await expectExists(
      path.join(root, 'uploads', 'sekolah', String(schoolJ.id), 'J081.webp'),
    );
  }, 60_000);

  it('does not delete database/workspace while a build is active and retries file cleanup', async () => {
    const schoolE = await prisma.sekolah.create({
      data: {
        site_id: siteId,
        name: 'Sekolah E 075',
        username: `sekolah-e-075-${runSuffix}`,
        password: 'not-used',
      },
    });
    const schoolF = await prisma.sekolah.create({
      data: {
        site_id: siteId,
        name: 'Sekolah F 075',
        username: `sekolah-f-075-${runSuffix}`,
        password: 'not-used',
      },
    });
    const fixtureE = await seedTenant('E', schoolE, siteId, workDayId, adminId);
    const fixtureF = await seedTenant('F', schoolF, siteId, workDayId, adminId);
    const running = await prisma.schoolAppBuild.create({
      data: {
        sekolah_id: schoolE.id,
        requested_by_admin_id: adminId,
        request_key: `running-E-${runSuffix}`,
        request_payload_hash: 'f'.repeat(64),
        status: 'RUNNING',
        snapshot: { schoolUuid: schoolE.uuid },
        source_manifest: 'a'.repeat(64),
        version_name: '1.0.1',
        version_code: 2,
        phase: 'COMPILING',
        owner: 'worker-test',
        heartbeat_at: new Date(),
      },
    });
    await writeFile(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'app-build-workspaces',
        running.id,
        'workspace.txt',
      ),
    );
    const duplicateJob = await service.request(
      { id: schoolE.id, uuid: schoolE.uuid },
      { id: adminId, fullname: 'Admin Issue 075' },
    );
    const sameJob = await service.request(
      { id: schoolE.id, uuid: schoolE.uuid },
      { id: adminId, fullname: 'Admin Issue 075' },
    );
    expect(sameJob.id).toBe(duplicateJob.id);
    expect(
      await prisma.schoolDeletionJob.count({
        where: { school_uuid: schoolE.uuid },
      }),
    ).toBe(1);
    const { AuthService: SchoolAuthService } =
      await import('src/sekolah/auth/auth.service');
    const { AuthService: MobileAuthService } =
      await import('src/mobile/auth/auth.service');
    const fakeJwt = {} as any;
    const fakeConfig = {} as ConfigService;
    const schoolAuth = new SchoolAuthService(prisma, fakeJwt, fakeConfig);
    const mobileAuth = new MobileAuthService(prisma, fakeJwt, fakeConfig);
    await expect(
      schoolAuth.findOneSekolah(schoolE.uuid, schoolE.username),
    ).resolves.toBeNull();
    await expect(
      mobileAuth.findPegawaiByTokenIdentity({
        user_id: fixtureE.pegawai.id,
        user_uuid: fixtureE.pegawai.uuid,
        school_id: schoolE.id,
        school_uuid: schoolE.uuid,
        username: fixtureE.pegawai.username,
        name: fixtureE.pegawai.name ?? '',
        token_type: 'access',
        jti: crypto.randomUUID(),
      }),
    ).resolves.toBeNull();

    let result = await service.runOnce();
    expect(result.status).toBe('RETRY');
    expect(result.phase).toBe('CANCELLING_BUILDS');
    expect(
      await prisma.sekolah.findUnique({ where: { id: schoolE.id } }),
    ).not.toBeNull();
    await expectExists(
      path.join(
        process.env.PRIVATE_STORAGE_ROOT!,
        'app-build-workspaces',
        running.id,
        'workspace.txt',
      ),
    );

    await prisma.schoolAppBuild.update({
      where: { id: running.id },
      data: {
        status: 'INTERRUPTED',
        phase: 'INTERRUPTED',
        finished_at: new Date(),
      },
    });

    const originalRemove = service.removeManifestEntry.bind(service);
    const removeSpy = jest
      .spyOn(service, 'removeManifestEntry')
      .mockRejectedValueOnce(new Error('storage unavailable'));
    await prisma.schoolDeletionJob.update({
      where: { id: duplicateJob.id },
      data: { next_attempt_at: new Date(0) },
    });
    result = await service.runOnce();
    expect(result.status).toBe('RETRY');
    expect(result.phase).toBe('CLEANING_FILES');
    expect(
      await prisma.sekolah.findUnique({ where: { id: schoolE.id } }),
    ).toBeNull();
    await expectExists(
      path.join(root, 'uploads', 'sekolah', String(schoolE.id), 'E.webp'),
    );

    removeSpy.mockImplementation(originalRemove);
    await prisma.schoolDeletionJob.update({
      where: { id: duplicateJob.id },
      data: { next_attempt_at: new Date(0) },
    });
    result = await service.runOnce();
    if (result.status !== 'COMPLETED') {
      throw new Error(
        `Cleanup retry stopped at ${result.phase}: ${result.error}`,
      );
    }
    await expectMissing(
      path.join(root, 'uploads', 'sekolah', String(schoolE.id)),
    );
    expect(
      await prisma.sekolah.findUnique({ where: { id: schoolF.id } }),
    ).not.toBeNull();
    expect(
      await prisma.tahunAjaran.findUnique({ where: { id: fixtureF.year.id } }),
    ).not.toBeNull();
    expect(fixtureE.build.id).toBeDefined();
  }, 60_000);
});

async function writeFile(filename: string) {
  await fs.promises.mkdir(path.dirname(filename), { recursive: true });
  await fs.promises.writeFile(filename, 'fixture');
}

async function expectExists(filename: string) {
  await expect(fs.promises.stat(filename)).resolves.toBeTruthy();
}

async function expectMissing(filename: string) {
  await expect(fs.promises.stat(filename)).rejects.toMatchObject({
    code: 'ENOENT',
  });
}

function restoreEnv(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

function PrismaClientDmmfModels() {
  const { Prisma } = require('@prisma/client');
  return Prisma.dmmf.datamodel.models.map((model: any) => model.name);
}

function lowerFirst(value: string) {
  return value.charAt(0).toLowerCase() + value.slice(1);
}
