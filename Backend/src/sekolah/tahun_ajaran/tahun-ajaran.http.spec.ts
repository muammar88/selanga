import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { TransformInterceptor } from 'src/common/interceptors/transform.interceptor';
import { PrismaService } from 'src/prisma/prisma.service';
import { FindTahunAjaranPipe } from './pipes/tahun-ajaran-find.pipe';
import { TahunAjaranController } from './tahun-ajaran.controller';
import { TahunAjaranService } from './tahun-ajaran.service';

const JWT_SECRET = 'dummy-secret-for-tahun-ajaran-http-test';
const DATE_RANGE_MESSAGE =
  'Tanggal selesai tahun ajaran tidak boleh lebih awal dari tanggal mulai.';

class TestJwtSekolahStrategy extends PassportStrategy(Strategy, 'jwt-sekolah') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: JWT_SECRET,
      ignoreExpiration: false,
    });
  }

  validate(payload: Record<string, unknown>) {
    return payload;
  }
}

describe('TahunAjaranController HTTP validation', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const token = jwtService.sign(
    {
      id: 17,
      sekolah_id: 17,
      uuid: 'school-a',
      role: 'admin',
      username: 'admin-a',
      name: 'Admin A',
    },
    { secret: JWT_SECRET, expiresIn: '5m' },
  );
  const storedRecord = {
    id: 1,
    sekolah_id: 17,
    name: '2026/2027',
    start_date: new Date('2026-07-01T00:00:00.000Z'),
    end_date: new Date('2027-06-30T00:00:00.000Z'),
    created_at: new Date(),
    updated_at: new Date(),
  };
  const prisma = {
    tahunAjaran: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    siswa: {
      count: jest.fn(),
    },
    ppdb: {
      count: jest.fn(),
    },
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
    presensiSiswa: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [TahunAjaranController],
      providers: [
        TestJwtSekolahStrategy,
        TahunAjaranService,
        FindTahunAjaranPipe,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    app.useGlobalInterceptors(new TransformInterceptor());
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.tahunAjaran.findFirst.mockResolvedValue(storedRecord);
    prisma.tahunAjaran.create.mockImplementation(({ data }) => ({
      id: 1,
      ...data,
      created_at: new Date(),
      updated_at: new Date(),
    }));
    prisma.tahunAjaran.update.mockImplementation(({ data }) => ({
      ...storedRecord,
      ...data,
    }));
    prisma.$queryRaw.mockReset();
    prisma.$queryRaw
      .mockResolvedValueOnce([{ id: 1 }])
      .mockResolvedValueOnce([]);
    prisma.$transaction.mockImplementation((callback: any) =>
      callback(prisma),
    );
    prisma.presensiSiswa.count.mockResolvedValue(0);
    prisma.presensiSiswa.findMany.mockResolvedValue([]);
  });

  afterAll(async () => {
    await app.close();
  });

  const createRequest = (body: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/sekolah/school-a/tahun-ajaran')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  const updateRequest = (id: number, body: Record<string, unknown>) =>
    request(app.getHttpServer())
      .put(`/sekolah/school-a/tahun-ajaran/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  it('creates a valid range with the authenticated school', async () => {
    const response = await createRequest({
      name: '2026/2027',
      start_date: '2026-07-01',
      end_date: '2027-06-30',
    }).expect(201);

    expect(response.body).toEqual({
      message: 'Success',
      error: null,
      data: expect.objectContaining({
        id: 1,
        name: '2026/2027',
        start_date: '2026-07-01',
        end_date: '2027-06-30',
      }),
    });
    expect(prisma.tahunAjaran.create).toHaveBeenCalledWith({
      data: {
        sekolah_id: 17,
        name: '2026/2027',
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    });
  });

  it('returns HTTP 400 and the business message for a reversed create', async () => {
    const response = await createRequest({
      name: 'Uji 016',
      start_date: '2026-07-01',
      end_date: '2026-06-30',
    }).expect(400);

    expect(response.body).toEqual({
      message: DATE_RANGE_MESSAGE,
      error: 'Bad Request',
    });
    expect(prisma.tahunAjaran.create).not.toHaveBeenCalled();
  });

  it('accepts equal start and end dates', async () => {
    await createRequest({
      name: 'Satu Hari',
      start_date: '2026-07-01',
      end_date: '2026-07-01',
    }).expect(201);
  });

  it.each([
    ['empty start date', { start_date: '' }],
    ['null end date', { end_date: null }],
    ['impossible calendar date', { start_date: '2026-02-30' }],
    ['malformed date', { end_date: 'not-a-date' }],
  ])('rejects %s before create', async (_label, override) => {
    const response = await createRequest({
      name: 'Uji 016',
      start_date: '2026-07-01',
      end_date: '2027-06-30',
      ...override,
    }).expect(400);

    expect(response.body.message).toEqual(expect.anything());
    expect(prisma.tahunAjaran.create).not.toHaveBeenCalled();
  });

  it('rejects a reversed update with a name before writing anything', async () => {
    const response = await updateRequest(1, {
      name: 'Nama Tidak Boleh Tersimpan',
      start_date: '2027-07-01',
      end_date: '2027-06-30',
    }).expect(400);

    expect(response.body.message).toBe(DATE_RANGE_MESSAGE);
    expect(prisma.tahunAjaran.findFirst).toHaveBeenCalledWith({
      where: { id: 1, sekolah_id: 17 },
    });
    expect(prisma.tahunAjaran.update).not.toHaveBeenCalled();
  });

  it('validates a start-date-only update against the stored end date', async () => {
    await updateRequest(1, { start_date: '2027-07-01' }).expect(400);

    expect(prisma.tahunAjaran.update).not.toHaveBeenCalled();
  });

  it('validates an end-date-only update against the stored start date', async () => {
    await updateRequest(1, { end_date: '2026-06-30' }).expect(400);

    expect(prisma.tahunAjaran.update).not.toHaveBeenCalled();
  });

  it('keeps omitted dates omitted for a valid name-only update', async () => {
    await updateRequest(1, { name: 'Nama Baru' }).expect(200);

    expect(prisma.tahunAjaran.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { name: 'Nama Baru' },
    });
  });

  it('rejects explicit null dates on update', async () => {
    await updateRequest(1, { start_date: null }).expect(400);

    expect(prisma.tahunAjaran.update).not.toHaveBeenCalled();
  });

  it('normalizes ISO timestamps with offsets to the UTC day', async () => {
    await updateRequest(1, {
      start_date: '2026-07-01T23:30:00+07:00',
      end_date: '2026-07-02T06:30:00+09:00',
    }).expect(200);

    expect(prisma.tahunAjaran.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2026-07-01T00:00:00.000Z'),
      },
    });
  });

  it('accepts a lowercase UTC marker that the DTO already supports', async () => {
    await createRequest({
      name: 'Lowercase UTC',
      start_date: '2026-07-01T12:00:00z',
      end_date: '2027-06-30T12:00:00z',
    }).expect(201);

    expect(prisma.tahunAjaran.create).toHaveBeenCalledWith({
      data: {
        sekolah_id: 17,
        name: 'Lowercase UTC',
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    });
  });

  it('keeps an accepted timezone-less ISO timestamp deterministic and UTC-based', async () => {
    await updateRequest(1, {
      start_date: '2026-07-01T23:30',
      end_date: '2027-06-30T23:30',
    }).expect(200);

    expect(prisma.tahunAjaran.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    });
  });

  it('preserves 404 for a missing or foreign-school record', async () => {
    prisma.tahunAjaran.findFirst.mockResolvedValue(null);

    const response = await updateRequest(99, { name: 'Tidak Ada' }).expect(404);

    expect(response.body.message).toBe('Tahun ajaran tidak ditemukan');
    expect(prisma.tahunAjaran.update).not.toHaveBeenCalled();
  });
});
