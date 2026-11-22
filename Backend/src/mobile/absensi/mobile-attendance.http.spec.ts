import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { JwtMobileAuthGuard } from '../common/guards/jwt-auth.guard';
import { MobileEmployeeAttendanceController } from './mobile-employee-attendance.controller';
import { MobileEmployeeAttendanceService } from './mobile-employee-attendance.service';
import { MobileStudentAttendanceController } from './mobile-student-attendance.controller';
import { MobileStudentAttendanceService } from './mobile-student-attendance.service';

const JWT_SECRET = 'mobile-attendance-test-access-secret-123';
const SCHOOL_UUID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTHER_SCHOOL_UUID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

class TestJwtMobileStrategy extends PassportStrategy(Strategy, 'jwt-mobile') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: JWT_SECRET,
      ignoreExpiration: false,
    });
  }

  validate(payload: Record<string, unknown>) {
    return {
      id: payload.user_id,
      sekolah_id: payload.school_id,
      sekolah_uuid: payload.school_uuid,
      school: { uuid: payload.school_uuid },
    };
  }
}

describe('Mobile attendance HTTP contract', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const employeeService = {
    getToday: jest.fn(),
    checkIn: jest.fn(),
    checkOut: jest.fn(),
    getHistory: jest.fn(),
  };
  const studentService = {
    getClasses: jest.fn(),
    getHistoryClasses: jest.fn(),
    getRoster: jest.fn(),
    saveRoster: jest.fn(),
    getHistory: jest.fn(),
  };
  const accessToken = jwtService.sign(
    {
      user_id: 7,
      school_id: 10,
      school_uuid: SCHOOL_UUID,
    },
    { secret: JWT_SECRET, expiresIn: '5m' },
  );

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [
        MobileEmployeeAttendanceController,
        MobileStudentAttendanceController,
      ],
      providers: [
        TestJwtMobileStrategy,
        JwtMobileAuthGuard,
        { provide: MobileEmployeeAttendanceService, useValue: employeeService },
        { provide: MobileStudentAttendanceService, useValue: studentService },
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
    employeeService.getToday.mockResolvedValue({ date: '2026-11-21' });
    employeeService.getHistory.mockResolvedValue({ items: [], total: 0 });
    studentService.saveRoster.mockResolvedValue({
      message: 'Absensi siswa berhasil disimpan',
      created: 1,
      unchanged: 0,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('derives the employee identity from the mobile session', async () => {
    const response = await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/absensi-pegawai/hari-ini`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toEqual({
      data: { date: '2026-11-21' },
    });
    expect(employeeService.getToday).toHaveBeenCalledWith({
      pegawai_id: 7,
      sekolah_id: 10,
      sekolah_uuid: SCHOOL_UUID,
    });
  });

  it('rejects a session used against another school UUID', async () => {
    await request(app.getHttpServer())
      .get(`/mobile/${OTHER_SCHOOL_UUID}/absensi-pegawai/hari-ini`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);

    expect(employeeService.getToday).not.toHaveBeenCalled();
  });

  it('rejects a missing mobile token before reading data', async () => {
    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/absensi-pegawai/hari-ini`)
      .expect(401);

    expect(employeeService.getToday).not.toHaveBeenCalled();
  });

  it.each([
    ['empty entries', []],
    ['invalid status', [{ siswa_id: 81, status: 'BOLOS' }]],
    [
      'more than 100 entries',
      Array.from({ length: 101 }, (_, index) => ({
        siswa_id: index + 1,
        status: 'HADIR',
      })),
    ],
  ])('rejects %s during DTO validation', async (_label, entries) => {
    await request(app.getHttpServer())
      .post(`/mobile/${SCHOOL_UUID}/absensi-siswa`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        subject_schedule_id: 12,
        date: '2026-11-21',
        entries,
      })
      .expect(400);

    expect(studentService.saveRoster).not.toHaveBeenCalled();
  });

  it('strips body-supplied ownership and forwards only the batch contract', async () => {
    await request(app.getHttpServer())
      .post(`/mobile/${SCHOOL_UUID}/absensi-siswa`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        sekolah_id: 999,
        pegawai_id: 999,
        subject_schedule_id: 12,
        date: '2026-11-21',
        entries: [{ siswa_id: 81, status: 'HADIR', note: '  Hadir  ' }],
      })
      .expect(200);

    expect(studentService.saveRoster).toHaveBeenCalledWith(
      {
        pegawai_id: 7,
        sekolah_id: 10,
        sekolah_uuid: SCHOOL_UUID,
      },
      {
        subject_schedule_id: 12,
        date: '2026-11-21',
        entries: [{ siswa_id: 81, status: 'HADIR', note: '  Hadir  ' }],
      },
    );
  });

  it('validates month and pagination on history routes', async () => {
    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/absensi-pegawai/riwayat`)
      .query({ month: '2026-13', page: 0, limit: 101 })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400);

    expect(employeeService.getHistory).not.toHaveBeenCalled();
  });

  it('uses a dedicated historical class endpoint scoped by session', async () => {
    studentService.getHistoryClasses.mockResolvedValue({
      items: [{ id: 9, name: 'Kelas Lama', schedules: [] }],
      total: 1,
    });

    const response = await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/absensi-siswa/kelas-riwayat`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body.data.items[0]).toMatchObject({
      id: 9,
      name: 'Kelas Lama',
    });
    expect(studentService.getHistoryClasses).toHaveBeenCalledWith({
      pegawai_id: 7,
      sekolah_id: 10,
      sekolah_uuid: SCHOOL_UUID,
    });
  });
});
