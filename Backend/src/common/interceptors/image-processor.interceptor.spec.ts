import { ImageProcessorInterceptor } from './image-processor.interceptor';
import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  PayloadTooLargeException,
} from '@nestjs/common';
import { of } from 'rxjs';
import sharp from 'sharp';

jest.mock('sharp');

describe('ImageProcessorInterceptor', () => {
  let interceptor: ImageProcessorInterceptor;
  let mockContext: Partial<ExecutionContext>;
  let mockNext: Partial<CallHandler>;

  beforeEach(() => {
    interceptor = new ImageProcessorInterceptor();
    mockNext = {
      handle: jest.fn().mockReturnValue(of('test')),
    };
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  it('should process image file to webp', async () => {
    const mockFile = {
      buffer: Buffer.from('original-buffer'),
      mimetype: 'image/jpeg',
      originalname: 'photo.jpg',
    };

    const request = { file: mockFile };
    mockContext = {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue(request),
      }),
    };

    const processedBuffer = Buffer.from('webp-buffer');
    const sharpInstance = {
      rotate: jest.fn().mockReturnThis(),
      webp: jest.fn().mockReturnThis(),
      toBuffer: jest.fn().mockResolvedValue(processedBuffer),
    };

    (sharp as unknown as jest.Mock).mockReturnValue(sharpInstance);

    await interceptor.intercept(
      mockContext as ExecutionContext,
      mockNext as CallHandler,
    );

    expect(sharp).toHaveBeenCalledWith(Buffer.from('original-buffer'), {
      failOn: 'error',
    });
    expect(sharpInstance.rotate).toHaveBeenCalled();
    expect(sharpInstance.webp).toHaveBeenCalledWith({ quality: 80 });
    expect(mockFile.buffer).toBe(processedBuffer);
    expect(mockFile.mimetype).toBe('image/webp');
    expect(mockFile.originalname).toBe('photo.webp');
  });

  it('removes directory components from the processed filename', async () => {
    const mockFile = {
      fieldname: 'photo',
      originalname: '../../outside/photo.jpg',
      mimetype: 'image/jpeg',
      buffer: Buffer.from('fake'),
    } as any;

    const sharpInstance = {
      rotate: jest.fn().mockReturnThis(),
      webp: jest.fn().mockReturnThis(),
      toBuffer: jest.fn().mockResolvedValue(Buffer.from('processed')),
    };
    (sharp as unknown as jest.Mock).mockReturnValue(sharpInstance);
    mockContext = {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ file: mockFile }),
      }),
    };

    await interceptor.intercept(
      mockContext as ExecutionContext,
      mockNext as CallHandler,
    );

    expect(mockFile.originalname).toBe('photo.webp');
  });

  it('should not process if no file is uploaded', async () => {
    mockContext = {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({}),
      }),
    };

    await interceptor.intercept(
      mockContext as ExecutionContext,
      mockNext as CallHandler,
    );

    expect(sharp).not.toHaveBeenCalled();
  });

  it('should not process if file is not an image', async () => {
    const mockFile = {
      buffer: Buffer.from('not-an-image'),
      mimetype: 'application/pdf',
      originalname: 'document.pdf',
    };

    mockContext = {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ file: mockFile }),
      }),
    };

    await interceptor.intercept(
      mockContext as ExecutionContext,
      mockNext as CallHandler,
    );

    expect(sharp).not.toHaveBeenCalled();
    expect(mockFile.mimetype).toBe('application/pdf');
    expect(mockFile.originalname).toBe('document.pdf');
  });

  describe('validated photo processing', () => {
    const buildContext = (file: Record<string, unknown>) => ({
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ file }),
      }),
    });

    it('validates the original container and metadata before resizing', async () => {
      const validated = new ImageProcessorInterceptor({
        width: 512,
        height: 512,
        format: 'webp',
        maxInputBytes: 100,
        maxInputPixels: 20_000_000,
        allowedInputFormats: ['jpeg', 'png', 'webp'],
        rejectAnimated: true,
      });
      const file = {
        buffer: Buffer.from('png-data'),
        mimetype: 'application/octet-stream',
        originalname: 'fake.txt',
      };
      const sharpInstance = {
        metadata: jest.fn().mockResolvedValue({
          format: 'png',
          width: 800,
          height: 600,
          pages: 1,
        }),
        rotate: jest.fn().mockReturnThis(),
        resize: jest.fn().mockReturnThis(),
        webp: jest.fn().mockReturnThis(),
        toBuffer: jest.fn().mockResolvedValue(Buffer.from('webp-data')),
      };
      (sharp as unknown as jest.Mock).mockReturnValue(sharpInstance);

      await validated.intercept(
        buildContext(file) as unknown as ExecutionContext,
        mockNext as CallHandler,
      );

      expect(sharpInstance.metadata).toHaveBeenCalled();
      expect(sharpInstance.resize).toHaveBeenCalledWith({
        width: 512,
        height: 512,
        withoutEnlargement: true,
        fit: 'cover',
      });
      expect(sharpInstance.rotate).toHaveBeenCalled();
      expect(file.mimetype).toBe('image/webp');
    });

    it('keeps the cropped aspect ratio when configured with a width-only limit', async () => {
      const validated = new ImageProcessorInterceptor({
        width: 720,
        format: 'webp',
        quality: 80,
        maxInputBytes: 2 * 1024 * 1024,
        maxInputPixels: 20_000_000,
        allowedInputFormats: ['jpeg', 'png', 'webp'],
        rejectAnimated: true,
      });
      const file = {
        buffer: Buffer.from('landscape-crop'),
        mimetype: 'image/jpeg',
        originalname: 'building.jpg',
      };
      const sharpInstance = {
        metadata: jest.fn().mockResolvedValue({
          format: 'jpeg',
          width: 1440,
          height: 720,
          pages: 1,
        }),
        rotate: jest.fn().mockReturnThis(),
        resize: jest.fn().mockReturnThis(),
        webp: jest.fn().mockReturnThis(),
        toBuffer: jest.fn().mockResolvedValue(Buffer.from('webp-data')),
      };
      (sharp as unknown as jest.Mock).mockReturnValue(sharpInstance);

      await validated.intercept(
        buildContext(file) as unknown as ExecutionContext,
        mockNext as CallHandler,
      );

      expect(sharpInstance.resize).toHaveBeenCalledWith({
        width: 720,
        height: undefined,
        withoutEnlargement: true,
        fit: 'contain',
      });
    });

    it.each([
      ['unsupported SVG content', { format: 'svg', width: 10, height: 10 }],
      ['animated content', { format: 'webp', width: 10, height: 10, pages: 2 }],
      ['excessive pixels', { format: 'jpeg', width: 6000, height: 4000 }],
    ])('rejects %s using decoded metadata', async (_label, metadata) => {
      const validated = new ImageProcessorInterceptor({
        maxInputPixels: 20_000_000,
        allowedInputFormats: ['jpeg', 'png', 'webp'],
        rejectAnimated: true,
      });
      const file = {
        buffer: Buffer.from('image-data'),
        mimetype: 'image/png',
        originalname: 'photo.png',
      };
      const sharpInstance = {
        metadata: jest.fn().mockResolvedValue(metadata),
      };
      (sharp as unknown as jest.Mock).mockReturnValue(sharpInstance);

      await expect(
        validated.intercept(
          buildContext(file) as unknown as ExecutionContext,
          mockNext as CallHandler,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects the original file when it exceeds the byte limit', async () => {
      const validated = new ImageProcessorInterceptor({ maxInputBytes: 4 });
      const file = {
        buffer: Buffer.alloc(5),
        mimetype: 'image/jpeg',
        originalname: 'photo.jpg',
      };

      await expect(
        validated.intercept(
          buildContext(file) as unknown as ExecutionContext,
          mockNext as CallHandler,
        ),
      ).rejects.toThrow(PayloadTooLargeException);
    });

    it('uses the feature-specific 2 MiB message for oversized original input', async () => {
      const validated = new ImageProcessorInterceptor({
        maxInputBytes: 4,
        maxInputBytesMessage: 'Ukuran foto maksimal 2 MiB.',
      });
      const file = {
        buffer: Buffer.alloc(5),
        mimetype: 'image/jpeg',
        originalname: 'photo.jpg',
      };

      await expect(
        validated.intercept(
          buildContext(file) as unknown as ExecutionContext,
          mockNext as CallHandler,
        ),
      ).rejects.toThrow('Ukuran foto maksimal 2 MiB.');
    });
  });
});
