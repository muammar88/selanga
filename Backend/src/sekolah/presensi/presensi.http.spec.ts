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
import { PresensiPegawaiController } from '../presensi_pegawai/presensi_pegawai.controller';
import { PresensiPegawaiService } from '../presensi_pegawai/presensi_pegawai.service';
import { PresensiController } from './presensi.controller';
import { PresensiService } from './presensi.service';

const JWT_SECRET = 'dummy-jwt-secret-for-presensi-test';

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

describe('Presensi HTTP authorization and validation', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const adminService = {
    create: jest.fn(),
  };
  const employeeService = {
    create: jest.fn(),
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

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [PresensiController, PresensiPegawaiController],
      providers: [
        TestJwtSekolahStrategy,
        SekolahTenantGuard,
        SekolahAdminGuard,
        { provide: PresensiService, useValue: adminService },
        { provide: PresensiPegawaiService, useValue: employeeService },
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
    adminService.create.mockResolvedValue({
      error: null,
      message: 'Success',
    });
    employeeService.create.mockResolvedValue({
      error: null,
      message: 'Success',
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const body = {
    pegawai_id: 99,
    date_presensi: '2026-11-23',
    check_in_time: '08:20',
    check_out_time: '16:00',
  };

  it('derives employee identity from the session instead of the request body', async () => {
    const response = await request(app.getHttpServer())
      .post('/sekolah/school-a/pegawai/presensi')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send(body)
      .expect(201);

    expect(response.body).toEqual({
      data: { error: null, message: 'Success' },
    });
    expect(employeeService.create).toHaveBeenCalledWith(
      10,
      7,
      expect.objectContaining({
        date_presensi: '2026-11-23',
        check_in_time: '08:20',
      }),
    );
    expect(employeeService.create.mock.calls[0][2]).not.toHaveProperty(
      'pegawai_id',
    );
  });

  it.each([
    ['admin', adminToken, '/sekolah/school-b/presensi'],
    ['pegawai', employeeToken, '/sekolah/school-b/pegawai/presensi'],
  ])(
    'rejects a %s session from school A against school B before the service',
    async (_role, token, path) => {
      const response = await request(app.getHttpServer())
        .post(path)
        .set('Authorization', `Bearer ${token}`)
        .send(body);

      expect(response.status).toBe(403);
      expect(adminService.create).not.toHaveBeenCalled();
      expect(employeeService.create).not.toHaveBeenCalled();
    },
  );

  it.each(['25:99', '08:60', '8:20'])(
    'rejects invalid time %s before creating attendance',
    async (checkInTime) => {
      const response = await request(app.getHttpServer())
        .post('/sekolah/school-a/presensi')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...body, check_in_time: checkInTime });

      expect(response.status).toBe(400);
      expect(adminService.create).not.toHaveBeenCalled();
    },
  );

  it('accepts a valid admin request through the shared service contract', async () => {
    await request(app.getHttpServer())
      .post('/sekolah/school-a/presensi')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(body)
      .expect(201);

    expect(adminService.create).toHaveBeenCalledWith(10, body);
  });

  it('rejects an employee token on the admin attendance endpoint', async () => {
    const response = await request(app.getHttpServer())
      .post('/sekolah/school-a/presensi')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send(body);

    expect(response.status).toBe(403);
    expect(adminService.create).not.toHaveBeenCalled();
  });
});
