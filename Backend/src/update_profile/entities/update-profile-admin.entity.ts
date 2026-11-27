import { Exclude, Expose } from 'class-transformer';

export class Admin {
  @Expose()
  id: number;

  @Expose()
  fullname: string;

  @Expose()
  username: string;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;

  @Exclude()
  password: string;
}
