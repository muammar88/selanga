import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import * as fs from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import request, { Test } from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { PrismaService } from 'src/prisma/prisma.service';
import { PpdbPublicController } from './ppdb.controller';
import { PpdbRegistrationWindowService } from './ppdb-registration-window.service';
import { PpdbStorageService } from './ppdb-storage.service';
import { PpdbPublicService } from './ppdb.service';

const SCHOOL_UUID = '11111111-1111-4111-8111-111111111111';
const OTHER_SCHOOL_UUID = '22222222-2222-4222-8222-222222222222';
const PERIOD_START = new Date('2026-06-01T00:00:00.000Z');
const PERIOD_END = new Date('2026-06-30T00:00:00.000Z');
const MID_PERIOD = new Date('2026-06-15T05:00:00.000Z');

const PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n',
  'ascii',
);
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==',
  'base64',
);
const JPEG = Buffer.from(
  '/9j/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAn/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKpgA//Z',
  'base64',
);

type PrismaMock = {
  $queryRaw: jest.Mock;
  $executeRaw: jest.Mock;
  $transaction: jest.Mock;
  sekolah: { findUnique: jest.Mock };
  ppdb: { findFirst: jest.Mock };
  ppdbJalur: { findFirst: jest.Mock };
  pendaftarPpdb: { findFirst: jest.Mock; create: jest.Mock };
};

