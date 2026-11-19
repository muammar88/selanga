import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { PrismaService } from 'src/prisma/prisma.service';
import { SekolahTenantGuard } from '../common/guards/jwt-auth.guard';
import { PendaftarPpdbLulusController } from './pendaftar_ppdb_lulus.controller';
import { PendaftarPpdbLulusService } from './pendaftar_ppdb_lulus.service';

const JWT_SECRET = 'dummy-jwt-secret-for-ppdb-migration-test';

class TestJwtSekolahStrategy extends PassportStrategy(Strategy, 'jwt-sekolah') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: JWT_SECRET,
      ignoreExpiration: false,
    });
  }

  validate(payload: Record<string, unknown>) {
    return payload;
  }
}

describe('Pendaftar PPDB lulus tenant HTTP authorization', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const service = {
    findAll: jest.fn(),
    migrate: jest.fn(),
  };
  const prisma = {
    pendaftarPpdb: {
      findFirst: jest.fn(),
    },
  };

  const signToken = (uuid: string, role: 'admin' | 'pegawai') =>
    jwtService.sign(
      {
        id: role === 'admin' ? 1 : 2,
        sekolah_id: 1,
        uuid,
        role,
        username: `${role}-a`,
        name: `Sesi ${role} A`,
      },
      {
        secret: JWT_SECRET,
        expiresIn: '5m',
      },
    );

  const adminSchoolA = signToken('school-a', 'admin');
  const employeeSchoolA = signToken('school-a', 'pegawai');

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [PendaftarPpdbLulusController],
      providers: [
        TestJwtSekolahStrategy,
        SekolahTenantGuard,
        { provide: PendaftarPpdbLulusService, useValue: service },
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.pendaftarPpdb.findFirst.mockResolvedValue({ id: 7 });
    service.findAll.mockResolvedValue({ data: { list: [], total: 0 } });
    service.migrate.mockResolvedValue({
      message: 'Berhasil migrasi pendaftar ke siswa',
      data: { id: 10 },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it.each([
    ['admin', adminSchoolA],
    ['pegawai', employeeSchoolA],
  ])(
    'rejects a %s session from school A when the URL uses school B',
    async (_role, accessToken) => {
      const migrateResponse = await request(app.getHttpServer())
        .post('/sekolah/school-b/pendaftar-ppdb-lulus/7/migrate')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(migrateResponse.status).toBe(403);
      expect(migrateResponse.body.message).toBe(
        'Sesi tidak memiliki akses ke sekolah pada URL.',
      );

      const listResponse = await request(app.getHttpServer())
        .get('/sekolah/school-b/pendaftar-ppdb-lulus')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(listResponse.status).toBe(403);
      expect(service.findAll).not.toHaveBeenCalled();
      expect(service.migrate).not.toHaveBeenCalled();
      expect(prisma.pendaftarPpdb.findFirst).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['admin', adminSchoolA],
    ['pegawai', employeeSchoolA],
  ])(
    'allows a %s session to migrate within its own school without role escalation',
    async (_role, accessToken) => {
      const response = await request(app.getHttpServer())
        .post('/sekolah/school-a/pendaftar-ppdb-lulus/7/migrate')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(201);

      expect(response.body).toEqual({
        message: 'Berhasil migrasi pendaftar ke siswa',
        data: { id: 10 },
      });
      expect(prisma.pendaftarPpdb.findFirst).toHaveBeenCalledWith({
        where: {
          id: 7,
          sekolah: {
            uuid: 'school-a',
          },
        },
      });
      expect(service.migrate).toHaveBeenCalledWith('school-a', 7);
    },
  );
});
