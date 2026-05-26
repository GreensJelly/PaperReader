import { useRef, useState, useEffect, useCallback, memo } from 'react';
import { motion } from 'framer-motion';
import { usePetAnimation } from '../hooks/usePetAnimation';
import { PetBehaviors } from '../pet/PetBehaviors';
import { createAnimations, PALETTE } from '../pet/sprites/character';
import type { PetState } from '../pet/types';

const CANVAS_SIZE = 72;
const DRAG_THRESHOLD = 4;

interface PetCharacterProps {
  capturedContent: string | null;
}

export default memo(function PetCharacter({ capturedContent }: PetCharacterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [petState, setPetState] = useState<PetState>('idle');
  const [showBubble, setShowBubble] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const behaviorsRef = useRef<PetBehaviors | null>(null);
  const animations = useRef(createAnimations());
  const { playClip, playOnce } = usePetAnimation(canvasRef, 32, 32);
  const stateRef = useRef<PetState>('idle');
  const dragStartRef = useRef({ x: 0, y: 0 });
  const lastPosRef = useRef({ x: 0, y: 0 });
  const movedRef = useRef(false);
  const captureSeenRef = useRef(false);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync state ref
  useEffect(() => { stateRef.current = petState; }, [petState]);

  // Initialize behaviors & animation
  useEffect(() => {
    const behaviors = new PetBehaviors({
      onStateChange: (state: PetState) => {
        setPetState(state);
        const clip = animations.current[state];
        if (clip) playClip(clip, PALETTE);
      },
      onAutoWander: (dx, dy) => {
        if (stateRef.current === 'idle') {
          behaviorsRef.current?.transition('walking');
          window.electronAPI?.move(dx, dy);
          setTimeout(() => behaviorsRef.current?.onWanderComplete(), 600);
        }
      },
    });
    behaviorsRef.current = behaviors;
    behaviors.transition('idle');

    return () => behaviors.dispose();
  }, [playClip]);

  // Handle clipboard capture -> surprised
  useEffect(() => {
    if (capturedContent && !captureSeenRef.current) {
      captureSeenRef.current = true;
      behaviorsRef.current?.onClipboardCapture();
      // Show bubble briefly
      setShowBubble(true);
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = setTimeout(() => setShowBubble(false), 2500);
    }
    if (!capturedContent) {
      captureSeenRef.current = false;
    }
  }, [capturedContent]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    movedRef.current = false;
    dragStartRef.current = { x: e.screenX, y: e.screenY };
    lastPosRef.current = { x: e.screenX, y: e.screenY };
    behaviorsRef.current?.onInteraction();

    const handleMouseMove = (ev: MouseEvent) => {
      const dx = ev.screenX - lastPosRef.current.x;
      const dy = ev.screenY - lastPosRef.current.y;
      const totalDx = ev.screenX - dragStartRef.current.x;
      const totalDy = ev.screenY - dragStartRef.current.y;

      if (Math.abs(totalDx) > DRAG_THRESHOLD || Math.abs(totalDy) > DRAG_THRESHOLD) {
        if (!movedRef.current) {
          movedRef.current = true;
          setIsDragging(true);
          behaviorsRef.current?.transition('dragging');
        }
      }

      if (movedRef.current) {
        lastPosRef.current = { x: ev.screenX, y: ev.screenY };
        window.electronAPI?.move(dx, dy);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);

      if (!movedRef.current) {
        behaviorsRef.current?.transition('happy');
        window.electronAPI?.expand();
      } else {
        behaviorsRef.current?.transition('idle');
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, []);

  const handleMouseEnter = useCallback(() => {
    setShowBubble(true);
    behaviorsRef.current?.onInteraction();
  }, []);

  const handleMouseLeave = useCallback(() => {
    setShowBubble(false);
  }, []);

  const bubbleText =
    petState === 'sleeping' ? 'zzz...' :
    petState === 'surprised' ? '!' :
    petState === 'happy' ? '(*^▽^*)' :
    capturedContent ? '发现内容!' :
    isDragging ? '放我下来~' :
    '戳我试试~';

  return (
    <div
      onMouseDown={handleMouseDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        width: CANVAS_SIZE + 8,
        height: CANVAS_SIZE + 8,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none',
        position: 'relative',
        margin: 5,
      }}
    >
      {/* Speech bubble */}
      {showBubble && (
        <motion.div
          initial={{ opacity: 0, y: 4, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4 }}
          style={{
            position: 'absolute',
            bottom: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(15,23,42,0.95)',
            color: 'rgba(255,255,255,0.9)',
            padding: '4px 10px',
            borderRadius: 10,
            fontSize: 10,
            whiteSpace: 'nowrap',
            marginBottom: 10,
            border: '1px solid rgba(255,255,255,0.1)',
            pointerEvents: 'none',
          }}
        >
          {bubbleText}
          <div style={{
            position: 'absolute',
            top: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            border: '5px solid transparent',
            borderTopColor: 'rgba(15,23,42,0.95)',
          }} />
        </motion.div>
      )}

      {/* Sleeping Z particles */}
      {petState === 'sleeping' && (
        <>
          <span className="pet-z-1" style={{
            position: 'absolute', top: 12, right: 6,
            fontSize: 12, color: 'rgba(255,255,255,0.5)',
            pointerEvents: 'none', fontFamily: 'monospace',
          }}>z</span>
          <span className="pet-z-2" style={{
            position: 'absolute', top: 0, right: 2,
            fontSize: 15, color: 'rgba(255,255,255,0.35)',
            pointerEvents: 'none', fontFamily: 'monospace',
          }}>Z</span>
        </>
      )}

      {/* Clipboard indicator */}
      {capturedContent && petState !== 'dragging' && (
        <div style={{
          position: 'absolute',
          top: 2,
          right: 2,
          width: 12,
          height: 12,
          borderRadius: '50%',
          background: '#4ade80',
          border: '2px solid rgba(15,23,42,0.9)',
          pointerEvents: 'none',
        }} />
      )}

      {/* Pet canvas */}
      <canvas
        ref={canvasRef}
        className="pixel-canvas"
        style={{
          width: CANVAS_SIZE,
          height: CANVAS_SIZE,
          imageRendering: 'pixelated' as const,
          display: 'block',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
});
