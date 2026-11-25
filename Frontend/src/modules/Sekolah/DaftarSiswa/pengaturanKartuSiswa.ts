export const KARTU_SISWA_WIDTH = 648;
export const KARTU_SISWA_HEIGHT = 408;

export type KartuSiswaSide = 'depan' | 'belakang';
export type KartuSiswaAsset =
  | 'background_depan'
  | 'background_belakang'
  | 'tanda_tangan'
  | 'stempel';

export interface KartuSiswaBlock {
  x: number;
  y: number;
  width: number;
  visible: boolean;
}

export interface KartuSiswaSideLayout {
  textColor: string;
  blocks: Record<string, KartuSiswaBlock>;
}

export interface KartuSiswaLayout {
  version: 1;
  depan: KartuSiswaSideLayout;
  belakang: KartuSiswaSideLayout;
}

export interface KartuSiswaSchool {
  name: string | null;
  logo: string | null;
  alamat: string | null;
  kabupaten_kota: string | null;
  primary_color: string | null;
  secondary_color: string | null;
}

export interface PengaturanKartuSiswaData {
  has_template: boolean;
  updated_at: string | null;
  layout_config: KartuSiswaLayout;
  konten_belakang: string;
  teks_penerbitan: string;
  nama_kepala_sekolah: string;
  jabatan_kepala_sekolah: string;
  assets: Record<KartuSiswaAsset, boolean>;
  sekolah: KartuSiswaSchool;
}

export const KARTU_SISWA_BLOCKS: Record<KartuSiswaSide, readonly string[]> = {
  depan: ['identitas_sekolah', 'foto', 'nama', 'nis', 'kelas', 'ttl', 'alamat', 'qr'],
  belakang: ['ketentuan', 'penerbitan', 'tanda_tangan', 'stempel'],
};

export const KARTU_SISWA_BLOCK_LABELS: Record<string, string> = {
  identitas_sekolah: 'Identitas sekolah & logo',
  foto: 'Foto siswa',
  nama: 'Nama siswa',
  nis: 'NIS',
  kelas: 'Kelas',
  ttl: 'Tempat/tanggal lahir',
  alamat: 'Alamat',
  qr: 'QR siswa',
  ketentuan: 'Konten ketentuan',
  penerbitan: 'Tempat/tanggal penerbitan',
  tanda_tangan: 'Tanda tangan',
  stempel: 'Stempel',
};

export const KARTU_SISWA_MIN_WIDTHS: Record<string, number> = {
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

function block(x: number, y: number, width: number): KartuSiswaBlock {
  return { x, y, width, visible: true };
}

export function createDefaultKartuSiswaLayout(): KartuSiswaLayout {
  return {
    version: 1,
    depan: {
      textColor: '#FFFFFF',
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

export function clampKartuSiswaBlock(blockValue: KartuSiswaBlock, key: string): KartuSiswaBlock {
  const minWidth = KARTU_SISWA_MIN_WIDTHS[key] ?? 72;
  const maxWidth = getKartuSiswaBlockMaxWidth(key);
  const width = Math.min(maxWidth, Math.max(minWidth, Math.round(blockValue.width)));
  const height = getKartuSiswaBlockHeight(key, width);
  const x = Math.min(KARTU_SISWA_WIDTH - width, Math.max(0, Math.round(blockValue.x)));
  const y = Math.min(KARTU_SISWA_HEIGHT - height, Math.max(0, Math.round(blockValue.y)));
  return { x, y, width, visible: blockValue.visible };
}

export function calculateScaledDragDelta(screenDelta: number, renderedStageWidth: number): number {
  if (!Number.isFinite(renderedStageWidth) || renderedStageWidth <= 0) return 0;
  return Math.round(screenDelta / (renderedStageWidth / KARTU_SISWA_WIDTH));
}
