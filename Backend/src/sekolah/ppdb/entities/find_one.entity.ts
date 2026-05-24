import { Exclude, Expose, Type } from 'class-transformer';

// @Exclude()
// class SekolahEntity {
//   @Expose()
//   id!: number;

//   @Expose()
//   name!: string | null;
// }

// @Exclude()
// class TahunAjaranEntity {
//   @Expose()
//   id!: number;

//   @Expose()
//   name!: string;
// }

@Exclude()
export class FindOne {
  @Expose()
  id!: number;

  @Expose()
  tahun_ajaran_id!: number;

  @Expose()
  name!: string | null;

  @Expose()
  description!: string | null;

  @Expose()
  start_date!: Date;

  @Expose()
  end_date!: Date;

  @Expose()
  ppdbAlur?: any[];

  @Expose()
  ppdbSyaratUmum?: any[];

  @Expose()
  syarat_pdf!: string | null;

  @Expose()
  jadwal_note!: string | null;

  @Expose()
  whatsapp!: string | null;
}
