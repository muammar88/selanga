import { ImageProcessorInterceptor } from './image-processor.interceptor';
import { ExecutionContext, CallHandler } from '@nestjs/common';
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
      webp: jest.fn().mockReturnThis(),
      toBuffer: jest.fn().mockResolvedValue(processedBuffer),
    };

    (sharp as unknown as jest.Mock).mockReturnValue(sharpInstance);

    await interceptor.intercept(
      mockContext as ExecutionContext,
      mockNext as CallHandler,
    );

    expect(sharp).toHaveBeenCalledWith(Buffer.from('original-buffer'));
    expect(sharpInstance.webp).toHaveBeenCalledWith({ quality: 80 });
    expect(mockFile.buffer).toBe(processedBuffer);
    expect(mockFile.mimetype).toBe('image/webp');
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
});
