import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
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
  AdjustSubscriptionDto,
  CancelSubscriptionPaymentDto,
  ConfirmSubscriptionPaymentDto,
  CreateSubscriptionPaymentDto,
  FindSubscriptionPaymentsDto,
} from './dto/subscription-payment.dto';
import { SubscriptionPaymentsService } from './subscription-payments.service';
import { AdminTabAccess } from '../common/admin-access.decorator';

type AdminRequest = Request & {
  user: { id: number; username: string; fullname: string };
};

@Controller('administrator/subscription-payments')
@UseGuards(JwtAdminAuthGuard)
@AdminTabAccess('riwayat_pembayaran_langganan')
export class SubscriptionPaymentsController {
  constructor(private readonly payments: SubscriptionPaymentsService) {}

  @Get()
  findAll(@Query() query: FindSubscriptionPaymentsDto) {
    return this.payments.findAll(query);
  }

  @Get('summary')
  summary() {
    return this.payments.summary();
  }

  @Get('school-options')
  schoolOptions(@Query('search') search?: string) {
    return this.payments.schoolOptions(search);
  }

  @Post()
  create(
    @Body() dto: CreateSubscriptionPaymentDto,
    @Req() req: AdminRequest,
  ) {
    return this.payments.create(dto, req.user);
  }

  @Post('adjustments')
  adjust(
    @Body() dto: AdjustSubscriptionDto,
    @Req() req: AdminRequest,
  ) {
    return this.payments.adjust(dto, req.user);
  }

  @Get(':id/confirmation-preview')
  preview(@Param('id', ParseUUIDPipe) id: string) {
    return this.payments.preview(id);
  }

  @Post(':id/confirm')
  confirm(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmSubscriptionPaymentDto,
    @Req() req: AdminRequest,
  ) {
    return this.payments.confirm(id, dto, req.user);
  }

  @Post(':id/cancel')
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelSubscriptionPaymentDto,
    @Req() req: AdminRequest,
  ) {
    return this.payments.cancel(id, dto, req.user);
  }

  @Post(':id/proof')
  @UseInterceptors(
    FileInterceptor('proof', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadProof(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: AdminRequest,
    @Query('expectedRevision') expectedRevision?: string,
  ) {
    const revision =
      expectedRevision === undefined || expectedRevision === ''
        ? undefined
        : Number(expectedRevision);
    if (
      revision !== undefined &&
      (!Number.isInteger(revision) || revision < 0)
    ) {
      throw new BadRequestException('expectedRevision tidak valid');
    }
    return this.payments.uploadProof(id, file, req.user, revision);
  }

  @Get(':id/proof')
  async proof(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const proof = await this.payments.getProof(id);
    const safeName = proof.originalName.replace(/[^\w.\- ]/g, '_');
    res.setHeader('Content-Type', proof.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(
        proof.originalName,
      )}`,
    );
    res.sendFile(proof.path);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.payments.findOne(id);
  }
}
