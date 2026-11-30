import {
  BadRequestException,
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFiles,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import { CheckStatusDto } from './dto/check-status.dto';
import { RegisterPpdbDto } from './dto/register-ppdb.dto';
import {
  PPDB_FILE_FIELD,
  PPDB_MAX_FILES,
  PPDB_MULTIPART_LIMITS,
  requestedFileFormatIsAllowed,
} from './ppdb-file.security';
import { PpdbUploadExceptionFilter } from './ppdb-upload-exception.filter';
import { PpdbPublicService } from './ppdb.service';

const ppdbUploadOptions = {
  storage: memoryStorage(),
  limits: PPDB_MULTIPART_LIMITS,
  fileFilter: (
    _request: Express.Request,
    file: Express.Multer.File,
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (!requestedFileFormatIsAllowed(file)) {
      callback(
        new BadRequestException(
          'Berkas harus berupa PDF, JPEG, atau PNG dengan ekstensi dan MIME yang cocok.',
        ),
        false,
      );
      return;
    }

    callback(null, true);
  },
};

@Controller('sekolah/:uuid/public/ppdb')
@UseGuards(ThrottlerGuard)
export class PpdbPublicController {
  constructor(private readonly ppdbService: PpdbPublicService) {}

  @Post('register')
  @UseFilters(PpdbUploadExceptionFilter)
  @UseInterceptors(
    FilesInterceptor(PPDB_FILE_FIELD, PPDB_MAX_FILES, ppdbUploadOptions),
  )
  async register(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() registerDto: RegisterPpdbDto,
    @UploadedFiles() files: Array<Express.Multer.File>,
  ) {
    return this.ppdbService.register(uuid, registerDto, files);
  }

  @Post('check-status')
  async checkStatus(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() checkStatusDto: CheckStatusDto,
  ) {
    return this.ppdbService.checkStatus(uuid, checkStatusDto);
  }
}
