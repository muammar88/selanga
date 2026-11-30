import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { Observable } from 'rxjs';

const DEFAULT_MAX_LIMIT = 100;
const MAX_PAGE = 1_000_000;

@Injectable()
export class PaginationBoundsInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { query: Record<string, unknown> }>();

    if (request.method === 'GET') {
      this.assertInteger(request.query.limit, 'limit', 1, DEFAULT_MAX_LIMIT);
      this.assertInteger(request.query.page, 'page', 1, MAX_PAGE);
      this.assertInteger(request.query.cursor, 'cursor', 0);
    }

    return next.handle();
  }

  private assertInteger(
    value: unknown,
    field: string,
    minimum: number,
    maximum?: number,
  ) {
    if (value === undefined) return;
    if (Array.isArray(value) || typeof value === 'object') {
      throw new BadRequestException(`${field} hanya boleh dikirim satu kali`);
    }

    const text = String(value);
    if (!/^\d+$/.test(text)) {
      throw new BadRequestException(
        `${field} harus berupa bilangan bulat positif`,
      );
    }
    const parsed = Number(text);
    if (
      !Number.isSafeInteger(parsed) ||
      parsed < minimum ||
      (maximum !== undefined && parsed > maximum)
    ) {
      throw new BadRequestException(
        maximum === undefined
          ? `${field} minimal ${minimum}`
          : `${field} harus antara ${minimum} dan ${maximum}`,
      );
    }
  }
}
