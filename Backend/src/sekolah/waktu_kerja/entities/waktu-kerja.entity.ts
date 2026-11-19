import {
  WorkDay as PrismaWorkDay,
  WorkTime as PrismaWorkTime,
} from '@prisma/client';
import { Exclude } from 'class-transformer';

export class WaktuKerjaEntity implements PrismaWorkTime {
  id: number;

  @Exclude()
  sekolah_id: number;

  work_day_id: number;
  start_check_in: string | null;
  end_check_in: string | null;
  start_check_out: string | null;
  end_check_out: string | null;
  scheduled_start_time: string | null;
  late_tolerance_minutes: number;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;
}

export class WaktuHariEntity implements PrismaWorkDay {
  id: number;
  name: string | null;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;
}
