import { Berita as PrismaBerita, StatusBerita } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class BeritaEntity implements PrismaBerita {
  id: number;
  slug: string;
  title: string;
  content: string;
  excerpt: string | null;
  thumbnail: string | null;
  author: string | null;
  status: StatusBerita;
  published_at: Date | null;
  views: number;
  is_unggulan: boolean;

  @Exclude()
  sekolah_id: number;

  created_at: Date;

  @Exclude()
  updated_at: Date;

  constructor(partial: Partial<BeritaEntity>) {
    Object.assign(this, partial);
  }
}
