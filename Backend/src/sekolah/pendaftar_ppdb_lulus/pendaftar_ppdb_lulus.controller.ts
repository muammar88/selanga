import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { PendaftarPpdbLulusService } from './pendaftar_ppdb_lulus.service';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { FindIdPipe } from '../pendaftar_ppdb/pipes/find-id.pipe';

@Controller('sekolah/:uuid/pendaftar-ppdb-lulus')
@UseGuards(JwtSekolahAuthGuard)
export class PendaftarPpdbLulusController {
  constructor(private readonly pendaftarPpdbLulusService: PendaftarPpdbLulusService) {}

  @Get()
  findAll(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('ppdb_id') ppdb_id?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.pendaftarPpdbLulusService.findAll(
      uuid,
      search,
      ppdb_id ? parseInt(ppdb_id, 10) : undefined,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Patch(':id/unpass')
  unpass(@Param('uuid') uuid: string, @Param('id', FindIdPipe) id: number) {
    return this.pendaftarPpdbLulusService.unpass(id);
  }

  @Post(':id/migrate')
  migrate(@Param('uuid') uuid: string, @Param('id', FindIdPipe) id: number) {
    return this.pendaftarPpdbLulusService.migrate(id);
  }
}
