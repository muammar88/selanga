import { Test, TestingModule } from '@nestjs/testing';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { MediaUploadController } from './media-upload.controller';
import { MediaUploadService } from './media-upload.service';

describe('MediaUploadController', () => {
  let controller: MediaUploadController;
  let service: MediaUploadService;

  const mockMediaUploadService = {
    saveFile: jest.fn(),
    deleteFile: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaUploadController],
      providers: [
        {
          provide: MediaUploadService,
          useValue: mockMediaUploadService,
        },
      ],
    })
      .overrideGuard(JwtAdminAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<MediaUploadController>(MediaUploadController);
    service = module.get<MediaUploadService>(MediaUploadService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('uploadFile', () => {
    it('should call service.saveFile', async () => {
      const sekolah_id = 1;
      const field = 'hero_image';
      const mockFile = { originalname: 'test.png' } as Express.Multer.File;
      const expectedResult = { data: { url: 'path', filename: 'name' } };

      mockMediaUploadService.saveFile.mockResolvedValue(expectedResult);

      const result = await controller.uploadFile(sekolah_id, field, mockFile);

      expect(result).toBe(expectedResult);
      expect(service.saveFile).toHaveBeenCalledWith(
        sekolah_id,
        field,
        mockFile,
      );
    });
  });

  describe('deleteFile', () => {
    it('should call service.deleteFile', async () => {
      const sekolah_id = 1;
      const field = 'hero_image';
      const filename = 'test.png';
      const expectedResult = { message: 'File berhasil dihapus' };

      mockMediaUploadService.deleteFile.mockResolvedValue(expectedResult);

      const result = await controller.deleteFile(sekolah_id, field, filename);

      expect(result).toBe(expectedResult);
      expect(service.deleteFile).toHaveBeenCalledWith(
        sekolah_id,
        field,
        filename,
      );
    });
  });
});
