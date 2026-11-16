import { BadRequestException } from '@nestjs/common';
import type { Request } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('Mobile AuthController', () => {
  const authService = {
    login: jest.fn(),
    refreshToken: jest.fn(),
    logout: jest.fn(),
  };
  let controller: AuthController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new AuthController(authService as unknown as AuthService);
  });

  it('meneruskan UUID route ke login', () => {
    const request = {
      params: { uuid: 'school-a' },
    } as unknown as Request;
    const dto = { username: 'pegawai', password: 'password' };

    controller.login(request, dto);

    expect(authService.login).toHaveBeenCalledWith('school-a', dto);
  });

  it('meneruskan UUID route ke refresh', () => {
    const request = {
      params: { uuid: 'school-a' },
    } as unknown as Request;

    controller.refresh(request, { refresh_token: 'refresh' });

    expect(authService.refreshToken).toHaveBeenCalledWith(
      'school-a',
      'refresh',
    );
  });

  it('logout memakai pengguna hasil guard dan refresh token body', () => {
    const request = {
      params: { uuid: 'school-a' },
      user: { id: 7 },
    } as unknown as Request;

    controller.logout(request, { refresh_token: 'refresh' });

    expect(authService.logout).toHaveBeenCalledWith('school-a', 7, 'refresh');
  });

  it('menolak UUID route kosong', () => {
    const request = { params: {} } as unknown as Request;

    expect(() =>
      controller.login(request, {
        username: 'pegawai',
        password: 'password',
      }),
    ).toThrow(BadRequestException);
  });
});
