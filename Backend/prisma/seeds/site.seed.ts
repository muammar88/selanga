import { PrismaClient } from '@prisma/client';

export default async function siteSeed(prisma: PrismaClient) {
  await prisma.site.createMany({
    data: [
      {
        name: 'Selanga',
        url: 'http://selanga.local:5173',
        ssl: 'https://selanga.local:5173',
        type: 'selanga',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Selanga',
        url: 'http://selanga.com',
        ssl: 'https://selanga.com',
        type: 'selanga',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'SMA Negeri 9 Abdya',
        url: 'http://demo.selanga.com',
        ssl: 'https://demo.selanga.com',
        type: 'sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'SMA Negeri 9 Abdya',
        url: 'http://sman9abdya.local:5173',
        ssl: 'https://sman9abdya.local:5173',
        type: 'sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'SMA Negeri 2 Banda Aceh',
        url: 'http://sman2bandaaceh.local:5173',
        ssl: 'https://sman2bandaaceh.local:5173',
        type: 'sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'SMA Negeri 3 Banda Aceh',
        url: 'http://sman3bandaaceh.local:5173',
        ssl: 'https://sman3bandaaceh.local:5173',
        type: 'sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'SMA Lab School Unsyiah',
        url: 'http://smalabschoolunsyiah.local:5173',
        ssl: 'https://smalabschoolunsyiah.local:5173',
        type: 'sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'SMA 10 Fajar Harapan',
        url: 'http://sma10fajarharapan.local',
        ssl: 'https://sma10fajarharapan.local',
        type: 'sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
