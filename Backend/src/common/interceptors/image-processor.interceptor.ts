import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import sharp from 'sharp';
import { basename, extname } from 'path';
import { Observable } from 'rxjs';

export interface ImageProcessorOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'png';
  withoutEnlargement?: boolean;
  maxInputBytes?: number;
  maxInputPixels?: number;
  maxInputBytesMessage?: string;
  maxInputPixelsMessage?: string;
  allowedInputFormats?: Array<'jpeg' | 'png' | 'webp'>;
  rejectAnimated?: boolean;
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
    if (!file) return;

    const fieldOptions = this.options.overrides?.[file.fieldname] || {};
    const options = { ...this.options, ...fieldOptions };
    const validatesInput =
      options.maxInputBytes !== undefined ||
      options.maxInputPixels !== undefined ||
      options.allowedInputFormats !== undefined ||
      options.rejectAnimated !== undefined;

    if (
      !validatesInput &&
      (!file.mimetype || !file.mimetype.startsWith('image/'))
    ) {
      return;
    }

    try {
      const format = options.format || 'webp';
      const quality = options.quality || 80;
      let sharpInstance = sharp(
        file.buffer,
        options.maxInputPixels
          ? { limitInputPixels: options.maxInputPixels, failOn: 'error' }
          : { failOn: 'error' },
      );

      if (validatesInput) {
        if (!file.buffer?.length) {
          throw new BadRequestException('Berkas foto tidak boleh kosong.');
        }
        if (
          options.maxInputBytes !== undefined &&
          file.buffer.length > options.maxInputBytes
        ) {
          throw new PayloadTooLargeException(
            options.maxInputBytesMessage || 'Ukuran foto terlalu besar.',
          );
        }

        const metadata = await sharpInstance.metadata();
        if (
          options.allowedInputFormats &&
          !options.allowedInputFormats.includes(
            metadata.format as 'jpeg' | 'png' | 'webp',
          )
        ) {
          throw new BadRequestException(
            'Foto harus berupa JPEG, PNG, atau WebP yang valid.',
          );
        }
        if (options.rejectAnimated && (metadata.pages ?? 1) > 1) {
          throw new BadRequestException('Foto animasi tidak didukung.');
        }
        if (
          options.maxInputPixels !== undefined &&
          (metadata.width ?? 0) * (metadata.height ?? 0) >
            options.maxInputPixels
        ) {
          throw new BadRequestException(
            options.maxInputPixelsMessage ||
              'Resolusi foto melebihi batas yang diizinkan.',
          );
        }
      }

      sharpInstance = sharpInstance.rotate();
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
      file.buffer = processedBuffer;
      file.mimetype = `image/${format}`;

      const safeName = basename(file.originalname, extname(file.originalname));
      file.originalname = `${safeName || 'image'}.${format}`;
      file.size = processedBuffer.length;
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof PayloadTooLargeException
      ) {
        throw error;
      }
      throw new BadRequestException(
        'Foto tidak dapat dibaca. Gunakan JPEG, PNG, atau WebP yang valid.',
      );
    }
  }
}
