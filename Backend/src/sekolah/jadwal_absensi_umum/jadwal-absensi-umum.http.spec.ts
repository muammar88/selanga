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
import { JadwalAbsensiUmumController } from './jadwal-absensi-umum.controller';
import { JadwalAbsensiUmumService } from './jadwal-absensi-umum.service';

const JWT_SECRET = 'dummy-jwt-secret-for-jadwal-absensi-test';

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

describe('Jadwal absensi umum HTTP contract', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const service = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const adminToken = jwtService.sign(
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
  const item = {
    id: 1,
    jenis_absensi_umum_id: 12,
    days_of_week: [1],
    name: 'Salat Subuh',
    start_time: '04:30',
    tolerance_minutes: 10,
    end_time: '05:15',
    is_active: true,
    jenis_absensi_umum: { id: 12, name: 'Salat', is_active: true },
    created_at: '21 November 2026 08:00',
    updated_at: '21 November 2026 08:00',
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [JadwalAbsensiUmumController],
      providers: [
        TestJwtSekolahStrategy,
        SekolahTenantGuard,
        SekolahAdminGuard,
        { provide: JadwalAbsensiUmumService, useValue: service },
        { provide: PrismaService, useValue: {} },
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
    service.findAll.mockResolvedValue({
      message: 'Success',
      data: { list: [item], total: 1 },
    });
    service.findOne.mockResolvedValue(item);
    service.create.mockResolvedValue(item);
    service.update.mockResolvedValue(item);
    service.remove.mockResolvedValue({
      message: 'Jadwal absensi umum berhasil dihapus.',
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const authenticated = (
    method: 'get' | 'post' | 'put' | 'delete',
    path: string,
    token = adminToken,
  ) =>
    request(app.getHttpServer())
      [method](path)
      .set('Authorization', `Bearer ${token}`);

  it('uses the verified tenant and strips write-only metadata', async () => {
    const response = await authenticated(
      'post',
      '/sekolah/school-a/jadwal-absensi-umum',
    ).send({
      id: 999,
      sekolah_id: 999,
      name_normalized: 'attacker',
      jenis_absensi_umum_id: 12,
      days_of_week: [1],
      name: '  Salat   Subuh ',
      start_time: '04:30',
      tolerance_minutes: 10,
      end_time: '05:15',
      is_active: false,
    });

    expect(response.status).toBe(201);
    expect(service.create).toHaveBeenCalledWith(10, {
      jenis_absensi_umum_id: 12,
      days_of_week: [1],
      name: 'Salat Subuh',
      start_time: '04:30',
      tolerance_minutes: 10,
      end_time: '05:15',
      is_active: false,
    });
  });

  it('accepts omitted create defaults and explicit zero/false values', async () => {
    const first = await authenticated(
      'post',
      '/sekolah/school-a/jadwal-absensi-umum',
    ).send({
      jenis_absensi_umum_id: 12,
      days_of_week: [1],
      name: 'Salat Subuh',
      start_time: '04:30',
      end_time: '05:15',
    });
    const second = await authenticated(
      'post',
      '/sekolah/school-a/jadwal-absensi-umum',
    ).send({
      jenis_absensi_umum_id: 12,
      days_of_week: [1],
      name: 'Salat Subuh',
      start_time: '04:30',
      tolerance_minutes: 0,
      end_time: '05:15',
      is_active: false,
    });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
  });

  it.each([
    ['empty days', { days_of_week: [] }],
    ['duplicate days', { days_of_week: [1, 1] }],
    ['day zero', { days_of_week: [0] }],
    ['day eight', { days_of_week: [8] }],
    ['fractional day', { days_of_week: [1.5] }],
    ['boolean day', { days_of_week: [true] }],
    ['null day', { days_of_week: [null] }],
    ['string day', { days_of_week: ['1,2'] }],
    ['non-array days', { days_of_week: '1,2' }],
    ['zero master id', { jenis_absensi_umum_id: 0 }],
    ['boolean master id', { jenis_absensi_umum_id: true }],
    ['fractional master id', { jenis_absensi_umum_id: 1.5 }],
    ['empty name', { name: '   ' }],
    ['name over 100 characters', { name: 'a'.repeat(101) }],
    ['string active status', { is_active: 'false' }],
    ['null active status', { is_active: null }],
    ['negative tolerance', { tolerance_minutes: -1 }],
    ['boolean tolerance', { tolerance_minutes: false }],
    ['fractional tolerance', { tolerance_minutes: 1.5 }],
    ['tolerance equal to or over duration', { tolerance_minutes: 46 }],
    ['unpadded hour', { start_time: '4:30' }],
    ['hour 24', { start_time: '24:00' }],
    ['minute 60', { end_time: '12:60' }],
    ['seconds', { start_time: '04:30:00' }],
    ['ISO date time', { start_time: '2026-11-21T04:30' }],
    ['end before start', { start_time: '10:00', end_time: '09:59' }],
    ['same end and start', { start_time: '10:00', end_time: '10:00' }],
  ])(
    'rejects %s before create reaches the service',
    async (_label, override) => {
      const response = await authenticated(
        'post',
        '/sekolah/school-a/jadwal-absensi-umum',
      ).send({
        jenis_absensi_umum_id: 12,
        days_of_week: [1],
        name: 'Salat Subuh',
        start_time: '04:30',
        tolerance_minutes: 10,
        end_time: '05:15',
        is_active: true,
        ...override,
      });

      expect(response.status).toBe(400);
      expect(service.create).not.toHaveBeenCalled();
    },
  );

  it('accepts tolerance equal to the session duration', async () => {
    const response = await authenticated(
      'post',
      '/sekolah/school-a/jadwal-absensi-umum',
    ).send({
      jenis_absensi_umum_id: 12,
      days_of_week: [1],
      name: 'Salat Subuh',
      start_time: '04:30',
      tolerance_minutes: 45,
      end_time: '05:15',
      is_active: true,
    });

    expect(response.status).toBe(201);
    expect(service.create).toHaveBeenCalledTimes(1);
  });

  it('requires every field on update, including false and zero values', async () => {
    const complete = await authenticated(
      'put',
      '/sekolah/school-a/jadwal-absensi-umum/1',
    ).send({
      jenis_absensi_umum_id: 12,
      days_of_week: [1],
      name: 'Salat Subuh',
      start_time: '04:30',
      tolerance_minutes: 0,
      end_time: '05:15',
      is_active: false,
    });
    const missingStatus = await authenticated(
      'put',
      '/sekolah/school-a/jadwal-absensi-umum/1',
    ).send({
      jenis_absensi_umum_id: 12,
      days_of_week: [1],
      name: 'Salat Subuh',
      start_time: '04:30',
      tolerance_minutes: 0,
      end_time: '05:15',
    });

    expect(complete.status).toBe(200);
    expect(service.update).toHaveBeenCalledWith(
      10,
      1,
      expect.objectContaining({
        tolerance_minutes: 0,
        is_active: false,
      }),
    );
    expect(missingStatus.status).toBe(400);
  });

  it.each([
    ['boolean master id', { jenis_absensi_umum_id: true }],
    ['duplicate days', { days_of_week: [1, 1] }],
    ['boolean day', { days_of_week: [true] }],
    ['boolean tolerance', { tolerance_minutes: false }],
  ])(
    'rejects %s on update before the service is called',
    async (_label, override) => {
      const response = await authenticated(
        'put',
        '/sekolah/school-a/jadwal-absensi-umum/1',
      ).send({
        jenis_absensi_umum_id: 12,
        days_of_week: [1],
        name: 'Salat Subuh',
        start_time: '04:30',
        tolerance_minutes: 0,
        end_time: '05:15',
        is_active: true,
        ...override,
      });

      expect(response.status).toBe(400);
      expect(service.update).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['negative id', '/sekolah/school-a/jadwal-absensi-umum/-1'],
    ['zero id', '/sekolah/school-a/jadwal-absensi-umum/0'],
    ['fractional id', '/sekolah/school-a/jadwal-absensi-umum/1.5'],
    ['non-numeric id', '/sekolah/school-a/jadwal-absensi-umum/abc'],
  ])('rejects %s before detail reaches the service', async (_label, path) => {
    const response = await authenticated('get', path);

    expect(response.status).toBe(400);
    expect(service.findOne).not.toHaveBeenCalled();
  });

  it.each([
    ['page zero', 'page=0'],
    ['boolean page', 'page=true'],
    ['fractional page', 'page=1.5'],
    ['limit zero', 'limit=0'],
    ['boolean limit', 'limit=true'],
    ['limit over 100', 'limit=101'],
    ['day zero', 'day_of_week=0'],
    ['day eight', 'day_of_week=8'],
    ['boolean day', 'day_of_week=true'],
    ['boolean master id', 'jenis_absensi_umum_id=true'],
    ['fractional master id', 'jenis_absensi_umum_id=1.5'],
    ['invalid active status', 'is_active=0'],
    ['uppercase active status', 'is_active=FALSE'],
    ['search over 100 characters', `search=${'a'.repeat(101)}`],
  ])('rejects invalid list query: %s', async (_label, query) => {
    const response = await authenticated(
      'get',
      `/sekolah/school-a/jadwal-absensi-umum?${query}`,
    );

    expect(response.status).toBe(400);
    expect(service.findAll).not.toHaveBeenCalled();
  });

  it('passes normalized search, false status, and filters to the tenant query', async () => {
    const response = await authenticated(
      'get',
      '/sekolah/school-a/jadwal-absensi-umum?search=%20SALAT%20%20SUBUH%20&page=2&limit=5&day_of_week=1&jenis_absensi_umum_id=12&is_active=false',
    );

    expect(response.status).toBe(200);
    expect(service.findAll).toHaveBeenCalledWith(
      10,
      expect.objectContaining({
        search: 'SALAT SUBUH',
        page: 2,
        limit: 5,
        day_of_week: 1,
        jenis_absensi_umum_id: 12,
        is_active: false,
      }),
    );
  });

  it.each([
    ['list', 'get', '/sekolah/school-b/jadwal-absensi-umum', 'findAll'],
    ['detail', 'get', '/sekolah/school-b/jadwal-absensi-umum/1', 'findOne'],
    ['create', 'post', '/sekolah/school-b/jadwal-absensi-umum', 'create'],
    ['update', 'put', '/sekolah/school-b/jadwal-absensi-umum/1', 'update'],
    ['delete', 'delete', '/sekolah/school-b/jadwal-absensi-umum/1', 'remove'],
  ] as const)(
    'rejects a token that uses another tenant URL for %s',
    async (_label, method, path, serviceMethod) => {
      const response = await authenticated(method, path).send({
        jenis_absensi_umum_id: 12,
        days_of_week: [1],
        name: 'Salat Subuh',
        start_time: '04:30',
        tolerance_minutes: 0,
        end_time: '05:15',
        is_active: true,
      });

      expect(response.status).toBe(403);
      expect(service[serviceMethod]).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['list', 'get', '/sekolah/school-a/jadwal-absensi-umum', 'findAll'],
    ['detail', 'get', '/sekolah/school-a/jadwal-absensi-umum/1', 'findOne'],
    ['create', 'post', '/sekolah/school-a/jadwal-absensi-umum', 'create'],
    ['update', 'put', '/sekolah/school-a/jadwal-absensi-umum/1', 'update'],
    ['delete', 'delete', '/sekolah/school-a/jadwal-absensi-umum/1', 'remove'],
  ] as const)(
    'rejects an employee session for %s',
    async (_label, method, path, serviceMethod) => {
      const response = await authenticated(method, path, employeeToken).send({
        jenis_absensi_umum_id: 12,
        days_of_week: [1],
        name: 'Salat Subuh',
        start_time: '04:30',
        tolerance_minutes: 0,
        end_time: '05:15',
        is_active: true,
      });

      expect(response.status).toBe(403);
      expect(service[serviceMethod]).not.toHaveBeenCalled();
    },
  );

  it('rejects requests without a valid session', async () => {
    const response = await request(app.getHttpServer()).get(
      '/sekolah/school-a/jadwal-absensi-umum',
    );

    expect(response.status).toBe(401);
    expect(service.findAll).not.toHaveBeenCalled();
  });
});
