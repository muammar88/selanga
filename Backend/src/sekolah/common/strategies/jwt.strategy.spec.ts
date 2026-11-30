import {
  Controller,
  Get,
  INestApplication,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../../auth/auth.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { MemoryCacheService } from '../../../common/service/memory-cache.service';
import { PegawaiController } from '../../pegawai/pegawai.controller';
import { PegawaiService } from '../../pegawai/pegawai.service';
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
} from '../guards/jwt-auth.guard';
import { JWTPegawaiAuthGuard } from '../guards/jwt-pegawai-auth.guard';
import { JwtSekolahStrategy } from './jwt.strategy';
import { DashboardPegawaiController } from '../../dashboard_pegawai/dashboard_pegawai.controller';
import { DashboardPegawaiService } from '../../dashboard_pegawai/dashboard_pegawai.service';
import { ProfilPegawaiController } from '../../profil_pegawai/profil_pegawai.controller';
import { ProfilPegawaiService } from '../../profil_pegawai/profil_pegawai.service';
import { UpdateProfileController } from '../../../update_profile/update-profile.controller';
import { UpdateProfileService } from '../../../update_profile/update-profile.service';
import { AuthPegawaiService } from '../../auth_pegawai/auth_pegawai.service';
import { AdminSessionService } from '../../../administrator/auth/admin-session.service';
import { JwtAdminAuthGuard } from '../../../administrator/common/guards/jwt-auth.guard';

const SCHOOL_UUID = '550e8400-e29b-41d4-a716-446655440000';
const SECRET = 'school-session-regression-test';

@Controller('sekolah/:sekolah_uuid')
class SessionProbeController {
  @Get('siswa')
  @UseGuards(JwtSekolahAuthGuard)
  siswa(@Req() req: any) {
    return { role: req.user.role };
  }
}

