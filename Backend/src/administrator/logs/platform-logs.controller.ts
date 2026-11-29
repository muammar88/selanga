import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { FindPlatformLogsDto } from './dto/find-platform-logs.dto';
import { PlatformLogsService } from './platform-logs.service';
import { AdminTabAccess } from '../common/admin-access.decorator';

@Controller('administrator')
@UseGuards(JwtAdminAuthGuard)
export class PlatformLogsController {
  constructor(private readonly logs: PlatformLogsService) {}

  @Get('school-logs/schools')
  @AdminTabAccess('system_log_sekolah')
  listSchools(@Query('search') search?: string) {
    return this.logs.listSchools(search);
  }

  @Get('school-logs')
  @AdminTabAccess('system_log_sekolah')
  findSchoolLogs(@Query() query: FindPlatformLogsDto) {
    return this.logs.findAll('school', query);
  }

  @Get('school-logs/:id')
  @AdminTabAccess('system_log_sekolah')
  findSchoolLog(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: FindPlatformLogsDto,
  ) {
    void query;
    return this.logs.findOne('school', id);
  }

  @Get('administrator-logs')
  @AdminTabAccess('system_log_administrator')
  findAdministratorLogs(@Query() query: FindPlatformLogsDto) {
    return this.logs.findAll('administrator', query);
  }

  @Get('administrator-logs/:id')
  @AdminTabAccess('system_log_administrator')
  findAdministratorLog(@Param('id', ParseIntPipe) id: number) {
    return this.logs.findOne('administrator', id);
  }
}
