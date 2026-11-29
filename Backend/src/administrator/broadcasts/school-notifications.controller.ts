import {
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtSekolahAuthGuard } from 'src/sekolah/common/guards/jwt-auth.guard';
import { BroadcastsService } from './broadcasts.service';
import { FindSchoolNotificationsDto } from './dto/broadcast.dto';

type SchoolRequest = Request & {
  user: { id: number; sekolah_id: number; uuid: string; role: string };
};

@Controller('sekolah/:sekolah_uuid/notifications')
@UseGuards(JwtSekolahAuthGuard)
export class SchoolNotificationsController {
  constructor(private readonly broadcasts: BroadcastsService) {}

  @Get()
  list(
    @Param('sekolah_uuid', ParseUUIDPipe) uuid: string,
    @Query() query: FindSchoolNotificationsDto,
    @Req() req: SchoolRequest,
  ) {
    return this.broadcasts.inbox(this.school(req, uuid), query);
  }

  @Get('unread-count')
  unreadCount(
    @Param('sekolah_uuid', ParseUUIDPipe) uuid: string,
    @Req() req: SchoolRequest,
  ) {
    return this.broadcasts.unreadCount(this.school(req, uuid));
  }

  @Get(':id')
  detail(
    @Param('sekolah_uuid', ParseUUIDPipe) uuid: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: SchoolRequest,
  ) {
    return this.broadcasts.inboxDetail(this.school(req, uuid), id);
  }

  @Post(':id/read')
  markRead(
    @Param('sekolah_uuid', ParseUUIDPipe) uuid: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: SchoolRequest,
  ) {
    return this.broadcasts.markRead(this.school(req, uuid), id);
  }

  private school(req: SchoolRequest, routeUuid: string) {
    if (req.user?.role !== 'admin') {
      throw new ForbiddenException(
        'Inbox hanya tersedia untuk administrator sekolah',
      );
    }
    if (req.user.uuid !== routeUuid) {
      throw new NotFoundException('Pesan tidak ditemukan');
    }
    return { id: req.user.sekolah_id, uuid: req.user.uuid };
  }
}
