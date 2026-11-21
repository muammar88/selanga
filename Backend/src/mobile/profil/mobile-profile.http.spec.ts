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
  const profileService = { getProfile: jest.fn() };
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
});
