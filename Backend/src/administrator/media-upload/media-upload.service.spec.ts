import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as fs from 'fs';
import { PrismaService } from 'src/prisma/prisma.service';
import { MediaUploadService } from './media-upload.service';

jest.mock('fs');

describe('MediaUploadService', () => {
  let service: MediaUploadService;

  beforeEach(async () => {
    const prisma = {
      $executeRaw: jest.fn().mockResolvedValue(1),
      $queryRaw: jest.fn().mockResolvedValue([
        { id: 1, name: 'Sekolah Uji', deletion_requested_at: null },
      ]),
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation(async (operation: any) =>
      operation(prisma),
    );
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MediaUploadService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<MediaUploadService>(MediaUploadService);
    jest.clearAllMocks();
  });

  describe('saveFile', () => {
    const mockFile = {
      originalname: 'test.webp',
      mimetype: 'image/webp',
      size: 1024,
      buffer: Buffer.from('test buffer'),
    } as Express.Multer.File;

    it('should successfully process and save a file as webp', async () => {
      const sekolah_id = 1;
      const field = 'hero_image';

      (fs.mkdirSync as jest.Mock).mockReturnValue(undefined);
      (fs.readdirSync as jest.Mock).mockReturnValue([]);
      (fs.writeFileSync as jest.Mock).mockReturnValue(undefined);

      const result = await service.saveFile(sekolah_id, field, mockFile);

      expect(result).toEqual({
        data: {
          url: `/public/sekolah/${sekolah_id}/${field}/hero_image.webp`,
          filename: 'hero_image.webp',
        },
      });
      expect(fs.mkdirSync).toHaveBeenCalled();
      expect(fs.writeFileSync).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException if processing fails', async () => {
      (fs.writeFileSync as jest.Mock).mockImplementation(() => {
        throw new Error('Write Error');
      });

      await expect(service.saveFile(1, 'hero_image', mockFile)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('deleteFile', () => {
    it('should successfully delete a file', async () => {
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.unlinkSync as jest.Mock).mockReturnValue(undefined);

      const result = await service.deleteFile(
        1,
        'hero_image',
        'hero_image.webp',
      );

      expect(result).toEqual({ message: 'File berhasil dihapus' });
      expect(fs.unlinkSync).toHaveBeenCalled();
    });

    it('should throw NotFoundException if file does not exist', async () => {
      (fs.existsSync as jest.Mock).mockReturnValue(false);

      await expect(
        service.deleteFile(1, 'hero_image', 'notfound.webp'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw InternalServerErrorException if unlink fails', async () => {
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.unlinkSync as jest.Mock).mockImplementation(() => {
        throw new Error('Delete Error');
      });

      await expect(
        service.deleteFile(1, 'hero_image', 'fail.webp'),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });
});
