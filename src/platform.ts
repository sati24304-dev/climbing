import { BestRecords, CameraMode } from './types';

const STORAGE_KEY = 'summit_star_ascent_records_v1';
const CAMERA_STORAGE_KEY = 'summit_star_ascent_camera_v1';
const memStore = new Map<string, string>();

function safeLocalGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memStore.get(key) ?? null;
  }
}

function safeLocalSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memStore.set(key, value);
  }
}

export async function loadBestRecords(): Promise<BestRecords> {
  const defaults: BestRecords = { easy: null, normal: null, hard: null };
  try {
    if (window.pillowfort?.storage) {
      const saved = await Promise.race([
        window.pillowfort.storage.get<Partial<BestRecords>>(STORAGE_KEY, defaults),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 600)),
      ]);
      if (saved && typeof saved === 'object') {
        return {
          easy: typeof saved.easy === 'number' ? saved.easy : null,
          normal: typeof saved.normal === 'number' ? saved.normal : null,
          hard: typeof saved.hard === 'number' ? saved.hard : null,
        };
      }
      return defaults;
    }
    const raw = safeLocalGet(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<BestRecords>;
    return {
      easy: typeof parsed.easy === 'number' ? parsed.easy : null,
      normal: typeof parsed.normal === 'number' ? parsed.normal : null,
      hard: typeof parsed.hard === 'number' ? parsed.hard : null,
    };
  } catch {
    return defaults;
  }
}

export async function saveBestRecords(records: BestRecords): Promise<void> {
  try {
    if (window.pillowfort?.storage) {
      await window.pillowfort.storage.set(STORAGE_KEY, records);
      return;
    }
    safeLocalSet(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export async function loadCameraMode(): Promise<CameraMode> {
  try {
    if (window.pillowfort?.storage) {
      const saved = await Promise.race([
        window.pillowfort.storage.get<string>(CAMERA_STORAGE_KEY, 'default'),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 600)),
      ]);
      return saved === 'topDown' || saved === 'lowLeft' ? 'topDown' : 'default';
    }
    const raw = safeLocalGet(CAMERA_STORAGE_KEY);
    return raw === 'topDown' || raw === 'lowLeft' ? 'topDown' : 'default';
  } catch {
    return 'default';
  }
}

export async function saveCameraMode(mode: CameraMode): Promise<void> {
  try {
    if (window.pillowfort?.storage) {
      await window.pillowfort.storage.set(CAMERA_STORAGE_KEY, mode);
      return;
    }
    safeLocalSet(CAMERA_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function setTouchGamepadActive(active: boolean): void {
  try {
    if (!window.pillowfort?.gamepad) return;
    if (active) {
      window.pillowfort.gamepad.setControls({
        dpad: 'arrows',
        a: { label: '回避', key: 'Space' },
      });
    } else {
      window.pillowfort.gamepad.setControls(null);
    }
  } catch {
    // Safe fallback if gamepad SDK unavailable
  }
}
