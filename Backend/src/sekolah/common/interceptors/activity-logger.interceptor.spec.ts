import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  INestApplication,
  Logger,
  Patch,
  Post,
  Put,
  Req,
  UnauthorizedException,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_INTERCEPTOR, Reflector } from '@nestjs/core';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { firstValueFrom, of } from 'rxjs';
import request from 'supertest';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { AuthService, MobileJwtPayload } from 'src/mobile/auth/auth.service';
import { JwtMobileStrategy } from 'src/mobile/common/strategies/jwt.strategy';
import { SistemLogsService } from '../../sistem_logs/sistem-logs.service';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { ActivityLoggerInterceptor } from './activity-logger.interceptor';

@Injectable()
class TestAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const httpRequest = context.switchToHttp().getRequest();
    const role = httpRequest.headers['x-test-role'];

    if (!role) {
      throw new UnauthorizedException();
    }

    httpRequest.user = {
      id: Number(httpRequest.headers['x-test-user-id']),
      sekolah_id:
        httpRequest.headers['x-test-school-id'] === undefined
          ? undefined
          : Number(httpRequest.headers['x-test-school-id']),
      uuid: 'school-a',
      role,
      username: role === 'admin' ? 'admin-a' : 'pegawai-a',
      name: role === 'admin' ? 'Admin A' : 'Pegawai A',
    };

    return true;
  }
}

@Controller('sekolah/:sekolah_uuid')
@UseGuards(TestAuthGuard)
class ActivityLoggerTestController {
  @Get('daftar-kelas')
  findAll() {
    return { data: { list: [], total: 0 } };
  }

  @Post('daftar-kelas')
  create(@Body() body: Record<string, unknown>) {
    return {
      data: {
        id: 41,
        name: String(body.name || ''),
      },
    };
  }

  @Put('daftar-kelas/:id')
  update(@Body() body: Record<string, unknown>) {
    return {
      data: {
        id: 41,
        name: String(body.name || ''),
      },
    };
  }

  @Patch('pengaturan-umum/meta')
  updateMeta() {
    return { data: { id: 17, name: 'Sekolah A' } };
  }

  @Post('pengaturan-umum')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'logo', maxCount: 1 }]))
  uploadMultipart(@Body() body: Record<string, unknown> = {}) {
    return { data: { id: 17, name: String(body.name || '') } };
  }

  @Post('daftar-kelas/gagal')
  fail() {
    throw new BadRequestException('Data tidak valid');
  }

  @Post('auth/login')
  login() {
    return { data: { access_token: 'dummy-session-token' } };
  }

  @Post('auth/refresh')
  refresh() {
    return { data: { access_token: 'dummy-new-session-token' } };
  }

  @Delete('daftar-kelas/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove() {
    return;
  }
}

@Controller('mobile/:uuid')
@UseGuards(TestAuthGuard)
class MobileActivityLoggerTestController {
  @Post('absensi-siswa/scan')
  scan() {
    return { data: { id: 88, name: 'Siswa A' } };
  }
}

@Controller('public')
class PublicActivityLoggerTestController {
  @Post('ppdb')
  register() {
    return { data: { id: 99, name: 'Pendaftar A' } };
  }
}

@Controller('sekolah/:sekolah_uuid/logs')
@UseGuards(TestAuthGuard)
class ActivityLoggerReadTestController {
  constructor(private readonly sistemLogsService: SistemLogsService) {}

  @Get()
  findAll(@Req() req: any) {
    return this.sistemLogsService.findAll(
      req.user.sekolah_id,
      undefined,
      1,
      10,
    );
  }
}

