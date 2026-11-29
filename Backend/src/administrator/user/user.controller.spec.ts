import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { AdminAccessPolicyService } from '../common/admin-access-policy.service';
import { JwtAdminStrategy } from '../common/strategies/jwt.strategy';
import { UserController } from './user.controller';
import { UserService } from './user.service';

type CrudMethod = 'create' | 'findAll' | 'findOne' | 'update' | 'remove';

interface Endpoint {
  method: 'post' | 'get' | 'patch' | 'delete';
  path: string;
  serviceMethod: CrudMethod;
  serviceArgs: unknown[];
  successStatus: number;
  successBody: string;
  body?: Record<string, unknown>;
}

describe('UserController HTTP authentication', () => {
  const adminJwtSecret = 'dummy-admin-jwt-secret-for-user-controller-test';
  const schoolJwtSecret = 'dummy-school-jwt-secret-for-user-controller-test';
  const mobileJwtSecret = 'dummy-mobile-jwt-secret-for-user-controller-test';
  const jwtService = new JwtService();

  const adminAccount = {
    id: 42,
    fullname: 'Administrator Uji',
    username: 'admin-uji',
    password: 'dummy-password-hash',
    security_version: 2,
    is_active: true,
    system_role: 'ADMINISTRATOR',
    group_id: null,
    adminGroup: null,
    two_factor_enabled_at: null,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    updated_at: new Date('2026-01-01T00:00:00.000Z'),
  };
  const adminPayload = {
    sub: adminAccount.id,
    username: adminAccount.username,
    fullname: adminAccount.fullname,
    type: 'access',
    aud: 'selanga-administrator',
    iss: 'selanga-api',
    ver: adminAccount.security_version,
    mfa: false,
    auth_method: 'password',
  };

  const validAdminToken = jwtService.sign(adminPayload, {
    secret: adminJwtSecret,
    expiresIn: '5m',
  });
  const wrongSignatureToken = jwtService.sign(adminPayload, {
    secret: 'different-dummy-admin-signing-secret',
    expiresIn: '5m',
  });
  const expiredAdminToken = jwtService.sign(
    {
      ...adminPayload,
      iat: 1_000,
      exp: 1_001,
    },
    { secret: adminJwtSecret },
  );
  const malformedToken = 'this-is-not-a-valid-jwt';
  const schoolToken = jwtService.sign(
    {
      id: 17,
      sekolah_id: 17,
      uuid: 'school-uuid',
      role: 'admin',
      username: adminAccount.username,
      name: 'Sekolah Uji',
    },
    { secret: schoolJwtSecret, expiresIn: '5m' },
  );
  const mobileToken = jwtService.sign(
    {
      user_id: 99,
      user_uuid: 'employee-uuid',
      school_id: 17,
      school_uuid: 'school-uuid',
      username: adminAccount.username,
      name: 'Pegawai Uji',
      token_type: 'access',
      jti: 'session-id',
    },
    { secret: mobileJwtSecret, expiresIn: '5m' },
  );

  const service = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    findOneByUsername: jest.fn(),
    findOneById: jest.fn(),
  };
  const crudMethods: CrudMethod[] = [
    'create',
    'findAll',
    'findOne',
    'update',
    'remove',
  ];
  const endpoints: Endpoint[] = [
    {
      method: 'post',
      path: '/user',
      serviceMethod: 'create',
      serviceArgs: [
        {
          fullname: 'Pengguna Uji',
          username: 'pengguna-uji',
          groupId: 1,
          password: 'password-uji-123',
        },
        expect.objectContaining({ id: 42, username: 'admin-uji' }),
      ],
      successStatus: 201,
      successBody: 'created user',
      body: {
        fullname: 'Pengguna Uji',
        username: 'pengguna-uji',
        groupId: 1,
        password: 'password-uji-123',
      },
    },
    {
      method: 'get',
      path: '/user',
      serviceMethod: 'findAll',
      serviceArgs: [
        {
          search: undefined,
          page: undefined,
          limit: undefined,
          includeInactive: false,
        },
      ],
      successStatus: 200,
      successBody: 'all users',
    },
    {
      method: 'get',
      path: '/user/1',
      serviceMethod: 'findOne',
      serviceArgs: [1],
      successStatus: 200,
      successBody: 'user #1',
    },
    {
      method: 'patch',
      path: '/user/1',
      serviceMethod: 'update',
      serviceArgs: [
        1,
        { fullname: 'Nama Baru' },
        expect.objectContaining({ id: 42, username: 'admin-uji' }),
      ],
      successStatus: 200,
      successBody: 'updated user #1',
      body: { fullname: 'Nama Baru' },
    },
    {
      method: 'delete',
      path: '/user/1',
      serviceMethod: 'remove',
      serviceArgs: [
        1,
        expect.objectContaining({ id: 42, username: 'admin-uji' }),
      ],
      successStatus: 200,
      successBody: 'removed user #1',
    },
  ];

  let app: INestApplication;

  const useServiceDefaults = () => {
    service.create.mockReturnValue(endpoints[0].successBody);
    service.findAll.mockReturnValue(endpoints[1].successBody);
    service.findOne.mockReturnValue(endpoints[2].successBody);
    service.update.mockReturnValue(endpoints[3].successBody);
    service.remove.mockReturnValue(endpoints[4].successBody);
    service.findOneByUsername.mockResolvedValue(adminAccount);
    service.findOneById.mockResolvedValue(adminAccount);
  };

  const cookieHeader = (cookies: Record<string, string>) =>
    Object.entries(cookies)
      .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
      .join('; ');

  const callEndpoint = (
    endpoint: Endpoint,
    cookies?: Record<string, string>,
  ) => {
    const server = request(app.getHttpServer() as App);
    let pendingRequest: request.Test;

    switch (endpoint.method) {
      case 'post':
        pendingRequest = server
          .post(endpoint.path)
          .send(endpoint.body ?? {});
        break;
      case 'get':
        pendingRequest = server.get(endpoint.path);
        break;
      case 'patch':
        pendingRequest = server
          .patch(endpoint.path)
          .send(endpoint.body ?? {});
        break;
      case 'delete':
        pendingRequest = server.delete(endpoint.path);
        break;
    }

    return cookies
      ? pendingRequest.set('Cookie', cookieHeader(cookies))
      : pendingRequest;
  };

  const expectCrudNotCalled = () => {
    for (const method of crudMethods) {
      expect(service[method]).not.toHaveBeenCalled();
    }
  };

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [UserController],
      providers: [
        JwtAdminAuthGuard,
        JwtAdminStrategy,
        { provide: UserService, useValue: service },
        {
          provide: AdminAccessPolicyService,
          useValue: { assertAllowed: jest.fn().mockResolvedValue({}) },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) =>
              key === 'JWT_SECRET' ? adminJwtSecret : undefined,
            ),
          },
        },
      ],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useServiceDefaults();
  });

  const invalidCredentialCases: Array<{
    name: string;
    cookies?: Record<string, string>;
    adminMissing?: boolean;
  }> = [
    { name: 'without an administrator token' },
    {
      name: 'with a malformed administrator token',
      cookies: { 'token-admin': malformedToken },
    },
    {
      name: 'with an administrator token using the wrong signature',
      cookies: { 'token-admin': wrongSignatureToken },
    },
    {
      name: 'with an expired administrator token',
      cookies: { 'token-admin': expiredAdminToken },
    },
    {
      name: 'when the signed administrator account no longer exists',
      cookies: { 'token-admin': validAdminToken },
      adminMissing: true,
    },
    {
      name: 'with only a school token cookie',
      cookies: { 'token-sekolah': schoolToken },
    },
    {
      name: 'with only a mobile token cookie',
      cookies: { 'token-mobile': mobileToken },
    },
    {
      name: 'with a school token copied into the administrator cookie',
      cookies: { 'token-admin': schoolToken },
    },
    {
      name: 'with a mobile token copied into the administrator cookie',
      cookies: { 'token-admin': mobileToken },
    },
  ];

  it.each(invalidCredentialCases)(
    'rejects every endpoint $name before calling CRUD',
    async ({ cookies, adminMissing }) => {
      if (adminMissing) {
        service.findOneById.mockResolvedValue(null);
      }

      for (const endpoint of endpoints) {
        await callEndpoint(endpoint, cookies).expect(401);
      }

      expectCrudNotCalled();

      if (adminMissing) {
        expect(service.findOneById).toHaveBeenCalledTimes(
          endpoints.length,
        );
      }
    },
  );

  it.each(endpoints)(
    'allows a valid administrator to reach $method $path',
    async (endpoint) => {
      const response = await callEndpoint(endpoint, {
        'token-admin': validAdminToken,
      }).expect(endpoint.successStatus);

      expect(response.text).toBe(endpoint.successBody);
      expect(service[endpoint.serviceMethod]).toHaveBeenCalledTimes(1);
      expect(service[endpoint.serviceMethod]).toHaveBeenCalledWith(
        ...endpoint.serviceArgs,
      );
      expect(service.findOneById).toHaveBeenCalledTimes(1);
      expect(service.findOneById).toHaveBeenCalledWith(adminAccount.id);

      for (const method of crudMethods) {
        if (method !== endpoint.serviceMethod) {
          expect(service[method]).not.toHaveBeenCalled();
        }
      }
    },
  );
});
