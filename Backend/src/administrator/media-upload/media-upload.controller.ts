import {
  Controller,
  Delete,
  FileTypeValidator,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImageProcessorInterceptor } from '../../common/interceptors/image-processor.interceptor';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { MediaUploadService } from './media-upload.service';
import { AdminTabAccess } from '../common/admin-access.decorator';

@Controller('media/:sekolah_id')
@UseGuards(JwtAdminAuthGuard)
@AdminTabAccess('daftar_sekolah')
export class MediaUploadController {
  constructor(private readonly mediaUploadService: MediaUploadService) {}

  /**
   * Upload a single file for a specific meta field.
   * Files are stored at: uploads/sekolah/{sekolah_id}/{field}/{filename}
   *
   * @param sekolah_id   School ID
   * @param field  The meta field name (e.g. "hero_image", "about_image")
   * @param file   The uploaded file
   */
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file'),
    new ImageProcessorInterceptor({ width: 1400, quality: 80, format: 'webp' }),
  )
  uploadFile(
    @Param('sekolah_id', ParseIntPipe) sekolah_id: number,
    @Query('field') field: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10 MB
          new FileTypeValidator({ fileType: '.(jpg|jpeg|png|webp)' }),
        ],
        fileIsRequired: false,
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.mediaUploadService.saveFile(sekolah_id, field, file);
  }

  /**
   * Delete a specific uploaded file by field and filename.
   */
  @Delete('delete')
  deleteFile(
    @Param('sekolah_id', ParseIntPipe) sekolah_id: number,
    @Query('field') field: string,
    @Query('filename') filename: string,
  ) {
    return this.mediaUploadService.deleteFile(sekolah_id, field, filename);
  }
}
