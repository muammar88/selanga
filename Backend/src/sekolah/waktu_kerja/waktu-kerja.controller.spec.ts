import { Test, TestingModule } from '@nestjs/testing';
import { CreateWaktuKerjaDto } from './dto/create-waktu-kerja.dto';
import { UpdateWaktuKerjaDto } from './dto/update-waktu-kerja.dto';
import { WaktuKerjaEntity } from './entities/waktu-kerja.entity';
import { WaktuKerjaController } from './waktu-kerja.controller';
import { WaktuKerjaService } from './waktu-kerja.service';

describe('WaktuKerjaController', () => {
  let controller: WaktuKerjaController;
  let service: WaktuKerjaService;

  const mockWaktuKerjaService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WaktuKerjaController],
      providers: [
        {
          provide: WaktuKerjaService,
          useValue: mockWaktuKerjaService,
        },
      ],
    }).compile();

    controller =
      await module.resolve<WaktuKerjaController>(WaktuKerjaController);
    service = module.get<WaktuKerjaService>(WaktuKerjaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of waktu-kerja', async () => {
      const expectedResult = { data: { list: [], total: 0 } };
      mockWaktuKerjaService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(1);

      expect(result).toBe(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(1);
    });

    it('should return a list of waktu-kerja with default pagination', async () => {
      const expectedResult = { data: { list: [], total: 0 } };
      mockWaktuKerjaService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(1);

      expect(result).toBe(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(1);
    });
  });

  describe('findOne', () => {
    it('should return a single waktu-kerja', async () => {
      const waktuKerja = { id: 1 } as WaktuKerjaEntity;
      const result = await controller.findOne(waktuKerja);

      expect(result).toEqual({ data: waktuKerja });
    });
  });

  describe('create', () => {
    it('should create and return a new waktu-kerja', async () => {
      const createDto: CreateWaktuKerjaDto = {
        work_day_id: 1,
        start_check_in: '08:00',
        end_check_in: '13:30',
        start_check_out: '13:31',
        end_check_out: '23:30',
        scheduled_start_time: '08:00',
        late_tolerance_minutes: 15,
      };

      const newWaktuKerja = { id: 1, ...createDto };
      mockWaktuKerjaService.create.mockResolvedValue(newWaktuKerja);

      const result = await controller.create(1, createDto);

      expect(result).toBe(newWaktuKerja);
      expect(service.create).toHaveBeenCalledWith(1, createDto);
    });
  });

  describe('update', () => {
    it('should update and return the waktu-kerja', async () => {
      const waktuKerja = { id: 1 } as WaktuKerjaEntity;
      const updateDto: UpdateWaktuKerjaDto = { start_check_in: '06:00' };
      const updatedWaktuKerja = {
        id: 1,
        start_check_in: '06:00',
      } as WaktuKerjaEntity;

      mockWaktuKerjaService.update.mockResolvedValue(updatedWaktuKerja);

      const result = await controller.update(waktuKerja, updateDto);

      expect(result).toBe(updatedWaktuKerja);
      expect(service.update).toHaveBeenCalledWith(waktuKerja, updateDto);
    });
  });

  describe('remove', () => {
    it('should remove the waktu-kerja', async () => {
      const waktuKerja = { id: 1 } as WaktuKerjaEntity;
      mockWaktuKerjaService.remove.mockResolvedValue(undefined);

      await controller.remove(waktuKerja);

      expect(service.remove).toHaveBeenCalledWith(waktuKerja);
    });
  });
});
