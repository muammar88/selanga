import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  SekolahAdminGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { PengaturanUmumController } from './pengaturan-umum.controller';
import { PengaturanUmumService } from './pengaturan-umum.service';

const JWT_SECRET = 'dummy-jwt-secret-for-settings-timezone-test';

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

describe('Pengaturan umum timezone HTTP authorization and validation', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const service = {
    findOne: jest.fn(),
    update: jest.fn(),
    updateMeta: jest.fn(),
    uploadHero: jest.fn(),
  };
  const sign = (role: 'admin' | 'pegawai') =>
    jwtService.sign(
      {
        id: role === 'admin' ? 1 : 7,
        sekolah_id: 17,
        uuid: 'school-a',
        role,
        username: `${role}-a`,
        name: `${role} A`,
      },
      { secret: JWT_SECRET, expiresIn: '5m' },
    );
  const adminToken = sign('admin');
  const employeeToken = sign('pegawai');

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [PengaturanUmumController],
      providers: [
        TestJwtSekolahStrategy,
        SekolahTenantGuard,
        SekolahAdminGuard,
        { provide: PengaturanUmumService, useValue: service },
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
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service.update.mockResolvedValue({ timezone: 'Asia/Makassar' });
  });

  afterAll(async () => {
    await app.close();
  });

  it('allows admin mutation and omitted timezone', async () => {
    await request(app.getHttpServer())
      .put('/sekolah/school-a/pengaturan-umum')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('timezone', 'Asia/Makassar')
      .expect(200);

    expect(service.update).toHaveBeenCalledWith(
      17,
      expect.objectContaining({ timezone: 'Asia/Makassar' }),
      undefined,
      undefined,
      undefined,
      false,
    );

    jest.clearAllMocks();
    service.update.mockResolvedValue({ name: 'Sekolah A' });
    await request(app.getHttpServer())
      .put('/sekolah/school-a/pengaturan-umum')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'Sekolah A')
      .expect(200);
    expect(service.update).toHaveBeenCalledWith(
      17,
      expect.not.objectContaining({ timezone: expect.anything() }),
      undefined,
      undefined,
      undefined,
      false,
    );
  });

  it('rejects null timezone with 400', async () => {
    await request(app.getHttpServer())
      .put('/sekolah/school-a/pengaturan-umum')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ timezone: null })
      .expect(400);
    expect(service.update).not.toHaveBeenCalled();
  });

  it('rejects employee mutation with 403', async () => {
    await request(app.getHttpServer())
      .put('/sekolah/school-a/pengaturan-umum')
      .set('Authorization', `Bearer ${employeeToken}`)
      .field('timezone', 'Asia/Makassar')
      .expect(403);
    expect(service.update).not.toHaveBeenCalled();
  });
});
