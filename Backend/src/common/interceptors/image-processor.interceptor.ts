import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import sharp from 'sharp';

@Injectable()
export class ImageProcessorInterceptor implements NestInterceptor {
  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const file = request.file;

    if (file && file.mimetype.startsWith('image/')) {
      const processedBuffer = await sharp(file.buffer)
        .webp({ quality: 80 }) // Convert ke WebP, kualitas 80%
        .toBuffer();

      // Update objek file di dalam request
      file.buffer = processedBuffer;
      file.mimetype = 'image/webp';

      // Ubah extension di originalname jadi .webp
      const nameParts = file.originalname.split('.');
      nameParts.pop();
      file.originalname = `${nameParts.join('.')}.webp`;
    }

    return next.handle();
  }
}
