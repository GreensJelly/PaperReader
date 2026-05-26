export type Palette = string[];

export interface PixelFrame {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface AnimationClip {
  name: string;
  frames: PixelFrame[];
  frameDuration: number;
  loop: boolean;
}

export type PetState = 'idle' | 'walking' | 'sleeping' | 'happy' | 'dragging' | 'surprised';

export interface PetBehaviorEvents {
  onStateChange: (state: PetState) => void;
  onAutoWander: (dx: number, dy: number) => void;
}
