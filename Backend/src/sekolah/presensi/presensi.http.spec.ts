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
import { EmployeeAttendanceService } from '../presensi_pegawai/employee-attendance.service';
import { EmployeeWebOriginGuard } from '../common/guards/employee-web-origin.guard';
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
  const employeeAttendanceService = {
    getToday: jest.fn(),
    checkIn: jest.fn(),
    checkOut: jest.fn(),
    getHistory: jest.fn(),
  };
  const prisma = {
    sekolah: {
      findUnique: jest.fn().mockResolvedValue({
        site: { url: 'https://school-a.example', ssl: null },
      }),
    },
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
        EmployeeWebOriginGuard,
        { provide: PresensiService, useValue: adminService },
        { provide: PresensiPegawaiService, useValue: employeeService },
        {
          provide: EmployeeAttendanceService,
          useValue: employeeAttendanceService,
        },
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
    adminService.create.mockResolvedValue({
      error: null,
      message: 'Success',
    });
    employeeService.create.mockResolvedValue({
      error: null,
      message: 'Success',
    });
    employeeAttendanceService.getToday.mockResolvedValue({
      date: '2026-11-23',
    });
    employeeAttendanceService.checkIn.mockResolvedValue({
      action: { type: 'check_in', success: true },
      status: { date: '2026-11-23' },
    });
    employeeAttendanceService.checkOut.mockResolvedValue({
      action: { type: 'check_out', success: true },
      status: { date: '2026-11-23' },
    });
    employeeAttendanceService.getHistory.mockResolvedValue({
      items: [],
      total: 0,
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

  const locationBody = {
    sekolah_id: 999,
    pegawai_id: 99,
    latitude: 4.695135,
    longitude: 96.759255,
    accuracy: 12,
    captured_at: '2026-11-23T01:00:00.000Z',
  };

  it('derives employee identity from the session for web attendance', async () => {
    const response = await request(app.getHttpServer())
      .post('/pegawai/school-a/absensi/masuk')
      .set('Authorization', `Bearer ${employeeToken}`)
      .set('Origin', 'https://school-a.example')
      .send(locationBody)
      .expect(200);

    expect(response.body.data.action.success).toBe(true);
    expect(employeeAttendanceService.checkIn).toHaveBeenCalledWith(
      {
        pegawai_id: 7,
        sekolah_id: 10,
        sekolah_uuid: 'school-a',
      },
      {
        latitude: 4.695135,
        longitude: 96.759255,
        accuracy: 12,
        captured_at: '2026-11-23T01:00:00.000Z',
      },
    );
  });

  it('closes the old self-service attendance write endpoint', async () => {
    await request(app.getHttpServer())
      .post('/pegawai/school-a/presensi')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send(body)
      .expect(404);

    expect(employeeAttendanceService.checkIn).not.toHaveBeenCalled();
    expect(employeeService.create).not.toHaveBeenCalled();
  });

  it('rejects cookie attendance writes without a valid origin', async () => {
    await request(app.getHttpServer())
      .post('/pegawai/school-a/absensi/masuk')
      .set('Authorization', `Bearer ${employeeToken}`)
      .set('Origin', 'https://attacker.example')
      .send(locationBody)
      .expect(403);

    expect(employeeAttendanceService.checkIn).not.toHaveBeenCalled();
  });

  it('reads today status using only the verified employee identity', async () => {
    const response = await request(app.getHttpServer())
      .get('/pegawai/school-a/absensi/hari-ini')
      .set('Authorization', `Bearer ${employeeToken}`)
      .expect(200);

    expect(response.body.data.date).toBe('2026-11-23');
    expect(employeeAttendanceService.getToday).toHaveBeenCalledWith({
      pegawai_id: 7,
      sekolah_id: 10,
      sekolah_uuid: 'school-a',
    });
  });

  it.each([
    ['admin', adminToken, '/sekolah/school-b/presensi'],
    ['pegawai', employeeToken, '/pegawai/school-b/absensi/masuk'],
  ])(
    'rejects a %s session from school A against school B before the service',
    async (_role, token, path) => {
      const response = await request(app.getHttpServer())
        .post(path)
        .set('Authorization', `Bearer ${token}`)
        .set('Origin', 'https://school-a.example')
        .send(_role === 'pegawai' ? locationBody : body);

      expect(response.status).toBe(403);
      expect(adminService.create).not.toHaveBeenCalled();
      expect(employeeService.create).not.toHaveBeenCalled();
      expect(employeeAttendanceService.checkIn).not.toHaveBeenCalled();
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
