import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { RingkasanService } from './ringkasan.service';
import moment from 'moment';

const mockPrismaService = {
  pegawai: {
    findMany: jest.fn(),
    count: jest.fn(),
  },
  permit: {
    count: jest.fn(),
  },
  siswa: {
    count: jest.fn(),
  },
  presensi: {
    count: jest.fn(),
  },
};

describe('RingkasanService', () => {
  let service: RingkasanService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RingkasanService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<RingkasanService>(RingkasanService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAllHistoryPegawaiAbsensiToday', () => {
    it('should return mapped pegawai with attendance status', async () => {
      const sekolah_id = 1;
      const mockPegawai = [
        {
          id: 1,
          name: 'Pegawai 1',
          jabatanSekolah: { name: 'Guru' },
          presensi: [{ id: 101 }],
          permit: [],
        },
        {
          id: 2,
          name: 'Pegawai 2',
          jabatanSekolah: { name: 'Staff' },
          presensi: [],
          permit: [{ id: 201, type: 'sakit' }],
        },
        {
          id: 3,
          name: 'Pegawai 3',
          jabatanSekolah: null,
          presensi: [],
          permit: [],
        },
      ];

      mockPrismaService.pegawai.findMany.mockResolvedValue(mockPegawai);
      mockPrismaService.pegawai.count.mockResolvedValue(3);

      const result =
        await service.findAllHistoryPegawaiAbsensiToday(sekolah_id);

      expect(result.data.list[0].status_presensi).toBe('Hadir');
      expect(result.data.list[0].jabatan).toBe('Guru');
      expect(result.data.list[1].status_presensi).toBe('Izin');
      expect(result.data.list[1].status_izin).toBe('sakit');
      expect(result.data.list[2].status_presensi).toBe('Belum Absensi');
      expect(result.data.list[2].jabatan).toBeNull();
      expect(result.data.total).toBe(3);
    });
  });

  describe('getSummaryStats', () => {
    it('should calculate all statistics correctly', async () => {
      const sekolah_id = 1;

      mockPrismaService.pegawai.count.mockResolvedValueOnce(10); // totalPegawai
      mockPrismaService.pegawai.count.mockResolvedValueOnce(3); // totalPegawaiBelumAbsensi
      mockPrismaService.pegawai.count.mockResolvedValueOnce(2); // totalPegawaiIzin
      mockPrismaService.siswa.count.mockResolvedValueOnce(100); // totalSiswa
      mockPrismaService.siswa.count.mockResolvedValueOnce(5); // totalSiswaTunggakSpp

      const result = await service.getSummaryStats(sekolah_id);

      expect(result.data.total_pegawai).toBe(10);
      expect(result.data.total_pegawai_belum_absensi).toBe(3);
      expect(result.data.total_pegawai_izin).toBe(2);
      expect(result.data.total_siswa).toBe(100);
      expect(result.data.total_siswa_nunggak_spp).toBe(5);
      expect(result.data.total_pendaftar_ppdb).toBe(0);
    });
  });
});
