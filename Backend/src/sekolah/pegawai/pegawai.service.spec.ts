import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { $Enums } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import fs from 'fs';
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
    $transaction: jest.fn(),
    $executeRaw: jest.fn(),
    $queryRaw: jest.fn(),
    pegawai: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    jabatanSekolah: {
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    mockPrismaService.$transaction.mockImplementation(
      async (operation: (tx: typeof mockPrismaService) => unknown) =>
        operation(mockPrismaService),
    );
    mockPrismaService.$executeRaw.mockResolvedValue(undefined);
    mockPrismaService.$queryRaw.mockResolvedValue([
      {
        id: 1,
        name: 'Sekolah Uji',
        deletion_requested_at: null,
      },
    ]);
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
    jest.resetAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('normalizes a legacy filename only in the API response', () => {
    const response = service.toResponse(
      {
        id: 1,
        sekolah_id: 10,
        photo: 'legacy.webp',
      } as PegawaiEntity,
      10,
    );

    expect(response.photo).toBe('/public/sekolah/10/pegawai/legacy.webp');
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

      const result = await service.findOne(1, 1);
      expect(result.name).toEqual('John Doe');
      expect(prisma.pegawai.findFirst).toHaveBeenCalledWith({
        where: { id: 1, sekolah_id: 1 },
      });
    });

    it('should throw NotFoundException if pegawai not found', async () => {
      mockPrismaService.pegawai.findFirst.mockResolvedValue(null);
      mockPrismaService.jabatanSekolah.findFirst.mockResolvedValue({ id: 2 });

      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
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
      mockPrismaService.jabatanSekolah.findFirst.mockResolvedValue({ id: 2 });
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
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('should persist a processed photo reference for a new pegawai', async () => {
      mockPrismaService.pegawai.findFirst.mockResolvedValue(null);
      mockPrismaService.jabatanSekolah.findFirst.mockResolvedValue({ id: 2 });
      (bcrypt.genSalt as jest.Mock).mockResolvedValue('salt');
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');
      mockPrismaService.pegawai.create.mockImplementation(({ data }) => ({
        id: 8,
        ...data,
      }));
      const mkdir = jest
        .spyOn(fs.promises, 'mkdir')
        .mockResolvedValue(undefined);
      const writeFile = jest
        .spyOn(fs.promises, 'writeFile')
        .mockResolvedValue(undefined);

      const result = await service.create(1, createDto, {
        buffer: Buffer.from('processed-webp'),
        originalname: 'photo.webp',
        mimetype: 'image/webp',
        size: 13,
      } as Express.Multer.File);

      expect(mkdir).toHaveBeenCalled();
      expect(writeFile).toHaveBeenCalled();
      expect(result.photo).toMatch(
        /^\/public\/sekolah\/1\/pegawai\/[0-9a-f-]+\.webp$/,
      );
    });

    it('should throw ConflictException if username is duplicated', async () => {
      mockPrismaService.pegawai.findFirst.mockResolvedValue({ id: 3 });
      mockPrismaService.jabatanSekolah.findFirst.mockResolvedValue({ id: 2 });

      await expect(service.create(1, createDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('rejects a jabatan from another school before writing data', async () => {
      mockPrismaService.jabatanSekolah.findFirst.mockResolvedValue(null);

      await expect(service.create(7, createDto)).rejects.toThrow(
        BadRequestException,
      );

      expect(prisma.jabatanSekolah.findFirst).toHaveBeenCalledWith({
        where: { id: 2, sekolah_id: 7 },
        select: { id: true },
      });
      expect(prisma.pegawai.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const mockPegawai = {
      id: 1,
      sekolah_id: 1,
      username: 'old_uname',
      name: 'Old Name',
      photo: null,
    } as PegawaiEntity;
    const updateDto: UpdatePegawaiDto = { name: 'New Name' };

    it('should update pegawai successfully', async () => {
      mockPrismaService.pegawai.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.pegawai.findUnique.mockResolvedValue({
        ...mockPegawai,
        name: 'New Name',
      });

      const result = await service.update(mockPegawai, updateDto);

      expect(result.name).toEqual('New Name');
      expect(prisma.pegawai.updateMany).toHaveBeenCalled();
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('builds the updated photo URL from the verified tenant id', async () => {
      mockPrismaService.pegawai.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.pegawai.findUnique.mockResolvedValue({
        ...mockPegawai,
        photo: 'halim.jpg',
      });

      const result = await service.update(
        mockPegawai,
        updateDto,
        undefined,
        10,
      );

      expect(result.photo).toBe('/public/sekolah/10/pegawai/halim.jpg');
    });

    it('does not replace the password when the edit password is empty', async () => {
      mockPrismaService.pegawai.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.pegawai.findUnique.mockResolvedValue({
        ...mockPegawai,
        name: 'New Name',
      });

      await service.update(mockPegawai, {
        name: 'New Name',
        password: '',
      });

      expect(bcrypt.hash).not.toHaveBeenCalled();
      expect(
        mockPrismaService.pegawai.updateMany.mock.calls[0][0].data,
      ).not.toHaveProperty('password');
    });

    it('should remove the managed photo only after the database update', async () => {
      const pegawaiWithPhoto = {
        ...mockPegawai,
        sekolah_id: 1,
        photo: '/public/sekolah/1/pegawai/old.webp',
        password: 'hashed',
        refresh_token: null,
      } as PegawaiEntity;
      mockPrismaService.pegawai.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.pegawai.findUnique.mockResolvedValue({
        ...pegawaiWithPhoto,
        photo: null,
      });
      const unlink = jest
        .spyOn(fs.promises, 'unlink')
        .mockResolvedValue(undefined);

      const result = await service.update(pegawaiWithPhoto, {
        remove_photo: true,
      });

      expect(result.photo).toBeNull();
      expect(prisma.pegawai.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 1,
            sekolah_id: 1,
            photo: '/public/sekolah/1/pegawai/old.webp',
          }),
          data: expect.objectContaining({ photo: null }),
        }),
      );
      expect(unlink).toHaveBeenCalled();
    });

    it('rejects replacing and removing a photo in the same request', async () => {
      await expect(
        service.update(
          {
            ...mockPegawai,
            sekolah_id: 1,
            photo: '/public/sekolah/1/pegawai/old.webp',
          } as PegawaiEntity,
          { remove_photo: true },
          {
            buffer: Buffer.from('new'),
            originalname: 'new.webp',
            mimetype: 'image/webp',
            size: 3,
          } as Express.Multer.File,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.pegawai.updateMany).not.toHaveBeenCalled();
    });

    it('removes the new file when the database rejects the photo update', async () => {
      const pegawaiWithPhoto = {
        ...mockPegawai,
        sekolah_id: 1,
        photo: '/public/sekolah/1/pegawai/old.webp',
      } as PegawaiEntity;
      jest.spyOn(fs.promises, 'mkdir').mockResolvedValue(undefined);
      jest.spyOn(fs.promises, 'writeFile').mockResolvedValue(undefined);
      const unlink = jest
        .spyOn(fs.promises, 'unlink')
        .mockResolvedValue(undefined);
      mockPrismaService.pegawai.updateMany.mockRejectedValue(
        new Error('database unavailable'),
      );

      let caught: unknown;
      try {
        await service.update(pegawaiWithPhoto, {}, {
          buffer: Buffer.from('new'),
          originalname: 'new.webp',
          mimetype: 'image/webp',
          size: 3,
        } as Express.Multer.File);
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(InternalServerErrorException);
      expect(unlink).toHaveBeenCalledTimes(1);
      expect(unlink.mock.calls[0][0]).toMatch(/pegawai[\\/].+\.webp$/);
    });

    it('does not clean the previous file when a concurrent edit wins', async () => {
      const pegawaiWithPhoto = {
        ...mockPegawai,
        sekolah_id: 1,
        photo: '/public/sekolah/1/pegawai/old.webp',
      } as PegawaiEntity;
      jest.spyOn(fs.promises, 'mkdir').mockResolvedValue(undefined);
      jest.spyOn(fs.promises, 'writeFile').mockResolvedValue(undefined);
      const unlink = jest
        .spyOn(fs.promises, 'unlink')
        .mockResolvedValue(undefined);
      mockPrismaService.pegawai.updateMany.mockResolvedValue({ count: 0 });

      let caught: unknown;
      try {
        await service.update(pegawaiWithPhoto, {}, {
          buffer: Buffer.from('new'),
          originalname: 'new.webp',
          mimetype: 'image/webp',
          size: 3,
        } as Express.Multer.File);
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(ConflictException);
      expect(unlink).toHaveBeenCalledTimes(1);
      expect(unlink.mock.calls[0][0]).not.toContain('old.webp');
    });

    it('should throw ConflictException if updating to an existing username', async () => {
      mockPrismaService.pegawai.findFirst.mockResolvedValue({ id: 2 });

      await expect(
        service.update(mockPegawai, { username: 'taken_uname' }),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects changing to a jabatan outside the employee school', async () => {
      mockPrismaService.jabatanSekolah.findFirst.mockResolvedValue(null);

      await expect(
        service.update({ ...mockPegawai, sekolah_id: 1 } as PegawaiEntity, {
          jabatan_id: 99,
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.pegawai.updateMany).not.toHaveBeenCalled();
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
