import {
  Body,
  Controller,
  Get,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { UpdateVisiMisiTujuanDto } from './dto/update.dto';
import { VisimisitujuanService } from './visimisitujuan.service';

@Controller('sekolah/:sekolah_uuid/visi-misi-tujuan')
@UseGuards(JwtSekolahAuthGuard)
export class VisimisitujuanController {
  constructor(private readonly visimisitujuanService: VisimisitujuanService) {}

  @Get()
  async findOne(@CurrentSekolah('sekolah_id') sekolah_id: number) {
    const result = await this.visimisitujuanService.findOne(sekolah_id);
    return { data: result };
  }

  @Put()
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() updateDto: UpdateVisiMisiTujuanDto,
  ): Promise<{ data: any }> {
    const result = await this.visimisitujuanService.update(sekolah_id, updateDto);
    return { data: result };
  }
}
