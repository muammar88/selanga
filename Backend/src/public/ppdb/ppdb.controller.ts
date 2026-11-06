import {
  Controller,
  Post,
  Body,
  Param,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { PpdbPublicService } from './ppdb.service';
import { RegisterPpdbDto } from './dto/register-ppdb.dto';
import { CheckStatusDto } from './dto/check-status.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';

// Storage configuration for uploaded files
const storage = diskStorage({
  destination: './uploads/ppdb',
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`);
  },
});

@Controller('sekolah/:uuid/public/ppdb')
export class PpdbPublicController {
  constructor(private readonly ppdbService: PpdbPublicService) {}

  @Post('register')
  @UseInterceptors(AnyFilesInterceptor({ storage }))
  async register(
    @Param('uuid') uuid: string,
    @Body() registerDto: RegisterPpdbDto,
    @UploadedFiles() files: Array<Express.Multer.File>,
  ) {
    return this.ppdbService.register(uuid, registerDto, files);
  }

  @Post('check-status')
  async checkStatus(@Body() checkStatusDto: CheckStatusDto) {
    return this.ppdbService.checkStatus(checkStatusDto);
  }
}
