import {
  BadRequestException,
  ConflictException,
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

@Injectable()
export class PembayaranSppService {
  constructor(private prisma: PrismaService) {}

  async getTagihanSiswa(sekolah_id: number, siswa_id: number) {
    try {
      const tagihan = await this.prisma.sppSiswa.findMany({
        where: {
          sekolah_id,
          siswa_id,
          paid_at: null, // Hanya ambil yang belum lunas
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
        orderBy: { id: 'desc' },
      });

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
      const inv: any = await this.prisma.sppIntallmentInfo.findUnique({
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
                  siswa: { select: { name: true, nis: true } },
                },
              },
            },
            orderBy: { id: 'asc' },
          },
        },
      });

      if (!inv) {
        throw new Error('Transaksi tidak ditemukan');
      }

      const firstPayment = inv.sppPayment[0];
      const months = inv.sppPayment.map((p: any) => ({
        billing_month: p.spp_siswa?.billing_month,
        billing_year: p.spp_siswa?.billing_year,
        amount_billed: p.spp_siswa?.amount_billed,
      }));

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
          received_by: firstPayment?.receiver,
          siswa: firstPayment?.spp_siswa?.siswa,
          months,
          total_months: months.length,
        },
      };
    } catch (error) {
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
      // 1. Ambil data tagihan yang dipilih untuk memastikan miliknya valid & belum lunas
      const tagihanList = await tx.sppSiswa.findMany({
        where: {
          id: { in: createPaymentSpp.spp_siswa_ids },
          sekolah_id,
          siswa_id: createPaymentSpp.siswa_id,
        },
        orderBy: { id: 'asc' },
      });

      if (tagihanList.length !== createPaymentSpp.spp_siswa_ids.length) {
        throw new NotFoundException(
          'Beberapa tagihan tidak ditemukan atau tidak valid.',
        );
      }

      // Pastikan belum ada yang lunas
      const hasPaid = tagihanList.some(
        (t) => t.amount_paid >= (t.amount_billed || 0) || t.paid_at !== null,
      );
      if (hasPaid) {
        throw new BadRequestException(
          'Terdapat tagihan yang sudah berstatus lunas.',
        );
      }

      // 2. Kalkulasi total yang harus dibayar
      const totalBilled = tagihanList.reduce(
        (sum, t) => sum + (t.amount_billed || 0),
        0,
      );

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
          description: `Pembayaran SPP ${tagihanList.length} Bulan a.n. ${createPaymentSpp.payer_name}`,
          due_date: new Date(),
        },
      });

      // 4. Eksekusi Pembayaran: Update SppSiswa dan Insert SppPayment
      const paymentRecords: any[] = [];
      for (let i = 0; i < tagihanList.length; i++) {
        const tagihan = tagihanList[i];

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
          invoice_number: invoice.installment_number,
          total_billed: totalBilled,
          amount_paid: createPaymentSpp.amount_paid,
          change_amount: changeAmount,
        },
      };
    });
  }
}
