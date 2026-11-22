import { Test, TestingModule } from '@nestjs/testing';
import { CreateJadwalMataPelajaranDto } from './dto/create-jadwal-mata-pelajaran.dto';
import { UpdateJadwalMataPelajaranDto } from './dto/update-jadwal-mata-pelajaran.dto';
import { DayEnum } from './entities/subject-schedule-findAll.entity';
import { JadwalMataPelajaranController } from './jadwal-mata-pelajaran.controller';
import { JadwalMataPelajaranService } from './jadwal-mata-pelajaran.service';
import { SekolahAdminGuard } from '../common/guards/jwt-auth.guard';

describe('JadwalMataPelajaranController', () => {
  let controller: JadwalMataPelajaranController;
  let service: JadwalMataPelajaranService;
  const adminUser = { id: 1, role: 'admin' as const };
  const teacherUser = { id: 9, role: 'pegawai' as const };

  const mockJadwalMataPelajaranService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    findAttendanceOptions: jest.fn(),
    findDaySummary: jest.fn(),
    assignAcademicYear: jest.fn(),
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

  it('requires the school admin guard for every schedule mutation', () => {
    const methodGuards = (method: (...args: any[]) => unknown) =>
      (Reflect.getMetadata('__guards__', method) ?? []) as unknown[];

    expect(methodGuards(controller.create)).toContain(SekolahAdminGuard);
    expect(methodGuards(controller.update)).toContain(SekolahAdminGuard);
    expect(methodGuards(controller.assignAcademicYear)).toContain(
      SekolahAdminGuard,
    );
    expect(methodGuards(controller.remove)).toContain(SekolahAdminGuard);
    expect(methodGuards(controller.findDaySummary)).toContain(
      SekolahAdminGuard,
    );
  });

  describe('create', () => {
    it('should call service create', async () => {
      const dto: CreateJadwalMataPelajaranDto = {
        tahun_ajaran_id: 2,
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
      const query = {
        search: 'search',
        tahun_ajaran_id: 2,
        kelas_id: 3,
        page: 1,
        limit: 10,
      };

      const result = await controller.findAll(teacherUser, 1, query);

      expect(result).toBe(mockResult);
      expect(service.findAll).toHaveBeenCalledWith(1, query, {
        role: 'pegawai',
        pegawai_id: 9,
      });
    });
  });

  describe('findAttendanceOptions', () => {
    it('passes the date and class to the attendance option query', async () => {
      const query = { kelas_id: 3, tanggal: '2026-11-23' };
      const mockResult = { data: { list: [], academic_year: null } };
      mockJadwalMataPelajaranService.findAttendanceOptions.mockResolvedValue(
        mockResult,
      );

      const result = await controller.findAttendanceOptions(
        adminUser,
        1,
        query,
      );

      expect(result).toBe(mockResult);
      expect(service.findAttendanceOptions).toHaveBeenCalledWith(1, query, {
        role: 'admin',
        pegawai_id: 1,
      });
    });
  });

  describe('findDaySummary', () => {
    it('passes only the session school and validated year to the service', async () => {
      const query = { tahun_ajaran_id: 2 };
      const mockResult = { data: { classes: [], counts: [] } };
      mockJadwalMataPelajaranService.findDaySummary.mockResolvedValue(
        mockResult,
      );

      const result = await controller.findDaySummary(1, query);

      expect(result).toBe(mockResult);
      expect(service.findDaySummary).toHaveBeenCalledWith(1, query);
    });
  });

  describe('findOne', () => {
    it('should call service findOne', async () => {
      const mockResult = { message: 'Success', data: {} };
      mockJadwalMataPelajaranService.findOne.mockResolvedValue(mockResult);

      const result = await controller.findOne(teacherUser, 1, '1');

      expect(result).toBe(mockResult);
      expect(service.findOne).toHaveBeenCalledWith(1, 1, {
        role: 'pegawai',
        pegawai_id: 9,
      });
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

  describe('assignAcademicYear', () => {
    it('passes the legacy target year to the service', async () => {
      const dto = { tahun_ajaran_id: 2 };
      const mockResult = { message: 'Success', data: { id: 1 } };
      mockJadwalMataPelajaranService.assignAcademicYear.mockResolvedValue(
        mockResult,
      );

      const result = await controller.assignAcademicYear(1, '1', dto);

      expect(result).toBe(mockResult);
      expect(service.assignAcademicYear).toHaveBeenCalledWith(1, 1, dto);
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
