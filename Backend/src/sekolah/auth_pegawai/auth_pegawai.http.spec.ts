import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { AuthPegawaiController } from './auth_pegawai.controller';
import { AuthPegawaiService } from './auth_pegawai.service';

describe('Employee cookie session HTTP contract', () => {
  let app: INestApplication;
  const previousNodeEnv = process.env.NODE_ENV;
  const authService = {
    login: jest.fn(),
    refreshToken: jest.fn(),
    getCookieDomain: jest.fn(),
  };

  beforeAll(async () => {
    process.env.NODE_ENV = 'production';
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthPegawaiController],
      providers: [{ provide: AuthPegawaiService, useValue: authService }],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    authService.login.mockResolvedValue({
      access_token: 'access-test',
      refresh_token: 'refresh-test',
      url: 'school.example',
      message: 'Login berhasil',
      data: { id: 7, name: 'Pegawai' },
    });
    authService.getCookieDomain.mockResolvedValue('.example.test');
  });

  afterAll(async () => {
    await app.close();
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  });

  it('sets HttpOnly, Secure, and Strict employee cookies in production', async () => {
    const response = await request(app.getHttpServer())
      .post('/pegawai/school-uuid/auth/login')
      .send({ username: 'pegawai', password: 'secret' })
      .expect(201);

    const cookies = response.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((cookie) => cookie.startsWith('token-pegawai='))).toBe(
      true,
    );
    expect(cookies.some((cookie) => cookie.startsWith('token-pegawai-refresh=')))
      .toBe(true);
    for (const cookie of cookies.filter(
      (value) =>
        (value.startsWith('token-pegawai=') &&
          !value.startsWith('token-pegawai=;')) ||
        (value.startsWith('token-pegawai-refresh=') &&
          !value.startsWith('token-pegawai-refresh=;')),
    )) {
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('Secure');
      expect(cookie).toContain('SameSite=Strict');
      expect(cookie).toContain('Domain=.school.example');
      expect(cookie).toContain('Path=/');
    }
  });

  it('clears both employee cookies through the logout endpoint', async () => {
    const response = await request(app.getHttpServer())
      .post('/pegawai/school-uuid/auth/logout')
      .expect(201);

    const cookies = response.headers['set-cookie'] as unknown as string[];
    expect(authService.getCookieDomain).toHaveBeenCalledWith('school-uuid');
    expect(
      cookies.filter((cookie) => cookie.startsWith('token-pegawai=')),
    ).toHaveLength(2);
    expect(
      cookies.filter((cookie) =>
        cookie.startsWith('token-pegawai-refresh='),
      ),
    ).toHaveLength(2);
    expect(cookies).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Domain=.example.test'),
        expect.stringContaining('Expires=Thu, 01 Jan 1970'),
      ]),
    );
  });

  it('refreshes only the employee cookie using the school UUID from its own namespace', async () => {
    authService.refreshToken.mockResolvedValue({
      access_token: 'new-access', refresh_token: 'new-refresh', url: 'school.example', data: {},
    });
    const response = await request(app.getHttpServer())
      .post('/pegawai/school-uuid/auth/refresh')
      .set('Cookie', 'token-sekolah-refresh=school-refresh; token-pegawai-refresh=employee-refresh')
      .expect(201);
    expect(authService.refreshToken).toHaveBeenCalledWith('employee-refresh', 'school-uuid');
    expect(response.headers['set-cookie']).toHaveLength(2);
  });

  it('does not use a school refresh cookie to refresh an employee session', async () => {
    await request(app.getHttpServer()).post('/pegawai/school-uuid/auth/refresh')
      .set('Cookie', 'token-sekolah-refresh=school-refresh').expect(401);
    expect(authService.refreshToken).not.toHaveBeenCalled();
  });

  it.each(['login_pegawai', 'logout_pegawai', 'pegawai/refresh'])(
    'does not expose employee auth under the school namespace: %s', async (path) => {
      await request(app.getHttpServer()).post(`/sekolah/school-uuid/${path}`).expect(404);
    },
  );
});
