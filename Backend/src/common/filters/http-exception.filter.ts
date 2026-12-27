import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: any = 'Internal server error';
    let errorStr = 'Internal Server Error';
    let reasonCode: string | undefined;
    let field: string | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse: any = exception.getResponse();
      message = exceptionResponse.message || exception.message;
      errorStr = exceptionResponse.error || exception.name;
      if (typeof exceptionResponse.reason_code === 'string') {
        reasonCode = exceptionResponse.reason_code;
      }
      if (typeof exceptionResponse.field === 'string') {
        field = exceptionResponse.field;
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'Data yang sama sudah ada.';
        errorStr = 'Conflict';
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        message = 'Data tidak ditemukan.';
        errorStr = 'Not Found';
      } else if (exception.code === 'P2003') {
        status = HttpStatus.CONFLICT;
        message = 'Data masih digunakan oleh record lain.';
        errorStr = 'Conflict';
      } else {
        status = HttpStatus.BAD_REQUEST;
        message = 'Permintaan database tidak valid.';
        errorStr = 'Bad Request';
      }
      this.logger.error(`Prisma request failed safely: code=${exception.code}`);
    } else if (exception instanceof Prisma.PrismaClientValidationError) {
      status = HttpStatus.BAD_REQUEST;
      message = 'Permintaan database tidak valid.';
      errorStr = 'Bad Request';
      this.logger.error('Prisma validation request failed safely');
    } else if (
      exception instanceof Error &&
      exception.name === 'MulterError' &&
      (exception as Error & { code?: string }).code === 'LIMIT_FILE_SIZE'
    ) {
      status = HttpStatus.PAYLOAD_TOO_LARGE;
      message = 'Ukuran foto maksimal 2 MiB.';
      errorStr = 'Payload Too Large';
    } else if (exception instanceof Error) {
      message = 'Internal server error';
      errorStr = 'Internal Server Error';
      this.logger.error(`Unhandled server error: ${exception.name || 'Error'}`);
    }

    response.status(status).json({
      message,
      error: errorStr,
      ...(reasonCode ? { reason_code: reasonCode } : {}),
      ...(field ? { field } : {}),
    });
  }
}
