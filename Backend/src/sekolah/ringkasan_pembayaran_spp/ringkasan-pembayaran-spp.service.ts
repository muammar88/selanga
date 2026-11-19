import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class RingkasanPembayaranSppService {
  constructor(private prisma: PrismaService) {}

  async getStats(sekolah_id: number) {
    try {
      const stats = await this.prisma.sppSiswa.aggregate({
        where: { sekolah_id },
        _sum: {
          amount_billed: true,
          amount_paid: true,
        },
      });

      const totalBilled = stats._sum.amount_billed || 0;
      const totalPaid = stats._sum.amount_paid || 0;
      const totalOutstanding = totalBilled - totalPaid;

      return {
        data: {
          total_billed: totalBilled,
          total_paid: totalPaid,
          total_outstanding: totalOutstanding,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil statistik SPP');
    }
  }

  async getStudentRecap(
    sekolah_id: number,
    search?: string,
    cursor?: number,
    limit: number = 10,
  ) {
    try {
      const where = {
        sekolah_id,
        status: 'aktif' as const, // Filter siswa aktif
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' as const } },
                { nis: { contains: search, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      };

      const students = await this.prisma.siswa.findMany({
        where,
        include: {
          kelas: true,
          sppSiswa: {
            select: {
              amount_billed: true,
              amount_paid: true,
              paid_at: true,
            },
          },
        },
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        orderBy: { id: 'desc' }, // Konsisten dengan modul lain
      });

      let nextCursor: number | null = null;
      if (students.length > limit) {
        students.pop();
        nextCursor = students[students.length - 1].id;
      }

      const list = students.map((siswa) => {
        const totalBilled = siswa.sppSiswa.reduce(
          (sum, s) => sum + (s.amount_billed || 0),
          0,
        );
        const totalPaid = siswa.sppSiswa.reduce(
          (sum, s) => sum + (s.amount_paid || 0),
          0,
        );
        const outstanding = totalBilled - totalPaid;

        let status = 'UNPAID';
        if (totalPaid > 0) {
          if (totalPaid >= totalBilled && totalBilled > 0) {
            status = 'PAID';
          } else {
            status = 'INSTALLMENT';
          }
        }

        const lastPayment = siswa.sppSiswa
          .filter((s) => s.paid_at !== null)
          .sort(
            (a, b) =>
              new Date(b.paid_at!).getTime() - new Date(a.paid_at!).getTime(),
          )[0];

        return {
          id: siswa.id,
          name: siswa.name,
          nis: siswa.nis,
          kelas: siswa.kelas?.name || '-',
          total_billed: totalBilled,
          total_paid: totalPaid,
          total_outstanding: outstanding,
          status,
          last_payment_at: lastPayment?.paid_at || null,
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
      throw new InternalServerErrorException('Gagal mengambil rekap SPP siswa');
    }
  }

  async getIncomeReport(
    sekolah_id: number,
    start_date?: string,
    end_date?: string,
  ) {
    try {
      const where: any = { sekolah_id };

      if (start_date && end_date) {
        where.paid_at = {
          gte: new Date(start_date),
          lte: new Date(end_date),
        };
      }

      const payments = await this.prisma.sppPayment.findMany({
        where,
        orderBy: { paid_at: 'desc' },
        include: {
          spp_siswa: {
            include: {
              siswa: {
                select: { name: true, nis: true },
              },
            },
          },
          receiver: {
            select: { name: true },
          },
        },
      });

      const totalIncome = payments.reduce(
        (sum, p) => sum + p.amount_paid - p.change_amount,
        0,
      );

      const mappedPayments = payments.map((p) => ({
        id: p.id,
        siswa_name: p.spp_siswa.siswa.name,
        siswa_nis: p.spp_siswa.siswa.nis,
        amount_paid: p.amount_paid,
        paid_at: p.paid_at,
        payment_method: p.payment_method,
        receiver_name: p.receiver.name,
        note: p.note,
      }));

      return {
        data: {
          total_income: totalIncome,
          payments: mappedPayments,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil laporan pendapatan',
      );
    }
  }
}
