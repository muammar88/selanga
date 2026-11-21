import { Test, TestingModule } from '@nestjs/testing';
import { CreateJadwalMataPelajaranDto } from './dto/create-jadwal-mata-pelajaran.dto';
import { UpdateJadwalMataPelajaranDto } from './dto/update-jadwal-mata-pelajaran.dto';
import { DayEnum } from './entities/subject-schedule-findAll.entity';
import { JadwalMataPelajaranController } from './jadwal-mata-pelajaran.controller';
import { JadwalMataPelajaranService } from './jadwal-mata-pelajaran.service';

describe('JadwalMataPelajaranController', () => {
  let controller: JadwalMataPelajaranController;
  let service: JadwalMataPelajaranService;

  const mockJadwalMataPelajaranService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JadwalMataPelajaranController],
      providers: [
        {
          provide: JadwalMataPelajaranService,
          useValue: mockJadwalMataPelajaranService,
        },
      ],
    }).compile();

    controller = module.get<JadwalMataPelajaranController>(
      JadwalMataPelajaranController,
    );
    service = module.get<JadwalMataPelajaranService>(
      JadwalMataPelajaranService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call service create', async () => {
      const dto: CreateJadwalMataPelajaranDto = {
        subject_id: 1,
        pegawai_id: 1,
        kelas_id: 1,
        room_id: 1,
        day: DayEnum.SENIN,
        start_time: '08:00',
        end_time: '10:00',
      };
      const mockResult = { message: 'Success', data: {} };
      mockJadwalMataPelajaranService.create.mockResolvedValue(mockResult);

      const result = await controller.create(1, dto);

      expect(result).toBe(mockResult);
      expect(service.create).toHaveBeenCalledWith(1, dto);
    });
  });

  describe('findAll', () => {
    it('should call service findAll', async () => {
      const mockResult = { data: { list: [], total: 0 } };
      mockJadwalMataPelajaranService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll(1, 'search', '1', '10');

      expect(result).toBe(mockResult);
      expect(service.findAll).toHaveBeenCalledWith(
        1,
        'search',
        1,
        10,
        undefined,
      );
    });
  });

  describe('findOne', () => {
    it('should call service findOne', async () => {
      const mockResult = { message: 'Success', data: {} };
      mockJadwalMataPelajaranService.findOne.mockResolvedValue(mockResult);

      const result = await controller.findOne(1, '1');

      expect(result).toBe(mockResult);
      expect(service.findOne).toHaveBeenCalledWith(1, 1);
    });
  });

  describe('update', () => {
    it('should call service update', async () => {
      const dto: UpdateJadwalMataPelajaranDto = { day: DayEnum.SELASA };
      const mockResult = { message: 'Success', data: {} };
      mockJadwalMataPelajaranService.update.mockResolvedValue(mockResult);

      const result = await controller.update(1, '1', dto);

      expect(result).toBe(mockResult);
      expect(service.update).toHaveBeenCalledWith(1, 1, dto);
    });
  });

  describe('remove', () => {
    it('should call service remove', async () => {
      const mockResult = { message: 'Success' };
      mockJadwalMataPelajaranService.remove.mockResolvedValue(mockResult);

      const result = await controller.remove(1, '1');

      expect(result).toBe(mockResult);
      expect(service.remove).toHaveBeenCalledWith(1, 1);
    });
  });
});
