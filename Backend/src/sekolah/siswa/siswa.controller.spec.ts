import { Test, TestingModule } from '@nestjs/testing';
import { $Enums } from '@prisma/client';
import { CreateSiswaDto } from './dto/create.dto';
import { UpdateSiswaDto } from './dto/update.dto';
import { SiswaEntity } from './entities/siswa.entity';
import { SiswaController } from './siswa.controller';
import { SiswaService } from './siswa.service';

describe('SiswaController', () => {
  let controller: SiswaController;
  let service: SiswaService;

  const mockSiswaService = {
    findAll: jest.fn(),
    preparePrintData: jest.fn(),
    getOptions: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    promote: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SiswaController],
      providers: [
        {
          provide: SiswaService,
          useValue: mockSiswaService,
        },
      ],
    }).compile();

    controller = await module.resolve<SiswaController>(SiswaController);
    service = await module.resolve<SiswaService>(SiswaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of siswa', async () => {
      const expectedResult = { data: { list: [], total: 0 } };
      mockSiswaService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(1, 'search', '1', '10');

      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(
        1,
        'search',
        1,
        10,
        undefined,
      );
    });

    it('passes an explicit unassigned class filter', async () => {
      const expectedResult = { data: { list: [], total: 0 } };
      mockSiswaService.findAll.mockResolvedValue(expectedResult);

      await controller.findAll(1, '', '2', '25', 'unassigned');

      expect(service.findAll).toHaveBeenCalledWith(1, '', 2, 25, null);
    });

    it.each([
      ['0', '10', undefined],
      ['1', '0', undefined],
      ['1', '101', undefined],
      ['1', '10', 'invalid'],
      ['1', '10', '0'],
    ])(
      'rejects invalid page/limit/class values',
      async (page, limit, kelasId) => {
        await expect(
          controller.findAll(1, undefined, page, limit, kelasId),
        ).rejects.toThrow();
        expect(service.findAll).not.toHaveBeenCalled();
      },
    );
  });

  describe('preparePrintData', () => {
    it('returns the tenant-scoped print snapshot', async () => {
      const data = [{ id: 2, name: 'Siswa B' }];
      mockSiswaService.preparePrintData.mockResolvedValue(data);

      const result = await controller.preparePrintData(9, { ids: [2] });

      expect(result).toEqual({ data });
      expect(service.preparePrintData).toHaveBeenCalledWith(9, [2]);
    });
  });

  describe('getOptions', () => {
    it('should return options data', async () => {
      const options = [{ id: 1, name: 'Siswa A' }];
      mockSiswaService.getOptions.mockResolvedValue(options);

      const result = await controller.getOptions(1);

      expect(result).toEqual({ data: options });
      expect(service.getOptions).toHaveBeenCalledWith(1);
    });
  });

  describe('findOne', () => {
    it('should return a single siswa', () => {
      const siswa = { id: 1, name: 'John Doe' } as SiswaEntity;
      const result = controller.findOne(siswa);

      expect(result).toEqual({ data: siswa });
    });
  });

  describe('create', () => {
    it('should create and return a new siswa', async () => {
      const createDto: CreateSiswaDto = {
        name: 'John Doe',
        parent_id: 1,
        gender: $Enums.Gender.laki_laki,
        level: 1,
        status_siswa: $Enums.StatusSiswa.aktif,
        tahun_ajaran_id: 1,
      };
      const mockFile = {} as Express.Multer.File;
      const createdSiswa = { id: 1, ...createDto };
      mockSiswaService.create.mockResolvedValue(createdSiswa);

      const result = await controller.create(1, createDto, mockFile);

      expect(result).toEqual({ data: createdSiswa });
      expect(service.create).toHaveBeenCalledWith(1, createDto, mockFile);
    });
  });

  describe('update', () => {
    it('should update and return the siswa', async () => {
      const siswa = { id: 1, name: 'Old Name' } as SiswaEntity;
      const updateDto: UpdateSiswaDto = { name: 'New Name' };
      const mockFile = {} as Express.Multer.File;
      const updatedSiswa = { id: 1, name: 'New Name' };
      mockSiswaService.update.mockResolvedValue(updatedSiswa);

      const result = await controller.update(1, siswa, updateDto, mockFile);

      expect(result).toEqual({ data: updatedSiswa });
      expect(service.update).toHaveBeenCalledWith(
        1,
        siswa,
        updateDto,
        mockFile,
      );
    });
  });

  describe('remove', () => {
    it('should call service remove', async () => {
      const siswa = { id: 1 } as SiswaEntity;
      await controller.remove(1, siswa);
      expect(service.remove).toHaveBeenCalledWith(1, siswa);
    });
  });

  describe('promote', () => {
    it('should promote and return the result', async () => {
      const siswa = { id: 1 } as SiswaEntity;
      const body = { level: 2, kelas_id: 3 };
      const promotedSiswa = { id: 1, level: 2, kelas_id: 3 };
      mockSiswaService.promote.mockResolvedValue(promotedSiswa);

      const result = await controller.promote(siswa, 1, body);

      expect(result).toEqual({ data: promotedSiswa });
      expect(service.promote).toHaveBeenCalledWith(1, 1, body);
    });
  });
});
