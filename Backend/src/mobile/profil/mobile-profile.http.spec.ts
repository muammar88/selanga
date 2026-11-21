import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt, Strategy } from 'passport-jwt';
import request from 'supertest';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';
import { JwtMobileAuthGuard } from '../common/guards/jwt-auth.guard';
import { MobileProfileController } from './mobile-profile.controller';
import { MobileProfileService } from './mobile-profile.service';

const JWT_SECRET = 'mobile-profile-test-access-secret-123';
const SCHOOL_UUID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTHER_SCHOOL_UUID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

class TestJwtMobileStrategy extends PassportStrategy(Strategy, 'jwt-mobile') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: JWT_SECRET,
      ignoreExpiration: false,
    });
  }

  validate(payload: Record<string, unknown>) {
    return {
      id: payload.user_id,
      sekolah_id: payload.school_id,
      sekolah_uuid: payload.school_uuid,
      school: { uuid: payload.school_uuid },
    };
  }
}

describe('Mobile profile HTTP contract', () => {
  let app: INestApplication;
  const jwtService = new JwtService();
  const profileService = {
    getProfile: jest.fn(),
    updateProfile: jest.fn(),
  };
  const accessToken = jwtService.sign(
    {
      user_id: 7,
      school_id: 10,
      school_uuid: SCHOOL_UUID,
    },
    { secret: JWT_SECRET, expiresIn: '5m' },
  );

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [MobileProfileController],
      providers: [
        TestJwtMobileStrategy,
        JwtMobileAuthGuard,
        { provide: MobileProfileService, useValue: profileService },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    profileService.getProfile.mockResolvedValue({
      id: 7,
      username: 'pegawai',
    });
    profileService.updateProfile.mockResolvedValue({
      id: 7,
      name: 'Nama Baru',
      gender: 'perempuan',
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('reads the profile only from the authenticated mobile session', async () => {
    const response = await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/profil`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toEqual({
      data: { id: 7, username: 'pegawai' },
    });
    expect(response.headers['cache-control']).toBe(
      'private, no-store, max-age=0',
    );
    expect(profileService.getProfile).toHaveBeenCalledWith({
      pegawai_id: 7,
      sekolah_id: 10,
      sekolah_uuid: SCHOOL_UUID,
    });
  });

  it('rejects a token for another school UUID before reading data', async () => {
    await request(app.getHttpServer())
      .get(`/mobile/${OTHER_SCHOOL_UUID}/profil`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);

    expect(profileService.getProfile).not.toHaveBeenCalled();
  });

  it('rejects a missing mobile token', async () => {
    await request(app.getHttpServer())
      .get(`/mobile/${SCHOOL_UUID}/profil`)
      .expect(401);

    expect(profileService.getProfile).not.toHaveBeenCalled();
  });

  it('updates only the authenticated profile with trimmed allowed fields', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/mobile/${SCHOOL_UUID}/profil`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: '  Nama Baru  ', gender: 'perempuan' })
      .expect(200);

    expect(response.body).toEqual({
      message: 'Profil berhasil diperbarui',
      data: {
        id: 7,
        name: 'Nama Baru',
        gender: 'perempuan',
      },
    });
    expect(response.headers['cache-control']).toBe(
      'private, no-store, max-age=0',
    );
    expect(profileService.updateProfile).toHaveBeenCalledWith(
      {
        pegawai_id: 7,
        sekolah_id: 10,
        sekolah_uuid: SCHOOL_UUID,
      },
      { name: 'Nama Baru', gender: 'perempuan' },
    );
    expect(profileService.getProfile).not.toHaveBeenCalled();
  });

  it('accepts a partial gender-only update', async () => {
    await request(app.getHttpServer())
      .patch(`/mobile/${SCHOOL_UUID}/profil`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ gender: 'laki_laki' })
      .expect(200);

    expect(profileService.updateProfile).toHaveBeenCalledWith(
      {
        pegawai_id: 7,
        sekolah_id: 10,
        sekolah_uuid: SCHOOL_UUID,
      },
      { gender: 'laki_laki' },
    );
  });

  it.each([
    ['empty object', {}],
    ['top-level array', [{ name: 'Nama Baru' }]],
    ['null name', { name: null }],
    ['null gender', { gender: null }],
    ['whitespace name', { name: '   ' }],
    ['too long name', { name: 'a'.repeat(151) }],
    ['wrong name type', { name: 12 }],
    ['invalid gender', { gender: 'other' }],
    ['forbidden identity field', { id: 99, name: 'Nama Baru' }],
    ['forbidden credential field', { password: 'secret' }],
    ['forbidden tenant field', { sekolah_id: 99 }],
  ])('rejects %s without calling the service', async (_label, body) => {
    await request(app.getHttpServer())
      .patch(`/mobile/${SCHOOL_UUID}/profil`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send(body)
      .expect(400);

    expect(profileService.updateProfile).not.toHaveBeenCalled();
  });

  it('rejects a null JSON body', async () => {
    await request(app.getHttpServer())
      .patch(`/mobile/${SCHOOL_UUID}/profil`)
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Content-Type', 'application/json')
      .send('null')
      .expect(400);

    expect(profileService.updateProfile).not.toHaveBeenCalled();
  });

  it('rejects PATCH without a token or with another tenant', async () => {
    await request(app.getHttpServer())
      .patch(`/mobile/${SCHOOL_UUID}/profil`)
      .send({ name: 'Nama Baru' })
      .expect(401);

    await request(app.getHttpServer())
      .patch(`/mobile/${OTHER_SCHOOL_UUID}/profil`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Nama Baru' })
      .expect(403);

    expect(profileService.updateProfile).not.toHaveBeenCalled();
  });

  it('rejects expired or incorrectly signed PATCH access tokens', async () => {
    const expiredToken = jwtService.sign(
      {
        user_id: 7,
        school_id: 10,
        school_uuid: SCHOOL_UUID,
      },
      { secret: JWT_SECRET, expiresIn: -1 },
    );
    const wrongSignatureToken = jwtService.sign(
      {
        user_id: 7,
        school_id: 10,
        school_uuid: SCHOOL_UUID,
      },
      { secret: 'a-different-mobile-secret-123', expiresIn: '5m' },
    );

    await request(app.getHttpServer())
      .patch(`/mobile/${SCHOOL_UUID}/profil`)
      .set('Authorization', `Bearer ${expiredToken}`)
      .send({ name: 'Nama Baru' })
      .expect(401);

    await request(app.getHttpServer())
      .patch(`/mobile/${SCHOOL_UUID}/profil`)
      .set('Authorization', `Bearer ${wrongSignatureToken}`)
      .send({ name: 'Nama Baru' })
      .expect(401);

    expect(profileService.updateProfile).not.toHaveBeenCalled();
  });
});
