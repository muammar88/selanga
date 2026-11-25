import { createApp, h, nextTick, type App } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import BaseButton from '../BaseButton.vue';

describe('BaseButton school theme', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
  });

  it('uses the inherited school palette for the primary variant', async () => {
    host = document.createElement('div');
    host.style.setProperty('--school-secondary', '#7C3AED');
    host.style.setProperty('--school-on-secondary', '#FFFFFF');
    document.body.append(host);

    app = createApp({
      render: () => h(BaseButton, { variant: 'primary' }, () => 'Simpan'),
    });
    app.mount(host);
    await nextTick();

    const button = host.querySelector<HTMLButtonElement>('button');
    expect(button?.classList.contains('school-base-button-primary')).toBe(true);
    expect(button?.textContent).toContain('Simpan');
    expect(host.style.getPropertyValue('--school-secondary')).toBe('#7C3AED');
  });
});
