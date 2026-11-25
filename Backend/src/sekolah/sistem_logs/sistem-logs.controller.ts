import {
  BadRequestException,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { SistemLogsService } from './sistem-logs.service';

@Controller('sekolah/:sekolah_uuid/logs')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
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
      this.parsePositiveInteger(page, 'page', 1),
      this.parsePositiveInteger(limit, 'limit', 10, 100),
    );

    return result;
  }

  private parsePositiveInteger(
    value: string | undefined,
    field: string,
    fallback: number,
    maximum?: number,
  ): number {
    if (value === undefined || value === '') return fallback;

    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw new BadRequestException(
        `${field} harus berupa bilangan bulat positif`,
      );
    }
    if (maximum !== undefined && parsed > maximum) {
      throw new BadRequestException(`${field} maksimal ${maximum}`);
    }

    return parsed;
  }
}
