import { Exclude, Type } from 'class-transformer';

export class ImagePhotoEntity {
  id: number;
  gallery_id: number;
  file_name: string;
  file_path: string;
  mime_type: string | null;
  size: number | null;
  name: string;
  description: string;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;
}

export class GaleriEntity {
  id: number;
  sekolah_id: number;
  title: string;
  description: string;

  @Type(() => ImagePhotoEntity)
  imagePhoto: ImagePhotoEntity[];

  created_at: Date;

  @Exclude()
  updated_at: Date;
}
