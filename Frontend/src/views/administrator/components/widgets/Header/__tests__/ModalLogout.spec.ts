import api from '@/service/api_administrator';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import ModalLogout from '../ModalLogout.vue';

vi.mock('@/service/api_administrator', () => ({
  default: {
    post: vi.fn(),
  },
}));

const IconStub = {
  name: 'FontAwesomeIcon',
  render: () => h('span', { 'aria-hidden': 'true' }),
};

describe('Administrator ModalLogout', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  let onClose: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onClose = vi.fn();
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
    vi.clearAllMocks();
  });

  it('keeps the session when logout confirmation is cancelled', async () => {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(ModalLogout, {
          isOpen: true,
          onClose,
        }),
    });
    app.component('font-awesome-icon', IconStub);
    app.use(createPinia());
    app.mount(host);
    await nextTick();

    const cancel = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.trim() === 'BATAL',
    );
    cancel?.click();
    await nextTick();

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(api.post).not.toHaveBeenCalled();
  });
});
