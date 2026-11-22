import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { JwtSekolahAuthGuard, SekolahAdminGuard, SekolahTenantGuard } from '../common/guards/jwt-auth.guard';
import { JadwalMataPelajaranController } from './jadwal-mata-pelajaran.controller';
import { JadwalMataPelajaranService } from './jadwal-mata-pelajaran.service';

const SECRET = 'day-summary-http-test-secret-123';
const SCHOOL_UUID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

class TestJwtStrategy extends PassportStrategy(Strategy, 'jwt-sekolah') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: SECRET,
    });
  }

  validate(payload: Record<string, unknown>) {
    return payload;
  }
}

describe('Jadwal day summary HTTP access', () => {
  let app: INestApplication;
  const jwt = new JwtService();
  const service = { findDaySummary: jest.fn() };
  const token = (role: 'admin' | 'pegawai') =>
    jwt.sign(
      {
        id: role === 'admin' ? 1 : 9,
        sekolah_id: 10,
        uuid: SCHOOL_UUID,
        role,
        username: role,
        name: role,
      },
      { secret: SECRET, expiresIn: '5m' },
    );

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [JadwalMataPelajaranController],
      providers: [
        TestJwtStrategy,
        JwtSekolahAuthGuard,
        SekolahTenantGuard,
        SekolahAdminGuard,
        { provide: JadwalMataPelajaranService, useValue: service },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service.findDaySummary.mockResolvedValue({
      data: { tahun_ajaran_id: 4, classes: [], counts: [] },
    });
  });

  afterAll(async () => app.close());

  const endpoint = (accessToken: string) =>
    request(app.getHttpServer())
      .get(`/sekolah/${SCHOOL_UUID}/jadwal-mata-pelajaran/rekap-hari`)
      .query({ tahun_ajaran_id: 4 })
      .set('Authorization', `Bearer ${accessToken}`);

  it('allows an admin to read the tenant summary', async () => {
    await endpoint(token('admin')).expect(200);
    expect(service.findDaySummary).toHaveBeenCalledWith(10, {
      tahun_ajaran_id: 4,
    });
  });

  it('rejects an employee before the summary service runs', async () => {
    await endpoint(token('pegawai')).expect(403);
    expect(service.findDaySummary).not.toHaveBeenCalled();
  });
});
