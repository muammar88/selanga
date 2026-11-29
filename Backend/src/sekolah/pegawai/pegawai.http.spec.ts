import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { ExtractJwt, Strategy } from 'passport-jwt';
import sharp from 'sharp';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { PegawaiController } from './pegawai.controller';
import { PegawaiService } from './pegawai.service';

const JWT_SECRET = 'pegawai-http-test-secret-123456';
const SCHOOL_UUID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTHER_SCHOOL_UUID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

class TestJwtSekolahStrategy extends PassportStrategy(Strategy, 'jwt-sekolah') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: { cookies?: Record<string, string> }) =>
          req?.cookies?.['token-sekolah'] ?? null,
      ]),
      secretOrKey: JWT_SECRET,
      ignoreExpiration: false,
    });
  }

  validate(payload: Record<string, unknown>) {
    return {
      id: payload.school_id,
      sekolah_id: payload.school_id,
      uuid: payload.uuid,
      role: payload.role,
      username: payload.username,
      name: payload.name,
    };
  }
}

describe('Pegawai multipart HTTP contract', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const pegawaiService = {
    create: jest.fn(),
    toResponse: jest.fn((pegawai) => pegawai),
  };

  function token(role: 'admin' | 'pegawai', uuid = SCHOOL_UUID) {
    return jwtService.sign(
      {
        id: role === 'admin' ? 10 : 7,
        school_id: 10,
        uuid,
        role,
        username: role,
        name: role,
      },
      { secret: JWT_SECRET, expiresIn: '5m' },
    );
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [PegawaiController],
      providers: [
        TestJwtSekolahStrategy,
        JwtSekolahAuthGuard,
        { provide: PegawaiService, useValue: pegawaiService },
      ],
    }).compile();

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
    pegawaiService.create.mockResolvedValue({
      id: 12,
      name: 'Pegawai Baru',
      photo: '/public/sekolah/10/pegawai/new.webp',
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('accepts admin multipart fields and a valid image', async () => {
    const photo = await sharp({
      create: {
        width: 120,
        height: 90,
        channels: 3,
        background: '#ffffff',
      },
    })
      .png()
      .toBuffer();

    const response = await request(app.getHttpServer())
      .post(`/sekolah/${SCHOOL_UUID}/pegawai`)
      .set('Cookie', `token-sekolah=${token('admin')}`)
      .field('name', 'Pegawai Baru')
      .field('username', 'pegawai_baru')
      .field('sekolah_id', '99')
      .field('nip', '')
      .field('jabatan_id', '3')
      .field('gender', 'perempuan')
      .field('status_pegawai', 'honorer')
      .field('status_aktif', 'aktif')
      .field('password', 'rahasia123')
      .attach('photo', photo, {
        filename: 'photo.png',
        contentType: 'image/png',
      })
      .expect(201);

    expect(response.body.data.id).toBe(12);
    const dto = pegawaiService.create.mock.calls[0][1];
    const file = pegawaiService.create.mock.calls[0][2];
    expect(dto.jabatan_id).toBe(3);
    expect(dto.sekolah_id).toBeUndefined();
    expect(dto.nip).toBe('');
    expect(dto.remove_photo).toBeUndefined();
    expect(file.mimetype).toBe('image/webp');
    expect(file.buffer.length).toBeGreaterThan(0);
  });

  it('rejects a pegawai-role session from managing employees', async () => {
    await request(app.getHttpServer())
      .post(`/sekolah/${SCHOOL_UUID}/pegawai`)
      .set('Cookie', `token-sekolah=${token('pegawai')}`)
      .field('name', 'Tidak Boleh')
      .field('username', 'tidak_boleh')
      .field('jabatan_id', '3')
      .field('gender', 'perempuan')
      .field('status_pegawai', 'honorer')
      .field('status_aktif', 'aktif')
      .field('password', 'rahasia123')
      .expect(403);

    expect(pegawaiService.create).not.toHaveBeenCalled();
  });

  it('rejects an admin token used against another tenant', async () => {
    await request(app.getHttpServer())
      .post(`/sekolah/${OTHER_SCHOOL_UUID}/pegawai`)
      .set('Cookie', `token-sekolah=${token('admin')}`)
      .field('name', 'Salah Tenant')
      .field('username', 'salah_tenant')
      .field('jabatan_id', '3')
      .field('gender', 'perempuan')
      .field('status_pegawai', 'honorer')
      .field('status_aktif', 'aktif')
      .field('password', 'rahasia123')
      .expect(403);

    expect(pegawaiService.create).not.toHaveBeenCalled();
  });

  it('rejects SVG content and original files above 5 MiB', async () => {
    await request(app.getHttpServer())
      .post(`/sekolah/${SCHOOL_UUID}/pegawai`)
      .set('Cookie', `token-sekolah=${token('admin')}`)
      .field('name', 'SVG')
      .field('username', 'svg_photo')
      .field('jabatan_id', '3')
      .field('gender', 'perempuan')
      .field('status_pegawai', 'honorer')
      .field('status_aktif', 'aktif')
      .field('password', 'rahasia123')
      .attach('photo', Buffer.from('<svg></svg>'), {
        filename: 'photo.svg',
        contentType: 'image/svg+xml',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/sekolah/${SCHOOL_UUID}/pegawai`)
      .set('Cookie', `token-sekolah=${token('admin')}`)
      .field('name', 'Besar')
      .field('username', 'foto_besar')
      .field('jabatan_id', '3')
      .field('gender', 'perempuan')
      .field('status_pegawai', 'honorer')
      .field('status_aktif', 'aktif')
      .field('password', 'rahasia123')
      .attach('photo', Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: 'photo.jpg',
        contentType: 'image/jpeg',
      })
      .expect(413);

    expect(pegawaiService.create).not.toHaveBeenCalled();
  });
});