describe('School and employee session selection', () => {
  let app: INestApplication;
  const jwt = new JwtService();
  const findAll = jest.fn().mockResolvedValue({ data: { list: [], total: 0 } });
  const dashboard = jest.fn().mockResolvedValue({ role: 'pegawai' });
  const updatePegawai = jest.fn().mockResolvedValue({
    access_token: 'new-employee-access',
    refresh_token: 'new-employee-refresh',
    data: {},
  });

  function token(
    role: 'admin' | 'pegawai',
    expiresIn = 300,
    uuid = SCHOOL_UUID,
  ) {
    return jwt.sign(
      { role, uuid, username: role, name: role },
      { secret: SECRET, expiresIn },
    );
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [
        PegawaiController,
        SessionProbeController,
        DashboardPegawaiController,
        ProfilPegawaiController,
        UpdateProfileController,
      ],
      providers: [
        JwtSekolahStrategy,
        JwtSekolahAuthGuard,
        JWTPegawaiAuthGuard,
        SekolahTenantGuard,
        { provide: ConfigService, useValue: {} },
        { provide: JwtService, useValue: jwt },
        { provide: PegawaiService, useValue: { findAll } },
        {
          provide: DashboardPegawaiService,
          useValue: { getDashboardStatsAndActivities: dashboard },
        },
        {
          provide: ProfilPegawaiService,
          useValue: { getProfile: jest.fn().mockResolvedValue({ id: 2 }) },
        },
        { provide: UpdateProfileService, useValue: { updatePegawai } },
        {
          provide: AdminSessionService,
          useValue: { setSessionCookies: jest.fn() },
        },
        {
          provide: AuthPegawaiService,
          useValue: {
            getCookieDomain: jest.fn().mockResolvedValue('.school.example'),
          },
        },
        {
          provide: AuthService,
          useValue: {
            findOneSekolah: jest
              .fn()
              .mockResolvedValue({ id: 1, username: 'admin', name: 'Admin' }),
            findOnePegawai: jest.fn().mockResolvedValue({
              id: 2,
              sekolah_id: 1,
              username: 'pegawai',
              name: 'Pegawai',
            }),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            sekolah: {
              findUnique: jest
                .fn()
                .mockResolvedValue({ jwt_secret_sekolah: SECRET }),
            },
          },
        },
        {
          provide: MemoryCacheService,
          useValue: { get: () => undefined, set: jest.fn() },
        },
      ],
    })
      .overrideGuard(JwtAdminAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });
  beforeEach(() => {
    findAll.mockClear();
    dashboard.mockClear();
    updatePegawai.mockClear();
  });

  it.each(['expired', 'malformed', 'other tenant', 'valid'])(
    'uses the school session for both lists with an %s employee cookie',
    async (state) => {
      const employee =
        state === 'malformed'
          ? 'invalid'
          : token(
              'pegawai',
              state === 'expired' ? -60 : 300,
              state === 'other tenant' ? 'another-school' : SCHOOL_UUID,
            );
      const cookie = `token-sekolah=${token('admin')}; token-pegawai=${employee}`;
      const siswa = await request(app.getHttpServer())
        .get(`/sekolah/${SCHOOL_UUID}/siswa?search=&limit=10&page=1`)
        .set('Cookie', cookie)
        .expect(200);
      expect(siswa.body.role).toBe('admin');
      await request(app.getHttpServer())
        .get(`/sekolah/${SCHOOL_UUID}/pegawai?search=&limit=10&page=1`)
        .set('Cookie', cookie)
        .expect(200);
      expect(findAll).toHaveBeenCalledWith(1, '', 1, 10);
    },
  );

  it('preserves the employee identity on employee-only routes with both cookies', async () => {
    const response = await request(app.getHttpServer())
      .get(`/pegawai/${SCHOOL_UUID}/dashboard`)
      .set(
        'Cookie',
        `token-sekolah=${token('admin')}; token-pegawai=${token('pegawai')}`,
      )
      .expect(200);
    expect(response.body.data.role).toBe('pegawai');
    expect(dashboard).toHaveBeenCalledWith(2, 1);
  });

  it('rejects an expired employee session on employee-only routes despite a valid admin session', async () => {
    await request(app.getHttpServer())
      .get(`/pegawai/${SCHOOL_UUID}/dashboard`)
      .set(
        'Cookie',
        `token-sekolah=${token('admin')}; token-pegawai=${token('pegawai', -60)}`,
      )
      .expect(401);
  });

  it('does not allow an admin-only session into employee-only routes', async () => {
    await request(app.getHttpServer())
      .get(`/pegawai/${SCHOOL_UUID}/dashboard`)
      .set('Cookie', `token-sekolah=${token('admin')}`)
      .expect(401);
  });

  it('preserves tenant isolation for the employee list', async () => {
    await request(app.getHttpServer())
      .get(`/sekolah/${SCHOOL_UUID}/pegawai`)
      .set('Cookie', `token-sekolah=${token('admin', 300, 'another-school')}`)
      .expect(403);
    expect(findAll).not.toHaveBeenCalled();
  });

  it('rejects a school session when the URL UUID belongs to another tenant', async () => {
    await request(app.getHttpServer())
      .get(`/sekolah/${SCHOOL_UUID}/siswa`)
      .set(
        'Cookie',
        `token-sekolah=${token('admin', 300, 'another-school-uuid')}`,
      )
      .expect(403);
  });

  it('requires authentication before querying employees', async () => {
    await request(app.getHttpServer())
      .get(`/sekolah/${SCHOOL_UUID}/pegawai`)
      .expect(401);
    expect(findAll).not.toHaveBeenCalled();
  });

  it.each(['pegawai', 'siswa'])(
    'does not use an employee cookie for the school %s route',
    async (path) => {
      await request(app.getHttpServer())
        .get(`/sekolah/${SCHOOL_UUID}/${path}`)
        .set('Cookie', `token-pegawai=${token('pegawai')}`)
        .expect(401);
      expect(findAll).not.toHaveBeenCalled();
    },
  );

  it.each(['pegawai', 'siswa'])(
    'does not substitute an employee session for an expired school session on %s',
    async (path) => {
      await request(app.getHttpServer())
        .get(`/sekolah/${SCHOOL_UUID}/${path}`)
        .set(
          'Cookie',
          `token-sekolah=${token('admin', -60)}; token-pegawai=${token('pegawai')}`,
        )
        .expect(401);
      expect(findAll).not.toHaveBeenCalled();
    },
  );

  it.each(['dashboard', 'profil'])(
    'rejects an employee session for a different school on %s',
    async (path) => {
      await request(app.getHttpServer())
        .get(`/pegawai/another-school/${path}`)
        .set('Cookie', `token-pegawai=${token('pegawai')}`)
        .expect(403);
      expect(dashboard).not.toHaveBeenCalled();
    },
  );

  it('updates the employee profile through its own endpoint and only renews employee cookies', async () => {
    const response = await request(app.getHttpServer())
      .put(`/pegawai/${SCHOOL_UUID}/profil`)
      .set(
        'Cookie',
        `token-sekolah=${token('admin')}; token-pegawai=${token('pegawai')}`,
      )
      .send({ name: 'Updated' })
      .expect(200);
    expect(updatePegawai).toHaveBeenCalledWith(
      1,
      2,
      { name: 'Updated' },
      { uuid: SCHOOL_UUID, role: 'pegawai' },
    );
    const cookies = (
      response.headers['set-cookie'] as unknown as string[]
    ).filter((cookie) => !cookie.includes('Expires=Thu, 01 Jan 1970'));
    expect(cookies).toHaveLength(2);
    expect(cookies[0]).toMatch(/^token-pegawai=/);
    expect(cookies[1]).toMatch(/^token-pegawai-refresh=/);
    expect(
      cookies.every((cookie) => cookie.includes('Domain=.school.example')),
    ).toBe(true);
  });
});
