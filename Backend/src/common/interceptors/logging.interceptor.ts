import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body } = request;
    const now = Date.now();

    // Mask sensitive fields
    const maskedBody = { ...body };
    const sensitiveFields = [
      'password',
      'token',
      'accessToken',
      'access_token',
      'refreshToken',
      'refresh_token',
      'apiKey',
      'api_key',
    ];
    sensitiveFields.forEach((field) => {
      if (maskedBody[field]) {
        maskedBody[field] = '*********';
      }
    });

    return next.handle().pipe(
      tap(() => {
        const response = context.switchToHttp().getResponse();
        const delay = Date.now() - now;
        this.logger.log(
          `[RESPONSE] ${method} ${url} ${response.statusCode} - ${delay}ms`,
        );
      }),
      catchError((err) => {
        const delay = Date.now() - now;
        this.logger.error(
          `[ERROR] ${method} ${url} ${err.status || 500} - ${delay}ms - ${err.message}`,
          err.stack,
        );
        return throwError(() => err);
      }),
    );
  }
}
