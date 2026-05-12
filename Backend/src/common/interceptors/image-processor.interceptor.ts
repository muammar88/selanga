import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import sharp from 'sharp';

export interface ImageProcessorOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'png';
  withoutEnlargement?: boolean;
  overrides?: Record<string, Omit<ImageProcessorOptions, 'overrides'>>;
}

@Injectable()
export class ImageProcessorInterceptor implements NestInterceptor {
  constructor(private options: ImageProcessorOptions = {}) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();

    if (request.file) {
      await this.processFile(request.file);
    } else if (request.files) {
      if (Array.isArray(request.files)) {
        await Promise.all(
          request.files.map((file: any) => this.processFile(file)),
        );
      } else {
        // Handle case where request.files is an object (FileFieldsInterceptor)
        const filePromises: Promise<void>[] = [];
        for (const key in request.files) {
          if (Array.isArray(request.files[key])) {
            filePromises.push(
              ...request.files[key].map((file: any) => this.processFile(file)),
            );
          }
        }
        await Promise.all(filePromises);
      }
    }

    return next.handle();
  }

  private async processFile(file: any): Promise<void> {
    if (file && file.mimetype && file.mimetype.startsWith('image/')) {
      // Get options for this specific field if they exist
      const fieldOptions = this.options.overrides?.[file.fieldname] || {};
      const options = { ...this.options, ...fieldOptions };

      const format = options.format || 'webp';
      const quality = options.quality || 80;

      let sharpInstance = sharp(file.buffer);

      if (options.width || options.height) {
        sharpInstance = sharpInstance.resize({
          width: options.width,
          height: options.height,
          withoutEnlargement: options.withoutEnlargement ?? true,
          fit: options.height && options.width ? 'cover' : 'contain',
        });
      }

      if (format === 'webp') {
        sharpInstance = sharpInstance.webp({ quality });
      } else if (format === 'jpeg') {
        sharpInstance = sharpInstance.jpeg({ quality });
      } else if (format === 'png') {
        sharpInstance = sharpInstance.png({ quality });
      }

      const processedBuffer = await sharpInstance.toBuffer();

      // Update objek file di dalam request
      file.buffer = processedBuffer;
      file.mimetype = `image/${format}`;

      // Ubah extension di originalname
      const nameParts = file.originalname.split('.');
      nameParts.pop();
      file.originalname = `${nameParts.join('.')}.${format}`;
      file.size = processedBuffer.length;
    }
  }
}
