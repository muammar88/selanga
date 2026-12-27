import {
  WorkDay as PrismaWorkDay,
  WorkTime as PrismaWorkTime,
} from '@prisma/client';
import { Exclude } from 'class-transformer';

export class WaktuKerjaEntity implements PrismaWorkTime {
  id: number;

  @Exclude({ toPlainOnly: true })
  sekolah_id: number;

  work_day_id: number;
  start_check_in: string | null;
  end_check_in: string | null;
  start_check_out: string | null;
  end_check_out: string | null;
  scheduled_start_time: string | null;
  late_tolerance_minutes: number;
  is_complete?: boolean;
  schedule_valid?: boolean;
  schedule_invalid_reason_code?: string | null;
  schedule_invalid_reason?: string | null;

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
