import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import moment from 'moment';
import 'moment/locale/id';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePaymentSppDto } from './dto/create.dto';

moment.locale('id');

const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  januari: 1,
  january: 1,
  feb: 2,
  februari: 2,
  february: 2,
  mar: 3,
  maret: 3,
  march: 3,
  apr: 4,
  april: 4,
  mei: 5,
  may: 5,
  jun: 6,
  juni: 6,
  june: 6,
  jul: 7,
  juli: 7,
  july: 7,
  agu: 8,
  agt: 8,
  agustus: 8,
  august: 8,
  sep: 9,
  september: 9,
  okt: 10,
  oktober: 10,
  october: 10,
  nov: 11,
  november: 11,
  des: 12,
  desember: 12,
  december: 12,
};

function billingPeriodOrder(value: {
  billing_month?: string | null;
  billing_year?: string | null;
}) {
  const yearMatch = String(value.billing_year ?? '').match(/\d{4}/);
  const year = yearMatch ? Number(yearMatch[0]) : Number.MAX_SAFE_INTEGER;
  const rawMonth = String(value.billing_month ?? '')
    .trim()
    .toLowerCase();
  const numericMonth = Number.parseInt(rawMonth, 10);
  const month =
    Number.isInteger(numericMonth) && numericMonth >= 1 && numericMonth <= 12
      ? numericMonth
      : (MONTH_INDEX[rawMonth] ?? 13);

  return { year, month };
}

function sortBillsChronologically<
  T extends { billing_month?: string | null; billing_year?: string | null },
>(bills: T[]): T[] {
  return bills.sort((left, right) => {
    const leftPeriod = billingPeriodOrder(left);
    const rightPeriod = billingPeriodOrder(right);
    return (
      leftPeriod.year - rightPeriod.year || leftPeriod.month - rightPeriod.month
    );
  });
}

@Injectable()
export class PembayaranSppService {
  constructor(private prisma: PrismaService) {}

  private async findUnpaidBills(sekolah_id: number, siswa_id: number) {
    const tagihan = await this.prisma.sppSiswa.findMany({
      where: {
        sekolah_id,
        siswa_id,
        paid_at: null,
      },
      select: {
        id: true,
        siswa_id: true,
        amount_billed: true,
        amount_paid: true,
        billing_month: true,
        billing_year: true,
        paid_at: true,
        siswa: {
          select: { name: true, nis: true },
        },
        installment_info: {
          select: { installment_number: true, description: true },
        },
      },
    });

    return sortBillsChronologically(tagihan);
  }

