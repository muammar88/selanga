import {
  ClassSerializerInterceptor,
  Controller,
  Get,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { SistemLogsService } from './sistem-logs.service';

@Controller('sekolah/:sekolah_uuid/logs')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class SistemLogsController {
  constructor(private readonly sistemLogsService: SistemLogsService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: any[]; total: number } }> {
    const result = await this.sistemLogsService.findAll(
      sekolah_id,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );

    return result;
  }
}
