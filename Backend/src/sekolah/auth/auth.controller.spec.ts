import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ThrottlerGuard } from '@nestjs/throttler';

describe('AuthController', () => {
  let controller: AuthController;
  const service = {
    login: jest.fn(),
    refreshToken: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: service }],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(AuthController);
  });

  it('delegates school login and installs scoped cookies', async () => {
    service.login.mockResolvedValue({
      access_token: 'token',
      refresh_token: 'refresh',
      data: { role: 'admin' },
      url: 'school.example',
    });
    const request = { params: { uuid: 'school-uuid' } } as any;
    const response = { cookie: jest.fn(), clearCookie: jest.fn() } as any;

    const result = await controller.login(
      request,
      { username: 'admin', password: 'password' },
      response,
    );

    expect(service.login).toHaveBeenCalledWith('school-uuid', {
      username: 'admin',
      password: 'password',
    });
    expect(response.cookie).toHaveBeenCalledWith(
      'token-sekolah',
      'token',
      expect.objectContaining({ domain: '.school.example' }),
    );
    expect(result).toEqual({ url: 'school.example', data: { role: 'admin' } });
  });

  it('refreshes from the school refresh cookie only', async () => {
    service.refreshToken.mockResolvedValue({
      access_token: 'new-token',
      refresh_token: 'new-refresh',
      data: {},
      url: 'school.example',
    });
    const request = {
      params: { uuid: 'school-uuid' },
      cookies: { 'token-sekolah-refresh': 'old-refresh' },
    } as any;
    const response = { cookie: jest.fn(), clearCookie: jest.fn() } as any;

    await controller.refresh(request, response);

    expect(service.refreshToken).toHaveBeenCalledWith(
      'old-refresh',
      'school-uuid',
    );
    expect(response.cookie).toHaveBeenCalledWith(
      'token-sekolah-refresh',
      'new-refresh',
      expect.anything(),
    );
  });
});
