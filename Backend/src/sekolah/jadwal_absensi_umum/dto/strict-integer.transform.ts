export function transformStrictIntegerInput(value: unknown): unknown {
  if (typeof value === 'number') {
    return value;
  }

  if (typeof value !== 'string') {
    return value;
  }

  const normalized = value.trim();
  if (!/^[+-]?\d+$/.test(normalized)) {
    return value;
  }

  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) ? parsed : value;
}
