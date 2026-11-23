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
      id: 999,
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
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
  };
  const prisma = {
    tahunAjaran: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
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
    prisma.$queryRaw.mockImplementation((query: { sql: string }) => {
      if (query.sql.includes('FROM "Sekolah"')) {
        return Promise.resolve([{ id: 17 }]);
      }
      if (query.sql.includes('FROM "TahunAjaran"')) {
        return Promise.resolve([
          {
            id: 1,
            start_date: storedRecord.start_date,
            end_date: storedRecord.end_date,
            active: true,
          },
        ]);
      }
      return Promise.resolve([]);
    });
    prisma.$transaction.mockImplementation((callback: any) => callback(prisma));
    prisma.presensiSiswa.count.mockResolvedValue(0);
    prisma.presensiSiswa.findMany.mockResolvedValue([]);
    prisma.tahunAjaran.updateMany.mockResolvedValue({ count: 1 });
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
      sekolah_id: 99,
    }).expect(201);

    expect(response.body).toEqual({
      message: 'Success',
      error: null,
      data: expect.objectContaining({
        id: 1,
        name: '2026/2027',
        start_date: '2026-07-01',
        end_date: '2027-06-30',
        active: true,
      }),
    });
    expect(prisma.tahunAjaran.create).toHaveBeenCalledWith({
      data: {
        sekolah_id: 17,
        name: '2026/2027',
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
        active: true,
      },
    });
  });

  it('accepts a strict false on create without changing the previous active year', async () => {
    await createRequest({
      name: 'Arsip',
      start_date: '2025-07-01',
      end_date: '2026-06-30',
      active: false,
    }).expect(201);

    expect(prisma.tahunAjaran.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ active: false }),
    });
    expect(prisma.tahunAjaran.updateMany).not.toHaveBeenCalled();
  });

  it('activates a year through a partial status update', async () => {
    const response = await updateRequest(1, { active: true }).expect(200);

    expect(response.body.data).toMatchObject({ id: 1, active: true });
    expect(prisma.tahunAjaran.updateMany).toHaveBeenCalledWith({
      where: {
        sekolah_id: 17,
        active: true,
        id: { not: 1 },
      },
      data: { active: false },
    });
    expect(prisma.tahunAjaran.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { active: true },
    });
  });

  it('deactivates only the selected year when active is false', async () => {
    await updateRequest(1, { active: false }).expect(200);

    expect(prisma.tahunAjaran.updateMany).not.toHaveBeenCalled();
    expect(prisma.tahunAjaran.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { active: false },
    });
  });

  it.each([null, 'false', 'true', 0, 1, ''])(
    'rejects non-boolean active value %p',
    async (active) => {
      await createRequest({
        name: 'Invalid active',
        start_date: '2026-07-01',
        end_date: '2027-06-30',
        active,
      }).expect(400);
      await updateRequest(1, { active }).expect(400);

      expect(prisma.tahunAjaran.create).not.toHaveBeenCalled();
      expect(prisma.tahunAjaran.update).not.toHaveBeenCalled();
    },
  );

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

  it('rejects missing sessions and a mismatched school UUID before writing', async () => {
    await request(app.getHttpServer())
      .post('/sekolah/school-a/tahun-ajaran')
      .send({
        name: 'No session',
        start_date: '2026-07-01',
        end_date: '2027-06-30',
      })
      .expect(401);

    await request(app.getHttpServer())
      .put('/sekolah/school-b/tahun-ajaran/1')
      .set('Authorization', `Bearer ${token}`)
      .send({ active: false })
      .expect(403);

    expect(prisma.tahunAjaran.create).not.toHaveBeenCalled();
    expect(prisma.tahunAjaran.update).not.toHaveBeenCalled();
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
        active: true,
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
