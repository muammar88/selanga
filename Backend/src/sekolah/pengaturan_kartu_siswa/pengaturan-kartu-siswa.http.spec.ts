import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import sharp from 'sharp';
import request from 'supertest';
import {
  JwtSekolahAuthGuard,
  SekolahAdminGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { PengaturanKartuSiswaController } from './pengaturan-kartu-siswa.controller';
import { createDefaultKartuSiswaLayout } from './kartu-siswa-layout';
import { PengaturanKartuSiswaService } from './pengaturan-kartu-siswa.service';

class TestJwtSekolahStrategy extends PassportStrategy(Strategy, 'jwt-sekolah') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: 'card-settings-test-secret',
      ignoreExpiration: false,
    });
  }

  validate(payload: Record<string, unknown>) {
    return payload;
  }
}

describe('PengaturanKartuSiswa HTTP tenant and permissions', () => {
  let app: INestApplication;
  const jwt = new JwtService();
  const adminToken = jwt.sign(
    {
      id: 1,
      sekolah_id: 11,
      uuid: 'school-a',
      role: 'admin',
      username: 'admin-a',
      name: 'Admin',
    },
    { secret: 'card-settings-test-secret', expiresIn: '5m' },
  );
  const employeeToken = jwt.sign(
    {
      id: 2,
      sekolah_id: 11,
      uuid: 'school-a',
      role: 'pegawai',
      username: 'employee-a',
      name: 'Pegawai',
    },
    { secret: 'card-settings-test-secret', expiresIn: '5m' },
  );
  const result = {
    has_template: false,
    layout_config: createDefaultKartuSiswaLayout(),
    konten_belakang: '',
    teks_penerbitan: '',
    nama_kepala_sekolah: '',
    jabatan_kepala_sekolah: 'Kepala Sekolah',
    assets: {
      background_depan: false,
      background_belakang: false,
      tanda_tangan: false,
      stempel: false,
    },
    sekolah: { name: 'Sekolah A' },
  };
  const service = {
    findOne: jest.fn().mockResolvedValue(result),
    update: jest.fn().mockResolvedValue(result),
    reset: jest.fn().mockResolvedValue(result),
    getAsset: jest.fn().mockResolvedValue({
      buffer: Buffer.from('image-bytes'),
      type: 'image/webp',
    }),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [PengaturanKartuSiswaController],
      providers: [
        TestJwtSekolahStrategy,
        JwtSekolahAuthGuard,
        SekolahTenantGuard,
        SekolahAdminGuard,
        { provide: PengaturanKartuSiswaService, useValue: service },
      ],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service.findOne.mockResolvedValue(result);
    service.update.mockResolvedValue(result);
    service.reset.mockResolvedValue(result);
    service.getAsset.mockResolvedValue({
      buffer: Buffer.from('image-bytes'),
      type: 'image/webp',
    });
  });

  it('rejects unauthenticated reads', async () => {
    await request(app.getHttpServer())
      .get('/sekolah/school-a/pengaturan-kartu-siswa')
      .expect(401);
    expect(service.findOne).not.toHaveBeenCalled();
  });

  it('reads only the school in the authenticated session', async () => {
    await request(app.getHttpServer())
      .get('/sekolah/school-a/pengaturan-kartu-siswa')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(service.findOne).toHaveBeenCalledWith(11);

    await request(app.getHttpServer())
      .get('/sekolah/school-b/pengaturan-kartu-siswa')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);
  });

  it('blocks employee mutations but allows authenticated asset reads', async () => {
    await request(app.getHttpServer())
      .put('/sekolah/school-a/pengaturan-kartu-siswa')
      .set('Authorization', `Bearer ${employeeToken}`)
      .field('layout_config', JSON.stringify(createDefaultKartuSiswaLayout()))
      .field('konten_belakang', '')
      .expect(403);
    expect(service.update).not.toHaveBeenCalled();

    const response = await request(app.getHttpServer())
      .get('/sekolah/school-a/pengaturan-kartu-siswa/assets/background_depan')
      .set('Authorization', `Bearer ${employeeToken}`)
      .expect(200);
    expect(response.headers['content-type']).toContain('image/webp');
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  it('blocks cross-tenant settings and asset mutations', async () => {
    await request(app.getHttpServer())
      .put('/sekolah/school-b/pengaturan-kartu-siswa')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('layout_config', JSON.stringify(createDefaultKartuSiswaLayout()))
      .field('konten_belakang', '')
      .expect(403);

    await request(app.getHttpServer())
      .post('/sekolah/school-b/pengaturan-kartu-siswa/reset')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/sekolah/school-b/pengaturan-kartu-siswa/assets/stempel')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);
    expect(service.update).not.toHaveBeenCalled();
    expect(service.reset).not.toHaveBeenCalled();
    expect(service.getAsset).not.toHaveBeenCalled();
  });

  it('allows an admin to save and reset for the active tenant', async () => {
    await request(app.getHttpServer())
      .put('/sekolah/school-a/pengaturan-kartu-siswa')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('layout_config', JSON.stringify(createDefaultKartuSiswaLayout()))
      .field('konten_belakang', 'Ketentuan')
      .field('teks_penerbitan', 'Banda Aceh, 25 November 2026')
      .field('hapus_background_depan', 'false')
      .expect(200);
    expect(service.update).toHaveBeenCalledWith(
      11,
      expect.objectContaining({
        konten_belakang: 'Ketentuan',
        teks_penerbitan: 'Banda Aceh, 25 November 2026',
        hapus_background_depan: false,
      }),
      expect.any(Object),
    );

    await request(app.getHttpServer())
      .post('/sekolah/school-a/pengaturan-kartu-siswa/reset')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);
    expect(service.reset).toHaveBeenCalledWith(11);
  });

  it('rejects corrupt and oversized image uploads before saving settings', async () => {
    await request(app.getHttpServer())
      .put('/sekolah/school-a/pengaturan-kartu-siswa')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('layout_config', JSON.stringify(createDefaultKartuSiswaLayout()))
      .field('konten_belakang', '')
      .attach('background_depan', Buffer.from('not-an-image'), {
        filename: 'rusak.png',
        contentType: 'image/png',
      })
      .expect(400);
    expect(service.update).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .put('/sekolah/school-a/pengaturan-kartu-siswa')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('layout_config', JSON.stringify(createDefaultKartuSiswaLayout()))
      .field('konten_belakang', '')
      .attach('background_depan', Buffer.alloc(2 * 1024 * 1024 + 1), {
        filename: 'terlalu-besar.png',
        contentType: 'image/png',
      })
      .expect(413);
    expect(service.update).not.toHaveBeenCalled();
  });

  it('accepts a valid background without cropping it and preserves signature transparency', async () => {
    const background = await sharp({
      create: {
        width: 96,
        height: 54,
        channels: 4,
        background: { r: 20, g: 80, b: 60, alpha: 1 },
      },
    })
      .png()
      .toBuffer();
    const signature = await sharp({
      create: {
        width: 80,
        height: 30,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .png()
      .toBuffer();

    await request(app.getHttpServer())
      .put('/sekolah/school-a/pengaturan-kartu-siswa')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('layout_config', JSON.stringify(createDefaultKartuSiswaLayout()))
      .field('konten_belakang', '')
      .attach('background_depan', background, {
        filename: 'background.png',
        contentType: 'image/png',
      })
      .attach('tanda_tangan', signature, {
        filename: 'signature.png',
        contentType: 'image/png',
      })
      .expect(200);

    const files = service.update.mock.calls[0]?.[2];
    const backgroundMeta = await sharp(
      files.background_depan.buffer,
    ).metadata();
    const signatureMeta = await sharp(files.tanda_tangan.buffer).metadata();
    expect(backgroundMeta).toMatchObject({
      format: 'webp',
      width: 96,
      height: 54,
    });
    expect(signatureMeta).toMatchObject({
      format: 'png',
      width: 80,
      height: 30,
    });
    expect(signatureMeta.hasAlpha).toBe(true);
  });
});
