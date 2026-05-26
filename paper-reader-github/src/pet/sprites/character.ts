import type { Palette, PixelFrame, AnimationClip } from '../types';

// ── Palette ──────────────────────────────────────────────
// 0=transparent 1=outline 2=bodyDark 3=bodyMid 4=bodyLight
// 5=highlight 6=eyeWhite 7=pupil 8=cheek 9=mouth 10=feet
// 11=accent
export const PALETTE: Palette = [
  'transparent',  // 0
  '#1a1a2e',      // 1 - outline
  '#3d2b56',      // 2 - body dark
  '#6b3fa0',      // 3 - body mid
  '#9b6ec7',      // 4 - body light
  '#c4a6e8',      // 5 - highlight
  '#ffffff',      // 6 - eye white
  '#1a1a2e',      // 7 - pupil
  '#ff6b8a',      // 8 - cheek
  '#4a1a2e',      // 9 - mouth
  '#2d1b3d',      // 10 - feet
  '#ffd700',      // 11 - accent
];

const W = 32;
const H = 32;

// ── Pixel drawing utilities ──────────────────────────────
function empty(): Uint8Array {
  return new Uint8Array(W * H);
}

function setPixel(d: Uint8Array, x: number, y: number, c: number) {
  if (x >= 0 && x < W && y >= 0 && y < H) d[y * W + x] = c;
}

function fillCircle(d: Uint8Array, cx: number, cy: number, r: number, c: number) {
  for (let y = Math.max(0, cy - r); y <= Math.min(H - 1, cy + r); y++) {
    for (let x = Math.max(0, cx - r); x <= Math.min(W - 1, cx + r); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r ** 2) {
        setPixel(d, x, y, c);
      }
    }
  }
}

function fillRect(d: Uint8Array, rx: number, ry: number, rw: number, rh: number, c: number) {
  for (let y = Math.max(0, ry); y <= Math.min(H - 1, ry + rh - 1); y++) {
    for (let x = Math.max(0, rx); x <= Math.min(W - 1, rx + rw - 1); x++) {
      setPixel(d, x, y, c);
    }
  }
}

function makeFrame(fill: (d: Uint8Array) => void): PixelFrame {
  const d = empty();
  fill(d);
  return { width: W, height: H, data: d };
}

// ── Character drawing ────────────────────────────────────
// Blob body: large ellipse, two dot eyes, small mouth, two feet, cheeks

function drawBody(d: Uint8Array, squash: number, stretch: number, eyeClose: number) {
  // body outline
  fillCircle(d, 16, 17, 13 + stretch, 1);
  // body fill
  fillCircle(d, 16, 17, 12 + stretch, 3);
  // body light (upper half)
  for (let y = 4 - stretch; y <= 16; y++) {
    for (let x = 6; x <= 25; x++) {
      if (d[y * W + x] === 3) {
        if ((x - 16) ** 2 + (y - 14) ** 2 < 70) setPixel(d, x, y, 4);
      }
    }
  }
  // highlight on top
  fillCircle(d, 14, 8 + stretch, 4, 5);

  // eyes
  const eyeY = 14;
  if (eyeClose === 0) {
    // open eyes
    fillCircle(d, 11, eyeY, 4, 6);   // left white
    fillCircle(d, 21, eyeY, 4, 6);   // right white
    fillCircle(d, 12, eyeY, 2, 7);   // left pupil
    fillCircle(d, 22, eyeY, 2, 7);   // right pupil
  } else if (eyeClose === 1) {
    // half-closed (blink)
    fillCircle(d, 11, eyeY, 4, 6);
    fillCircle(d, 21, eyeY, 4, 6);
    fillRect(d, 8, eyeY + 1, 8, 2, 1);
    fillRect(d, 18, eyeY + 1, 8, 2, 1);
    fillCircle(d, 12, eyeY, 2, 7);
    fillCircle(d, 22, eyeY, 2, 7);
  } else {
    // closed (sleep)
    fillRect(d, 8, eyeY, 7, 2, 7);
    fillRect(d, 18, eyeY, 7, 2, 7);
  }

  // cheeks
  fillCircle(d, 7, 18, 2, 8);
  fillCircle(d, 25, 18, 2, 8);

  // mouth
  if (eyeClose < 2) {
    fillRect(d, 14, 20, 4, 2, 9);
    setPixel(d, 13, 20, 9);
    setPixel(d, 19, 20, 9);
  }

  // feet
  fillCircle(d, 10, 28 + stretch, 4, 10);
  fillCircle(d, 22, 28 + stretch, 4, 10);
  fillCircle(d, 10, 28 + stretch, 3, 4);
  fillCircle(d, 22, 28 + stretch, 3, 4);
}

