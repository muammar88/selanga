import {
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService, MobileJwtPayload } from './auth.service';

interface SessionRecord {
  id: number;
  pegawai_id: number;
  sekolah_id: number;
  jti: string;
  refresh_token_hash: string;
  expires_at: Date;
  revoked_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

describe('Mobile AuthService', () => {
  const schoolA = {
    id: 10,
    uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    name: 'Sekolah A',
    logo: '/public/logo-a.png',
    primary_color: '#0f2155',
    secondary_color: '#ffffff',
  };
  const schoolB = {
    ...schoolA,
    id: 20,
    uuid: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    name: 'Sekolah B',
  };
  const pegawaiA = {
    id: 7,
    uuid: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    username: 'pegawai-a',
    name: 'Pegawai A',
    password: '',
    status_aktif: 'aktif',
  };

  let service: AuthService;
  let sessions: SessionRecord[];
  let nextSessionId: number;
  let webRefreshToken: string | null;
  let prisma: {
    sekolah: { findUnique: jest.Mock };
    pegawai: {
      findFirst: jest.Mock;
      update: jest.Mock;
    };
    mobileSession: {
      create: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      updateMany: jest.Mock;
    };
  };

  beforeAll(async () => {
    pegawaiA.password = await bcrypt.hash('benar123', 4);
  });

  beforeEach(() => {
    sessions = [];
    nextSessionId = 1;
    webRefreshToken = 'raw-web-refresh-token';
    prisma = {
      sekolah: { findUnique: jest.fn() },
      pegawai: {
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      mobileSession: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        updateMany: jest.fn(),
      },
    };
    prisma.sekolah.findUnique.mockImplementation(
      ({ where }: { where: { uuid: string } }) =>
        Promise.resolve(
          where.uuid === schoolA.uuid
            ? schoolA
            : where.uuid === schoolB.uuid
              ? schoolB
              : null,
        ),
    );
    prisma.pegawai.findFirst.mockImplementation(
      ({
        where,
      }: {
        where: { sekolah_id?: number; sekolah?: { uuid?: string } };
      }) =>
        Promise.resolve(
          where.sekolah_id === schoolA.id ||
            where.sekolah?.uuid === schoolA.uuid
            ? {
                ...pegawaiA,
                sekolah_id: schoolA.id,
                sekolah: schoolA,
                refresh_token: webRefreshToken,
              }
            : null,
        ),
    );
    prisma.mobileSession.create.mockImplementation(
      ({
        data,
      }: {
        data: Omit<
          SessionRecord,
          'id' | 'revoked_at' | 'created_at' | 'updated_at'
        >;
      }) => {
        const now = new Date();
        const record: SessionRecord = {
          id: nextSessionId++,
          ...data,
          revoked_at: null,
          created_at: now,
          updated_at: now,
        };
        sessions.push(record);
        return Promise.resolve(record);
      },
    );
    prisma.mobileSession.findUnique.mockImplementation(
      ({ where }: { where: { jti: string } }) => {
        const session = sessions.find((item) => item.jti === where.jti);
        return Promise.resolve(session == null ? null : { ...session });
      },
    );
    prisma.mobileSession.findFirst.mockImplementation(
      ({ where }: { where: Record<string, unknown> }) => {
        const session = sessions.find((item) => matches(item, where));
        return Promise.resolve(session == null ? null : { ...session });
      },
    );
    prisma.mobileSession.updateMany.mockImplementation(
      ({
        where,
        data,
      }: {
        where: Record<string, unknown>;
        data: Partial<SessionRecord>;
      }) => {
        const matched = sessions.filter((session) => matches(session, where));
        for (const session of matched) Object.assign(session, data);
        return Promise.resolve({ count: matched.length });
      },
    );

    const config = {
      get: (key: string) =>
        ({
          JWT_SECRET_MOBILE: 'access-secret-mobile-123',
          JWT_REFRESH_SECRET_MOBILE: 'refresh-secret-mobile-456',
          JWT_EXPIRES_MOBILE: '60',
          JWT_REFRESH_EXPIRES_MOBILE: '7d',
        })[key],
    } as ConfigService;
    service = new AuthService(
      prisma as unknown as PrismaService,
      new JwtService(),
      config,
    );
  });

  it('login membuat MobileSession aman tanpa menyentuh sesi web', async () => {
    const result = await service.login(schoolA.uuid, {
      username: pegawaiA.username,
      password: 'benar123',
    });

    expect(result.data.user).toEqual({
      id: pegawaiA.id,
      uuid: pegawaiA.uuid,
      username: pegawaiA.username,
      name: pegawaiA.name,
    });
    expect(result.data.school).toEqual(schoolA);
    expect(Date.parse(result.data.access_token_expires_at)).not.toBeNaN();
    expect(JSON.stringify(result.data)).not.toContain('password');

    const access = new JwtService().decode<MobileJwtPayload>(
      result.data.access_token,
    )!;
    const refresh = new JwtService().decode<MobileJwtPayload>(
      result.data.refresh_token,
    )!;
    expect(access).toMatchObject({
      user_id: pegawaiA.id,
      user_uuid: pegawaiA.uuid,
      school_id: schoolA.id,
      school_uuid: schoolA.uuid,
      username: pegawaiA.username,
      token_type: 'access',
    });
    expect(access.jti).toBe(refresh.jti);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({
      pegawai_id: pegawaiA.id,
      sekolah_id: schoolA.id,
      jti: refresh.jti,
      revoked_at: null,
    });
    expect(sessions[0].refresh_token_hash).toBe(
      createHash('sha256').update(result.data.refresh_token).digest('hex'),
    );
    expect(sessions[0].refresh_token_hash).not.toBe(result.data.refresh_token);
    expect(prisma.pegawai.update).not.toHaveBeenCalled();
    expect(webRefreshToken).toBe('raw-web-refresh-token');
  });

  it('password salah tidak membuat sesi', async () => {
    await expect(
      service.login(schoolA.uuid, {
        username: pegawaiA.username,
        password: 'salah123',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.mobileSession.create).not.toHaveBeenCalled();
  });

  it.each([
    ['pegawai sekolah A melalui UUID sekolah B', schoolB.uuid],
    ['UUID sekolah tidak ditemukan', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'],
  ])('menolak %s', async (_label, routeUuid) => {
    await expect(
      service.login(routeUuid, {
        username: pegawaiA.username,
        password: 'benar123',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rotasi mengganti jti/hash dan token lama langsung ditolak', async () => {
    const login = await service.login(schoolA.uuid, {
      username: pegawaiA.username,
      password: 'benar123',
    });
    const oldRefresh = login.data.refresh_token;
    const oldJti = new JwtService().decode<MobileJwtPayload>(oldRefresh)!.jti;

    const refreshed = await service.refreshToken(schoolA.uuid, oldRefresh);
    const newJti = new JwtService().decode<MobileJwtPayload>(
      refreshed.data.refresh_token,
    )!.jti;

    expect(refreshed.data.refresh_token).not.toBe(oldRefresh);
    expect(newJti).not.toBe(oldJti);
    expect(sessions[0].jti).toBe(newJti);
    await expect(
      service.refreshToken(schoolA.uuid, oldRefresh),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refresh paralel dengan token lama hanya berhasil sekali', async () => {
    const login = await service.login(schoolA.uuid, {
      username: pegawaiA.username,
      password: 'benar123',
    });
    const results = await Promise.allSettled([
      service.refreshToken(schoolA.uuid, login.data.refresh_token),
      service.refreshToken(schoolA.uuid, login.data.refresh_token),
    ]);

    expect(results.filter((item) => item.status === 'fulfilled')).toHaveLength(
      1,
    );
    expect(results.filter((item) => item.status === 'rejected')).toHaveLength(
      1,
    );
  });

  it('refresh token sekolah A ditolak melalui route sekolah B', async () => {
    const login = await service.login(schoolA.uuid, {
      username: pegawaiA.username,
      password: 'benar123',
    });

    await expect(
      service.refreshToken(schoolB.uuid, login.data.refresh_token),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('dua perangkat memiliki sesi independen', async () => {
    const deviceOne = await service.login(schoolA.uuid, {
      username: pegawaiA.username,
      password: 'benar123',
    });
    const deviceTwo = await service.login(schoolA.uuid, {
      username: pegawaiA.username,
      password: 'benar123',
    });
    expect(sessions).toHaveLength(2);

    const rotatedOne = await service.refreshToken(
      schoolA.uuid,
      deviceOne.data.refresh_token,
    );
    await service.logout(
      schoolA.uuid,
      pegawaiA.id,
      rotatedOne.data.refresh_token,
    );

    await expect(
      service.refreshToken(schoolA.uuid, rotatedOne.data.refresh_token),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(
      service.refreshToken(schoolA.uuid, deviceTwo.data.refresh_token),
    ).resolves.toBeDefined();
  });

  it('perubahan refresh token web tidak membatalkan sesi mobile', async () => {
    const device = await service.login(schoolA.uuid, {
      username: pegawaiA.username,
      password: 'benar123',
    });

    // Simulasi update profil web yang menulis ulang Pegawai.refresh_token.
    webRefreshToken = 'raw-web-refresh-token-baru';

    await expect(
      service.refreshToken(schoolA.uuid, device.data.refresh_token),
    ).resolves.toBeDefined();
    expect(prisma.pegawai.update).not.toHaveBeenCalled();
  });

  it('logout mencabut hanya sesi yang dipilih dan access token menjadi pasif', async () => {
    const login = await service.login(schoolA.uuid, {
      username: pegawaiA.username,
      password: 'benar123',
    });
    const access = new JwtService().decode<MobileJwtPayload>(
      login.data.access_token,
    )!;
    expect(await service.isAccessSessionActive(access)).toBe(true);

    await service.logout(schoolA.uuid, pegawaiA.id, login.data.refresh_token);
    expect(sessions[0].revoked_at).toBeInstanceOf(Date);
    expect(await service.isAccessSessionActive(access)).toBe(false);
    await expect(
      service.refreshToken(schoolA.uuid, login.data.refresh_token),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('konfigurasi JWT hilang gagal secara aman tanpa membocorkan nilai', async () => {
    const broken = new AuthService(
      prisma as unknown as PrismaService,
      new JwtService(),
      { get: () => undefined } as unknown as ConfigService,
    );

    await expect(
      broken.login(schoolA.uuid, {
        username: pegawaiA.username,
        password: 'benar123',
      }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});

function matches(
  session: SessionRecord,
  where: Record<string, unknown>,
): boolean {
  return Object.entries(where).every(([key, expected]) => {
    const actual = session[key as keyof SessionRecord];
    if (
      expected != null &&
      typeof expected === 'object' &&
      !(expected instanceof Date) &&
      'gt' in expected
    ) {
      return actual instanceof Date && actual > (expected as { gt: Date }).gt;
    }
    return actual === expected;
  });
}
