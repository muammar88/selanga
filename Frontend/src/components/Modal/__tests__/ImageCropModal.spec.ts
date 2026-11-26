import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive, type App } from 'vue';
import ImageCropModal from '../ImageCropModal.vue';

describe('ImageCropModal canvas lifecycle', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  const originalFileReader = window.FileReader;
  const originalImage = window.Image;
  let canvasContexts: WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>;

  beforeEach(() => {
    canvasContexts = new WeakMap();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
      this: HTMLCanvasElement,
    ) {
      const existing = canvasContexts.get(this);
      if (existing) return existing;

      const context = {
        clearRect: vi.fn(),
        drawImage: vi.fn(),
        fillRect: vi.fn(),
        strokeRect: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
      } as unknown as CanvasRenderingContext2D;
      canvasContexts.set(this, context);
      return context;
    });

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

  it('keeps a locked 4:5 crop through reset, drag, and resize', async () => {
    const lockedRatio = 4 / 5;
    const state = reactive<{ show: boolean; imageFile: File | null; aspectRatio: number }>({
      show: false,
      imageFile: null,
      aspectRatio: lockedRatio,
    });
    let emittedCrop = false;
    let exportedSize = { width: 0, height: 0 };
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(ImageCropModal, {
          show: state.show,
          imageFile: state.imageFile,
          aspectRatio: state.aspectRatio,
          label: 'sidebar_building_image',
          accept: ['image/png'],
          maxSize: 2 * 1024 * 1024,
          onCrop: () => {
            emittedCrop = true;
          },
        }),
    });
    app.mount(host);

    state.imageFile = new File(['image'], 'building.png', { type: 'image/png' });
    state.show = true;

    await waitFor(() => document.querySelector<HTMLCanvasElement>('canvas[aria-label]') !== null);
    const canvas = document.querySelector<HTMLCanvasElement>('canvas[aria-label]');
    const previewCanvas = document.querySelector<HTMLCanvasElement>('canvas:not([aria-label])');
    const context = canvas?.getContext('2d');

    expect(document.body.textContent).not.toContain('Rasio Crop');
    expect(document.body.textContent).toContain('Rasio terkunci 4:5');
    expect(canvas).not.toBeNull();
    expect(previewCanvas?.width).toBeCloseTo((previewCanvas?.height ?? 0) * lockedRatio, 0);

    const getLatestCrop = () => {
      const calls = vi.mocked(context!.drawImage).mock.calls;
      return calls.filter((call) => call.length === 9).at(-1);
    };

    const initialCrop = getLatestCrop();
    expect(initialCrop).toBeDefined();
    expect(initialCrop![7] / initialCrop![8]).toBeCloseTo(lockedRatio);

    canvas!.dispatchEvent(new MouseEvent('mousedown', { clientX: 10, clientY: 10, bubbles: true }));
    canvas!.dispatchEvent(
      new MouseEvent('mousemove', { clientX: 310, clientY: 210, bubbles: true }),
    );
    const draggedCrop = getLatestCrop();
    expect(draggedCrop).toBeDefined();
    expect(draggedCrop![7] / draggedCrop![8]).toBeCloseTo(lockedRatio);

    const resetButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('Reset Crop'),
    );
    resetButton?.click();
    await nextTick();
    const resetCrop = getLatestCrop();
    expect(resetCrop).toBeDefined();
    expect(resetCrop![7] / resetCrop![8]).toBeCloseTo(lockedRatio);

    canvas!.dispatchEvent(
      new MouseEvent('mousedown', {
        clientX: resetCrop![5] + resetCrop![7],
        clientY: resetCrop![6] + resetCrop![8] / 2,
        bubbles: true,
      }),
    );
    canvas!.dispatchEvent(
      new MouseEvent('mousemove', {
        clientX: resetCrop![5] + resetCrop![7] + 56,
        clientY: resetCrop![6] + resetCrop![8] / 2 + 30,
        bubbles: true,
      }),
    );
    const resizedCrop = getLatestCrop();
    expect(resizedCrop).toBeDefined();
    expect(resizedCrop![7] / resizedCrop![8]).toBeCloseTo(lockedRatio);

    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
      this: HTMLCanvasElement,
      callback,
    ) {
      exportedSize = { width: this.width, height: this.height };
      callback(new Blob(['cropped'], { type: 'image/jpeg' }));
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      'data:image/jpeg;base64,Y3JvcHBlZA==',
    );
    const applyButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('CROP & GUNAKAN'),
    );
    applyButton?.click();
    await nextTick();

    expect(emittedCrop).toBe(true);
    expect(exportedSize.width / exportedSize.height).toBeCloseTo(lockedRatio, 2);
  });
});
