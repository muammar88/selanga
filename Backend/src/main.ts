import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { WinstonModule } from 'nest-winston';
import { AppModule } from './app.module';
import { setupSwagger } from './common/config/swagger.config';
import { winstonConfig } from './common/config/winston.config';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { useContainer } from 'class-validator';
import { PrismaService } from './prisma/prisma.service';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: WinstonModule.createLogger(winstonConfig),
  });

  // ✅ TAMBAH INI (WAJIB)
  useContainer(app.select(AppModule), { fallbackOnErrors: true });

  // RESPONSE FORMAT SUCCESS
  app.useGlobalInterceptors(new TransformInterceptor());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
    }),
  );

  // RESPONSE FORMAT ERROR
  app.useGlobalFilters(new HttpExceptionFilter());

  // SET UP SWAGGER
  setupSwagger(app);

  const prisma = app.get(PrismaService);

  // // 🔥 ambil domain dari DB sekali
  // const sites = await prisma.site.findMany({
  //   select: { url: true },
  // });

  // const allowedOrigins = sites.map((s) => s.url);

  // console.log('Allowed Origins:', allowedOrigins);

  // app.enableCors({
  //   origin: (origin, callback) => {
  //     if (!origin) return callback(null, true);

  //     const cleanOrigin = origin.replace(/\/$/, '');

  //     if (allowedOrigins.includes(cleanOrigin)) {
  //       return callback(null, true);
  //     }

  //     return callback(new Error('Not allowed by CORS'), false);
  //   },
  //   credentials: true,
  // });

  app.enableCors({
    origin: (origin, callback) => {
      void (async () => {
        console.log('ORIGIN------:', origin);
        try {
          if (!origin) return callback(null, true);

          console.log('CORS check origin:', origin);
          console.log('CORS check origin:', origin);
          console.log('CORS check origin:', origin);

          const site = await prisma.site.findFirst({
            where: {
              OR: [
                {
                  url: origin,
                },
                {
                  ssl: origin,
                },
              ],
            },
          });
          console.log('1');
          console.log(site);
          console.log('1');
          if (site) {
            return callback(null, true);
          }

          return callback(new Error('Not allowed by CORS'), false);
        } catch (err) {
          console.log('2');
          console.log(err);
          console.log('2');
          return callback(new Error('CORS error'), false);
        }
      })();
      // try {
      //   console.log('CORS check origin:', origin);

      //   if (!origin) {
      //     return callback(null, true);
      //   }

      //   // 🔥 ambil domain dari origin
      //   const domain = origin
      //     .replace('http://', '')
      //     .replace('https://', '')
      //     .split(':')[0];

      //   // 🔥 cek ke database
      //   // const prisma = new PrismaClient();

      //   const site = prisma.site.findFirst({
      //     where: {
      //       url: `http://${domain}`, // atau sesuaikan dengan DB kamu
      //     },
      //   });

      //   if (site) {
      //     return callback(null, true); // ✅ allow
      //   }

      //   return callback(new Error('Not allowed by CORS'), false);
      // } catch (err) {
      //   return callback(new Error('CORS error'), false);
      // }
    },
    credentials: true,
  });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
