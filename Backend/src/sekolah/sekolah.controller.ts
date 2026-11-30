import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { SekolahService } from './sekolah.service';
import { FindSekolahPipe } from './pipes/sekolah-find.pipe';
import { JwtSekolahAuthGuard } from './common/guards/jwt-auth.guard';
import { ThrottlerGuard } from '@nestjs/throttler';

@Controller('sekolah')
export class SekolahController {
  constructor(private readonly sekolahService: SekolahService) {}

  @Get(':uuid/uuid_check')
  @UseGuards(ThrottlerGuard)
  findOne(
    @Param('uuid', FindSekolahPipe)
    sekolah: {
      name: string;
      theme_path: string;
      description?: string;
      logo?: string;
      icon?: string;
      tagline?: string;
      meta?: any;
    },
  ): {
    data: {
      title: string;
      theme_path: string;
      description?: string;
      logo?: string;
      icon?: string;
      tagline?: string;
      meta?: any;
    };
  } {
    return {
      data: {
        title: sekolah.name,
        theme_path: sekolah.theme_path,
        description: sekolah.description,
        logo: sekolah.logo,
        icon: sekolah.icon,
        tagline: sekolah.tagline,
        meta: sekolah.meta,
      },
    };
  }

  @Get(':uuid/dashboard')
  @UseGuards(JwtSekolahAuthGuard)
  async index(@Param('uuid') uuid: string, @Req() req: Request) {
    const { id, role } = (req as any).user;
    return await this.sekolahService.index(uuid, id, role);
  }
}
