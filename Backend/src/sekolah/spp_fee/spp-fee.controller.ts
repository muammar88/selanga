import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateSppFeeDto } from './dto/create-spp-fee.dto';
import { UpdateSppFeeDto } from './dto/update-spp-fee.dto';
import { SppFee } from './entities/spp-fee.entity';
import { FindSppFeePipe } from './pipes/spp-fee-find.pipe';
import { SppFeeService } from './spp-fee.service';

@Controller('sekolah/:sekolah_uuid/spp-fee')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class SppFeeController {
  constructor(private readonly sppFeeService: SppFeeService) {}
  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: SppFee[]; total: number } }> {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;
    const result = await this.sppFeeService.findAll(
      sekolah_id,
      pageNum,
      limitNum,
    );
    return result;
  }

  @Get(':id')
  async findOne(
    @Param('id', FindSppFeePipe) sppFee: SppFee,
  ): Promise<{ data: SppFee }> {
    return { data: sppFee };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createSppFeeDto: CreateSppFeeDto,
  ): Promise<{ data: SppFee }> {
    const result = await this.sppFeeService.create(sekolah_id, createSppFeeDto);
    return { data: result };
  }

  @Put(':id')
  async update(
    @Param('id', FindSppFeePipe) sppFee: SppFee,
    @Body() updateSppFeeDto: UpdateSppFeeDto,
  ): Promise<{ data: SppFee }> {
    const result = await this.sppFeeService.update(sppFee, updateSppFeeDto);
    return { data: result };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', FindSppFeePipe) sppFee: SppFee): Promise<void> {
    return this.sppFeeService.remove(sppFee);
  }
}
