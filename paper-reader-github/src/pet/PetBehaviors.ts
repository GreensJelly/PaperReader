import type { PetState, PetBehaviorEvents } from './types';

export class PetBehaviors {
  private state: PetState = 'idle';
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private wanderTimer: ReturnType<typeof setInterval> | null = null;
  private sleepMs = 120_000;
  private wanderMs = 30_000;

  constructor(private events: PetBehaviorEvents) {}

  get currentState(): PetState {
    return this.state;
  }

  transition(newState: PetState): void {
    if (newState === this.state) return;
    this.clearTimers();
    this.state = newState;
    this.events.onStateChange(newState);

    switch (newState) {
      case 'idle':
        this.startIdleTimers();
        break;
      case 'sleeping':
        break;
      case 'happy':
        setTimeout(() => this.transition('idle'), 2500);
        break;
      case 'surprised':
        setTimeout(() => this.transition('idle'), 1800);
        break;
      case 'walking':
        break;
      case 'dragging':
        break;
    }
  }

  private startIdleTimers(): void {
    this.idleTimer = setTimeout(() => {
      this.transition('sleeping');
    }, this.sleepMs);

    this.wanderTimer = setInterval(() => {
      if (this.state === 'idle') {
        const dx = (Math.random() - 0.5) * 80;
        const dy = (Math.random() - 0.5) * 40;
        this.events.onAutoWander(dx, dy);
      }
    }, this.wanderMs);
  }

  private clearTimers(): void {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    if (this.wanderTimer) {
      clearInterval(this.wanderTimer);
      this.wanderTimer = null;
    }
  }

  onInteraction(): void {
    if (this.state === 'sleeping') {
      this.transition('idle');
    } else if (this.state === 'idle') {
      if (this.idleTimer) clearTimeout(this.idleTimer);
      this.idleTimer = setTimeout(() => this.transition('sleeping'), this.sleepMs);
    }
  }

  onClipboardCapture(): void {
    if (this.state === 'idle' || this.state === 'sleeping') {
      this.transition('surprised');
    }
  }

  onWanderComplete(): void {
    if (this.state === 'walking') {
      this.transition('idle');
    }
  }

  dispose(): void {
    this.clearTimers();
  }
}
