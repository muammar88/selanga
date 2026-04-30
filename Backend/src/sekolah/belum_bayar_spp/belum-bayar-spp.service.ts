import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePaymentSppDto } from './dto/create.dto';

@Injectable()
export class BelumBayarSppService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    cursor?: number,
    limit: number = 10,
    siswa_id?: number,
  ) {
    try {
      const args: Prisma.SppSiswaFindManyArgs = {
        where: {
          sekolah_id,
          paid_at: null, // Hanya ambil tagihan yang BELUM lunas
          ...(siswa_id ? { siswa_id } : {}),
          ...(search
            ? {
                siswa: {
                  name: { contains: search, mode: 'insensitive' },
                },
              }
            : {}),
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
            select: {
              name: true,
              nis: true,
            },
          },
          installment_info: {
            select: {
              installment_number: true,
              description: true,
            },
          },
        },
        take: limit + 1,
        orderBy: { id: 'desc' },
      };

      if (cursor) {
        args.cursor = { id: cursor };
        args.skip = 1;
      }

      const tagihan = await this.prisma.sppSiswa.findMany(args);

      let nextCursor: number | null = null;
      if (tagihan.length > limit) {
        tagihan.pop();
        nextCursor = tagihan[tagihan.length - 1].id;
      }

      const list = tagihan.map((t) => ({
        ...t,
        is_paid: t.amount_paid >= (t.amount_billed || 0),
      }));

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

  async payment(
    sekolah_id: number,
    pegawai_id: number,
    createPaymentSpp: CreatePaymentSppDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Ambil data tagihan yang dipilih untuk memastikan miliknya valid & belum lunas
      const tagihanList = await tx.sppSiswa.findMany({
        where: {
          id: { in: createPaymentSpp.spp_siswa_ids },
          sekolah_id,
          siswa_id: createPaymentSpp.siswa_id,
        },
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
      const invoiceNumber = `INV-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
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
        await tx.sppSiswa.update({
          where: { id: tagihan.id },
          data: {
            amount_paid: tagihan.amount_billed || 0,
            paid_at: new Date(),
            installment_info_id: invoice.id,
          },
        });

        // 4b. Buat Financial Record (SppPayment)
        // Strategi: Kita rekam Total Uang Fisik dan Kembalian di record pertama saja
        // agar nominal di database tidak double saat digenerate report keuangan.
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
