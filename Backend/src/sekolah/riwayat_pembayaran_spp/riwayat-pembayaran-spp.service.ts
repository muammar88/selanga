import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import moment from 'moment';
import 'moment/locale/id';
import { PrismaService } from 'src/prisma/prisma.service';

moment.locale('id');

@Injectable()
export class RiwayatPembayaranSppService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    cursor?: number,
    limit: number = 10,
  ) {
    try {
      const args: Prisma.SppIntallmentInfoFindManyArgs = {
        where: {
          sekolah_id,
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
        take: limit + 1,
        orderBy: { id: 'desc' },
      };

      if (cursor) {
        args.cursor = { id: cursor };
        args.skip = 1;
      }

      const invoices = await this.prisma.sppIntallmentInfo.findMany(args);

      let nextCursor: number | null = null;
      if (invoices.length > limit) {
        invoices.pop();
        nextCursor = invoices[invoices.length - 1].id;
      }

      const list = invoices.map((inv: any) => {
        const firstPayment = inv.sppPayment[0];
        const months = inv.sppPayment.map((p: any) => ({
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
        data: {
          list,
          last_id: nextCursor,
          limit,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data semua riwayat SPP',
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
}
