import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { posix } from 'path';

function normalizeRequestPath(originalUrl: string): string | null {
  const pathname = originalUrl.split('?', 1)[0] || '/';
  let decoded = pathname;

  try {
    for (let pass = 0; pass < 4; pass++) {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    }
  } catch {
    return null;
  }

  const normalizedSlashes = decoded.replace(/\\/g, '/').replace(/\/{2,}/g, '/');
  return posix
    .normalize(`/${normalizedSlashes.replace(/^\/+/, '')}`)
    .toLowerCase();
}

export function isBlockedPpdbPublicPath(originalUrl: string): boolean {
  const normalized = normalizeRequestPath(originalUrl);
  if (!normalized) return false;

  return (
    normalized === '/public/ppdb' || normalized.startsWith('/public/ppdb/')
  );
}

@Injectable()
export class PpdbPublicFilesMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    if (isBlockedPpdbPublicPath(req.originalUrl)) {
      res.status(404).end();
      return;
    }

    next();
  }
}