describe('ActivityLoggerInterceptor', () => {
  let prisma: MockPrismaService;
  let app: INestApplication;

  const createTestApp = async () => {
    prisma = createPrismaMock();
    prisma.$transaction.mockImplementation(async (operations: any) =>
      Promise.all(operations),
    );
    prisma.logs.create.mockResolvedValue({ id: 1 } as any);

    const moduleRef = await Test.createTestingModule({
      controllers: [
        ActivityLoggerTestController,
        MobileActivityLoggerTestController,
        PublicActivityLoggerTestController,
        ActivityLoggerReadTestController,
      ],
      providers: [
        TestAuthGuard,
        SistemLogsService,
        AuditLogService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: APP_INTERCEPTOR,
          useClass: ActivityLoggerInterceptor,
        },
      ],
    }).compile();

    const nestApp = moduleRef.createNestApplication();
    await nestApp.init();
    return nestApp;
  };

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
    jest.restoreAllMocks();
  });

  const authorize = (
    requestBuilder: request.Test,
    role: 'admin' | 'pegawai' = 'admin',
  ) =>
    requestBuilder
      .set('x-test-role', role)
      .set('x-test-user-id', role === 'admin' ? '17' : '29')
      .set('x-test-school-id', '17');

  it('records one CREATE with the authenticated tenant, actor, module, and target', async () => {
    const response = await authorize(
      request(app.getHttpServer())
        .post('/sekolah/school-a/daftar-kelas')
        .send({
          name: 'Kelas X',
          password: 'dummy-password',
          settings: {
            nested: [{ access_token: 'dummy-access-token' }, { safe: 'ok' }],
          },
        }),
    ).expect(201);

    expect(response.body).toEqual({
      data: { id: 41, name: 'Kelas X' },
    });
    expect(prisma.logs.create).toHaveBeenCalledTimes(1);

    const createCall = prisma.logs.create.mock.calls[0][0];
    expect(createCall.data).toMatchObject({
      sekolah_id: 17,
      user_id: null,
      action: 'CREATE',
      module: 'Daftar Kelas',
      description: expect.stringContaining(
        'Admin Sekolah "Admin A" menambahkan data "Kelas X"',
      ),
      meta: {
        actor: { name: 'Admin A', role: 'Admin Sekolah' },
        target: { id: 41, name: 'Kelas X' },
        status: 'SUCCESS',
        body: {
          name: 'Kelas X',
          password: '****',
          settings: {
            nested: [{ access_token: '****' }, { safe: 'ok' }],
          },
        },
      },
    });
    expect(JSON.stringify(createCall.data.meta)).not.toContain(
      'dummy-access-token',
    );
    expect(JSON.stringify(createCall.data.meta)).not.toContain(
      'dummy-password',
    );
  });

  it('makes a created log readable through the school log service', async () => {
    const persistedLogs: any[] = [];
    prisma.logs.create.mockImplementation(async ({ data }) => {
      const log = {
        id: persistedLogs.length + 1,
        ...data,
        created_at: new Date('2026-11-25T03:00:00.000Z'),
      };
      persistedLogs.push(log);
      return log;
    });
    prisma.logs.findMany.mockImplementation(async () => persistedLogs);
    prisma.logs.count.mockResolvedValue(0);

    await authorize(
      request(app.getHttpServer())
        .post('/sekolah/school-a/daftar-kelas')
        .send({ name: 'Kelas Bisa Dibaca' }),
    ).expect(201);

    prisma.logs.count.mockResolvedValue(persistedLogs.length);
    const response = await authorize(
      request(app.getHttpServer()).get('/sekolah/school-a/logs'),
    ).expect(200);

    expect(response.body.data.list).toEqual([
      expect.objectContaining({
        sekolah_id: 17,
        action: 'CREATE',
        module: 'Daftar Kelas',
        description: expect.stringContaining('Kelas Bisa Dibaca'),
      }),
    ]);
    expect(prisma.logs.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ sekolah_id: 17 }),
      }),
    );
  });

  it('records PUT and nested PATCH actions as a single UPDATE each', async () => {
    await authorize(
      request(app.getHttpServer())
        .put('/sekolah/school-a/daftar-kelas/41')
        .send({ name: 'Kelas XI' }),
    ).expect(200);

    expect(prisma.logs.create).toHaveBeenCalledTimes(1);
    expect(prisma.logs.create.mock.calls[0][0].data).toMatchObject({
      action: 'UPDATE',
      module: 'Daftar Kelas',
      meta: {
        target: { id: 41, name: 'Kelas XI' },
      },
    });

    jest.clearAllMocks();

    await authorize(
      request(app.getHttpServer())
        .patch('/sekolah/school-a/pengaturan-umum/meta')
        .send({ hero: { title: 'Beranda' } }),
    ).expect(200);

    expect(prisma.logs.create).toHaveBeenCalledTimes(1);
    expect(prisma.logs.create.mock.calls[0][0].data).toMatchObject({
      action: 'UPDATE',
      module: 'Pengaturan Umum',
      meta: {
        target: { id: 17, name: 'Sekolah A' },
        body: { hero: { title: 'Beranda' } },
      },
    });
  });

  it('keeps multipart metadata valid and masks secrets', async () => {
    await authorize(
      request(app.getHttpServer())
        .post('/sekolah/school-a/pengaturan-umum')
        .field('name', 'Sekolah A')
        .field('access_token', 'dummy-access-token')
        .attach('logo', Buffer.from('dummy-binary-image'), {
          filename: 'dummy.png',
          contentType: 'image/png',
        }),
    ).expect(201);

    const data = prisma.logs.create.mock.calls[0][0].data;
    expect(data.meta).toMatchObject({
      body: {
        name: 'Sekolah A',
        access_token: '****',
      },
    });
    expect(JSON.stringify(data.meta)).not.toContain('dummy-access-token');
    expect(JSON.stringify(data.meta)).not.toContain('dummy-binary-image');
  });

  it('uses the employee id without confusing it with the school id', async () => {
    await authorize(
      request(app.getHttpServer())
        .post('/sekolah/school-a/daftar-kelas')
        .send({ name: 'Kelas Pegawai' }),
      'pegawai',
    ).expect(201);

    expect(prisma.logs.create.mock.calls[0][0].data).toMatchObject({
      sekolah_id: 17,
      user_id: 29,
      description: expect.stringContaining('Pegawai "Pegawai A"'),
      meta: {
        actor: { name: 'Pegawai A', role: 'Pegawai' },
      },
    });
  });

  it('does not create success logs for failed operations or requests without a tenant', async () => {
    await request(app.getHttpServer())
      .post('/sekolah/school-a/daftar-kelas')
      .send({ name: 'Tanpa Autentikasi' })
      .expect(401);
    expect(prisma.logs.create).not.toHaveBeenCalled();

    await authorize(
      request(app.getHttpServer()).post('/sekolah/school-a/daftar-kelas/gagal'),
    ).expect(400);
    expect(prisma.logs.create).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .post('/sekolah/school-a/daftar-kelas')
      .set('x-test-role', 'pegawai')
      .set('x-test-user-id', '29')
      .send({ name: 'Tanpa Tenant' })
      .expect(201);
    expect(prisma.logs.create).not.toHaveBeenCalled();
  });

  it('audits authenticated mobile mutations but not public mutations', async () => {
    await authorize(
      request(app.getHttpServer())
        .post('/mobile/school-a/absensi-siswa/scan')
        .send({ siswa_id: 88 }),
      'pegawai',
    ).expect(201);

    expect(prisma.logs.create).toHaveBeenCalledTimes(1);
    expect(prisma.logs.create.mock.calls[0][0].data).toMatchObject({
      sekolah_id: 17,
      user_id: 29,
      action: 'CREATE',
      module: 'Absensi Siswa',
      description: expect.stringContaining('Pegawai "Pegawai A"'),
      meta: {
        actor: {
          name: 'Pegawai A',
          role: 'Pegawai',
        },
      },
    });
    expect(
      JSON.stringify(prisma.logs.create.mock.calls[0][0].data),
    ).not.toContain('Sistem');

    jest.clearAllMocks();
    await request(app.getHttpServer())
      .post('/public/ppdb')
      .send({ name: 'Pendaftar A' })
      .expect(201);

    expect(prisma.logs.create).not.toHaveBeenCalled();
  });

  it('logs the identity returned by the real mobile strategy as Pegawai', async () => {
    const payload: MobileJwtPayload = {
      user_id: 29,
      user_uuid: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      school_id: 17,
      school_uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      username: 'pegawai-a',
      name: 'Pegawai A',
      token_type: 'access',
      jti: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    };
    const authService = {
      isAccessSessionActive: jest.fn().mockResolvedValue(true),
      findPegawaiByTokenIdentity: jest.fn().mockResolvedValue({
        id: 29,
        uuid: payload.user_uuid,
        username: payload.username,
        name: payload.name,
        status_aktif: 'aktif',
        sekolah_id: 17,
        sekolah: {
          id: 17,
          uuid: payload.school_uuid,
          name: 'Sekolah A',
          logo: null,
          primary_color: '#0f2155',
          secondary_color: '#ffffff',
        },
      }),
    };
    const config = {
      get: (key: string) =>
        ({
          JWT_SECRET_MOBILE: 'access-secret-mobile-123',
          JWT_REFRESH_SECRET_MOBILE: 'refresh-secret-mobile-456',
        })[key],
    } as ConfigService;
    const mobileUser = await new JwtMobileStrategy(
      config,
      authService as unknown as AuthService,
    ).validate(payload);
    const interceptor = new ActivityLoggerInterceptor(
      new AuditLogService(prisma as unknown as PrismaService),
      new Reflector(),
    );
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'POST',
          url: '/mobile/school-a/absensi-siswa/scan',
          body: { siswa_id: 88 },
          params: {},
          user: mobileUser,
        }),
      }),
      getHandler: () => function testHandler() {},
    } as unknown as ExecutionContext;

    await firstValueFrom(
      interceptor.intercept(context, {
        handle: () => of({ data: { id: 88, name: 'Siswa A' } }),
      }),
    );

    expect(prisma.logs.create.mock.calls[0][0].data).toMatchObject({
      sekolah_id: 17,
      user_id: 29,
      description: expect.stringContaining('Pegawai "Pegawai A"'),
      meta: {
        actor: {
          name: 'Pegawai A',
          role: 'Pegawai',
        },
      },
    });
  });

  it('does not recursively log login and does not audit GET requests', async () => {
    await authorize(
      request(app.getHttpServer())
        .post('/sekolah/school-a/auth/login')
        .send({ username: 'admin-a', password: 'dummy-password' }),
    ).expect(201);
    await authorize(
      request(app.getHttpServer())
        .post('/sekolah/school-a/auth/refresh')
        .send({}),
    ).expect(201);
    await authorize(
      request(app.getHttpServer()).get('/sekolah/school-a/daftar-kelas'),
    ).expect(200);

    expect(prisma.logs.create).not.toHaveBeenCalled();
  });

  it('keeps the successful response when audit persistence fails without leaking the error', async () => {
    const logger = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    prisma.logs.create.mockRejectedValue({
      code: 'P2000',
      message: 'dummy-secret-in-storage-error',
    });

    await authorize(
      request(app.getHttpServer())
        .post('/sekolah/school-a/daftar-kelas')
        .send({ name: 'Kelas Audit Gagal' }),
    ).expect(201);

    expect(prisma.logs.create).toHaveBeenCalledTimes(1);
    expect(logger).toHaveBeenCalledWith(
      expect.stringContaining(
        'Gagal menyimpan log [CREATE/Daftar Kelas]: P2000',
      ),
    );
    expect(logger.mock.calls.flat().join(' ')).not.toContain('dummy-secret');
  });

  it('audits DELETE without changing its empty response', async () => {
    await authorize(
      request(app.getHttpServer()).delete('/sekolah/school-a/daftar-kelas/41'),
    ).expect(204);

    expect(prisma.logs.create).toHaveBeenCalledTimes(1);
    expect(prisma.logs.create.mock.calls[0][0].data).toMatchObject({
      action: 'DELETE',
      meta: { target: { id: '41' } },
    });
  });

  it('waits for audit persistence before completing the observable', async () => {
    const interceptor = new ActivityLoggerInterceptor(
      new AuditLogService(prisma as unknown as PrismaService),
      new Reflector(),
    );
    let finishCreate: (() => void) | undefined;
    prisma.logs.create.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishCreate = () => resolve({ id: 1 } as any);
        }),
    );

    const requestContext = {
      method: 'POST',
      url: '/sekolah/school-a/daftar-kelas',
      body: {
        name: 'Kelas Tunggu Audit',
        settings: {
          nested_token: 'dummy-nested-token',
          values: [{ safe: 'ok' }],
        },
      },
      params: {},
      user: {
        id: 17,
        sekolah_id: 17,
        role: 'admin',
        name: 'Admin A',
        username: 'admin-a',
      },
    };
    const context = {
      switchToHttp: () => ({
        getRequest: () => requestContext,
      }),
      getHandler: () => function testHandler() {},
    } as unknown as ExecutionContext;
    let settled = false;
    const responsePromise = firstValueFrom(
      interceptor.intercept(context, {
        handle: () => of({ data: { id: 42, name: 'Kelas Tunggu Audit' } }),
      }),
    ).finally(() => {
      settled = true;
    });

    await new Promise<void>((resolve) => setImmediate(resolve));

    expect(prisma.logs.create).toHaveBeenCalledTimes(1);
    expect(settled).toBe(false);

    finishCreate?.();
    await expect(responsePromise).resolves.toEqual({
      data: { id: 42, name: 'Kelas Tunggu Audit' },
    });
    expect(settled).toBe(true);
    expect(requestContext.body).toEqual({
      name: 'Kelas Tunggu Audit',
      settings: {
        nested_token: 'dummy-nested-token',
        values: [{ safe: 'ok' }],
      },
    });
  });

  it('keeps administrator scope while recording the target school id', async () => {
    const interceptor = new ActivityLoggerInterceptor(
      new AuditLogService(prisma as unknown as PrismaService),
      new Reflector(),
    );
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'PUT',
          url: '/sekolah/42',
          body: { name: 'Sekolah Tujuan' },
          params: { id: '42' },
          user: { id: 7, username: 'platform', fullname: 'Admin Platform' },
        }),
      }),
      getHandler: () => function testHandler() {},
    } as unknown as ExecutionContext;

    await firstValueFrom(
      interceptor.intercept(context, {
        handle: () => of({ data: { id: 42, name: 'Sekolah Tujuan' } }),
      }),
    );

    expect(prisma.logs.create.mock.calls[0][0].data).toMatchObject({
      scope: 'ADMINISTRATOR',
      actor_type: 'ADMINISTRATOR',
      actor_id: 7,
      sekolah_id: 42,
      module: 'Sekolah',
    });
  });
});
