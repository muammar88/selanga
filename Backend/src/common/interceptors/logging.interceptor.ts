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
    const { method, body, user } = request;
    const url = this.maskUrl(request.originalUrl || request.url || '');
    const now = Date.now();

    const maskedBody = this.maskSensitiveData(body);

    // Log Request for changes/mutations
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const userContext = user
        ? `[User: ${user?.username || user?.id || 'Unknown'}]`
        : '[Guest]';

      const contentType = request.headers['content-type'] || '';
      let payloadString = '';

      if (contentType.includes('multipart/form-data')) {
        payloadString = '[Multipart/Form-Data]';
        if (this.hasEnumerableFields(maskedBody)) {
          payloadString += ` Fields: ${JSON.stringify(maskedBody)}`;
        }
      } else {
        payloadString = JSON.stringify(maskedBody) ?? '[No Body]';
      }

      this.logger.log(
        `[REQUEST] ${method} ${url} ${userContext} - Payload: ${payloadString}`,
      );
    }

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
        const status = err?.status || err?.statusCode || 500;
        const code = err?.code || err?.name || 'Error';
        this.logger.error(
          `[ERROR] ${method} ${url} ${status} - ${delay}ms - ${code}`,
        );
        return throwError(() => err);
      }),
    );
  }

  private maskSensitiveData(value: unknown): any {
    if (Array.isArray(value)) {
      return value.map((item) => this.maskSensitiveData(item));
    }
    if (Buffer.isBuffer(value)) return '[Buffer]';
    if (!value || typeof value !== 'object') return value;

    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        this.isSensitiveKey(key) ? '*********' : this.maskSensitiveData(child),
      ]),
    );
  }

  private hasEnumerableFields(
    value: unknown,
  ): value is Record<string, unknown> {
    if (value === null || typeof value !== 'object' || Buffer.isBuffer(value)) {
      return false;
    }

    return Object.keys(value).length > 0;
  }

  private isSensitiveKey(key: string): boolean {
    const normalized = key.toLowerCase();
    return (
      normalized.includes('password') ||
      normalized.includes('passcode') ||
      normalized.includes('secret') ||
      normalized.endsWith('token') ||
      normalized.includes('otp') ||
      normalized.includes('totp') ||
      normalized.includes('recovery') ||
      normalized.includes('otpauth') ||
      normalized.includes('keystore') ||
      normalized.includes('signing') ||
      normalized.includes('api_key') ||
      normalized.includes('apikey') ||
      normalized === 'authorization' ||
      normalized === 'cookie'
    );
  }

  private maskUrl(rawUrl: string): string {
    const queryIndex = rawUrl.indexOf('?');
    if (queryIndex < 0) return rawUrl;

    const path = rawUrl.slice(0, queryIndex);
    const params = new URLSearchParams(rawUrl.slice(queryIndex + 1));
    for (const key of Array.from(params.keys())) {
      if (this.isSensitiveKey(key)) {
        params.set(key, '*********');
      }
    }
    const query = params.toString();
    return query ? `${path}?${query}` : path;
  }
}
