import fs from 'fs';
import os from 'os';
import path from 'path';
import { createDefaultKartuSiswaLayout } from './kartu-siswa-layout';
import { PengaturanKartuSiswaService } from './pengaturan-kartu-siswa.service';

const school = {
  name: 'Sekolah Uji',
  logo: '/public/sekolah/11/logo/logo.webp',
  alamat: 'Jl. Pendidikan',
  kabupaten_kota: 'Banda Aceh',
  primary_color: '#FFFFFF',
  secondary_color: '#0F2155',
};

function storedTemplate(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    sekolah_id: 11,
    layout_config: createDefaultKartuSiswaLayout(),
    konten_belakang: '',
    teks_penerbitan: '',
    nama_kepala_sekolah: '',
    jabatan_kepala_sekolah: 'Kepala Sekolah',
    background_depan: null,
    background_belakang: null,
    tanda_tangan: null,
    stempel: null,
    created_at: new Date('2026-11-25T08:00:00.000Z'),
    updated_at: new Date('2026-11-25T08:00:00.000Z'),
    ...overrides,
  };
}

describe('PengaturanKartuSiswaService', () => {
  let template: any;
  let prisma: any;
  let service: PengaturanKartuSiswaService;

  beforeEach(() => {
    template = null;
    prisma = {
      sekolah: {
        findUnique: jest.fn().mockResolvedValue(school),
      },
      pengaturanKartuSiswa: {
        findUnique: jest.fn().mockImplementation(async ({ where }) => {
          return template && template.sekolah_id === where.sekolah_id
            ? template
            : null;
        }),
        upsert: jest.fn().mockImplementation(async ({ create, update }) => {
          template = template
            ? { ...template, ...update }
            : storedTemplate(create);
          return template;
        }),
        update: jest.fn().mockImplementation(async ({ data }) => {
          template = { ...template, ...data };
          return template;
        }),
      },
    };
    service = new PengaturanKartuSiswaService(prisma);
  });

  it('returns a complete default without creating a record when none exists', async () => {
    const result = await service.findOne(11);

    expect(result.has_template).toBe(false);
    expect(result.layout_config.depan.blocks.qr.visible).toBe(true);
    expect(result.sekolah.name).toBe('Sekolah Uji');
    expect(prisma.pengaturanKartuSiswa.findUnique).toHaveBeenCalledWith({
      where: { sekolah_id: 11 },
    });
    expect(prisma.pengaturanKartuSiswa.upsert).not.toHaveBeenCalled();
  });

  it('saves and reads content for only the authenticated school', async () => {
    const result = await service.update(
      11,
      {
        layout_config: JSON.stringify(createDefaultKartuSiswaLayout()),
        konten_belakang: 'Baris satu\r\nBaris dua',
        teks_penerbitan: '  Banda Aceh, 25 November 2026  ',
        nama_kepala_sekolah: 'Drs. Ahmad',
        jabatan_kepala_sekolah: 'Kepala Sekolah',
      },
      {},
    );

    expect(result.konten_belakang).toBe('Baris satu\nBaris dua');
    expect(prisma.pengaturanKartuSiswa.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { sekolah_id: 11 },
        create: expect.objectContaining({ sekolah_id: 11 }),
      }),
    );

    const reread = await service.findOne(11);
    expect(reread.konten_belakang).toBe('Baris satu\nBaris dua');
    expect(reread.teks_penerbitan).toBe('Banda Aceh, 25 November 2026');
    expect(reread.nama_kepala_sekolah).toBe('Drs. Ahmad');
  });

  it('never reuses a template from another school', async () => {
    template = storedTemplate({
      sekolah_id: 22,
      konten_belakang: 'Milik sekolah B',
    });

    const result = await service.findOne(11);

    expect(result.has_template).toBe(false);
    expect(result.konten_belakang).toBe('');
  });

  it('removes newly written files when the database save fails', async () => {
    const temporaryRoot = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'selanga-kartu-'),
    );
    (service as any).privateUploadBasePath = temporaryRoot;
    const schoolDirectory = path.join(temporaryRoot, '11');
    await fs.promises.mkdir(schoolDirectory, { recursive: true });
    const oldFilename = 'background_depan-old.webp';
    await fs.promises.writeFile(path.join(schoolDirectory, oldFilename), 'old');
    template = storedTemplate({ background_depan: oldFilename });
    prisma.pengaturanKartuSiswa.upsert.mockRejectedValueOnce(
      new Error('database failed'),
    );

    try {
      await expect(
        service.update(
          11,
          {
            layout_config: JSON.stringify(createDefaultKartuSiswaLayout()),
            konten_belakang: '',
          },
          {
            background_depan: {
              buffer: Buffer.from('new-image'),
              mimetype: 'image/webp',
              originalname: 'new.webp',
            } as Express.Multer.File,
          },
        ),
      ).rejects.toThrow('Gagal menyimpan pengaturan kartu siswa');

      const files = await fs.promises.readdir(schoolDirectory);
      expect(files).toEqual([oldFilename]);
    } finally {
      await fs.promises.rm(temporaryRoot, { recursive: true, force: true });
    }
  });

  it('removes the replaced asset only after the new template is saved', async () => {
    const temporaryRoot = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'selanga-kartu-replace-'),
    );
    (service as any).privateUploadBasePath = temporaryRoot;
    const schoolDirectory = path.join(temporaryRoot, '11');
    await fs.promises.mkdir(schoolDirectory, { recursive: true });
    const oldFilename = 'background_depan-old.webp';
    await fs.promises.writeFile(path.join(schoolDirectory, oldFilename), 'old');
    template = storedTemplate({ background_depan: oldFilename });

    try {
      const result = await service.update(
        11,
        {
          layout_config: JSON.stringify(createDefaultKartuSiswaLayout()),
          konten_belakang: '',
        },
        {
          background_depan: {
            buffer: Buffer.from('new-image'),
            mimetype: 'image/webp',
            originalname: 'new.webp',
          } as Express.Multer.File,
        },
      );

      expect(result.assets.background_depan).toBe(true);
      expect(template.background_depan).toMatch(
        /^background_depan-[0-9a-f-]+\.webp$/,
      );
      const files = await fs.promises.readdir(schoolDirectory);
      expect(files).not.toContain(oldFilename);
      expect(files).toContain(template.background_depan);
    } finally {
      await fs.promises.rm(temporaryRoot, { recursive: true, force: true });
    }
  });

  it('does not rewrite an unchanged asset reference during a text-only save', async () => {
    const temporaryRoot = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'selanga-kartu-unchanged-'),
    );
    (service as any).privateUploadBasePath = temporaryRoot;
    const schoolDirectory = path.join(temporaryRoot, '11');
    await fs.promises.mkdir(schoolDirectory, { recursive: true });
    const oldFilename = 'background_depan-old.webp';
    await fs.promises.writeFile(path.join(schoolDirectory, oldFilename), 'old');
    template = storedTemplate({ background_depan: oldFilename });

    try {
      await service.update(
        11,
        {
          layout_config: JSON.stringify(createDefaultKartuSiswaLayout()),
          konten_belakang: 'Hanya mengubah teks',
        },
        {},
      );

      const updateData =
        prisma.pengaturanKartuSiswa.upsert.mock.calls[0][0].update;
      expect(updateData).not.toHaveProperty('background_depan');
      expect(template.background_depan).toBe(oldFilename);
      await expect(
        fs.promises.readFile(path.join(schoolDirectory, oldFilename), 'utf8'),
      ).resolves.toBe('old');
    } finally {
      await fs.promises.rm(temporaryRoot, { recursive: true, force: true });
    }
  });

  it('serializes concurrent saves so an older read cannot restore a deleted asset', async () => {
    const temporaryRoot = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'selanga-kartu-concurrent-'),
    );
    (service as any).privateUploadBasePath = temporaryRoot;
    const schoolDirectory = path.join(temporaryRoot, '11');
    await fs.promises.mkdir(schoolDirectory, { recursive: true });
    const oldFilename = 'background_depan-old.webp';
    await fs.promises.writeFile(path.join(schoolDirectory, oldFilename), 'old');
    template = storedTemplate({ background_depan: oldFilename });

    const events: string[] = [];
    const originalFindUnique =
      prisma.pengaturanKartuSiswa.findUnique.getMockImplementation();
    const originalUpsert =
      prisma.pengaturanKartuSiswa.upsert.getMockImplementation();
    prisma.pengaturanKartuSiswa.findUnique.mockImplementation(async (args) => {
      events.push('read');
      return originalFindUnique(args);
    });
    prisma.pengaturanKartuSiswa.upsert.mockImplementation(async (args) => {
      events.push('write');
      return originalUpsert(args);
    });

    try {
      await Promise.all([
        service.update(
          11,
          {
            layout_config: JSON.stringify(createDefaultKartuSiswaLayout()),
            konten_belakang: 'Request pertama',
          },
          {
            background_depan: {
              buffer: Buffer.from('new-image'),
              mimetype: 'image/webp',
              originalname: 'new.webp',
            } as Express.Multer.File,
          },
        ),
        service.update(
          11,
          {
            layout_config: JSON.stringify(createDefaultKartuSiswaLayout()),
            konten_belakang: 'Request kedua',
          },
          {},
        ),
      ]);

      expect(events).toEqual(['read', 'write', 'read', 'write']);
      expect(template.background_depan).toMatch(
        /^background_depan-[0-9a-f-]+\.webp$/,
      );
      await expect(
        fs.promises.stat(path.join(schoolDirectory, template.background_depan)),
      ).resolves.toBeDefined();
      await expect(
        fs.promises.stat(path.join(schoolDirectory, oldFilename)),
      ).rejects.toMatchObject({ code: 'ENOENT' });
    } finally {
      await fs.promises.rm(temporaryRoot, { recursive: true, force: true });
    }
  });

  it('rejects an unknown asset key before reading the filesystem', async () => {
    await expect(service.getAsset(11, '../logo')).rejects.toThrow(
      'Aset kartu siswa tidak ditemukan',
    );
    expect(prisma.pengaturanKartuSiswa.findUnique).not.toHaveBeenCalled();
  });
});
