import { Injectable } from '@nestjs/common';
import {
  AuditActorType,
  AuditOutcome,
  AuditScope,
  Prisma,
} from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

export interface AuditLogInput {
  scope: AuditScope;
  actorType: AuditActorType;
  actorId?: number | null;
  actorName?: string | null;
  outcome: AuditOutcome;
  action: string;
  module: string;
  description?: string | null;
  sekolahId?: number | null;
  targetType?: string | null;
  targetId?: string | null;
  requestId?: string | null;
  ipAddress?: string | null;
  metadata?: unknown;
}

const SENSITIVE_KEY_PATTERN =
  /(password|passcode|secret|token|authorization|cookie|credential|private[_-]?key|keystore|otp|totp|recovery|otpauth|qr|signing)/i;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function sanitizeAuditMetadata(
  value: unknown,
  ancestors = new WeakSet<object>(),
): Prisma.InputJsonValue | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'bigint') return value.toString();
  if (typeof value !== 'object') return null;
  if (value instanceof Date) return value.toISOString();
  if (Buffer.isBuffer(value) || ArrayBuffer.isView(value)) {
    return '[Data biner tidak disimpan]';
  }
  if (ancestors.has(value)) return '[Referensi melingkar]';

  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      return value.map((item) => sanitizeAuditMetadata(item, ancestors));
    }

    const result: Record<string, Prisma.InputJsonValue | null> = {};
    for (const [key, child] of Object.entries(value)) {
      result[key] = SENSITIVE_KEY_PATTERN.test(key)
        ? '****'
        : sanitizeAuditMetadata(child, ancestors);
    }
    return result;
  } finally {
    ancestors.delete(value);
  }
}

@Injectable()
export class AuditLogService {
  constructor(private readonly prisma: PrismaService) {}

  async write(
    input: AuditLogInput,
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<void> {
    const metadata = sanitizeAuditMetadata(input.metadata);
    await tx.logs.create({
      data: {
        sekolah_id: input.sekolahId ?? null,
        user_id:
          input.actorType === AuditActorType.PEGAWAI
            ? (input.actorId ?? null)
            : null,
        scope: input.scope,
        actor_type: input.actorType,
        actor_id: input.actorId ?? null,
        actor_name: input.actorName?.trim() || null,
        outcome: input.outcome,
        target_type: input.targetType?.trim() || null,
        target_id: input.targetId?.trim() || null,
        request_id: input.requestId?.trim() || null,
        action: input.action,
        module: input.module,
        description: input.description?.trim() || null,
        ip_address: input.ipAddress?.trim() || null,
        meta: metadata ?? undefined,
      },
    });
  }
}
