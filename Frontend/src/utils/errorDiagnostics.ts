export interface SafeErrorDiagnostics {
  name: string;
  status?: number;
  code?: string;
}

export function getSafeErrorDiagnostics(error: unknown): SafeErrorDiagnostics {
  if (!error || typeof error !== 'object') {
    return { name: 'UnknownError' };
  }

  const candidate = error as {
    name?: unknown;
    code?: unknown;
    response?: { status?: unknown };
  };

  return {
    name: typeof candidate.name === 'string' && candidate.name ? candidate.name : 'Error',
    ...(typeof candidate.response?.status === 'number' && {
      status: candidate.response.status,
    }),
    ...(typeof candidate.code === 'string' && { code: candidate.code }),
  };
}
