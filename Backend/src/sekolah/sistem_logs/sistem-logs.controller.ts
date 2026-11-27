import {
  BadRequestException,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { FindSchoolLogsDto } from './dto/find-school-logs.dto';
import { SistemLogsService } from './sistem-logs.service';

@Controller('sekolah/:sekolah_uuid/logs')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class SistemLogsController {
  constructor(private readonly sistemLogsService: SistemLogsService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query() query: FindSchoolLogsDto,
  ): Promise<{ data: { list: any[]; total: number } }> {
    const page = this.parsePositiveInteger(query.page, 'page', 1);
    const limit = this.parsePositiveInteger(query.limit, 'limit', 10, 100);
    const filters = {
      from: query.from,
      until: query.until,
      action: query.action,
      module: query.module,
      actor: query.actor,
      outcome: query.outcome,
    };
    const hasAdditionalFilters = Object.values(filters).some(Boolean);
    return hasAdditionalFilters
      ? this.sistemLogsService.findAll(
          sekolah_id,
          query.search,
          page,
          limit,
          filters,
        )
      : this.sistemLogsService.findAll(
          sekolah_id,
          query.search,
          page,
          limit,
        );
  }

  @Get(':id')
  findOne(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.sistemLogsService.findOne(sekolah_id, id);
  }

  private parsePositiveInteger(
    value: unknown,
    field: string,
    fallback: number,
    maximum?: number,
  ): number {
    if (value === undefined || value === '' || value === null) return fallback;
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