  async findSiswaByNis(sekolah_id: number, nisInput: string) {
    const nis = String(nisInput ?? '').trim();
    if (!nis) {
      throw new BadRequestException('NIS wajib diisi.');
    }

    try {
      const siswaList = await this.prisma.siswa.findMany({
        where: {
          sekolah_id,
          nis,
        },
        select: {
          id: true,
          name: true,
          nis: true,
          photo: true,
          kelas: {
            select: { name: true },
          },
        },
        take: 2,
      });

      if (siswaList.length === 0) {
        throw new NotFoundException(
          'Siswa dengan NIS tersebut tidak ditemukan.',
        );
      }
      if (siswaList.length > 1) {
        throw new ConflictException(
          'NIS tersebut terdaftar lebih dari satu siswa. Hubungi administrator untuk memperbaiki data NIS.',
        );
      }

      const siswa = siswaList[0];
      const tagihan = await this.findUnpaidBills(sekolah_id, siswa.id);

      return {
        message: 'Berhasil menemukan siswa',
        data: {
          siswa,
          list: tagihan,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Gagal mencari siswa berdasarkan NIS',
      );
    }
  }

  async getTagihanSiswa(sekolah_id: number, siswa_id: number) {
    try {
      const tagihan = await this.findUnpaidBills(sekolah_id, siswa_id);

      return {
        message: 'Berhasil mengambil tagihan siswa',
        data: {
          list: tagihan,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil tagihan SPP siswa',
      );
    }
  }

  async findTodayTransactions(sekolah_id: number, search?: string) {
    try {
      const today = moment().startOf('day').toDate();
      const tomorrow = moment(today).add(1, 'day').toDate();

      const args: Prisma.SppIntallmentInfoFindManyArgs = {
        where: {
          sekolah_id,
          created_at: {
            gte: today,
            lt: tomorrow,
          },
          ...(search
            ? {
                OR: [
                  {
                    installment_number: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                  {
                    sppPayment: {
                      some: {
                        payer_name: { contains: search, mode: 'insensitive' },
                      },
                    },
                  },
                  {
                    spp_siswa: {
                      some: {
                        siswa: {
                          OR: [
                            { name: { contains: search, mode: 'insensitive' } },
                            { nis: { contains: search, mode: 'insensitive' } },
                          ],
                        },
                      },
                    },
                  },
                ],
              }
            : {}),
        },
      };

      const invoices = await this.prisma.sppIntallmentInfo.findMany({
        ...args,
        include: {
          sppPayment: {
            include: {
              receiver: { select: { name: true } },
              spp_siswa: {
                include: {
                  siswa: { select: { name: true, nis: true } },
                },
              },
            },
            orderBy: { id: 'asc' }, // Pembayaran pertama memegang uang fisik
          },
        },
        orderBy: { created_at: 'desc' },
      });

      const list = invoices.map((inv) => {
        const firstPayment = inv.sppPayment[0];
        const months = inv.sppPayment.map((p) => ({
          billing_month: p.spp_siswa?.billing_month,
          billing_year: p.spp_siswa?.billing_year,
          amount_billed: p.spp_siswa?.amount_billed,
        }));

        const total_billed = months.reduce(
          (sum, m) => sum + (m.amount_billed || 0),
          0,
        );

        return {
          id: inv.id,
          invoice_number: inv.installment_number,
          description: inv.description,
          payer_name: firstPayment?.payer_name || '-',
          amount_paid: firstPayment?.amount_paid || 0,
          change_amount: firstPayment?.change_amount || 0,
          total_billed,
          paid_at: moment(firstPayment?.paid_at || inv.created_at).format(
            'DD MMM YYYY HH:mm',
          ),
          received_by: firstPayment?.receiver,
          siswa: firstPayment?.spp_siswa?.siswa,
          months,
          total_months: months.length,
        };
      });

      return {
        message: 'Berhasil mengambil transaksi hari ini',
        data: list,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data transaksi SPP hari ini',
      );
    }
  }

  async findOneTransaction(sekolah_id: number, installment_id: number) {
    try {
      const inv: any = await this.prisma.sppIntallmentInfo.findFirst({
        where: {
          id: installment_id,
          sekolah_id,
        },
        include: {
          sppPayment: {
            include: {
              receiver: { select: { name: true } },
              spp_siswa: {
                include: {
                  siswa: {
                    select: {
                      name: true,
                      nis: true,
                      kelas: { select: { name: true } },
                    },
                  },
                },
              },
            },
            orderBy: { id: 'asc' },
          },
        },
      });

      if (!inv) {
        throw new NotFoundException('Transaksi tidak ditemukan.');
      }

      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id: sekolah_id },
        select: {
          name: true,
          alamat: true,
          kabupaten_kota: true,
        },
      });

      const firstPayment = inv.sppPayment[0];
      const months = sortBillsChronologically(
        inv.sppPayment.map((p: any) => ({
          billing_month: p.spp_siswa?.billing_month,
          billing_year: p.spp_siswa?.billing_year,
          amount_billed: p.spp_siswa?.amount_billed,
        })),
      );

      const total_billed = months.reduce(
        (sum: number, m: any) => sum + (m.amount_billed || 0),
        0,
      );

      return {
        message: 'Berhasil mengambil detail transaksi',
        data: {
          id: inv.id,
          invoice_number: inv.installment_number,
          description: inv.description,
          payer_name: firstPayment?.payer_name || '-',
          payment_method: firstPayment?.payment_method || '-',
          note: firstPayment?.note || null,
          amount_paid: firstPayment?.amount_paid || 0,
          change_amount: firstPayment?.change_amount || 0,
          total_billed,
          paid_at: moment(firstPayment?.paid_at || inv.created_at).format(
            'HH:mm - DD MMM YYYY',
          ),
          sekolah,
          received_by: firstPayment?.receiver,
          siswa: firstPayment?.spp_siswa?.siswa,
          months,
          total_months: months.length,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(
        error.message || 'Gagal mengambil detail transaksi SPP',
      );
    }
  }

  async payment(
    sekolah_id: number,
    pegawai_id: number,
    createPaymentSpp: CreatePaymentSppDto,
    sekolah_uuid?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const selectedIds = createPaymentSpp.spp_siswa_ids;
      if (
        !Array.isArray(selectedIds) ||
        selectedIds.length === 0 ||
        new Set(selectedIds).size !== selectedIds.length
      ) {
        throw new BadRequestException(
          'Daftar tagihan tidak boleh kosong atau berisi ID ganda.',
        );
      }
      if (
        !Number.isInteger(createPaymentSpp.amount_paid) ||
        createPaymentSpp.amount_paid <= 0
      ) {
        throw new BadRequestException(
          'Nominal pembayaran harus berupa angka bulat positif.',
        );
      }

      // 1. Ambil data tagihan yang dipilih untuk memastikan miliknya valid & belum lunas
      const tagihanList = await tx.sppSiswa.findMany({
        where: {
          id: { in: selectedIds },
          sekolah_id,
          siswa_id: createPaymentSpp.siswa_id,
        },
      });

      if (tagihanList.length !== selectedIds.length) {
        throw new NotFoundException(
          'Beberapa tagihan tidak ditemukan atau tidak valid.',
        );
      }

      const chronologicalBills = sortBillsChronologically(tagihanList);

      // Pastikan belum ada yang lunas
      const hasPaid = chronologicalBills.some(
        (t) => t.amount_paid >= (t.amount_billed || 0) || t.paid_at !== null,
      );
      if (hasPaid) {
        throw new BadRequestException(
          'Terdapat tagihan yang sudah berstatus lunas.',
        );
      }

      // 2. Kalkulasi total yang harus dibayar
      const totalBilled = chronologicalBills.reduce(
        (sum, t) => sum + (t.amount_billed || 0),
        0,
      );

      // Pemanggil lama tetap dapat mengirim uang fisik lebih besar. Alur baru
      // meminta validasi uang pas secara eksplisit agar perubahan tarif terdeteksi.
      if (
        createPaymentSpp.exact_cash_payment === true &&
        createPaymentSpp.amount_paid !== totalBilled
      ) {
        throw new ConflictException(
          `Nominal tagihan berubah. Nominal di layar Rp ${createPaymentSpp.amount_paid}, sedangkan total terbaru Rp ${totalBilled}. Muat ulang tagihan sebelum membayar.`,
        );
      }

      // ATURAN FULL PAYMENT (TIDAK BOLEH CICIL)
      if (createPaymentSpp.amount_paid < totalBilled) {
        throw new BadRequestException(
          `Uang fisik (Rp ${createPaymentSpp.amount_paid}) kurang dari total tagihan (Rp ${totalBilled}). Pembayaran harus lunas.`,
        );
      }

      const changeAmount = createPaymentSpp.amount_paid - totalBilled;

      // 3. Buat Invoice / Header Transaksi
      const uuidPrefix = sekolah_uuid
        ? sekolah_uuid.substring(0, 6).toUpperCase()
        : `S${sekolah_id}`;
      const timestamp = moment().format('YYYYMMDD');
      const invoiceNumber = `INV-${uuidPrefix}-${timestamp}-${Math.floor(100 + Math.random() * 900)}`;
      const invoice = await tx.sppIntallmentInfo.create({
        data: {
          sekolah_id,
          installment_number: invoiceNumber,
          description: `Pembayaran SPP ${chronologicalBills.length} Bulan a.n. ${createPaymentSpp.payer_name}`,
          due_date: new Date(),
        },
      });

      // 4. Eksekusi Pembayaran: Update SppSiswa dan Insert SppPayment
      const paymentRecords: any[] = [];
      for (let i = 0; i < chronologicalBills.length; i++) {
        const tagihan = chronologicalBills[i];

        // 4a. Update status tagihan SppSiswa menjadi lunas
        const updateResult = await tx.sppSiswa.updateMany({
          where: {
            id: tagihan.id,
            sekolah_id,
            siswa_id: createPaymentSpp.siswa_id,
            paid_at: null,
            amount_paid: tagihan.amount_paid,
            amount_billed: tagihan.amount_billed,
          },
          data: {
            amount_paid: tagihan.amount_billed || 0,
            paid_at: new Date(),
            installment_info_id: invoice.id,
          },
        });

        if (updateResult.count !== 1) {
          throw new ConflictException(
            `Tagihan ID ${tagihan.id} sudah dibayar atau berubah selama transaksi. Silakan muat ulang tagihan.`,
          );
        }

        // 4b. Buat Financial Record (SppPayment)
        const isFirst = i === 0;

        const payment = await tx.sppPayment.create({
          data: {
            sekolah_id,
            spp_siswa_id: tagihan.id,
            installment_info_id: invoice.id,
            payer_name: createPaymentSpp.payer_name,
            amount_paid: isFirst ? createPaymentSpp.amount_paid : 0,
            change_amount: isFirst ? changeAmount : 0,
            received_by_id: pegawai_id,
            payment_method: createPaymentSpp.payment_method || 'cash',
            note: createPaymentSpp.note || '',
            paid_at: new Date(),
          },
        });

        paymentRecords.push(payment);
      }

      return {
        message: 'Pembayaran berhasil diproses',
        data: {
          invoice_id: invoice.id,
          invoice_number: invoice.installment_number,
          total_billed: totalBilled,
          amount_paid: createPaymentSpp.amount_paid,
          change_amount: changeAmount,
        },
      };
    });
  }
}
