import {
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { LogActivity } from '../common/decorators/log-activity.decorator';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { FindIdPipe } from '../pendaftar_ppdb/pipes/find-id.pipe';
import { PendaftarPpdbLulusService } from './pendaftar_ppdb_lulus.service';

@Controller('sekolah/:uuid/pendaftar-ppdb-lulus')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
export class PendaftarPpdbLulusController {
  constructor(
    private readonly pendaftarPpdbLulusService: PendaftarPpdbLulusService,
  ) {}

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
  @LogActivity({
    description: (req, res) => {
      const name = res?.name ?? `ID: ${req.params?.id}`;
      return `Status kelulusan pendaftar "${name}" dibatalkan (dikembalikan ke pending)`;
    },
    module: 'pendaftar_ppdb_lulus',
    action: 'mutate',
  })
  unpass(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindIdPipe) id: number,
  ) {
    return this.pendaftarPpdbLulusService.unpass(id, sekolah_id);
  }

  @Post(':id/migrate')
  @LogActivity({
    description: (req, res) => {
      const siswaName = res?.data?.name ?? `ID: ${req.params?.id}`;
      return `Pendaftar PPDB berhasil dimigrasi menjadi Siswa aktif: "${siswaName}"`;
    },
    module: 'pendaftar_ppdb_lulus',
    action: 'migrate',
  })
  migrate(@Param('uuid') uuid: string, @Param('id', FindIdPipe) id: number) {
    return this.pendaftarPpdbLulusService.migrate(uuid, id);
  }
}
