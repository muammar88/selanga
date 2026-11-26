export interface CropClientPoint {
  clientX: number;
  clientY: number;
}

export interface CropCanvasRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CropCanvasSize {
  width: number;
  height: number;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

export function toCanvasPoint(
  point: CropClientPoint,
  rect: CropCanvasRect,
  canvas: CropCanvasSize,
): { x: number; y: number } {
  const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
  const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;

  return {
    x: clamp((point.clientX - rect.left) * scaleX, 0, canvas.width),
    y: clamp((point.clientY - rect.top) * scaleY, 0, canvas.height),
  };
}
