import { Exclude, Type } from 'class-transformer';

// =========================
// ENUM
// =========================

export enum DayEnum {
  SENIN = 'senin',
  SELASA = 'selasa',
  RABU = 'rabu',
  KAMIS = 'kamis',
  JUMAT = 'jumat',
  SABTU = 'sabtu',
  MINGGU = 'minggu',
}

// =========================
// RELATION ENTITIES
// =========================

export class SekolahEntity {
  @Exclude() id: number;
  @Exclude() uuid: string;

  name: string;

  @Exclude() logo: string;
  @Exclude() icon: string;
  @Exclude() theme_path: string;
  @Exclude() alamat: string;
  @Exclude() description: string;

  @Exclude() subscription_start_at: Date;
  @Exclude() subscription_end_at: Date;

  @Exclude() meta: any;

  @Exclude() access_token: string | null;
  @Exclude() refresh_token: string | null;
  @Exclude() telegram_bot_token: string | null;
  @Exclude() telegram_chat_id: string | null;

  @Exclude() jwt_secret_sekolah: string | null;
  @Exclude() jwt_secret_expires_sekolah: string | null;
  @Exclude() jwt_refresh_secret_sekolah: string | null;
  @Exclude() jwt_refresh_secret_expires_sekolah: string | null;

  @Exclude() latitude: number | null;
  @Exclude() longitude: number | null;
  @Exclude() attendance_radius: number | null;

  @Exclude() username: string;
  @Exclude() password: string;

  @Exclude() created_at: Date;
  @Exclude() updated_at: Date;
}

export class SubjectEntity {
  @Exclude() id: number;
  @Exclude() sekolah_id: number;

  name: string;

  @Exclude() created_at: Date;
  @Exclude() updated_at: Date;
}

export class PegawaiEntity {
  @Exclude() id: number;
  @Exclude() uuid: string;
  @Exclude() sekolah_id: number;

  name: string;
  photo: string | null;

  @Exclude() nip: string;
  @Exclude() jabatan_id: number;
  @Exclude() gender: string;
  @Exclude() status_pegawai: string;
  @Exclude() status_aktif: string;

  @Exclude() refresh_token: string | null;

  @Exclude() username: string;
  @Exclude() password: string;

  @Exclude() created_at: Date;
  @Exclude() updated_at: Date;
}

export class KelasEntity {
  @Exclude() id: number;
  @Exclude() sekolah_id: number;
  @Exclude() stream_id: number;
  @Exclude() level: number;

  name: string;

  @Exclude() created_at: Date;
  @Exclude() updated_at: Date;
}

export class RoomEntity {
  @Exclude() id: number;
  @Exclude() sekolah_id: number;

  name: string;

  @Exclude() created_at: Date;
  @Exclude() updated_at: Date;
}

export class TahunAjaranEntity {
  id: number;
  name: string | null;
  start_date: string;
  end_date: string;

  @Exclude() sekolah_id: number;
  @Exclude() created_at: Date;
  @Exclude() updated_at: Date;
}

// =========================
// MAIN ENTITY
// =========================

export class SubjectScheduleEntity {
  id: number;

  @Exclude() sekolah_id: number;
  subject_id: number;
  pegawai_id: number;
  tahun_ajaran_id: number | null;
  kelas_id: number;
  room_id: number;

  jumlah_siswa?: number;
  day: DayEnum;
  start_time: string;
  end_time: string;

  @Exclude()
  created_at: Date;

  updated_at: Date;

  // RELATIONS
  @Type(() => SekolahEntity)
  sekolah?: SekolahEntity;

  @Type(() => SubjectEntity)
  subject?: SubjectEntity;

  @Type(() => PegawaiEntity)
  pegawai?: PegawaiEntity;

  @Type(() => KelasEntity)
  kelas?: KelasEntity;

  @Type(() => RoomEntity)
  room?: RoomEntity;

  @Type(() => TahunAjaranEntity)
  tahunAjaran?: TahunAjaranEntity;
}
