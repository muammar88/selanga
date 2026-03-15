import { Sekolah as PrismaSekolah } from '@prisma/client';
import { Exclude, Expose, Transform } from 'class-transformer';

export class Sekolah implements PrismaSekolah {
  id: number;
  uuid: string;

  name: string | null;
  logo: string | null;
  theme_path: string | null;
  alamat: string | null;

  username: string;

  @Exclude()
  password: string;

  subscription_start_at: Date | null;

  subscription_end_at: Date | null;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;
}

// export class Sekolah implements PrismaSekolah {
//   id: number;
//   uuid: string;
//   name: string | null;
//   logo: string | null;
//   alamat: string | null;

//   @Exclude()
//   subscription_start_at: Date | null;

//   @Exclude()
//   subscription_end_at: Date | null;

//   @Expose()
//   @Transform(({ obj }) => {
//     const sekolah = obj as PrismaSekolah;
//     return {
//       subscription_start_at: sekolah.subscription_start_at,
//       subscription_end_at: sekolah.subscription_end_at,
//     };
//   })
//   subscription: {
//     subscription_start_at: Date | null;
//     subscription_end_at: Date | null;
//   };

//   username: string;

//   @Exclude()
//   created_at: Date;

//   @Exclude()
//   updated_at: Date;

//   @Exclude()
//   password: string;

//   @Exclude()
//   theme_path: string | null;
// }
