export interface Sekolah {
  uuid: string;
  name: string;
  logo: string | null;
  icon: string | null;
  theme_path: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  meta?: {
    colors?: {
      primary?: string | null;
      secondary?: string | null;
    };
  } | null;
  alamat: string;
  kabupaten_kota: string | null;
  description: string;
  subscription_start_at: string; // ISO Date
  subscription_end_at: string; // ISO Date
  username: string;
}
