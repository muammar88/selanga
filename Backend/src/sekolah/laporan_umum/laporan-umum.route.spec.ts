import {
  ExecutionContext,
  ForbiddenException,
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AdminLaporanUmumController } from '../../administrator/laporan_umum/laporan_umum.controller';
import { JwtAdminAuthGuard } from '../../administrator/common/guards/jwt-auth.guard';
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { LaporanUmumController } from './laporan_umum.controller';
import { LaporanUmumService } from './laporan_umum.service';

const SCHOOL_A = '550e8400-e29b-41d4-a716-446655440001';
const SCHOOL_B = '550e8400-e29b-41d4-a716-446655440002';

function setUser(
  context: ExecutionContext,
  user: Record<string, unknown> | null,
) {
  const http = context.switchToHttp();
  const req = http.getRequest<any>();
  if (!user) throw new UnauthorizedException();
  req.user = user;
  return true;
}

describe('laporan umum route separation and tenant contract', () => {
  let app: INestApplication;
  const report = jest.fn().mockResolvedValue({ total: 7 });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AdminLaporanUmumController, LaporanUmumController],
      providers: [
        { provide: LaporanUmumService, useValue: { getLaporanUmum: report } },
        SekolahTenantGuard,
      ],
    })
      .overrideGuard(JwtAdminAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest<any>();
          const role = req.get('x-admin-role');
          const grant = req.get('x-admin-grant');
          if (!role) return setUser(context, null);
          if (role !== 'ADMINISTRATOR' && grant !== 'laporan_umum') {
            throw new ForbiddenException('grant required');
          }
          return setUser(context, { id: 1, role });
        },
      })
      .overrideGuard(JwtSekolahAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest<any>();
          const uuid = req.get('x-school-uuid');
          if (!uuid) return setUser(context, null);
          return setUser(context, { id: 2, uuid, role: 'admin' });
        },
      })
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    report.mockClear();
  });

  it('serves administrator reports only through the administrator URL', async () => {
    await request(app.getHttpServer())
      .get(`/administrator/sekolah/${SCHOOL_A}/laporan-umum`)
      .set('x-admin-role', 'ADMINISTRATOR')
      .expect(200);
    await request(app.getHttpServer())
      .get(`/administrator/sekolah/${SCHOOL_A}/laporan-umum`)
      .set('x-admin-role', 'GROUP_USER')
      .set('x-admin-grant', 'laporan_umum')
      .expect(200);
    expect(report).toHaveBeenCalledTimes(2);
    expect(report).toHaveBeenCalledWith(SCHOOL_A, undefined, undefined);

    await request(app.getHttpServer())
      .get(`/administrator/sekolah/${SCHOOL_A}/laporan-umum`)
      .set('x-admin-role', 'GROUP_USER')
      .expect(403);
    expect(report).toHaveBeenCalledTimes(2);
  });

  it('keeps school reports tenant-scoped and rejects A with URL B', async () => {
    await request(app.getHttpServer())
      .get(`/sekolah/${SCHOOL_A}/laporan-umum`)
      .set('x-school-uuid', SCHOOL_A)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/sekolah/${SCHOOL_B}/laporan-umum`)
      .set('x-school-uuid', SCHOOL_A)
      .expect(403);
    expect(report).toHaveBeenCalledTimes(1);
  });

  it('rejects unauthenticated and invalid UUID requests', async () => {
    await request(app.getHttpServer())
      .get(`/sekolah/${SCHOOL_A}/laporan-umum`)
      .expect(401);
    await request(app.getHttpServer())
      .get(`/sekolah/not-a-uuid/laporan-umum`)
      .set('x-school-uuid', 'not-a-uuid')
      .expect(400);
    expect(report).not.toHaveBeenCalled();
  });
});
