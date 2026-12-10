export type DifficultyId = 'easy' | 'normal' | 'hard';

export type CameraMode = 'default' | 'topDown';

export type GameScreen = 'title' | 'playing' | 'paused' | 'falling' | 'clear' | 'gameover';

export interface DifficultyConfig {
  id: DifficultyId;
  labelJp: string;
  warningTime: number;      // seconds of red line warning before rock drops
  rockSpeed: number;        // m/s downward speed
  spawnInterval: number;    // base seconds between rock spawns
  minSpawnInterval: number; // fastest spawn interval near summit
  maxActiveRocks: number;
  aimedBias: number;        // probability rock targets near player X
  rockRadius: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    labelJp: 'かんたん',
    warningTime: 1.55,
    rockSpeed: 11.5,
    spawnInterval: 1.35,
    minSpawnInterval: 0.95,
    maxActiveRocks: 4,
    aimedBias: 0.35,
    rockRadius: 0.72,
  },
  normal: {
    id: 'normal',
    labelJp: 'ふつう',
    warningTime: 1.15,
    rockSpeed: 16.0,
    spawnInterval: 0.95,
    minSpawnInterval: 0.62,
    maxActiveRocks: 6,
    aimedBias: 0.55,
    rockRadius: 0.76,
  },
  hard: {
    id: 'hard',
    labelJp: 'むずかしい',
    warningTime: 0.80,
    rockSpeed: 21.5,
    spawnInterval: 0.62,
    minSpawnInterval: 0.38,
    maxActiveRocks: 9,
    aimedBias: 0.72,
    rockRadius: 0.80,
  },
};

export const CLIFF_CONSTANTS = {
  SUMMIT_HEIGHT: 90.0,
  HALF_PLAY_WIDTH: 4.3,
  WALL_WIDTH: 11.6,
  CLIFF_Z: 0.0,
  PLAYER_Z: 0.42,
  MAX_LIVES: 3,
} as const;

export interface BestRecords {
  easy: number | null;
  normal: number | null;
  hard: number | null;
}

export interface GameHandle {
  state: {
    screen: string;
    internalScreen: GameScreen;
    difficulty: DifficultyId;
    cameraMode: CameraMode;
    score: number;
    lives: number;
    time: number;
    altitude: number;
    summitHeight: number;
    activeRocks: number;
    gemsCollected: number;
    totalGems: number;
    activeMoles: number;
    avatarName: string;
    isCustomAvatar: boolean;
    player: { x: number; y: number; z: number; dodging: boolean; invulnerable: boolean };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(difficulty?: DifficultyId): void;
  returnToTitle(): void;
  setDifficulty(difficulty: DifficultyId): void;
  setCameraMode(mode: CameraMode): void;
  toggleCameraMode(): CameraMode;
  reachSummit(): void;
  triggerHit(): void;
  resetAvatar(): void;
  loadAvatarFromBuffer(buffer: ArrayBuffer, fileName: string): Promise<string>;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
      };
      gamepad?: {
        setControls(controls: {
          dpad?: true | 'arrows' | 'wasd';
          a?: true | string | { label: string; key: string };
          b?: true | string | { label: string; key: string };
        } | null): void;
      };
    };
  }
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const centis = Math.floor((clamped - Math.floor(clamped)) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}
