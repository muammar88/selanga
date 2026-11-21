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
import { JenisAbsensiUmumController } from './jenis-absensi-umum.controller';
import { JenisAbsensiUmumService } from './jenis-absensi-umum.service';

const JWT_SECRET = 'dummy-jwt-secret-for-jenis-absensi-test';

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

describe('Jenis absensi umum HTTP contract', () => {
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
    name: 'Upacara Senin',
    description: null,
    is_active: true,
    created_at: '21 November 2026 08:00',
    updated_at: '21 November 2026 08:00',
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [JenisAbsensiUmumController],
      providers: [
        TestJwtSekolahStrategy,
        SekolahTenantGuard,
        SekolahAdminGuard,
        { provide: JenisAbsensiUmumService, useValue: service },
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
      message: 'Jenis absensi umum berhasil dihapus.',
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

  it('uses the verified session tenant and ignores tenant-controlled metadata', async () => {
    const response = await authenticated(
      'post',
      '/sekolah/school-a/jenis-absensi-umum',
    ).send({
      id: 99,
      sekolah_id: 999,
      name: '  Upacara   Senin ',
      name_normalized: 'attacker-value',
    });

    expect(response.status).toBe(201);
    expect(service.create).toHaveBeenCalledTimes(1);
    expect(service.create).toHaveBeenCalledWith(10, {
      name: 'Upacara Senin',
    });
  });

  it.each([
    ['empty name', { name: '   ' }],
    ['name over 100 characters', { name: 'a'.repeat(101) }],
    [
      'description over 1000 characters',
      { name: 'Upacara', description: 'a'.repeat(1001) },
    ],
    ['non-boolean status', { name: 'Upacara', is_active: 'false' }],
    ['null status', { name: 'Upacara', is_active: null }],
  ])(
    'rejects %s before create reaches the service',
    async (_label, payload) => {
      const response = await authenticated(
        'post',
        '/sekolah/school-a/jenis-absensi-umum',
      ).send(payload);

      expect(response.status).toBe(400);
      expect(service.create).not.toHaveBeenCalled();
    },
  );

  it('accepts complete edit data with null description and false status', async () => {
    const response = await authenticated(
      'put',
      '/sekolah/school-a/jenis-absensi-umum/1',
    ).send({
      name: 'Upacara Senin',
      description: null,
      is_active: false,
    });

    expect(response.status).toBe(200);
    expect(service.update).toHaveBeenCalledWith(10, 1, {
      name: 'Upacara Senin',
      description: null,
      is_active: false,
    });
  });

  it.each([
    ['missing description', { name: 'Upacara Senin', is_active: true }],
    ['missing status', { name: 'Upacara Senin', description: null }],
    [
      'non-boolean status',
      { name: 'Upacara Senin', description: null, is_active: 0 },
    ],
  ])('rejects %s on update', async (_label, payload) => {
    const response = await authenticated(
      'put',
      '/sekolah/school-a/jenis-absensi-umum/1',
    ).send(payload);

    expect(response.status).toBe(400);
    expect(service.update).not.toHaveBeenCalled();
  });

  it.each([
    ['negative id', '/sekolah/school-a/jenis-absensi-umum/-1'],
    ['zero id', '/sekolah/school-a/jenis-absensi-umum/0'],
    ['fractional id', '/sekolah/school-a/jenis-absensi-umum/1.5'],
    ['non-numeric id', '/sekolah/school-a/jenis-absensi-umum/abc'],
  ])('rejects %s before detail reaches the service', async (_label, path) => {
    const response = await authenticated('get', path);

    expect(response.status).toBe(400);
    expect(service.findOne).not.toHaveBeenCalled();
  });

  it.each([
    ['page zero', 'page=0'],
    ['fractional page', 'page=1.5'],
    ['limit zero', 'limit=0'],
    ['limit over 100', 'limit=101'],
    ['non-numeric limit', 'limit=abc'],
    ['search over 100 characters', `search=${'a'.repeat(101)}`],
  ])('rejects invalid pagination: %s', async (_label, query) => {
    const response = await authenticated(
      'get',
      `/sekolah/school-a/jenis-absensi-umum?${query}`,
    );

    expect(response.status).toBe(400);
    expect(service.findAll).not.toHaveBeenCalled();
  });

  it('passes valid normalized search and pagination to the tenant-scoped service', async () => {
    const response = await authenticated(
      'get',
      '/sekolah/school-a/jenis-absensi-umum?search=%20UPACARA%20%20SENIN%20&page=2&limit=5',
    );

    expect(response.status).toBe(200);
    expect(service.findAll).toHaveBeenCalledWith(
      10,
      expect.objectContaining({
        search: 'UPACARA SENIN',
        page: 2,
        limit: 5,
      }),
    );
  });

  it('uses page 1 and limit 10 when pagination is omitted', async () => {
    const response = await authenticated(
      'get',
      '/sekolah/school-a/jenis-absensi-umum',
    );

    expect(response.status).toBe(200);
    expect(service.findAll).toHaveBeenCalledWith(
      10,
      expect.objectContaining({ page: 1, limit: 10 }),
    );
  });

  it('passes explicit false activity filtering to the master query', async () => {
    const response = await authenticated(
      'get',
      '/sekolah/school-a/jenis-absensi-umum?is_active=false&limit=100',
    );

    expect(response.status).toBe(200);
    expect(service.findAll).toHaveBeenCalledWith(
      10,
      expect.objectContaining({ is_active: false, limit: 100 }),
    );
  });

  it('rejects malformed master activity filtering', async () => {
    const response = await authenticated(
      'get',
      '/sekolah/school-a/jenis-absensi-umum?is_active=0',
    );

    expect(response.status).toBe(400);
    expect(service.findAll).not.toHaveBeenCalled();
  });

  it('rejects a token that uses another tenant URL', async () => {
    const response = await authenticated(
      'get',
      '/sekolah/school-b/jenis-absensi-umum',
    );

    expect(response.status).toBe(403);
    expect(service.findAll).not.toHaveBeenCalled();
  });

  it('rejects an employee session from every admin endpoint', async () => {
    const response = await authenticated(
      'post',
      '/sekolah/school-a/jenis-absensi-umum',
      employeeToken,
    ).send({ name: 'Upacara Senin' });

    expect(response.status).toBe(403);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('rejects requests without a valid session', async () => {
    const response = await request(app.getHttpServer()).get(
      '/sekolah/school-a/jenis-absensi-umum',
    );

    expect(response.status).toBe(401);
    expect(service.findAll).not.toHaveBeenCalled();
  });
});
