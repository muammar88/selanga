import 'reflect-metadata';
import { instanceToPlain, plainToInstance } from 'class-transformer';
import { SubjectScheduleEntity } from './subject-schedule-findAll.entity';

describe('SubjectScheduleEntity serialization', () => {
  it('excludes every stored school secret from a populated relation', () => {
    const entity = plainToInstance(SubjectScheduleEntity, {
      id: 1,
      sekolah: {
        id: 17,
        name: 'Sekolah Uji',
        access_token: 'dummy-access-token',
        refresh_token: 'dummy-refresh-token',
        telegram_bot_token: 'dummy-telegram-token',
        telegram_chat_id: 'dummy-telegram-chat',
        jwt_secret_sekolah: 'dummy-jwt-secret',
        jwt_secret_expires_sekolah: '1d',
        jwt_refresh_secret_sekolah: 'dummy-jwt-refresh-secret',
        jwt_refresh_secret_expires_sekolah: '7d',
      },
    });
    const serialized = instanceToPlain(entity);

    expect(serialized.sekolah).toEqual({ name: 'Sekolah Uji' });
    const json = JSON.stringify(serialized);
    expect(json).not.toContain('dummy-access-token');
    expect(json).not.toContain('dummy-refresh-token');
    expect(json).not.toContain('dummy-telegram-token');
    expect(json).not.toContain('dummy-telegram-chat');
    expect(json).not.toContain('dummy-jwt-secret');
    expect(json).not.toContain('dummy-jwt-refresh-secret');
  });
});
