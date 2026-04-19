import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { $Enums } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePegawaiDto } from './dto/create-pegawai.dto';
import { UpdatePegawaiDto } from './dto/update-pegawai.dto';
import { PegawaiEntity } from './entities/pegawai.entity';
import { PegawaiService } from './pegawai.service';

jest.mock('bcrypt');

describe('PegawaiService', () => {
  let service: PegawaiService;
  let prisma: PrismaService;

  const mockPrismaService = {
    pegawai: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PegawaiService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = await module.resolve<PegawaiService>(PegawaiService);
    prisma = await module.resolve<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of pegawai and total count', async () => {
      const mockPegawais = [
        {
          id: 1,
          name: 'John Doe',
          username: 'johndoe',
          jabatanSekolah: { name: 'Guru' },
        },
      ];
      mockPrismaService.pegawai.findMany.mockResolvedValue(mockPegawais);
      mockPrismaService.pegawai.count.mockResolvedValue(1);

      const result = await service.findAll(1, 'John', 1, 10);

      expect(result.data.list.length).toEqual(1);
      expect(result.data.total).toEqual(1);
      expect(prisma.pegawai.findMany).toHaveBeenCalled();
      expect(prisma.pegawai.count).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a pegawai if found', async () => {
      const mockPegawai = { id: 1, name: 'John Doe' };
      mockPrismaService.pegawai.findFirst.mockResolvedValue(mockPegawai);

      const result = await service.findOne(1);
      expect(result.name).toEqual('John Doe');
      expect(prisma.pegawai.findFirst).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should throw NotFoundException if pegawai not found', async () => {
      mockPrismaService.pegawai.findFirst.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    const createDto: CreatePegawaiDto = {
      name: 'Jane Doe',
      nip: '123456789',
      jabatan_id: 2,
      gender: $Enums.Gender.perempuan,
      status_pegawai: $Enums.StatusPegawai.pns,
      status_aktif: $Enums.StatusAktif.aktif,
      username: 'janedoe',
      password: 'password',
    };

    it('should create a new pegawai if username is unique', async () => {
      mockPrismaService.pegawai.findFirst.mockResolvedValue(null);
      (bcrypt.genSalt as jest.Mock).mockResolvedValue('salt');
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');
      mockPrismaService.pegawai.create.mockResolvedValue({
        id: 2,
        ...createDto,
        password: 'hashed_password',
      });

      const result = await service.create(1, createDto);

      expect(result).toBeDefined();
      expect(prisma.pegawai.create).toHaveBeenCalled();
    });

    it('should throw ConflictException if username is duplicated', async () => {
      mockPrismaService.pegawai.findFirst.mockResolvedValue({ id: 3 });

      await expect(service.create(1, createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('update', () => {
    const mockPegawai = {
      id: 1,
      username: 'old_uname',
      name: 'Old Name',
    } as PegawaiEntity;
    const updateDto: UpdatePegawaiDto = { name: 'New Name' };

    it('should update pegawai successfully', async () => {
      mockPrismaService.pegawai.update.mockResolvedValue({
        ...mockPegawai,
        name: 'New Name',
      });

      const result = await service.update(mockPegawai, updateDto);

      expect(result.name).toEqual('New Name');
      expect(prisma.pegawai.update).toHaveBeenCalled();
    });

    it('should throw ConflictException if updating to an existing username', async () => {
      mockPrismaService.pegawai.findFirst.mockResolvedValue({ id: 2 });

      await expect(
        service.update(mockPegawai, { username: 'taken_uname' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('should remove a pegawai', async () => {
      const mockPegawai = { id: 1 } as PegawaiEntity;
      mockPrismaService.pegawai.delete.mockResolvedValue(mockPegawai);

      await service.remove(mockPegawai);
      expect(prisma.pegawai.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});