function drawSurprisedEyes(d: Uint8Array) {
  fillCircle(d, 11, 14, 5, 6);
  fillCircle(d, 21, 14, 5, 6);
  fillCircle(d, 11, 14, 2, 7);
  fillCircle(d, 21, 14, 2, 7);
  // small open mouth
  fillCircle(d, 16, 21, 3, 9);
  fillCircle(d, 16, 20, 2, 0);
}

function drawHappyEyes(d: Uint8Array) {
  // ^ shaped eyes (arc)
  for (let i = 0; i < 3; i++) {
    setPixel(d, 9 + i, 14 - i, 7);
    setPixel(d, 12 - i, 14 - i, 7);
  }
  for (let i = 0; i < 3; i++) {
    setPixel(d, 19 + i, 14 - i, 7);
    setPixel(d, 22 - i, 14 - i, 7);
  }
  // big smile
  fillRect(d, 13, 19, 7, 3, 9);
  setPixel(d, 12, 20, 9);
  setPixel(d, 21, 20, 9);
  setPixel(d, 11, 19, 9);
  setPixel(d, 22, 19, 9);
}

function drawDragArms(d: Uint8Array) {
  // arms up
  fillRect(d, 3, 10, 4, 2, 4);
  fillRect(d, 25, 10, 4, 2, 4);
  fillRect(d, 4, 8, 2, 4, 4);
  fillRect(d, 26, 8, 2, 4, 4);
}

function drawWalkLegs(d: Uint8Array, offset: number) {
  // alternating leg positions
  fillCircle(d, 8 + offset, 27, 4, 10);
  fillCircle(d, 24 - offset, 27, 4, 10);
  fillCircle(d, 8 + offset, 27, 3, 4);
  fillCircle(d, 24 - offset, 27, 3, 4);
}

// ── Animation frames ─────────────────────────────────────

// Idle: 4 frames — subtle breathing, blink only on last frame
function idleFrame(variant: number): PixelFrame {
  const squash = [0, 1, 0, -1][variant];
  const blinkVariant = variant === 2 ? 1 : 0; // blink on frame 2 (less frequent)
  return makeFrame((d) => {
    drawBody(d, 0, squash, blinkVariant);
  });
}

// Walk: 4 frames
function walkFrame(variant: number): PixelFrame {
  const offsets = [-2, 0, 2, 0];
  return makeFrame((d) => {
    drawBody(d, 0, 0, 0);
    drawWalkLegs(d, offsets[variant]);
  });
}

// Happy: 3 frames — bounce
function happyFrame(variant: number): PixelFrame {
  const jumps = [0, -3, 0];
  return makeFrame((d) => {
    // shift body up for jump
    const data = empty();
    const src = empty();
    drawBody(src, 0, 0, 0);
    drawHappyEyes(src);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const sy = y - jumps[variant];
        if (sy >= 0 && sy < H) {
          const v = src[sy * W + x];
          if (v) setPixel(data, x, y, v);
        }
      }
    }
    d.set(data);
  });
}

// Sleep: 1 frame
function sleepFrame(): PixelFrame {
  return makeFrame((d) => {
    drawBody(d, 0, 0, 2); // closed eyes
  });
}

// Surprised: 1 frame
function surprisedFrame(): PixelFrame {
  return makeFrame((d) => {
    drawBody(d, 0, 0, 0);
    drawSurprisedEyes(d);
  });
}

// Drag: 1 frame
function dragFrame(): PixelFrame {
  return makeFrame((d) => {
    drawBody(d, 0, 0, 0);
    drawDragArms(d);
  });
}

// ── Export animation clips ────────────────────────────────

export function createAnimations(): Record<string, AnimationClip> {
  return {
    idle: {
      name: 'idle',
      frames: [idleFrame(0), idleFrame(1), idleFrame(2), idleFrame(3)],
      frameDuration: 220,
      loop: true,
    },
    walk: {
      name: 'walk',
      frames: [walkFrame(0), walkFrame(1), walkFrame(2), walkFrame(3)],
      frameDuration: 140,
      loop: true,
    },
    happy: {
      name: 'happy',
      frames: [happyFrame(0), happyFrame(1), happyFrame(2)],
      frameDuration: 160,
      loop: false,
    },
    sleep: {
      name: 'sleep',
      frames: [sleepFrame()],
      frameDuration: 1000,
      loop: true,
    },
    surprised: {
      name: 'surprised',
      frames: [surprisedFrame()],
      frameDuration: 500,
      loop: true,
    },
    drag: {
      name: 'drag',
      frames: [dragFrame()],
      frameDuration: 200,
      loop: true,
    },
  };
}
