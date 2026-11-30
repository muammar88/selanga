import {
  ConflictException,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { PrismaService } from 'src/prisma/prisma.service';
import { PermitController } from './permit.controller';
import { PermitService } from './permit.service';

class TestJwtSekolahStrategy extends PassportStrategy(Strategy, 'jwt-sekolah') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: 'dummy-jwt-secret-for-permit-test',
      ignoreExpiration: false,
    });
  }

  validate(payload: Record<string, unknown>) {
    return payload;
  }
}

describe('PermitController HTTP responses', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const accessToken = jwtService.sign(
    { id: 1, uuid: 'school-a', sekolah_id: 17, role: 'admin' },
    {
      secret: 'dummy-jwt-secret-for-permit-test',
      expiresIn: '5m',
    },
  );
  const service = {
    create: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [PermitController],
      providers: [
        TestJwtSekolahStrategy,
        { provide: PermitService, useValue: service },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service.create.mockResolvedValue({ error: null, message: 'Success' });
  });

  const createRequest = (body: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/sekolah/school-a/permit')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(body);

  it('accepts a non-overlapping period and ignores a body-supplied school', async () => {
    const response = await createRequest({
      sekolah_id: 999,
      pegawai_id: 9,
      start_permit_date: '2026-11-13',
      end_permit_date: '2026-11-14',
      type: 'izin',
    }).expect(201);

    expect(response.body).toEqual({
      data: { error: null, message: 'Success' },
    });
    expect(service.create).toHaveBeenCalledWith(17, {
      pegawai_id: 9,
      start_permit_date: new Date('2026-11-13T00:00:00.000Z'),
      end_permit_date: new Date('2026-11-14T00:00:00.000Z'),
      type: 'izin',
    });
    expect(service.create.mock.calls[0][1]).not.toHaveProperty('sekolah_id');
  });

  it('exposes an overlap as 409 with the clear Indonesian message', async () => {
    service.create.mockRejectedValue(
      new ConflictException(
        'Periode izin bertumpang tindih dengan izin pegawai yang sudah tercatat',
      ),
    );

    const response = await createRequest({
      pegawai_id: 9,
      start_permit_date: '2026-11-10',
      end_permit_date: '2026-11-12',
      type: 'sakit',
    }).expect(409);

    expect(response.body).toEqual({
      message:
        'Periode izin bertumpang tindih dengan izin pegawai yang sudah tercatat',
      error: 'Conflict',
    });
  });

  it('rejects a reversed period during DTO validation', async () => {
    const response = await createRequest({
      pegawai_id: 9,
      start_permit_date: '2026-11-14',
      end_permit_date: '2026-11-13',
      type: 'izin',
    }).expect(400);

    expect(response.body.message).toContain(
      'Tanggal mulai izin tidak boleh setelah tanggal selesai izin',
    );
    expect(service.create).not.toHaveBeenCalled();
  });

  it('uses the same UTC calendar-date ordering as the service for datetimes', async () => {
    const response = await createRequest({
      pegawai_id: 9,
      start_permit_date: '2026-11-13T18:00:00Z',
      end_permit_date: '2026-11-13T08:00:00Z',
      type: 'izin',
    }).expect(201);

    expect(response.body).toEqual({
      data: { error: null, message: 'Success' },
    });
    expect(service.create).toHaveBeenCalledWith(
      17,
      expect.objectContaining({
        start_permit_date: new Date('2026-11-13T18:00:00.000Z'),
        end_permit_date: new Date('2026-11-13T08:00:00.000Z'),
      }),
    );
  });

  it.each([
    [
      'missing end date',
      {
        pegawai_id: 9,
        start_permit_date: '2026-11-13',
        type: 'izin',
      },
    ],
    [
      'invalid start date',
      {
        pegawai_id: 9,
        start_permit_date: 'not-a-date',
        end_permit_date: '2026-11-14',
        type: 'izin',
      },
    ],
  ])('rejects %s during DTO validation', async (_label, body) => {
    await createRequest(body).expect(400);

    expect(service.create).not.toHaveBeenCalled();
  });
});
