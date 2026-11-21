import { instanceToPlain, plainToInstance } from 'class-transformer';
import { Sekolah } from './sekolah.entity';

describe('Sekolah entity serialization', () => {
  it('excludes stored settings tokens and backend secrets', () => {
    const serialized = plainToInstance(Sekolah, {
      id: 1,
      name: 'Sekolah Uji',
      access_token: 'dummy-stored-access',
      refresh_token: 'dummy-stored-refresh',
      jwt_secret_sekolah: 'dummy-jwt',
      jwt_refresh_secret_sekolah: 'dummy-refresh-jwt',
      telegram_bot_token: 'dummy-telegram',
    });
    const json = JSON.stringify(instanceToPlain(serialized));

    expect(serialized.name).toBe('Sekolah Uji');
    expect(json).not.toContain('dummy-stored-access');
    expect(json).not.toContain('dummy-stored-refresh');
    expect(json).not.toContain('dummy-jwt');
    expect(json).not.toContain('dummy-refresh-jwt');
    expect(json).not.toContain('dummy-telegram');
  });
});
