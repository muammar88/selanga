import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AppService {
  constructor(private prisma: PrismaService) {}

  async checkDomain(domain: string): Promise<{
    data: {
      exist: boolean;
      type: string;
      uuid?: string;
    };
  }> {
    if (!domain) {
      throw new NotFoundException('Domain tidak ditemukan');
    }

    // 🔥 bersihkan domain
    let cleanDomain = domain;

    if (
      !cleanDomain.startsWith('http://') &&
      !cleanDomain.startsWith('https://')
    ) {
      cleanDomain = `http://${cleanDomain}`;
    }

    console.log('Mengecek domain:', cleanDomain);

    const site = await this.prisma.site.findFirst({
      where: {
        OR: [
          {
            url: cleanDomain,
          },
          {
            ssl: cleanDomain,
          },
        ],
      },
      include: {
        sekolah: true,
      },
    });

    if (!site) {
      throw new NotFoundException('Domain tidak terdaftar');
    }

    const data: {
      exist: boolean;
      type: string;
      uuid?: string;
    } = {
      exist: true,
      type: 'selanga',
    };

    // 🔥 cek kalau type sekolah
    if (site.type === 'sekolah' && site.sekolah.length > 0) {
      data.uuid = site.sekolah[0].uuid;
      data.type = 'sekolah';
    }

    console.log('Domain ditemukan:', site);

    return { data };
  }
}
