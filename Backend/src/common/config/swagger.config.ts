import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import { AuthModule as MobileAuthModule } from '../../mobile/auth/auth.module';
import { MobileModule } from '../../mobile/mobile.module';

export function setupSwagger(app: INestApplication) {
  const configService = app.get(ConfigService);

  // SWAGGER BASIC AUTH MIDDLEWARE
  app.use(
    ['/documentation', '/documentation-json'],
    (req: Request, res: Response, next: NextFunction) => {
      const b64auth = (req.headers.authorization || '').split(' ')[1] || '';
      const [login, password] = Buffer.from(b64auth, 'base64')
        .toString()
        .split(':');

      const swaggerUser = configService.get<string>('SWAGGER_USER');
      const swaggerPassword = configService.get<string>('SWAGGER_PASSWORD');

      if (
        login &&
        password &&
        login === swaggerUser &&
        password === swaggerPassword
      ) {
        return next();
      }

      res.set('WWW-Authenticate', 'Basic realm="401"');
      res.status(401).send('Authentication required.');
    },
  );

  // CONFIG SWAGGER (Mobile)
  const mobileConfig = new DocumentBuilder()
    .setTitle('Selanga Mobile API')
    .setDescription('API Documentation khusus untuk Mobile (Endpoint /mobile)')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Masukkan Access Token Pegawai',
        in: 'header',
      },
      'jwt-mobile',
    )
    .build();

  const mobileOptions = {
    include: [MobileModule, MobileAuthModule],
  };

  const mobileDocument = SwaggerModule.createDocument(
    app,
    mobileConfig,
    mobileOptions,
  );
  SwaggerModule.setup('documentation', app, mobileDocument);
}
