import { Exclude, Expose, Type } from 'class-transformer';

export class RingkasanSppStatsEntity {
  @Expose()
  total_billed: number;

  @Expose()
  total_paid: number;

  @Expose()
  total_outstanding: number;
}

export class StudentRecapEntity {
  @Expose()
  id: number;

  @Expose()
  name: string;

  @Expose()
  nis: string;

  @Expose()
  kelas: string;

  @Expose()
  total_billed: number;

  @Expose()
  total_paid: number;

  @Expose()
  total_outstanding: number;

  @Expose()
  status: string;

  @Expose()
  last_payment_at: Date;
}

export class IncomeReportPaymentEntity {
  @Expose()
  id: number;

  @Expose()
  siswa_name: string;

  @Expose()
  siswa_nis: string;

  @Expose()
  amount_paid: number;

  @Expose()
  paid_at: Date;

  @Expose()
  payment_method: string;

  @Expose()
  receiver_name: string;

  @Expose()
  note: string;
}

export class IncomeReportEntity {
  @Expose()
  total_income: number;

  @Expose()
  @Type(() => IncomeReportPaymentEntity)
  payments: IncomeReportPaymentEntity[];
}
