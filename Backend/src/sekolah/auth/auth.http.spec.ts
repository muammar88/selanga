import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('School cookie session HTTP contract', () => {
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
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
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
      url: 'selanga.com',
      data: { id: 2, username: 'school-admin' },
    });
    authService.getCookieDomain.mockResolvedValue('.selanga.com');
  });

  afterAll(async () => {
    await app.close();
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  });

  it('sets HttpOnly, Secure, Strict, and scoped school cookies in production', async () => {
    const response = await request(app.getHttpServer())
      .post('/sekolah/school-uuid/auth/login')
      .send({ username: 'school-admin', password: 'secret', role: 'admin' })
      .expect(201);

    const cookies = response.headers['set-cookie'] as unknown as string[];
    for (const cookie of cookies.filter(
      (value) =>
        (value.startsWith('token-sekolah=') &&
          !value.startsWith('token-sekolah=;')) ||
        (value.startsWith('token-sekolah-refresh=') &&
          !value.startsWith('token-sekolah-refresh=;')),
    )) {
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('Secure');
      expect(cookie).toContain('SameSite=Strict');
      expect(cookie).toContain('Domain=.selanga.com');
      expect(cookie).toContain('Path=/');
    }
  });

  it('clears both domain-scoped and host-only school cookies on logout', async () => {
    const response = await request(app.getHttpServer())
      .post('/sekolah/school-uuid/auth/logout')
      .expect(201);

    const cookies = response.headers['set-cookie'] as unknown as string[];
    expect(authService.getCookieDomain).toHaveBeenCalledWith('school-uuid');
    for (const name of ['token-sekolah', 'token-sekolah-refresh']) {
      const matching = cookies.filter((cookie) =>
        cookie.startsWith(`${name}=`),
      );
      expect(matching).toHaveLength(2);
      expect(
        matching.some((cookie) => cookie.includes('Domain=.selanga.com')),
      ).toBe(true);
      expect(
        matching.some((cookie) => !cookie.includes('Domain=')),
      ).toBe(true);
      expect(
        matching.every((cookie) =>
          cookie.includes('Expires=Thu, 01 Jan 1970'),
        ),
      ).toBe(true);
    }
  });

  it('refreshes from the school refresh cookie only', async () => {
    authService.refreshToken.mockResolvedValue({
      access_token: 'new-access',
      refresh_token: 'new-refresh',
      url: 'selanga.com',
      data: {},
    });

    const response = await request(app.getHttpServer())
      .post('/sekolah/school-uuid/auth/refresh')
      .set(
        'Cookie',
        'token-pegawai-refresh=employee-refresh; token-sekolah-refresh=school-refresh',
      )
      .expect(201);

    expect(authService.refreshToken).toHaveBeenCalledWith(
      'school-refresh',
      'school-uuid',
    );
    expect(response.headers['set-cookie']).toHaveLength(2);
  });
});
