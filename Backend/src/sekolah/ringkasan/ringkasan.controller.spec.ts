import { Test, TestingModule } from '@nestjs/testing';
import { RingkasanController } from './ringkasan.controller';
import { RingkasanService } from './ringkasan.service';
import { EmployeeAttendanceReportService } from '../laporan_presensi/employee-attendance-report.service';

const mockRingkasanService = {
  findAllHistoryPegawaiAbsensiToday: jest.fn(),
  getSummaryStats: jest.fn(),
};

describe('RingkasanController', () => {
  let controller: RingkasanController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RingkasanController],
      providers: [
        { provide: EmployeeAttendanceReportService, useValue: {} },
        {
          provide: RingkasanService,
          useValue: mockRingkasanService,
        },
      ],
    }).compile();

    controller = module.get<RingkasanController>(RingkasanController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findHistoryPegawaiAbsensiToday', () => {
    it('should call service.findAllHistoryPegawaiAbsensiToday with correct parameters', async () => {
      const sekolah_id = 1;
      const search = 'test';
      const page = '1';
      const limit = '10';

      await controller.findHistoryPegawaiAbsensiToday(
        sekolah_id,
        search,
        page,
        limit,
      );

      expect(
        mockRingkasanService.findAllHistoryPegawaiAbsensiToday,
      ).toHaveBeenCalledWith(sekolah_id, search, 1, 10);
    });
  });

  describe('getStats', () => {
    it('should call service.getSummaryStats with correct sekolah_id', async () => {
      const sekolah_id = 1;

      await controller.getStats(sekolah_id);

      expect(mockRingkasanService.getSummaryStats).toHaveBeenCalledWith(
        sekolah_id,
      );
    });
  });
});
