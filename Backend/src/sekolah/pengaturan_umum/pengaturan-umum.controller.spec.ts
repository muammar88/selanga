import { Test, TestingModule } from '@nestjs/testing';
import { UpdatePengaturanUmumDto } from './dto/update.dto';
import { PengaturanUmumController } from './pengaturan-umum.controller';
import { PengaturanUmumService } from './pengaturan-umum.service';

describe('PengaturanUmumController', () => {
  let controller: PengaturanUmumController;
  let service: PengaturanUmumService;

  const mockPengaturanUmumService = {
    findOne: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PengaturanUmumController],
      providers: [
        {
          provide: PengaturanUmumService,
          useValue: mockPengaturanUmumService,
        },
      ],
    }).compile();

    controller = module.get<PengaturanUmumController>(PengaturanUmumController);
    service = module.get<PengaturanUmumService>(PengaturanUmumService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findOne', () => {
    it('should return the school data', async () => {
      const mockResult = { id: 1, name: 'Sekolah A' };
      mockPengaturanUmumService.findOne.mockResolvedValue(mockResult);

      const result = await controller.findOne(1);

      expect(result).toEqual({ data: mockResult });
      expect(service.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    it('should update and return the school data', async () => {
      const updateDto: UpdatePengaturanUmumDto = { name: 'Sekolah B' };
      const mockFiles = {
        logo: [
          { buffer: Buffer.from(''), mimetype: 'image/png', size: 100 } as any,
        ],
        icon: [
          { buffer: Buffer.from(''), mimetype: 'image/png', size: 100 } as any,
        ],
      };
      const mockResult = { id: 1, name: 'Sekolah B' };

      mockPengaturanUmumService.update.mockResolvedValue(mockResult);

      const result = await controller.update(1, updateDto, mockFiles);

      expect(result).toEqual({ data: mockResult });
      expect(service.update).toHaveBeenCalledWith(
        1,
        updateDto,
        mockFiles.logo[0],
        mockFiles.icon[0],
        undefined,
        false,
      );
    });

    it('rejects an upload and removal flag sent together', async () => {
      const updateDto: UpdatePengaturanUmumDto = {
        remove_sidebar_building_image: true,
      };
      const buildingFile = {
        fieldname: 'sidebar_building_image',
        buffer: Buffer.from('building'),
        mimetype: 'image/webp',
        size: 100,
      } as Express.Multer.File;

      await expect(
        controller.update(1, updateDto, {
          sidebar_building_image: [buildingFile],
        }),
      ).rejects.toThrow(
        'Pilih salah satu: unggah foto bangunan baru atau hapus foto lama.',
      );

      expect(service.update).not.toHaveBeenCalled();
    });
  });
});
