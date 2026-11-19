import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { PpdbPublicController } from './ppdb.controller';
import { PpdbPublicService } from './ppdb.service';

const SCHOOL_UUID = '11111111-1111-4111-8111-111111111111';

describe('PPDB registration rate limit', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([
          {
            ttl: 60_000,
            limit: 2,
          },
        ]),
      ],
      controllers: [PpdbPublicController],
      providers: [
        {
          provide: PpdbPublicService,
          useValue: {
            register: jest.fn().mockResolvedValue({
              message: 'Pendaftaran berhasil',
              data: { id: 1 },
            }),
            checkStatus: jest.fn(),
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const registration = () =>
    request(app.getHttpServer())
      .post(`/sekolah/${SCHOOL_UUID}/public/ppdb/register`)
      .field('sekolah_id', '1')
      .field('ppdb_id', '10')
      .field('name', 'Pendaftar Uji')
      .field('nem', 'RATE-LIMIT-TEST')
      .field('data', '{}');

  it('returns 429 after the configured registration burst', async () => {
    expect((await registration()).status).toBe(201);
    expect((await registration()).status).toBe(201);
    expect((await registration()).status).toBe(429);
  });
});
