export function normalizeJenisAbsensiUmumName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

const htmlEscapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => htmlEscapes[character]);
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const response = (error as { response?: { data?: { message?: unknown } } } | undefined)?.response
    ?.data?.message;

  if (typeof response === 'string' && response.trim().length > 0) {
    return response;
  }

  if (Array.isArray(response) && typeof response[0] === 'string' && response[0].trim().length > 0) {
    return response[0];
  }

  return fallback;
}
