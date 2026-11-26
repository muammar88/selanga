import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: any = 'Internal server error';
    let errorStr = 'Internal Server Error';
    let reasonCode: string | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse: any = exception.getResponse();
      message = exceptionResponse.message || exception.message;
      errorStr = exceptionResponse.error || exception.name;
      if (typeof exceptionResponse.reason_code === 'string') {
        reasonCode = exceptionResponse.reason_code;
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      status = HttpStatus.BAD_REQUEST;
      message = `Database Error: ${exception.message.split('\n').pop()}`;
      errorStr = exception.code;
    } else if (
      exception instanceof Error &&
      exception.name === 'MulterError' &&
      (exception as Error & { code?: string }).code === 'LIMIT_FILE_SIZE'
    ) {
      status = HttpStatus.PAYLOAD_TOO_LARGE;
      message = 'Ukuran foto maksimal 2 MiB.';
      errorStr = 'Payload Too Large';
    } else if (exception instanceof Error) {
      message = exception.message;
      errorStr = exception.name;
    }

    response.status(status).json({
      message,
      error: errorStr,
      ...(reasonCode ? { reason_code: reasonCode } : {}),
    });
  }
}
