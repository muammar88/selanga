import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { SistemLogsController } from './sistem-logs.controller';
import { SistemLogsService } from './sistem-logs.service';

class TestJwtSekolahStrategy extends PassportStrategy(Strategy, 'jwt-sekolah') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: 'dummy-jwt-secret-for-system-log-test',
      ignoreExpiration: false,
    });
  }

  validate(payload: Record<string, unknown>) {
    return payload;
  }
}

describe('SistemLogsController HTTP responses', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const accessToken = jwtService.sign(
    {
      id: 17,
      sekolah_id: 17,
      uuid: 'school-a',
      role: 'admin',
      username: 'admin-a',
      name: 'Admin A',
    },
    {
      secret: 'dummy-jwt-secret-for-system-log-test',
      expiresIn: '5m',
    },
  );

  const service = {
    findAll: jest.fn().mockResolvedValue({
      data: {
        list: [
          {
            id: 1,
            action: 'CREATE',
            module: 'Daftar Kelas',
            description: 'Admin A menambahkan data',
            created_at_formatted: '25 November 2026 10:00:00',
          },
        ],
        total: 1,
      },
    }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [SistemLogsController],
      providers: [
        TestJwtSekolahStrategy,
        { provide: SistemLogsService, useValue: service },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const authorize = (requestBuilder: request.Test) =>
    requestBuilder.set('Authorization', `Bearer ${accessToken}`);

  it('returns paginated logs for the authenticated school', async () => {
    const response = await authorize(
      request(app.getHttpServer()).get(
        '/sekolah/school-a/logs?search=Kelas&page=2&limit=25',
      ),
    ).expect(200);

    expect(response.body).toMatchObject({
      data: {
        list: [{ action: 'CREATE', module: 'Daftar Kelas' }],
        total: 1,
      },
    });
    expect(service.findAll).toHaveBeenCalledWith(17, 'Kelas', 2, 25);
  });

  it('rejects a school session that tries to read another school URL', async () => {
    await authorize(
      request(app.getHttpServer()).get('/sekolah/school-b/logs'),
    ).expect(403);

    expect(service.findAll).not.toHaveBeenCalled();
  });

  it('rejects requests without authentication', async () => {
    await request(app.getHttpServer())
      .get('/sekolah/school-a/logs')
      .expect(401);

    expect(service.findAll).not.toHaveBeenCalled();
  });

  it('rejects invalid and excessive pagination values', async () => {
    await authorize(
      request(app.getHttpServer()).get(
        '/sekolah/school-a/logs?page=0&limit=abc',
      ),
    ).expect(400);
    await authorize(
      request(app.getHttpServer()).get('/sekolah/school-a/logs?limit=101'),
    ).expect(400);

    expect(service.findAll).not.toHaveBeenCalled();
  });
});
