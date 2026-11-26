import { BadRequestException } from '@nestjs/common';

export const KARTU_SISWA_WIDTH = 648;
export const KARTU_SISWA_HEIGHT = 408;

export type KartuSiswaSide = 'depan' | 'belakang';

export interface KartuSiswaBlockConfig {
  x: number;
  y: number;
  width: number;
  visible: boolean;
}

export interface KartuSiswaSideConfig {
  textColor: string;
  blocks: Record<string, KartuSiswaBlockConfig>;
}

export interface KartuSiswaLayoutConfig {
  version: 1;
  depan: KartuSiswaSideConfig;
  belakang: KartuSiswaSideConfig;
}

export const KARTU_SISWA_BLOCKS: Record<KartuSiswaSide, readonly string[]> = {
  depan: [
    'identitas_sekolah',
    'foto',
    'nama',
    'nis',
    'kelas',
    'ttl',
    'alamat',
    'qr',
  ],
  belakang: ['ketentuan', 'penerbitan', 'tanda_tangan', 'stempel'],
};

const MIN_WIDTHS: Record<string, number> = {
  identitas_sekolah: 180,
  foto: 88,
  nama: 140,
  nis: 110,
  kelas: 90,
  ttl: 180,
  alamat: 180,
  qr: 112,
  ketentuan: 220,
  penerbitan: 150,
  tanda_tangan: 100,
  stempel: 72,
};

function block(x: number, y: number, width: number): KartuSiswaBlockConfig {
  return { x, y, width, visible: true };
}

export function getKartuSiswaBlockHeight(key: string, width: number): number {
  if (key === 'qr') return width;
  if (key === 'foto') return Math.round(width * (4 / 3));
  if (key === 'ketentuan') return 190;
  if (key === 'stempel') return 88;
  if (key === 'tanda_tangan') return 96;
  if (key === 'penerbitan') return 50;
  return 62;
}

export function getKartuSiswaBlockMaxWidth(key: string): number {
  if (key === 'qr') return KARTU_SISWA_HEIGHT;
  if (key === 'foto') return Math.floor((KARTU_SISWA_HEIGHT * 3) / 4);
  return KARTU_SISWA_WIDTH;
}

export function createDefaultKartuSiswaLayout(): KartuSiswaLayoutConfig {
  return {
    version: 1,
    depan: {
      textColor: '#0F2155',
      blocks: {
        identitas_sekolah: block(24, 20, 390),
        foto: block(24, 100, 124),
        nama: block(172, 108, 318),
        nis: block(172, 148, 240),
        kelas: block(172, 178, 210),
        ttl: block(172, 208, 310),
        alamat: block(24, 288, 466),
        qr: block(506, 222, 118),
      },
    },
    belakang: {
      textColor: '#0F2155',
      blocks: {
        ketentuan: block(24, 68, 600),
        penerbitan: block(390, 300, 226),
        tanda_tangan: block(430, 218, 150),
        stempel: block(390, 206, 96),
      },
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertExactKeys(
  value: Record<string, unknown>,
  expected: readonly string[],
  label: string,
) {
  const actual = Object.keys(value);
  const missing = expected.filter((key) => !actual.includes(key));
  const unknown = actual.filter((key) => !expected.includes(key));
  if (missing.length > 0 || unknown.length > 0) {
    throw new BadRequestException(
      `${label} tidak valid. Key hilang: ${missing.join(', ') || '-'}; key tidak dikenal: ${
        unknown.join(', ') || '-'
      }.`,
    );
  }
}

function assertCoordinate(
  value: unknown,
  label: string,
  minimum: number,
  maximum: number,
): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    !Number.isInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new BadRequestException(
      `${label} harus berupa bilangan bulat ${minimum}-${maximum}.`,
    );
  }
  return value;
}

function validateSide(
  value: unknown,
  side: KartuSiswaSide,
  defaultSide: KartuSiswaSideConfig,
): KartuSiswaSideConfig {
  if (!isRecord(value)) {
    throw new BadRequestException(`Konfigurasi sisi ${side} tidak valid.`);
  }
  assertExactKeys(value, ['textColor', 'blocks'], `Konfigurasi sisi ${side}`);

  if (
    typeof value.textColor !== 'string' ||
    !/^#[0-9A-Fa-f]{6}$/.test(value.textColor)
  ) {
    throw new BadRequestException(
      `Warna teks sisi ${side} harus berupa kode hex #RRGGBB.`,
    );
  }
  if (!isRecord(value.blocks)) {
    throw new BadRequestException(`Daftar komponen sisi ${side} tidak valid.`);
  }

  assertExactKeys(
    value.blocks,
    KARTU_SISWA_BLOCKS[side],
    `Komponen sisi ${side}`,
  );

  const blocks: Record<string, KartuSiswaBlockConfig> = {};
  for (const key of KARTU_SISWA_BLOCKS[side]) {
    const rawBlock = value.blocks[key];
    if (!isRecord(rawBlock)) {
      throw new BadRequestException(`Komponen ${key} tidak valid.`);
    }
    assertExactKeys(
      rawBlock,
      ['x', 'y', 'width', 'visible'],
      `Komponen ${key}`,
    );

    const minimumWidth =
      MIN_WIDTHS[key] ?? defaultSide.blocks[key]?.width ?? 72;
    const x = assertCoordinate(
      rawBlock.x,
      `Posisi X ${key}`,
      0,
      KARTU_SISWA_WIDTH,
    );
    const y = assertCoordinate(
      rawBlock.y,
      `Posisi Y ${key}`,
      0,
      KARTU_SISWA_HEIGHT,
    );
    const width = assertCoordinate(
      rawBlock.width,
      `Lebar ${key}`,
      minimumWidth,
      getKartuSiswaBlockMaxWidth(key),
    );
    if (x + width > KARTU_SISWA_WIDTH) {
      throw new BadRequestException(
        `Komponen ${key} melewati batas kanan kartu.`,
      );
    }
    if (y + getKartuSiswaBlockHeight(key, width) > KARTU_SISWA_HEIGHT) {
      throw new BadRequestException(
        `Komponen ${key} melewati batas bawah kartu.`,
      );
    }
    if (typeof rawBlock.visible !== 'boolean') {
      throw new BadRequestException(
        `Visibilitas komponen ${key} harus berupa boolean.`,
      );
    }

    blocks[key] = { x, y, width, visible: rawBlock.visible };
  }

  return {
    textColor: value.textColor.toUpperCase(),
    blocks,
  };
}

export function validateKartuSiswaLayout(
  value: unknown,
): KartuSiswaLayoutConfig {
  if (!isRecord(value)) {
    throw new BadRequestException('Konfigurasi kartu siswa tidak valid.');
  }
  assertExactKeys(
    value,
    ['version', 'depan', 'belakang'],
    'Konfigurasi kartu siswa',
  );
  if (value.version !== 1) {
    throw new BadRequestException(
      'Versi konfigurasi kartu siswa tidak didukung.',
    );
  }

  const defaults = createDefaultKartuSiswaLayout();
  return {
    version: 1,
    depan: validateSide(value.depan, 'depan', defaults.depan),
    belakang: validateSide(value.belakang, 'belakang', defaults.belakang),
  };
}

export function parseKartuSiswaLayout(raw: string): KartuSiswaLayoutConfig {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new BadRequestException(
      'Konfigurasi kartu siswa harus berupa JSON yang valid.',
    );
  }
  return validateKartuSiswaLayout(parsed);
}
