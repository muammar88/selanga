import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { memoryStorage } from 'multer';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  EnqueueSchoolAppBuildDto,
  FindBuildLogsDto,
  FindSchoolAppBuildsDto,
  UpdateSchoolAppConfigDto,
} from './dto/school-app-build.dto';
import { SchoolAppBuildsService } from './school-app-builds.service';
import { AdminTabAccess } from '../common/admin-access.decorator';

type AdminRequest = Request & {
  user: { id: number; username: string; fullname: string };
};

@Controller('sekolah/:sekolahId/app-builds')
@UseGuards(JwtAdminAuthGuard)
@AdminTabAccess('daftar_sekolah')
export class SchoolAppBuildsController {
  constructor(private readonly builds: SchoolAppBuildsService) {}

  @Get('config')
  getConfig(@Param('sekolahId', ParseIntPipe) sekolahId: number) {
    return this.builds.getConfig(sekolahId);
  }

  @Put('config')
  updateConfig(
    @Param('sekolahId', ParseIntPipe) sekolahId: number,
    @Body() dto: UpdateSchoolAppConfigDto,
    @Req() req: AdminRequest,
  ) {
    return this.builds.updateConfig(sekolahId, dto, req.user);
  }

  @Post('config/:assetType')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  uploadAsset(
    @Param('sekolahId', ParseIntPipe) sekolahId: number,
    @Param('assetType') assetType: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: AdminRequest,
    @Query('expectedRevision') expectedRevision?: string,
  ) {
    if (assetType !== 'logo' && assetType !== 'icon') {
      throw new BadRequestException('Tipe aset harus logo atau icon');
    }
    const revision =
      expectedRevision === undefined || expectedRevision === ''
        ? undefined
        : Number(expectedRevision);
    return this.builds.uploadAsset(
      sekolahId,
      assetType,
      file,
      req.user,
      Number.isInteger(revision) ? revision : undefined,
    );
  }

  @Get('config/assets/:assetType')
  async getAsset(
    @Param('sekolahId', ParseIntPipe) sekolahId: number,
    @Param('assetType') assetType: string,
    @Res() res: Response,
  ) {
    const type = assetType === 'icon' ? 'icon' : 'logo';
    const asset = await this.builds.getAsset(sekolahId, type);
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(asset.path);
  }

  @Get()
  list(
    @Param('sekolahId', ParseIntPipe) sekolahId: number,
    @Query() query: FindSchoolAppBuildsDto,
  ) {
    return this.builds.list(sekolahId, query);
  }

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  enqueue(
    @Param('sekolahId', ParseIntPipe) sekolahId: number,
    @Body() dto: EnqueueSchoolAppBuildDto,
    @Req() req: AdminRequest,
  ) {
    return this.builds.enqueue(sekolahId, dto, req.user);
  }

  @Get(':jobId/logs')
  logs(
    @Param('sekolahId', ParseIntPipe) sekolahId: number,
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @Query() query: FindBuildLogsDto,
  ) {
    return this.builds.logs(sekolahId, jobId, query.cursor, query.limit);
  }

  @Get(':jobId/apk')
  async apk(
    @Param('sekolahId', ParseIntPipe) sekolahId: number,
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @Res() res: Response,
  ) {
    const artifact = await this.builds.getApk(sekolahId, jobId);
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${artifact.filename.replace(/[^\w.\-]/g, '_')}"`,
    );
    res.sendFile(artifact.path);
  }

  @Get(':jobId')
  findOne(
    @Param('sekolahId', ParseIntPipe) sekolahId: number,
    @Param('jobId', ParseUUIDPipe) jobId: string,
  ) {
    return this.builds.findOne(sekolahId, jobId);
  }
}
