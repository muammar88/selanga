import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { JwtMobileAuthGuard } from '../common/guards/jwt-auth.guard';
import { MobileReportController } from './mobile-report.controller';
import { MobileReportService } from './mobile-report.service';

const JWT_SECRET = 'mobile-report-test-access-secret-123';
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

describe('Mobile report HTTP contract', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const reportService = {
    getSummary: jest.fn(),
    getDetails: jest.fn(),
    getEmployeeAttendanceOptions: jest.fn(),
    getEmployeeAttendanceReport: jest.fn(),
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
      controllers: [MobileReportController],
      providers: [
        TestJwtMobileStrategy,
        JwtMobileAuthGuard,
        { provide: MobileReportService, useValue: reportService },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    reportService.getSummary.mockResolvedValue({
      date: '2026-11-22',
      summary: { students_active: 30 },
    });
    reportService.getDetails.mockResolvedValue({
      items: [],
      total: 0,
    });
    reportService.getEmployeeAttendanceOptions.mockResolvedValue({
      employees: [],
    });
    reportService.getEmployeeAttendanceReport.mockResolvedValue({
      items: [],
      summary: { total_records: 0 },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('uses only the authenticated employee and tenant for the summary', async () => {
    const response = await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/laporan/ringkasan`)
      .query({ kelas_id: 3, subject_schedule_id: 12 })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toEqual({
      data: {
        date: '2026-11-22',
        summary: { students_active: 30 },
      },
    });
    expect(reportService.getSummary).toHaveBeenCalledWith(
      {
        pegawai_id: 7,
        sekolah_id: 10,
        sekolah_uuid: SCHOOL_UUID,
      },
      { kelas_id: 3, subject_schedule_id: 12 },
    );
    expect(response.headers['cache-control']).toBe(
      'private, no-store, max-age=0',
    );
  });

  it('rejects missing tokens and a URL for another tenant', async () => {
    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/laporan/ringkasan`)
      .expect(401);
    await request(app.getHttpServer())
      .get(`/mobile/${OTHER_SCHOOL_UUID}/laporan/ringkasan`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);

    expect(reportService.getSummary).not.toHaveBeenCalled();
  });

  it('validates detail filters and pagination before reading data', async () => {
    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/laporan/rincian`)
      .query({ jenis: 'lainnya', status: 'HADIR', page: 0, limit: 101 })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400);

    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/laporan/rincian`)
      .query({ jenis: 'pegawai', status: 'BOLOS', page: 0, limit: 101 })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400);

    expect(reportService.getDetails).not.toHaveBeenCalled();
  });

  it('forwards a valid paginated employee detail request', async () => {
    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/laporan/rincian`)
      .query({
        jenis: 'pegawai',
        status: 'TERLAMBAT',
        page: 2,
        limit: 10,
      })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(reportService.getDetails).toHaveBeenCalledWith(
      {
        pegawai_id: 7,
        sekolah_id: 10,
        sekolah_uuid: SCHOOL_UUID,
      },
      {
        jenis: 'pegawai',
        status: 'TERLAMBAT',
        page: 2,
        limit: 10,
      },
    );
  });

  it('validates employee attendance report dates and status filters', async () => {
    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/laporan/absensi-pegawai`)
      .query({
        jenis: 'riwayat',
        tanggal_mulai: '30-02-2026',
        tanggal_selesai: '2026-11-25',
        status: 'TIDAK_VALID',
      })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400);

    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/laporan/absensi-pegawai`)
      .query({
        jenis: 'rekap',
        tanggal_mulai: '2026-11-01',
        tanggal_selesai: '2026-11-25',
        pegawai_id: 'bukan-angka',
      })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400);

    expect(reportService.getEmployeeAttendanceReport).not.toHaveBeenCalled();
  });

  it('forwards valid employee report and employee option requests', async () => {
    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/laporan/absensi-pegawai`)
      .query({
        jenis: 'riwayat',
        tanggal_mulai: '2026-11-01',
        tanggal_selesai: '2026-11-25',
        pegawai_id: 8,
        status: 'sakit',
      })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/laporan/absensi-pegawai/pegawai`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const identity = {
      pegawai_id: 7,
      sekolah_id: 10,
      sekolah_uuid: SCHOOL_UUID,
    };
    expect(reportService.getEmployeeAttendanceReport).toHaveBeenCalledWith(
      identity,
      {
        jenis: 'riwayat',
        tanggal_mulai: '2026-11-01',
        tanggal_selesai: '2026-11-25',
        pegawai_id: 8,
        status: 'sakit',
      },
    );
    expect(reportService.getEmployeeAttendanceOptions).toHaveBeenCalledWith(
      identity,
    );
  });
});
