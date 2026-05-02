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
import { GrupService } from './grup.service';
import { CreateGrupDto } from './dto/create-grup.dto';
import { UpdateGrupDto } from './dto/update-grup.dto';
import { GrupEntity } from './entities/grup.entity';
import { FindGrupPipe } from './pipes/grup-find.pipe';

@Controller('sekolah/:sekolah_uuid/grup')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class GrupController {
  constructor(private readonly grupService: GrupService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: GrupEntity[]; total: number } }> {
    const feed = await this.grupService.findAll(
      sekolah_id,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );

    return feed;
  }

  @Get('menus')
  async getMenus(
    @CurrentSekolah() user: any,
  ) {
    return this.grupService.getMenus(user);
  }

  @Get(':id')
  async findOne(@Param('id', FindGrupPipe) group: GrupEntity) {
    return { data: group };
  }

  @Post()
  async create(
    @CurrentSekolah() user: any,
    @Body() createGrupDto: CreateGrupDto,
  ): Promise<GrupEntity> {
    return this.grupService.create(user.sekolah_id, createGrupDto, user);
  }

  @Put(':id')
  async update(
    @CurrentSekolah() user: any,
    @Param('id', FindGrupPipe) group: GrupEntity,
    @Body() updateGrupDto: UpdateGrupDto,
  ): Promise<GrupEntity> {
    return this.grupService.update(group, updateGrupDto, user);
  }


  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', FindGrupPipe) group: GrupEntity): Promise<void> {
    return this.grupService.remove(group);
  }
}
