import { ExecutionContext } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtAdminAuthGuard } from 'src/administrator/common/guards/jwt-auth.guard';
import { JwtSekolahAuthGuard } from 'src/sekolah/common/guards/jwt-auth.guard';
import { UpdateProfileController } from './update-profile.controller';
import { UpdateProfileService } from './update-profile.service';
import { AuthPegawaiService } from 'src/sekolah/auth_pegawai/auth_pegawai.service';
import { AdminSessionService } from 'src/administrator/auth/admin-session.service';

describe('UpdateProfileController', () => {
  let controller: UpdateProfileController;
  let service: UpdateProfileService;

  const mockUpdateProfileService = {
    getMeAdmin: jest.fn(),
    getMeSekolahOrPegawai: jest.fn(),
    updateAdmin: jest.fn(),
    updateSekolah: jest.fn(),
    updatePegawai: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UpdateProfileController],
      providers: [
        { provide: AuthPegawaiService, useValue: { getCookieDomain: jest.fn() } },
        {
          provide: AdminSessionService,
          useValue: {
            setSessionCookies: jest.fn(),
          },
        },
        {
          provide: UpdateProfileService,
          useValue: mockUpdateProfileService,
        },
      ],
    })
      .overrideGuard(JwtAdminAuthGuard)
      .useValue({ canActivate: (ctx: ExecutionContext) => true })
      .overrideGuard(JwtSekolahAuthGuard)
      .useValue({ canActivate: (ctx: ExecutionContext) => true })
      .compile();

    controller = module.get<UpdateProfileController>(UpdateProfileController);
    service = module.get<UpdateProfileService>(UpdateProfileService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getMeAdmin', () => {
    it('should call service.getMeAdmin with correct ID', async () => {
      const mockUser = { id: 1 };
      const mockReq = { user: mockUser } as any;
      mockUpdateProfileService.getMeAdmin.mockResolvedValue({
        id: 1,
        fullname: 'Admin',
      });

      const result = await controller.getMeAdmin(mockReq);

      expect(service.getMeAdmin).toHaveBeenCalledWith(1);
      expect(result).toBeDefined();
      expect(result).toHaveProperty('id');
    });
  });

  describe('getMeSekolah', () => {
    it('should call service.getMeSekolahOrPegawai with correct ID and role', async () => {
      const mockUser = { id: 5, role: 'pegawai' };
      const mockReq = { user: mockUser } as any;
      mockUpdateProfileService.getMeSekolahOrPegawai.mockResolvedValue({
        id: 5,
        name: 'Pegawai',
      });

      const result = await controller.getMeSekolah(mockReq);

      expect(service.getMeSekolahOrPegawai).toHaveBeenCalledWith(5, 'pegawai');
      expect(result.data).toBeDefined();
    });
  });

  describe('updateSekolah', () => {
    it('should pass correct metadata to service', async () => {
      const mockUser = {
        id: 10,
        uuid: 'sch-uuid',
        role: 'admin',
        name: 'My School',
      };
      const mockReq = { user: mockUser } as any;
      const dto = { username: 'newschool' };
      const sekolah_id = 10;

      const mockRes = { cookie: jest.fn() };
      mockUpdateProfileService.updateSekolah.mockResolvedValue({
        access_token: 'school-access',
        refresh_token: 'school-refresh',
        data: {},
      });
      await controller.updateSekolah(sekolah_id, mockReq, dto, mockRes as any);

      expect(service.updateSekolah).toHaveBeenCalledWith(
        sekolah_id,
        10,
        dto,
        expect.objectContaining({
          uuid: 'sch-uuid',
          role: 'admin',
        }),
      );
    });
  });
});
