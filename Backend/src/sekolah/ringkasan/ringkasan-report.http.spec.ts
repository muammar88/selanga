import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { RingkasanController } from './ringkasan.controller';
import { RingkasanService } from './ringkasan.service';
import { EmployeeAttendanceReportService } from '../laporan_presensi/employee-attendance-report.service';

class TestSchoolStrategy extends PassportStrategy(Strategy, 'jwt-sekolah') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: 'school-report-test',
      ignoreExpiration: false,
    });
  }
  validate(payload: unknown) {
    return payload;
  }
}

describe('Ringkasan web employee report HTTP', () => {
  let app: INestApplication;
  const reports = {
    getEmployeeAttendanceOptions: jest
      .fn()
      .mockResolvedValue({ employees: [] }),
    getEmployeeAttendanceReport: jest.fn().mockResolvedValue({ items: [] }),
  };
  const token = (role = 'admin') =>
    new JwtService().sign(
      { sekolah_id: 11, uuid: 'school-a', role },
      { secret: 'school-report-test', expiresIn: '5m' },
    );
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [RingkasanController],
      providers: [
        TestSchoolStrategy,
        { provide: RingkasanService, useValue: {} },
        { provide: EmployeeAttendanceReportService, useValue: reports },
      ],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    await app.init();
  });
  afterAll(() => app.close());
  beforeEach(() => jest.clearAllMocks());
  const url = '/sekolah/school-a/ringkasan/absensi-pegawai';
  const query = {
    jenis: 'riwayat',
    tanggal_mulai: '2026-11-01',
    tanggal_selesai: '2026-11-25',
    pegawai_id: '8',
    status: 'sakit',
  };

  it('rejects unauthenticated, employee, and other-tenant sessions for both endpoints', async () => {
    for (const path of [url, `${url}/pegawai`]) {
      await request(app.getHttpServer()).get(path).expect(401);
      await request(app.getHttpServer())
        .get(path)
        .set('Authorization', `Bearer ${token('pegawai')}`)
        .expect(403);
      await request(app.getHttpServer())
        .get(path.replace('school-a', 'school-b'))
        .set('Authorization', `Bearer ${token()}`)
        .expect(403);
    }
    expect(reports.getEmployeeAttendanceReport).not.toHaveBeenCalled();
    expect(reports.getEmployeeAttendanceOptions).not.toHaveBeenCalled();
  });
  it('uses session tenant and parses filters for the shared report service', async () => {
    const response = await request(app.getHttpServer())
      .get(url)
      .query({ ...query, sekolah_id: '99' })
      .set('Authorization', `Bearer ${token()}`)
      .expect(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(reports.getEmployeeAttendanceReport).toHaveBeenCalledWith(
      { sekolah_id: 11, sekolah_uuid: 'school-a' },
      expect.objectContaining({ ...query, pegawai_id: 8 }),
    );
    await request(app.getHttpServer())
      .get(`${url}/pegawai`)
      .set('Authorization', `Bearer ${token()}`)
      .expect(200);
    expect(reports.getEmployeeAttendanceOptions).toHaveBeenCalledWith({
      sekolah_id: 11,
      sekolah_uuid: 'school-a',
    });
  });
  it('rejects invalid report type, status, and employee filter before queries', async () => {
    for (const invalid of [
      { jenis: 'invalid' },
      { status: 'invalid' },
      { pegawai_id: '-1' },
      { tanggal_mulai: 'yesterday' },
    ]) {
      await request(app.getHttpServer())
        .get(url)
        .query({ ...query, ...invalid })
        .set('Authorization', `Bearer ${token()}`)
        .expect(400);
    }
    expect(reports.getEmployeeAttendanceReport).not.toHaveBeenCalled();
  });
});
