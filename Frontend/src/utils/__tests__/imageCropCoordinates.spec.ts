import { describe, expect, it } from 'vitest';
import { toCanvasPoint } from '../imageCropCoordinates';

describe('toCanvasPoint', () => {
  it('maps client coordinates into the full-size canvas coordinate space', () => {
    expect(
      toCanvasPoint(
        { clientX: 110, clientY: 70 },
        { left: 10, top: 20, width: 600, height: 300 },
        { width: 600, height: 300 },
      ),
    ).toEqual({ x: 100, y: 50 });
  });

  it('accounts for a CSS-scaled canvas on smaller screens', () => {
    expect(
      toCanvasPoint(
        { clientX: 190, clientY: 105 },
        { left: 20, top: 20, width: 340, height: 170 },
        { width: 680, height: 340 },
      ),
    ).toEqual({ x: 340, y: 170 });
  });

  it('clamps touch input to the canvas bounds', () => {
    expect(
      toCanvasPoint(
        { clientX: -20, clientY: 500 },
        { left: 10, top: 10, width: 200, height: 100 },
        { width: 400, height: 200 },
      ),
    ).toEqual({ x: 0, y: 200 });
  });
});
