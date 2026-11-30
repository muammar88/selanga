import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { SekolahController } from './sekolah.controller';
import { SchoolDeletionService } from './school-deletion.service';
import { SekolahService } from './sekolah.service';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';

describe('SekolahController', () => {
  let controller: SekolahController;
  let service: SekolahService;

  const mockSekolahService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const mockDeletionService = {
    getStatus: jest.fn(),
    request: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SekolahController],
      providers: [
        {
          provide: SekolahService,
          useValue: mockSekolahService,
        },
        {
          provide: SchoolDeletionService,
          useValue: mockDeletionService,
        },
        {
          provide: PrismaService,
          useValue: {},
        },
      ],
    })
      .overrideGuard(JwtAdminAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<SekolahController>(SekolahController);
    service = module.get<SekolahService>(SekolahService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return an array of schools', async () => {
      const result = [{ id: 1, name: 'SD Test' }];
      mockSekolahService.findAll.mockResolvedValue(result);

      expect(await controller.findAll()).toBe(result);
    });
  });

  describe('create', () => {
    it('should call service.create with dto and file', async () => {
      const dto = {
        site_id: 1,
        name: 'SD Test',
        username: 'sdtest',
        password: 'password123',
        alamat: 'Jl. Test',
        logo: null,
        theme_path: 'default',
        waktu_berlangganan: 12,
      };
      const file = { originalname: 'test.png' } as Express.Multer.File;

      await controller.create(dto, file, {
        user: { id: 9, fullname: 'Admin Platform' },
      } as any);

      expect(service.create).toHaveBeenCalledWith(dto, file, {
        id: 9,
        fullname: 'Admin Platform',
      });
    });
  });

  describe('remove', () => {
    it('starts a resumable deletion with the administrator snapshot', async () => {
      const school = { id: 1, uuid: 'school-uuid' } as any;
      const job = { id: 'job-1', status: 'REQUESTED' };
      mockDeletionService.request.mockResolvedValue(job);

      await expect(
        controller.remove(school, {
          user: { id: 9, fullname: 'Admin Platform' },
        } as any),
      ).resolves.toEqual({ status: 'PENDING', data: job });
      expect(mockDeletionService.request).toHaveBeenCalledWith(school, {
        id: 9,
        fullname: 'Admin Platform',
      });
    });
  });

  describe('getDeletionStatus', () => {
    it('wraps the job in data for the global success transformer', async () => {
      const job = { id: 'job-1', status: 'COMPLETED' };
      mockDeletionService.getStatus.mockResolvedValue(job);

      await expect(controller.getDeletionStatus('job-1')).resolves.toEqual({
        data: job,
      });
      expect(mockDeletionService.getStatus).toHaveBeenCalledWith('job-1');
    });
  });
});
