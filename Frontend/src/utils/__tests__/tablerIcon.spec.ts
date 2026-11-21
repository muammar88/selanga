import { resolveTablerIcon } from '@/utils/tablerIcon';
import { describe, expect, it } from 'vitest';

describe('resolveTablerIcon', () => {
  it('returns the same component reference for repeated tab renders', () => {
    const first = resolveTablerIcon('history');
    const second = resolveTablerIcon('history');

    expect(first).toBe(second);
  });

  it('uses a stable fallback for missing icons', () => {
    const missing = resolveTablerIcon('icon-yang-tidak-ada');

    expect(missing).toBe(resolveTablerIcon('icon-lain-yang-tidak-ada'));
    expect(missing).toBe(resolveTablerIcon(null));
  });
});
