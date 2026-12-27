import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  SekolahAdminGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { WaktuKerjaController } from './waktu-kerja.controller';
import { WaktuKerjaService } from './waktu-kerja.service';

const JWT_SECRET = 'dummy-jwt-secret-for-worktime-test';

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

describe('Waktu kerja HTTP validation', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const service = {
    create: jest.fn(),
    update: jest.fn(),
    findOne: jest.fn(),
  };
  const prisma = {
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
    workTime: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    workDay: {
      findUnique: jest.fn(),
    },
  };
  const token = jwtService.sign(
    {
      id: 1,
      sekolah_id: 10,
      uuid: 'school-a',
      role: 'admin',
      username: 'admin-a',
      name: 'Admin A',
    },
    { secret: JWT_SECRET, expiresIn: '5m' },
  );
  const employeeToken = jwtService.sign(
    {
      id: 7,
      sekolah_id: 10,
      uuid: 'school-a',
      role: 'pegawai',
      username: 'pegawai-a',
      name: 'Pegawai A',
    },
    { secret: JWT_SECRET, expiresIn: '5m' },
  );
  const validPayload = {
    work_day_id: 1,
    start_check_in: '07:00',
    end_check_in: '09:00',
    start_check_out: '15:00',
    end_check_out: '18:00',
    scheduled_start_time: '08:00',
    late_tolerance_minutes: 15,
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [WaktuKerjaController],
      providers: [
        TestJwtSekolahStrategy,
        SekolahTenantGuard,
        SekolahAdminGuard,
        { provide: WaktuKerjaService, useValue: service },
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
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service.create.mockResolvedValue({ id: 1 });
    service.update.mockResolvedValue({ id: 1 });
    service.findOne.mockResolvedValue({ id: 1 });
  });

  afterAll(async () => {
    await app.close();
  });

  const createRequest = (payload: Record<string, unknown>, uuid = 'school-a') =>
    request(app.getHttpServer())
      .post(`/sekolah/${uuid}/waktu-kerja`)
      .set('Authorization', `Bearer ${token}`)
      .send(payload);

  it('accepts a complete schedule at the tenant URL', async () => {
    await createRequest(validPayload).expect(201);
    expect(service.create).toHaveBeenCalledWith(10, validPayload);
  });

  it.each([
    ['invalid mandatory start', { scheduled_start_time: '25:99' }],
    ['negative tolerance', { late_tolerance_minutes: -1 }],
    ['fractional tolerance', { late_tolerance_minutes: 1.5 }],
    ['invalid check-in window', { end_check_in: '24:00' }],
  ])('rejects %s before the service', async (_label, override) => {
    const response = await createRequest({ ...validPayload, ...override });
    expect(response.status).toBe(400);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('rejects a session using another school URL', async () => {
    const response = await createRequest(validPayload, 'school-b');
    expect(response.status).toBe(403);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('rejects an employee token on the admin work-time endpoint', async () => {
    const response = await request(app.getHttpServer())
      .post('/sekolah/school-a/waktu-kerja')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send(validPayload);

    expect(response.status).toBe(403);
    expect(service.create).not.toHaveBeenCalled();
  });

  it.each([
    ['late_tolerance_minutes', null],
    ['scheduled_start_time', null],
  ])('rejects null %s on update', async (field, value) => {
    const response = await request(app.getHttpServer())
      .put('/sekolah/school-a/waktu-kerja/1')
      .set('Authorization', `Bearer ${token}`)
      .send({ [field]: value });

    expect(response.status).toBe(400);
    expect(service.update).not.toHaveBeenCalled();
  });

  it('rejects an overlapping schedule through the real service at the API boundary', async () => {
    const realService = new WaktuKerjaService(
      prisma as unknown as PrismaService,
    );
    service.create.mockImplementation((sekolahId, dto) =>
      realService.create(sekolahId, dto),
    );
    prisma.workDay.findUnique.mockResolvedValue({ id: 1 });
    prisma.workTime.findFirst.mockResolvedValue(null);

    const response = await createRequest({
      ...validPayload,
      start_check_in: '08:00',
      end_check_in: '13:30',
      start_check_out: '10:30',
      end_check_out: '23:30',
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      reason_code: 'work_time_overlap',
      field: 'start_check_out',
    });
    expect(response.body.message).toContain('bertumpang tindih');
    expect(prisma.workTime.create).not.toHaveBeenCalled();
  });

  it('validates a partial API update against the stored schedule', async () => {
    const realService = new WaktuKerjaService(
      prisma as unknown as PrismaService,
    );
    const stored = {
      id: 1,
      sekolah_id: 10,
      work_day_id: 1,
      start_check_in: '08:00',
      end_check_in: '13:30',
      start_check_out: '13:31',
      end_check_out: '23:30',
      scheduled_start_time: '08:00',
      late_tolerance_minutes: 15,
      created_at: new Date('2026-01-01T00:00:00.000Z'),
      updated_at: new Date('2026-01-02T00:00:00.000Z'),
      workDay: { id: 1, name: 'Senin' },
    };
    prisma.workTime.findFirst.mockResolvedValue({ ...stored });
    prisma.$queryRaw.mockResolvedValue([{ ...stored }]);
    prisma.$transaction.mockImplementation(
      (callback: (tx: typeof prisma) => unknown) => callback(prisma),
    );
    service.findOne.mockImplementation((id, sekolahId) =>
      realService.findOne(id, sekolahId),
    );
    service.update.mockImplementation((waktuKerja, dto) =>
      realService.update(waktuKerja, dto),
    );

    const response = await request(app.getHttpServer())
      .put('/sekolah/school-a/waktu-kerja/1')
      .set('Authorization', `Bearer ${token}`)
      .send({ start_check_out: '12:00' });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      reason_code: 'work_time_overlap',
      field: 'start_check_out',
    });
    expect(prisma.workTime.update).not.toHaveBeenCalled();
  });

  it('keeps the real findOne entity tenant scope and repairs a legacy overlap over HTTP', async () => {
    const realService = new WaktuKerjaService(
      prisma as unknown as PrismaService,
    );
    const legacy = {
      id: 1,
      sekolah_id: 10,
      work_day_id: 1,
      start_check_in: '08:00',
      end_check_in: '13:30',
      start_check_out: '10:30',
      end_check_out: '23:30',
      scheduled_start_time: '08:00',
      late_tolerance_minutes: 15,
      created_at: new Date('2026-01-01T00:00:00.000Z'),
      updated_at: new Date('2026-01-02T00:00:00.000Z'),
      workDay: { id: 1, name: 'Minggu' },
    };
    const repaired = {
      ...legacy,
      start_check_out: '14:00',
    };
    prisma.workTime.findFirst.mockResolvedValue({ ...legacy });
    prisma.$queryRaw.mockResolvedValue([{ ...legacy }]);
    prisma.$transaction.mockImplementation(
      (callback: (tx: typeof prisma) => unknown) => callback(prisma),
    );
    prisma.workTime.update.mockResolvedValue(repaired);
    service.findOne.mockImplementation((id, sekolahId) =>
      realService.findOne(id, sekolahId),
    );
    service.update.mockImplementation((waktuKerja, dto) =>
      realService.update(waktuKerja, dto),
    );

    const response = await request(app.getHttpServer())
      .put('/sekolah/school-a/waktu-kerja/1')
      .set('Authorization', `Bearer ${token}`)
      .send({ start_check_out: '14:00' })
      .expect(200);

    expect(response.body).toMatchObject({
      id: 1,
      start_check_out: '14:00',
      is_complete: true,
      schedule_valid: true,
    });
    expect(response.body).not.toHaveProperty('sekolah_id');
    expect(prisma.workTime.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { start_check_out: '14:00' },
    });
  });
});
