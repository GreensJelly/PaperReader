import { useRef, useEffect, useCallback } from 'react';
import { PixelArtRenderer } from '../pet/PixelArtRenderer';
import type { AnimationClip, Palette } from '../pet/types';

export function usePetAnimation(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  frameWidth: number,
  frameHeight: number,
) {
  const rendererRef = useRef<PixelArtRenderer | null>(null);
  const clipRef = useRef<AnimationClip | null>(null);
  const paletteRef = useRef<Palette>([]);
  const frameIdxRef = useRef(0);
  const lastTimeRef = useRef(0);
  const rafRef = useRef(0);
  const visibleRef = useRef(true);

  useEffect(() => {
    if (canvasRef.current && !rendererRef.current) {
      rendererRef.current = new PixelArtRenderer(canvasRef.current, frameWidth, frameHeight);
    }

    const handleVisibility = () => {
      visibleRef.current = !document.hidden;
      if (visibleRef.current) lastTimeRef.current = 0;
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [canvasRef, frameWidth, frameHeight]);

  const playClip = useCallback((clip: AnimationClip, palette: Palette) => {
    clipRef.current = clip;
    paletteRef.current = palette;
    frameIdxRef.current = 0;
    lastTimeRef.current = 0;
  }, []);

  const playOnce = useCallback((clip: AnimationClip, palette: Palette, onDone: () => void) => {
    clipRef.current = { ...clip, loop: false };
    paletteRef.current = palette;
    frameIdxRef.current = 0;
    lastTimeRef.current = 0;
    // store onDone callback
    (clipRef.current as any)._onDone = onDone;
  }, []);

  // Animation loop
  useEffect(() => {
    const loop = (now: number) => {
      rafRef.current = requestAnimationFrame(loop);

      if (!visibleRef.current) return;

      const clip = clipRef.current;
      const renderer = rendererRef.current;
      if (!clip || !renderer || clip.frames.length === 0) return;

      if (lastTimeRef.current === 0) {
        lastTimeRef.current = now;
        renderer.render(clip.frames[0], paletteRef.current);
        return;
      }

      const elapsed = now - lastTimeRef.current;
      if (elapsed >= clip.frameDuration) {
        lastTimeRef.current = now;
        if (frameIdxRef.current >= clip.frames.length - 1) {
          if (clip.loop) {
            frameIdxRef.current = 0;
          } else {
            const onDone = (clip as any)._onDone;
            if (onDone) { (clip as any)._onDone = undefined; onDone(); }
            return;
          }
        } else {
          frameIdxRef.current++;
        }
        const frame = clip.frames[frameIdxRef.current];
        renderer.render(frame, paletteRef.current);
      }
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return { playClip, playOnce };
}
