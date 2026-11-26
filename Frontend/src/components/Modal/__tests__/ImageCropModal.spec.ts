import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive, type App } from 'vue';
import ImageCropModal from '../ImageCropModal.vue';

describe('ImageCropModal canvas lifecycle', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  const originalFileReader = window.FileReader;
  const originalImage = window.Image;

  beforeEach(() => {
    const context = {
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () => context as unknown as CanvasRenderingContext2D,
    );

    class MockFileReader {
      result: string | ArrayBuffer | null = null;
      onload: ((event: { target: { result: string | ArrayBuffer | null } }) => void) | null = null;

      readAsDataURL() {
        this.result = 'data:image/png;base64,Y3JvcA==';
        setTimeout(() => {
          this.onload?.({ target: { result: this.result } });
        }, 0);
      }
    }

    class MockImage {
      naturalWidth = 800;
      naturalHeight = 400;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;

      set src(_value: string) {
        setTimeout(() => this.onload?.(), 0);
      }
    }

    Object.defineProperty(window, 'FileReader', {
      configurable: true,
      value: MockFileReader,
    });
    Object.defineProperty(window, 'Image', {
      configurable: true,
      value: MockImage,
    });
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
    Object.defineProperty(window, 'FileReader', {
      configurable: true,
      value: originalFileReader,
    });
    Object.defineProperty(window, 'Image', {
      configurable: true,
      value: originalImage,
    });
    vi.restoreAllMocks();
  });

  async function waitFor(condition: () => boolean) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (condition()) return;
    }
  }

  it('waits for the canvas to render before assigning its dimensions', async () => {
    const state = reactive<{ show: boolean; imageFile: File | null }>({
      show: false,
      imageFile: null,
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(ImageCropModal, {
          show: state.show,
          imageFile: state.imageFile,
          label: 'sidebar_building_image',
          accept: ['image/png'],
          maxSize: 2 * 1024 * 1024,
        }),
    });
    app.mount(host);

    state.imageFile = new File(['image'], 'building.png', { type: 'image/png' });
    state.show = true;

    await waitFor(() => document.querySelector<HTMLCanvasElement>('canvas[aria-label]') !== null);
    const canvas = document.querySelector<HTMLCanvasElement>('canvas[aria-label]');

    expect(canvas).not.toBeNull();
    expect(canvas?.width).toBe(680);
    expect(canvas?.height).toBe(340);
    expect(document.body.textContent).not.toContain('Gambar tidak dapat dibaca');
  });
});