describe('PPDB public registration HTTP', () => {
  let app: INestApplication;
  let tempDirectory: string;
  let prisma: PrismaMock;
  let registrationWindow: PpdbRegistrationWindowService;

  const baseRequest = (overrides: Record<string, string> = {}): Test => {
    const fields = {
      sekolah_id: '1',
      ppdb_id: '10',
      ppdb_jalur_id: '20',
      name: 'Pendaftar Uji',
      nem: 'TEST-NEM',
      data: JSON.stringify({ phone: '0800000000' }),
      ...overrides,
    };

    let builder = request(app.getHttpServer()).post(
      `/sekolah/${SCHOOL_UUID}/public/ppdb/register`,
    );
    for (const [field, value] of Object.entries(fields)) {
      builder = builder.field(field, value);
    }
    return builder;
  };

  const attach = (
    requestBuilder: Test,
    filename: string,
    buffer: Buffer,
    contentType: string,
  ) =>
    requestBuilder.attach('berkas_syarat', buffer, { filename, contentType });

  const storedFiles = async () => {
    try {
      return await fs.readdir(tempDirectory);
    } catch (error: any) {
      if (error?.code === 'ENOENT') return [];
      throw error;
    }
  };

  beforeAll(async () => {
    tempDirectory = await fs.mkdtemp(join(tmpdir(), 'selanga-ppdb-http-'));
    process.env.PPDB_PRIVATE_UPLOAD_DIR = tempDirectory;

    const prismaValue = {
      $executeRaw: jest.fn().mockResolvedValue(1),
      $queryRaw: jest.fn().mockResolvedValue([
        { id: 1, name: 'Sekolah Uji', deletion_requested_at: null },
      ]),
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({ id: 1 }),
      },
      ppdb: {
        findFirst: jest.fn().mockResolvedValue({
          id: 10,
          sekolah_id: 1,
          active: true,
          start_date: PERIOD_START,
          end_date: PERIOD_END,
        }),
      },
      ppdbJalur: {
        findFirst: jest.fn().mockResolvedValue({ id: 20 }),
      },
      pendaftarPpdb: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation(({ data }) => ({
          id: 99,
          ...data,
        })),
      },
    } as unknown as PrismaMock;
    prismaValue.$transaction = jest.fn(async (operation: any) =>
      operation(prismaValue),
    );
    prisma = prismaValue;

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([
          {
            ttl: 60_000,
            limit: 1_000,
          },
        ]),
      ],
      controllers: [PpdbPublicController],
      providers: [
        PpdbPublicService,
        PpdbStorageService,
        PpdbRegistrationWindowService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
    registrationWindow = app.get(PpdbRegistrationWindowService);
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
    for (const filename of await storedFiles()) {
      await fs.unlink(join(tempDirectory, filename));
    }
    prisma.sekolah.findUnique.mockResolvedValue({ id: 1 });
    prisma.ppdb.findFirst.mockResolvedValue({
      id: 10,
      sekolah_id: 1,
      active: true,
      start_date: PERIOD_START,
      end_date: PERIOD_END,
    });
    prisma.ppdbJalur.findFirst.mockResolvedValue({ id: 20 });
    prisma.pendaftarPpdb.findFirst.mockResolvedValue(null);
    prisma.pendaftarPpdb.create.mockImplementation(({ data }) => ({
      id: 99,
      ...data,
    }));
    jest.spyOn(registrationWindow as any, 'now').mockReturnValue(MID_PERIOD);
  });

  afterAll(async () => {
    await app.close();
    if (
      tempDirectory.startsWith(tmpdir()) &&
      tempDirectory.includes('selanga-ppdb-http-')
    ) {
      await fs.rm(tempDirectory, { recursive: true, force: true });
    }
  });

  it('accepts PDF, JPEG, and PNG and stores canonical UUID filenames', async () => {
    const response = await attach(
      attach(
        attach(baseRequest(), 'surat.PDF', PDF, 'application/pdf'),
        'foto.JPEG',
        JPEG,
        'image/jpeg',
      ),
      'logo.png',
      PNG,
      'image/png',
    );

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual({
      id: 99,
      name: 'Pendaftar Uji',
      nem: 'TEST-NEM',
      status_lulus: 'pending',
    });
    expect(response.body.data.files).toBeUndefined();
    expect(response.body.data.data).toBeUndefined();
    const references = prisma.pendaftarPpdb.create.mock.calls[0][0].data.files
      .berkas_syarat as string[];
    expect(references).toHaveLength(3);
    expect(
      references.every((name) => /^[0-9a-f-]{36}\.(pdf|jpg|png)$/.test(name)),
    ).toBe(true);
    expect(references.filter((name) => name.endsWith('.jpg'))).toHaveLength(1);

    const files = await storedFiles();
    expect(files.sort()).toEqual([...references].sort());
    const storedPdf = await fs.readFile(
      join(tempDirectory, references.find((name) => name.endsWith('.pdf'))!),
    );
    expect(storedPdf).toEqual(PDF);
  });

  it('keeps file upload optional', async () => {
    const response = await baseRequest();

    expect(response.status).toBe(201);
    expect(prisma.pendaftarPpdb.create).toHaveBeenCalledTimes(1);
    expect(
      prisma.pendaftarPpdb.create.mock.calls[0][0].data.files,
    ).toBeUndefined();
    expect(await storedFiles()).toEqual([]);
  });

  it('rechecks duplicate NEM after obtaining the school write lock', async () => {
    prisma.pendaftarPpdb.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 88 });

    const response = await baseRequest({ nem: 'RACE-NEM' });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('sudah pernah mendaftar');
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(prisma.pendaftarPpdb.findFirst).toHaveBeenCalledTimes(2);
  });

  it.each([
    [
      'one millisecond before opening',
      new Date('2026-05-31T16:59:59.999Z'),
      400,
      'Pendaftaran PPDB belum dibuka.',
    ],
    [
      'exactly at opening',
      new Date('2026-05-31T17:00:00.000Z'),
      201,
      'Pendaftaran berhasil',
    ],
    [
      'in the middle of the period',
      new Date('2026-06-15T05:00:00.000Z'),
      201,
      'Pendaftaran berhasil',
    ],
    [
      'at the final millisecond of closing day',
      new Date('2026-06-30T16:59:59.999Z'),
      201,
      'Pendaftaran berhasil',
    ],
    [
      'exactly at the next day midnight',
      new Date('2026-06-30T17:00:00.000Z'),
      400,
      'Pendaftaran PPDB sudah ditutup.',
    ],
  ])('enforces WIB boundaries: %s', async (_label, now, status, message) => {
    jest.spyOn(registrationWindow as any, 'now').mockReturnValue(now);

    const response = await baseRequest();

    expect(response.status).toBe(status);
    expect(response.body.message).toBe(message);
    expect(prisma.pendaftarPpdb.create).toHaveBeenCalledTimes(
      status === 201 ? 1 : 0,
    );
  });

  it.each([
    ['one millisecond before opening', '2026-05-31T16:59:59.999Z', 400],
    ['next day midnight', '2026-06-30T17:00:00.000Z', 400],
  ])(
    'does not persist an upload when closed at %s',
    async (_label, now, status) => {
      jest
        .spyOn(registrationWindow as any, 'now')
        .mockReturnValue(new Date(now));

      const response = await attach(
        baseRequest(),
        'valid.pdf',
        PDF,
        'application/pdf',
      );

      expect(response.status).toBe(status);
      expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
      expect(await storedFiles()).toEqual([]);
    },
  );

  it('accepts a one-day period only on that WIB calendar date', async () => {
    prisma.ppdb.findFirst.mockResolvedValue({
      id: 10,
      sekolah_id: 1,
      active: true,
      start_date: new Date('2026-06-15T00:00:00.000Z'),
      end_date: new Date('2026-06-15T00:00:00.000Z'),
    });

    jest
      .spyOn(registrationWindow as any, 'now')
      .mockReturnValue(new Date('2026-06-15T16:59:59.999Z'));
    const beforeMidnight = await baseRequest();
    expect(beforeMidnight.status).toBe(201);

    jest
      .spyOn(registrationWindow as any, 'now')
      .mockReturnValue(new Date('2026-06-15T17:00:00.000Z'));
    const nextDay = await baseRequest();
    expect(nextDay.status).toBe(400);
    expect(nextDay.body.message).toBe('Pendaftaran PPDB sudah ditutup.');
    expect(prisma.pendaftarPpdb.create).toHaveBeenCalledTimes(1);
  });

  it('rejects an inactive PPDB even when its dates allow registration', async () => {
    prisma.ppdb.findFirst.mockResolvedValue({
      id: 10,
      sekolah_id: 1,
      active: false,
      start_date: PERIOD_START,
      end_date: PERIOD_END,
    });

    const response = await attach(
      baseRequest(),
      'valid.pdf',
      PDF,
      'application/pdf',
    );

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Periode PPDB tidak aktif.');
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('rejects a corrupt schedule safely', async () => {
    prisma.ppdb.findFirst.mockResolvedValue({
      id: 10,
      sekolah_id: 1,
      active: true,
      start_date: new Date('2026-07-01T00:00:00.000Z'),
      end_date: new Date('2026-06-01T00:00:00.000Z'),
    });

    const response = await attach(
      baseRequest(),
      'valid.pdf',
      PDF,
      'application/pdf',
    );

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Jadwal pendaftaran PPDB tidak valid.');
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('reads the latest committed schedule on every submission', async () => {
    const first = await baseRequest();
    expect(first.status).toBe(201);

    prisma.ppdb.findFirst.mockResolvedValue({
      id: 10,
      sekolah_id: 1,
      active: true,
      start_date: new Date('2026-07-01T00:00:00.000Z'),
      end_date: new Date('2026-07-31T00:00:00.000Z'),
    });
    const second = await baseRequest({ nem: 'LATEST-SCHEDULE' });

    expect(second.status).toBe(400);
    expect(second.body.message).toBe('Pendaftaran PPDB belum dibuka.');
    expect(prisma.ppdb.findFirst).toHaveBeenCalledTimes(2);
    expect(prisma.pendaftarPpdb.create).toHaveBeenCalledTimes(1);
  });

  it('records every file in the same field as an array', async () => {
    const response = await attach(
      attach(baseRequest(), 'one.pdf', PDF, 'application/pdf'),
      'two.pdf',
      PDF,
      'application/pdf',
    );

    expect(response.status).toBe(201);
    expect(
      prisma.pendaftarPpdb.create.mock.calls[0][0].data.files.berkas_syarat,
    ).toHaveLength(2);
  });

  it.each([
    [
      'html disguised as pdf',
      'evil.pdf',
      Buffer.from('<html>no</html>'),
      'application/pdf',
    ],
    ['png declared as jpeg', 'image.jpg', PNG, 'image/jpeg'],
    ['svg', 'image.svg', Buffer.from('<svg/>'), 'image/svg+xml'],
    ['missing extension', 'document', PDF, 'application/pdf'],
    ['empty pdf', 'empty.pdf', Buffer.alloc(0), 'application/pdf'],
    ['truncated signature', 'truncated.png', PNG.subarray(0, 5), 'image/png'],
  ])(
    'rejects %s without artifacts',
    async (_label, filename, buffer, mimetype) => {
      const response = await attach(baseRequest(), filename, buffer, mimetype);

      expect([400, 413]).toContain(response.status);
      expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
      expect(await storedFiles()).toEqual([]);
    },
  );

  it('accepts exactly 2 MiB and rejects one byte more with 413', async () => {
    const exact = Buffer.alloc(2 * 1024 * 1024);
    PDF.copy(exact);
    const exactResponse = await attach(
      baseRequest(),
      'exact.pdf',
      exact,
      'application/pdf',
    );
    expect(exactResponse.status).toBe(201);

    for (const filename of await storedFiles()) {
      await fs.unlink(join(tempDirectory, filename));
    }
    prisma.pendaftarPpdb.create.mockClear();

    const tooLarge = Buffer.alloc(2 * 1024 * 1024 + 1);
    PDF.copy(tooLarge);
    const tooLargeResponse = await attach(
      baseRequest(),
      'too-large.pdf',
      tooLarge,
      'application/pdf',
    );

    expect(tooLargeResponse.status).toBe(413);
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('accepts 10 files and rejects 11 files', async () => {
    let tenFiles = baseRequest();
    for (let index = 0; index < 10; index++) {
      tenFiles = attach(tenFiles, `${index}.pdf`, PDF, 'application/pdf');
    }
    const accepted = await tenFiles;
    expect(accepted.status).toBe(201);

    for (const filename of await storedFiles()) {
      await fs.unlink(join(tempDirectory, filename));
    }
    prisma.pendaftarPpdb.create.mockClear();

    let elevenFiles = baseRequest();
    for (let index = 0; index < 11; index++) {
      elevenFiles = attach(elevenFiles, `${index}.pdf`, PDF, 'application/pdf');
    }
    const rejected = await elevenFiles;
    expect(rejected.status).toBe(400);
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('rejects an unexpected file field', async () => {
    const response = await baseRequest().attach('dokumen_lain', PDF, {
      filename: 'other.pdf',
      contentType: 'application/pdf',
    });

    expect(response.status).toBe(400);
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('rejects excess text fields before writing files', async () => {
    const response = await attach(
      baseRequest()
        .field('extra_1', '1')
        .field('extra_2', '2')
        .field('extra_3', '3'),
      'valid.pdf',
      PDF,
      'application/pdf',
    );

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('melebihi batas');
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('rejects the whole request when one later file is invalid', async () => {
    const response = await attach(
      attach(baseRequest(), 'valid.pdf', PDF, 'application/pdf'),
      'invalid.pdf',
      Buffer.from('<script>alert(1)</script>'),
      'application/pdf',
    );

    expect(response.status).toBe(400);
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('rejects malformed JSON before writing files', async () => {
    const response = await attach(
      baseRequest({ data: '{broken' }),
      'valid.pdf',
      PDF,
      'application/pdf',
    );

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('JSON');
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('rejects an invalid DTO before writing files', async () => {
    const response = await attach(
      baseRequest({ sekolah_id: 'not-a-number' }),
      'valid.pdf',
      PDF,
      'application/pdf',
    );

    expect(response.status).toBe(400);
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('binds the body school and PPDB period to the route school', async () => {
    const wrongBodySchool = await attach(
      baseRequest({ sekolah_id: '2' }),
      'valid.pdf',
      PDF,
      'application/pdf',
    );
    expect(wrongBodySchool.status).toBe(400);

    prisma.ppdb.findFirst.mockResolvedValue(null);
    const wrongTenantPeriod = await attach(
      baseRequest({ sekolah_id: '1' }),
      'valid.pdf',
      PDF,
      'application/pdf',
    );
    expect(wrongTenantPeriod.status).toBe(400);

    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('rejects a period when the route UUID does not match the body school', async () => {
    const response = await baseRequest({ sekolah_id: '2' });

    expect(response.status).toBe(400);
    prisma.ppdb.findFirst.mockClear();
    expect(prisma.ppdb.findFirst).not.toHaveBeenCalled();
  });

  it('rejects a jalur from another period', async () => {
    prisma.ppdbJalur.findFirst.mockResolvedValue(null);
    const response = await attach(
      baseRequest(),
      'valid.pdf',
      PDF,
      'application/pdf',
    );

    expect(response.status).toBe(400);
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([]);
  });

  it('rejects duplicate NEM without writing files', async () => {
    prisma.pendaftarPpdb.findFirst.mockResolvedValue({ id: 8 });
    const response = await attach(
      baseRequest(),
      'valid.pdf',
      PDF,
      'application/pdf',
    );

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('sudah pernah mendaftar');
    expect(await storedFiles()).toEqual([]);
  });

  it('cleans files when database create fails', async () => {
    prisma.pendaftarPpdb.create.mockRejectedValue(new Error('database down'));
    const response = await attach(
      attach(baseRequest(), 'one.pdf', PDF, 'application/pdf'),
      'two.jpg',
      JPEG,
      'image/jpeg',
    );

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      'Pendaftaran gagal disimpan. Silakan coba lagi.',
    );
    expect(await storedFiles()).toEqual([]);
  });

  it('does not expose database or filesystem details for validation query failures', async () => {
    prisma.sekolah.findUnique.mockRejectedValue(
      new Error('connect failed at C:\\private\\tenant.db'),
    );
    const response = await baseRequest();

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      'Pendaftaran gagal diproses. Silakan coba lagi.',
    );
    expect(JSON.stringify(response.body)).not.toContain('private');
    expect(await storedFiles()).toEqual([]);
  });

  it('cleans earlier writes when a later exclusive write fails', async () => {
    const storage = app.get(PpdbStorageService);
    expect(storage.getRootDirectory()).toBe(tempDirectory);
    const filenameSpy = jest
      .spyOn(PpdbStorageService.prototype as any, 'createFilename')
      .mockReturnValueOnce('00000000-0000-4000-8000-000000000001')
      .mockReturnValueOnce('00000000-0000-4000-8000-000000000002');
    await fs.writeFile(
      join(tempDirectory, '00000000-0000-4000-8000-000000000002'),
      PDF,
    );
    await expect(
      fs.access(join(tempDirectory, '00000000-0000-4000-8000-000000000002')),
    ).resolves.toBeUndefined();

    const response = await attach(
      attach(baseRequest(), 'one.pdf', PDF, 'application/pdf'),
      'two.pdf',
      PDF,
      'application/pdf',
    );

    expect(filenameSpy.mock.calls).toHaveLength(2);
    expect(prisma.pendaftarPpdb.create.mock.calls).toEqual([]);
    expect(response.status).toBe(500);
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
    expect(await storedFiles()).toEqual([
      '00000000-0000-4000-8000-000000000002',
    ]);
  });

  it('does not let a failed concurrent request delete a successful request file', async () => {
    prisma.pendaftarPpdb.create.mockImplementation(({ data }) => {
      if (data.nem === 'FAIL') throw new Error('database down');
      return { id: 100, ...data };
    });

    const [success, failure] = await Promise.all([
      attach(baseRequest(), 'success.pdf', PDF, 'application/pdf'),
      attach(
        baseRequest({ nem: 'FAIL' }),
        'failure.pdf',
        PDF,
        'application/pdf',
      ),
    ]);

    expect(success.status).toBe(201);
    expect(failure.status).toBe(500);
    const remaining = await storedFiles();
    expect(remaining).toHaveLength(1);
    expect(remaining[0]).toMatch(/\.pdf$/);
  });

  it('uses the UUID route tenant rather than accepting another school id', async () => {
    prisma.sekolah.findUnique.mockResolvedValueOnce(null);
    const response = await request(app.getHttpServer())
      .post(`/sekolah/${OTHER_SCHOOL_UUID}/public/ppdb/register`)
      .field('sekolah_id', '2')
      .field('ppdb_id', '10')
      .field('name', 'Pendaftar Uji')
      .field('nem', 'OTHER-NEM')
      .field('data', '{}');

    expect(response.status).toBe(404);
    expect(prisma.sekolah.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { uuid: OTHER_SCHOOL_UUID } }),
    );
  });

  it('keeps the public status check endpoint working', async () => {
    jest
      .spyOn(registrationWindow as any, 'now')
      .mockReturnValue(new Date('2026-07-01T05:00:00.000Z'));
    prisma.pendaftarPpdb.findFirst.mockResolvedValue({
      name: 'Pendaftar Uji',
      status_lulus: 'pending',
      ppdbJalur: { name: 'Reguler' },
    });

    const response = await request(app.getHttpServer())
      .post(`/sekolah/${SCHOOL_UUID}/public/ppdb/check-status`)
      .send({
        sekolah_id: 1,
        ppdb_id: 10,
        nem: 'TEST-NEM',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.jalur).toBe('Reguler');
  });

  it('rejects a status check whose body targets another school', async () => {
    prisma.sekolah.findUnique.mockResolvedValue({
      id: 2,
      deletion_requested_at: null,
    });

    const response = await request(app.getHttpServer())
      .post(`/sekolah/${OTHER_SCHOOL_UUID}/public/ppdb/check-status`)
      .send({
        sekolah_id: 1,
        ppdb_id: 10,
        nem: 'CROSS-TENANT-NEM',
      });

    expect(response.status).toBe(400);
    expect(prisma.pendaftarPpdb.findFirst).not.toHaveBeenCalled();
  });
});
