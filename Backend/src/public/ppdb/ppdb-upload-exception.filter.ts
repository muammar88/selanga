import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

@Catch(HttpException)
export class PpdbUploadExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse() as
      | string
      | { message?: string | string[]; error?: string };
    const rawMessage =
      typeof exceptionResponse === 'string'
        ? exceptionResponse
        : exceptionResponse.message;
    const originalMessage = Array.isArray(rawMessage)
      ? rawMessage.join(', ')
      : rawMessage || exception.message;

    let message = originalMessage;
    if (
      status === HttpStatus.PAYLOAD_TOO_LARGE ||
      originalMessage === 'File too large'
    ) {
      message = 'Setiap berkas syarat maksimal 2 MiB (2.097.152 byte).';
    } else if (
      originalMessage.includes('Too many files') ||
      originalMessage.includes('Unexpected field')
    ) {
      message =
        'Maksimal 10 berkas dan hanya field berkas_syarat yang diperbolehkan.';
    } else if (
      originalMessage.includes('Too many fields') ||
      originalMessage.includes('Field value too long') ||
      originalMessage.includes('Too many parts')
    ) {
      message = 'Jumlah atau ukuran data formulir melebihi batas.';
    }

    response.status(status).json({
      message,
      error:
        typeof exceptionResponse === 'object' && exceptionResponse.error
          ? exceptionResponse.error
          : exception.name,
    });
  }
}
