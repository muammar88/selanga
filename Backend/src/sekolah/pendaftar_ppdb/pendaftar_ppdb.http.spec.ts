import { BadRequestException, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { PpdbRegistrationWindowService } from 'src/public/ppdb/ppdb-registration-window.service';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { SekolahService } from '../sekolah.service';
import { PendaftarPpdbController } from './pendaftar_ppdb.controller';
import { PendaftarPpdbService } from './pendaftar_ppdb.service';
import { CreatePipe } from './pipes/create.pipe';
import { UpdatePipe } from './pipes/update.pipe';

describe('Pendaftar PPDB admin registration HTTP', () => {
  let app: INestApplication;
  let prisma: MockPrismaService;
  let registrationWindow: { assertOpen: jest.Mock };

  beforeAll(async () => {
    prisma = createPrismaMock();
    registrationWindow = {
      assertOpen: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [PendaftarPpdbController],
      providers: [
        PendaftarPpdbService,
        CreatePipe,
        UpdatePipe,
        { provide: PrismaService, useValue: prisma },
        {
          provide: SekolahService,
          useValue: {
            findOneByUUID: jest.fn().mockResolvedValue({ id: 1 }),
          },
        },
        {
          provide: PpdbRegistrationWindowService,
          useValue: registrationWindow,
        },
      ],
    })
      .overrideGuard(JwtSekolahAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.ppdb.findFirst.mockResolvedValue({ id: 10 } as any);
    prisma.pendaftarPpdb.create.mockResolvedValue({
      id: 99,
      name: 'Calon Siswa',
    } as any);
    registrationWindow.assertOpen.mockResolvedValue({
      id: 10,
      sekolah_id: 1,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('inserts an admin registration when the shared window is open', async () => {
    const response = await request(app.getHttpServer())
      .post('/sekolah/school-uuid/pendaftar-ppdb')
      .send({ name: 'Calon Siswa', ppdb_id: 10 });

    expect(response.status).toBe(201);
    expect(registrationWindow.assertOpen).toHaveBeenCalledWith(1, 10);
    expect(prisma.pendaftarPpdb.create).toHaveBeenCalledTimes(1);
  });

  it('returns the business 400 instead of converting it to 500', async () => {
    registrationWindow.assertOpen.mockRejectedValue(
      new BadRequestException('Pendaftaran PPDB sudah ditutup.'),
    );

    const response = await request(app.getHttpServer())
      .post('/sekolah/school-uuid/pendaftar-ppdb')
      .send({ name: 'Calon Siswa', ppdb_id: 10 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Pendaftaran PPDB sudah ditutup.');
    expect(prisma.pendaftarPpdb.create).not.toHaveBeenCalled();
  });
});
