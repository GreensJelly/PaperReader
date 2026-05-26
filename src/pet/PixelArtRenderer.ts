import type { PixelFrame, Palette } from './types';

function parseHex(hex: string): { r: number; g: number; b: number; a: number } {
  if (hex === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const m = hex.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (m) {
    return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16), a: 255 };
  }
  return { r: 0, g: 0, b: 0, a: 0 };
}

export class PixelArtRenderer {
  private ctx: CanvasRenderingContext2D;
  private imageData: ImageData;

  constructor(canvas: HTMLCanvasElement, frameWidth: number, frameHeight: number) {
    this.ctx = canvas.getContext('2d', { alpha: true })!;
    this.ctx.imageSmoothingEnabled = false;
    this.imageData = this.ctx.createImageData(frameWidth, frameHeight);
  }

  render(frame: PixelFrame, palette: Palette): void {
    const { width, height, data } = frame;
    const canvas = this.ctx.canvas;
    canvas.width = width;
    canvas.height = height;

    const img = this.imageData;
    for (let i = 0; i < data.length; i++) {
      const idx = data[i];
      const color = palette[idx] ?? 'transparent';
      const { r, g, b, a } = parseHex(color);
      const px = i * 4;
      img.data[px] = r;
      img.data[px + 1] = g;
      img.data[px + 2] = b;
      img.data[px + 3] = a;
    }
    this.ctx.putImageData(img, 0, 0);
  }

  clear(): void {
    const canvas = this.ctx.canvas;
    this.ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}
