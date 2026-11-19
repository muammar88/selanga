import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { MemoryCacheService } from 'src/common/service/memory-cache.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { TransformInterceptor } from 'src/common/interceptors/transform.interceptor';
import { AuthService } from 'src/sekolah/auth/auth.service';
import {
  JwtSekolahAuthGuard,
  SekolahAdminGuard,
} from 'src/sekolah/common/guards/jwt-auth.guard';
import { JwtSekolahStrategy } from 'src/sekolah/common/strategies/jwt.strategy';
import { PpdbController } from './ppdb.controller';
import { PpdbService } from './ppdb.service';

const SECRET = 'ppdb-download-test-secret';
const SCHOOL_UUID = '11111111-1111-4111-8111-111111111111';
const OTHER_UUID = '22222222-2222-4222-8222-222222222222';
const FILE_BYTES = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n',
  'ascii',
);

describe('PPDB authenticated file download HTTP', () => {
  let app: INestApplication;
  let ppdbService: {
    downloadPendaftarFile: jest.Mock;
  };

  const tokenFor = (uuid: string, role: 'admin' | 'pegawai') =>
    app.get(JwtService).sign(
      {
        id: role === 'admin' ? 1 : 7,
        uuid,
        role,
        username: role === 'admin' ? 'admin-uji' : 'pegawai-uji',
        name: 'Penguji',
      },
      { secret: SECRET },
    );

  const downloadRequest = (uuid: string, token?: string) => {
    let builder = request(app.getHttpServer()).get(
      `/sekolah/${uuid}/ppdb/10/pendaftar/25/berkas/legacy.pdf`,
    );
    if (token) builder = builder.set('Cookie', `token-sekolah=${token}`);
    return builder;
  };

  beforeAll(async () => {
    const authPrisma = {
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({
          jwt_secret_sekolah: SECRET,
        }),
      },
    };
    const authService = {
      findOneSekolah: jest.fn().mockResolvedValue({
        id: 1,
        name: 'Admin Uji',
        username: 'admin-uji',
        sekolah_id: 1,
      }),
      findOnePegawai: jest.fn().mockResolvedValue({
        id: 7,
        name: 'Pegawai Uji',
        username: 'pegawai-uji',
        sekolah_id: 1,
      }),
    };
    const cache = {
      get: jest.fn().mockReturnValue(null),
      set: jest.fn(),
    };
    ppdbService = {
      downloadPendaftarFile: jest.fn().mockResolvedValue({
        filename: 'legacy.pdf',
        mimeType: 'application/pdf',
        buffer: FILE_BYTES,
      }),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({
          secret: 'module-signing-secret',
        }),
      ],
      controllers: [PpdbController],
      providers: [
        JwtSekolahStrategy,
        JwtSekolahAuthGuard,
        SekolahAdminGuard,
        {
          provide: PpdbService,
          useValue: ppdbService,
        },
        {
          provide: ConfigService,
          useValue: {},
        },
        {
          provide: AuthService,
          useValue: authService,
        },
        {
          provide: PrismaService,
          useValue: authPrisma,
        },
        {
          provide: MemoryCacheService,
          useValue: cache,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalInterceptors(new TransformInterceptor());
    await app.init();
  });

  beforeEach(() => {
    ppdbService.downloadPendaftarFile.mockClear();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 401 without an authenticated school session', async () => {
    const response = await downloadRequest(SCHOOL_UUID);

    expect(response.status).toBe(401);
    expect(ppdbService.downloadPendaftarFile).not.toHaveBeenCalled();
  });

  it('returns 403 to an employee even when the tenant matches', async () => {
    const response = await downloadRequest(
      SCHOOL_UUID,
      tokenFor(SCHOOL_UUID, 'pegawai'),
    );

    expect(response.status).toBe(403);
    expect(ppdbService.downloadPendaftarFile).not.toHaveBeenCalled();
  });

  it('returns 403 to an admin token for another school route', async () => {
    const response = await downloadRequest(
      OTHER_UUID,
      tokenFor(SCHOOL_UUID, 'admin'),
    );

    expect(response.status).toBe(403);
    expect(ppdbService.downloadPendaftarFile).not.toHaveBeenCalled();
  });

  it('streams an authorized file as an attachment without JSON wrapping', async () => {
    const response = await downloadRequest(
      SCHOOL_UUID,
      tokenFor(SCHOOL_UUID, 'admin'),
    );

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('application/pdf');
    expect(response.headers['content-disposition']).toBe(
      'attachment; filename="legacy.pdf"',
    );
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(Buffer.from(response.body)).toEqual(FILE_BYTES);
    expect(ppdbService.downloadPendaftarFile).toHaveBeenCalledWith(
      SCHOOL_UUID,
      10,
      25,
      'legacy.pdf',
    );
  });
});
