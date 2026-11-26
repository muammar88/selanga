import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { PrismaService } from 'src/prisma/prisma.service';
import { PengaturanUmumController } from './pengaturan-umum.controller';
import { PengaturanUmumEntity } from './entities/pengaturan-umum.entity';
import { PengaturanUmumService } from './pengaturan-umum.service';
import { SekolahAdminGuard } from '../common/guards/jwt-auth.guard';
import { LoggingInterceptor } from '../../common/interceptors/logging.interceptor';

class TestJwtSekolahStrategy extends PassportStrategy(Strategy, 'jwt-sekolah') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: 'dummy-jwt-secret-for-settings-test',
      ignoreExpiration: false,
    });
  }

  validate(payload: Record<string, unknown>) {
    return payload;
  }
}

describe('PengaturanUmumController HTTP responses', () => {
  let app: INestApplication;
  let logSpy: jest.SpyInstance;
  const jwtService = new JwtService();
  const accessToken = jwtService.sign(
    {
      id: 1,
      sekolah_id: 17,
      uuid: 'school-a',
      role: 'admin',
      username: 'admin-a',
      name: 'Admin A',
    },
    {
      secret: 'dummy-jwt-secret-for-settings-test',
      expiresIn: '5m',
    },
  );
  const employeeToken = jwtService.sign(
    {
      id: 7,
      sekolah_id: 17,
      uuid: 'school-a',
      role: 'pegawai',
      username: 'pegawai-a',
      name: 'Pegawai A',
    },
    {
      secret: 'dummy-jwt-secret-for-settings-test',
      expiresIn: '5m',
    },
  );

  const safeResult = () =>
    plainToInstance(PengaturanUmumEntity, {
      name: 'Sekolah Uji',
      alamat: 'Alamat dummy',
      meta: {},
      access_token: 'dummy-stored-access-value',
      refresh_token: 'dummy-stored-refresh-value',
      has_access_token: true,
      has_refresh_token: true,
    });

  const service = {
    findOne: jest.fn().mockResolvedValue(safeResult()),
    update: jest.fn().mockResolvedValue(safeResult()),
    updateMeta: jest.fn().mockResolvedValue(safeResult()),
  };

  beforeAll(async () => {
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [PengaturanUmumController],
      providers: [
        TestJwtSekolahStrategy,
        SekolahAdminGuard,
        {
          provide: APP_INTERCEPTOR,
          useClass: LoggingInterceptor,
        },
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

  afterAll(async () => {
    if (app) await app.close();
    jest.restoreAllMocks();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service.findOne.mockResolvedValue(safeResult());
    service.update.mockResolvedValue(safeResult());
    service.updateMeta.mockResolvedValue(safeResult());
  });

  const authorize = (requestBuilder: request.Test) =>
    requestBuilder.set('Authorization', `Bearer ${accessToken}`);

  const expectNoStoredSecret = (body: unknown) => {
    const serialized = JSON.stringify(body);
    expect(serialized).not.toContain('dummy-stored-access-value');
    expect(serialized).not.toContain('dummy-stored-refresh-value');
    expect(body).not.toMatchObject({
      data: {
        access_token: expect.anything(),
      },
    });
    expect(body).not.toMatchObject({
      data: {
        refresh_token: expect.anything(),
      },
    });
    expect(body).toMatchObject({
      data: {
        has_access_token: true,
        has_refresh_token: true,
      },
    });
  };

  it('rejects requests without authentication', async () => {
    await request(app.getHttpServer())
      .get('/sekolah/school-a/pengaturan-umum')
      .expect(401);
    expect(service.findOne).not.toHaveBeenCalled();
  });

  it('uses the authenticated school and hides secrets from GET', async () => {
    const response = await authorize(
      request(app.getHttpServer()).get('/sekolah/school-a/pengaturan-umum'),
    ).expect(200);

    expectNoStoredSecret(response.body);
    expect(service.findOne).toHaveBeenCalledWith(17);
  });

  it('hides secrets from PUT and serializes replacement input', async () => {
    const response = await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .field('name', 'Sekolah Uji')
        .field('access_token', ' dummy-new-access-token '),
    ).expect(200);

    expectNoStoredSecret(response.body);
    expect(service.update).toHaveBeenCalledWith(
      17,
      expect.objectContaining({ access_token: 'dummy-new-access-token' }),
      undefined,
      undefined,
      undefined,
      false,
    );
  });

  it('passes default colors through the global logger before multipart parsing', async () => {
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .field('primary_color', '#FFFFFF')
        .field('secondary_color', '#0F2155'),
    ).expect(200);

    expect(service.update).toHaveBeenCalledWith(
      17,
      expect.objectContaining({
        primary_color: '#FFFFFF',
        secondary_color: '#0F2155',
      }),
      undefined,
      undefined,
      undefined,
      false,
    );
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        '[REQUEST] PUT /sekolah/school-a/pengaturan-umum',
      ),
    );
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining('[Multipart/Form-Data]'),
    );
  });

  it('accepts an empty optional token without treating it as a replacement', async () => {
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .field('name', 'Sekolah Uji')
        .field('access_token', ''),
    ).expect(200);

    expect(service.update).toHaveBeenCalledWith(
      17,
      expect.objectContaining({ access_token: '' }),
      undefined,
      undefined,
      undefined,
      false,
    );
  });

  it('parses the sidebar photo removal flag from multipart input', async () => {
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .field('remove_sidebar_building_image', 'true'),
    ).expect(200);

    expect(service.update).toHaveBeenCalledWith(
      17,
      expect.objectContaining({
        remove_sidebar_building_image: true,
      }),
      undefined,
      undefined,
      undefined,
      true,
    );
  });

  it('rejects token input containing internal whitespace', async () => {
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .field('name', 'Sekolah Uji')
        .field('access_token', 'dummy token'),
    ).expect(400);

    expect(service.update).not.toHaveBeenCalled();
  });

  it('accepts a supported timezone and rejects an unsupported one', async () => {
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .field('name', 'Sekolah Uji')
        .field('timezone', 'Asia/Makassar'),
    ).expect(200);
    expect(service.update).toHaveBeenCalledWith(
      17,
      expect.objectContaining({ timezone: 'Asia/Makassar' }),
      undefined,
      undefined,
      undefined,
      false,
    );

    jest.clearAllMocks();
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .field('name', 'Sekolah Uji')
        .field('timezone', 'Mars/Olympus'),
    ).expect(400);
    expect(service.update).not.toHaveBeenCalled();
  });

  it('rejects timezone null with HTTP 400', async () => {
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .send({ timezone: null }),
    ).expect(400);

    expect(service.update).not.toHaveBeenCalled();
  });

  it('turns blank coordinate and radius fields into null', async () => {
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .field('latitude', '')
        .field('longitude', '')
        .field('attendance_radius', ''),
    ).expect(200);

    expect(service.update).toHaveBeenCalledWith(
      17,
      expect.objectContaining({
        latitude: null,
        longitude: null,
        attendance_radius: null,
      }),
      undefined,
      undefined,
      undefined,
      false,
    );
  });

  it('keeps explicit zero values and rejects nonnumeric coordinates', async () => {
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .field('latitude', '0')
        .field('longitude', '-0.25')
        .field('attendance_radius', '0'),
    ).expect(200);
    expect(service.update).toHaveBeenCalledWith(
      17,
      expect.objectContaining({
        latitude: 0,
        longitude: -0.25,
        attendance_radius: 0,
      }),
      undefined,
      undefined,
      undefined,
      false,
    );

    jest.clearAllMocks();
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/pengaturan-umum')
        .field('latitude', 'bukan-angka'),
    ).expect(400);
    expect(service.update).not.toHaveBeenCalled();
  });

  it('rejects employee attempts to mutate school settings', async () => {
    const response = await request(app.getHttpServer())
      .put('/sekolah/school-a/pengaturan-umum')
      .set('Authorization', `Bearer ${employeeToken}`)
      .field('timezone', 'Asia/Makassar');

    expect(response.status).toBe(403);
    expect(service.update).not.toHaveBeenCalled();
  });

  it('rejects a school administrator from mutating another tenant', async () => {
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-b/pengaturan-umum')
        .field('remove_sidebar_building_image', 'true'),
    ).expect(403);

    expect(service.update).not.toHaveBeenCalled();
  });

  it('hides secrets from PATCH meta', async () => {
    const response = await authorize(
      request(app.getHttpServer())
        .patch('/sekolah/school-a/pengaturan-umum/meta')
        .send({ hero: { headline_prefix: 'Dummy' } }),
    ).expect(200);

    expectNoStoredSecret(response.body);
    expect(service.updateMeta).toHaveBeenCalledWith(17, {
      hero: { headline_prefix: 'Dummy' },
    });
  });
});
