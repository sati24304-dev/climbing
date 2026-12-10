import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AudioManager } from './audio';
import { ClimberAnimMode, ClimberRig } from './climber';
import { SummitFinaleEffects } from './finale';
import { GemMoleManager } from './gems';
import { HazardManager } from './hazards';
import { loadBestRecords, loadCameraMode, saveBestRecords, saveCameraMode, setTouchGamepadActive } from './platform';
import {
  BestRecords,
  CameraMode,
  CLIFF_CONSTANTS,
  DIFFICULTIES,
  DifficultyId,
  formatTime,
  GameScreen,
} from './types';
import { buildWorld, WorldHandles } from './world';

const FIXED_DT = 1 / 60;
const MAX_SUBSTEPS = 4;

class SummitStarGame {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private timer = new THREE.Timer();
  private audio = new AudioManager();

  private world!: WorldHandles;
  private climber = new ClimberRig();
  private hazards!: HazardManager;
  private gems!: GemMoleManager;
  private finale!: SummitFinaleEffects;

  // Game state
  private screen: GameScreen = 'title';
  private difficulty: DifficultyId = 'normal';
  private cameraMode: CameraMode = 'default';
  private cameraSnapNeeded = true;
  private cameraRoll = 0;
  private bestRecords: BestRecords = { easy: null, normal: null, hard: null };

  private playerX = 0;
  private playerY = 0;
  private playerZ: number = CLIFF_CONSTANTS.PLAYER_Z;
  private vx = 0;
  private vy = 0;
  private lives: number = CLIFF_CONSTANTS.MAX_LIVES;
  private score = 0;
  private runTime = 0;
  private elapsed = 0;
  private accumulator = 0;

  // Dodge & hit feedback
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private dodgeDir = 0;
  private invulnTimer = 0;
  private hitStaggerTimer = 0;
  private shakeTimer = 0;
  private fallVelY = 0;
  private fallVelZ = 0;
  private fallTimer = 0;
  private peakAltitude = 0;
  private summitElapsed = 0;

  // Input state
  private keys = new Set<string>();
  private prevGamepadDodge = false;
  private hasGamepad = false;
  private needsPauseRender = false;

  // Pre-allocated temporaries & bound callbacks (zero per-frame allocations)
  private readonly _tmpCamTarget = new THREE.Vector3();
  private readonly _camLookCurrent = new THREE.Vector3(0, 0.72, 1.25);
  private readonly _camLookTarget = new THREE.Vector3(0, 0.72, 1.25);
  private readonly _tmpProj = new THREE.Vector3();
  private readonly _inputState = { ix: 0, iy: 0, dodgePressed: false };
  private readonly _noop = () => {};
  private readonly _onWarn = () => this.audio.play('warning');
  private readonly _onHit = () => this.applyRockHit();
  private readonly _onMolePop = () => this.audio.play('mole_pop');
  private readonly _onGemCollected = (gx: number, gy: number, pts: number, colHex: number) =>
    this.handleGemCollected(gx, gy, pts, colHex);

  // Cached HUD state to avoid unnecessary DOM mutations
  private lastHudTimer = '';
  private lastHudAlt = '';
  private lastHudPct = -1;
  private lastHudLives = -1;
  private lastHudScore = -1;
  private lastHudDodgeReady: boolean | null = null;
  private scoreBumpTimer: number | null = null;
  private damageFlashTimer: number | null = null;
  private summitFlashTimer: number | null = null;

  // DOM elements
  private elScreens: Record<string, HTMLElement>;
  private elHearts: HTMLElement[];
  private elTimer: HTMLElement;
  private elAltitude: HTMLElement;
  private elScore: HTMLElement;
  private elScorePill: HTMLElement;
  private elScorePopups: HTMLElement;
  private elDiffLabel: HTMLElement;
  private elDodgePill: HTMLElement;
  private elAltFill: HTMLElement;
  private elAltMarker: HTMLElement;
  private elDamageFlash: HTMLElement;
  private elSummitFlash: HTMLElement;
  private elBtnMute: HTMLButtonElement;
  private elBtnCamTitle: HTMLButtonElement;
  private elBtnCamHud: HTMLButtonElement;
  private elDropOverlay: HTMLElement;
  private elLoadingOverlay: HTMLElement;
  private elLoadingText: HTMLElement;
  private elAvatarInput: HTMLInputElement;
  private elAvatarStatus: HTMLElement;
  private elBtnAvatarReset: HTMLButtonElement;
  private elAvatarToast: HTMLElement;
  private toastTimer: number | null = null;
  private dragDepth = 0;
  private isLoadingAvatar = false;

  private ready = false;
  private rafId = 0;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    // Cap pixel ratio to 1.0 to minimize GPU fill-rate & framebuffer VRAM
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 420);

    // Cache DOM elements
    this.elScreens = {
      title: document.getElementById('screen-title')!,
      hud: document.getElementById('screen-hud')!,
      pause: document.getElementById('screen-pause')!,
      clear: document.getElementById('screen-clear')!,
      gameover: document.getElementById('screen-gameover')!,
    };
    this.elHearts = Array.from(document.querySelectorAll('#hearts-bar .heart'));
    this.elTimer = document.getElementById('hud-timer')!;
    this.elAltitude = document.getElementById('hud-altitude')!;
    this.elScore = document.getElementById('hud-score')!;
    this.elScorePill = document.getElementById('hud-score-pill')!;
    this.elScorePopups = document.getElementById('score-popups')!;
    this.elDiffLabel = document.getElementById('hud-diff-label')!;
    this.elDodgePill = document.getElementById('hud-dodge-pill')!;
    this.elAltFill = document.getElementById('alt-gauge-fill')!;
    this.elAltMarker = document.getElementById('alt-gauge-marker')!;
    this.elDamageFlash = document.getElementById('damage-flash')!;
    this.elSummitFlash = document.getElementById('summit-flash')!;
    this.elBtnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.elBtnCamTitle = document.getElementById('btn-cam-title') as HTMLButtonElement;
    this.elBtnCamHud = document.getElementById('btn-cam-hud') as HTMLButtonElement;
    this.elDropOverlay = document.getElementById('drop-overlay')!;
    this.elLoadingOverlay = document.getElementById('avatar-loading-overlay')!;
    this.elLoadingText = document.getElementById('avatar-loading-text')!;
    this.elAvatarInput = document.getElementById('avatar-file-input') as HTMLInputElement;
    this.elAvatarStatus = document.getElementById('avatar-status-label')!;
    this.elBtnAvatarReset = document.getElementById('btn-avatar-reset') as HTMLButtonElement;
    this.elAvatarToast = document.getElementById('avatar-toast')!;

    this.bindEvents();
    this.updateCameraUi();
    this.handleResize();
    this.registerDebugHandle();
    void this.initAsync();
  }

  private async initAsync(): Promise<void> {
    const loader = new GLTFLoader();
    const texLoader = new THREE.TextureLoader();

    this.world = await buildWorld(this.scene, loader, texLoader);
    this.hazards = new HazardManager(this.scene, this.world.gradientMap);
    this.gems = new GemMoleManager(this.scene);
    this.finale = new SummitFinaleEffects(this.scene);

    await Promise.all([
      this.climber.load(loader, this.world.gradientMap),
      this.hazards.load(loader, texLoader, this.world.gradientMap),
      this.gems.load(loader, this.world.gradientMap),
    ]);

    this.scene.add(this.climber.group);
    this.climber.attachEffects(this.scene, this.world.findNearestHold);
    this.resetToTitlePose();
    this.updateAvatarUi();
    this.ready = true;

    loadBestRecords().then((records) => {
      this.bestRecords = records;
      this.refreshBestRecordLabels();
    });
    loadCameraMode().then((mode) => {
      if (mode !== this.cameraMode) {
        this.setCameraMode(mode, false);
      }
    });

    this.rafId = requestAnimationFrame(this.loop);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    const unlockOnce = () => {
      this.audio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (this.screen === 'playing') e.preventDefault();
      }
      if (e.code === 'Escape' && (this.screen === 'playing' || this.screen === 'paused')) {
        e.preventDefault();
        if (this.screen === 'playing') this.pauseGame();
        else this.resumeGame();
        return;
      }
      if (e.code === 'KeyC' && !this.keys.has(e.code) && (this.screen === 'title' || this.screen === 'playing')) {
        e.preventDefault();
        this.audio.unlock();
        this.audio.play('ui_click');
        this.toggleCameraMode();
      }
      if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !this.keys.has(e.code)) {
        if (this.screen === 'playing') {
          this.trySideStep();
        }
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    window.addEventListener('gamepadconnected', () => {
      this.hasGamepad = true;
    });
    window.addEventListener('gamepaddisconnected', () => {
      try {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        this.hasGamepad = Array.from(pads).some((p) => p !== null);
      } catch {
        this.hasGamepad = false;
      }
    });

    // Difficulty cards
    document.querySelectorAll('#difficulty-grid .diff-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.play('ui_click');
        const diff = btn.getAttribute('data-diff') as DifficultyId;
        if (diff && DIFFICULTIES[diff]) {
          this.setDifficulty(diff);
        }
      });
    });

    // Buttons
    document.getElementById('btn-start')!.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.startRun(this.difficulty);
    });

    document.getElementById('btn-pause')!.addEventListener('click', () => {
      this.audio.play('ui_click');
      this.pauseGame();
    });

    document.getElementById('btn-resume')!.addEventListener('click', () => {
      this.audio.play('ui_click');
      this.resumeGame();
    });

    document.getElementById('btn-pause-title')!.addEventListener('click', () => {
      this.audio.play('ui_click');
      this.returnToTitle();
    });

    document.getElementById('btn-clear-retry')!.addEventListener('click', () => {
      this.audio.play('ui_click');
      this.startRun(this.difficulty);
    });

    document.getElementById('btn-clear-title')!.addEventListener('click', () => {
      this.audio.play('ui_click');
      this.returnToTitle();
    });

    document.getElementById('btn-go-retry')!.addEventListener('click', () => {
      this.audio.play('ui_click');
      this.startRun(this.difficulty);
    });

    document.getElementById('btn-go-title')!.addEventListener('click', () => {
      this.audio.play('ui_click');
      this.returnToTitle();
    });

    const onCameraToggleClick = () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.toggleCameraMode();
    };
    this.elBtnCamTitle.addEventListener('click', onCameraToggleClick);
    this.elBtnCamHud.addEventListener('click', onCameraToggleClick);

    this.elBtnMute.addEventListener('click', () => {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      this.elBtnMute.textContent = muted ? '🔇 OFF' : '🔊 ON';
    });

    // ---- Custom Avatar File Picker (.vrm) ----
    const openFilePicker = () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.elAvatarInput.value = '';
      this.elAvatarInput.click();
    };
    document.getElementById('btn-avatar-upload')!.addEventListener('click', openFilePicker);
    document.getElementById('btn-pause-avatar')!.addEventListener('click', openFilePicker);

    this.elBtnAvatarReset.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.resetAvatar();
    });

    this.elAvatarInput.addEventListener('change', () => {
      const files = this.elAvatarInput.files;
      if (files && files.length > 0) {
        void this.handleAvatarFiles(Array.from(files));
      }
    });

    // ---- Drag-and-Drop (.vrm) anywhere onto the window ----
    // Use capture phase so UI overlays never swallow drag/drop events on title or gameplay screens.
    window.addEventListener(
      'dragenter',
      (e) => {
        e.preventDefault();
        this.dragDepth++;
        this.elDropOverlay.classList.add('active');
      },
      true,
    );

    window.addEventListener(
      'dragover',
      (e) => {
        e.preventDefault();
        if (e.dataTransfer) {
          e.dataTransfer.dropEffect = 'copy';
        }
        if (!this.elDropOverlay.classList.contains('active')) {
          this.elDropOverlay.classList.add('active');
        }
      },
      true,
    );

    window.addEventListener(
      'dragleave',
      (e) => {
        e.preventDefault();
        this.dragDepth = Math.max(0, this.dragDepth - 1);
        if (this.dragDepth === 0 || e.relatedTarget === null) {
          this.dragDepth = 0;
          this.elDropOverlay.classList.remove('active');
        }
      },
      true,
    );

    window.addEventListener(
      'dragend',
      () => {
        this.dragDepth = 0;
        this.elDropOverlay.classList.remove('active');
      },
      true,
    );

    window.addEventListener(
      'drop',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.dragDepth = 0;
        this.elDropOverlay.classList.remove('active');
        if (this.isLoadingAvatar) return;

        const dt = e.dataTransfer;
        if (!dt) {
          this.showToast('ドロップされたファイルを読み込めませんでした', true);
          return;
        }

        const droppedFiles = dt.files ? Array.from(dt.files) : [];
        if (droppedFiles.length === 0) {
          this.showToast('対応するモデルファイル（.vrm）が見つかりませんでした', true);
          return;
        }

        void this.handleAvatarFiles(droppedFiles);
      },
      true,
    );
  }

  private yieldToPaint(): Promise<void> {
    return new Promise((resolve) => {
      requestAnimationFrame(() => {
        window.setTimeout(resolve, 0);
      });
    });
  }

  private setAvatarLoading(active: boolean, message = 'モデルを読み込み中...'): void {
    this.isLoadingAvatar = active;
    this.elLoadingText.textContent = message;
    this.elLoadingOverlay.classList.toggle('active', active);
    this.elLoadingOverlay.setAttribute('aria-hidden', active ? 'false' : 'true');
  }

  private showToast(message: string, isError = false): void {
    this.elAvatarToast.textContent = message;
    this.elAvatarToast.classList.toggle('error', isError);
    this.elAvatarToast.classList.add('visible');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.elAvatarToast.classList.remove('visible');
      this.toastTimer = null;
    }, 3400);
  }

  private updateAvatarUi(): void {
    this.elAvatarStatus.textContent = `アバター：${this.climber.avatarName}`;
    this.elBtnAvatarReset.style.display = this.climber.isCustomAvatar ? 'inline-flex' : 'none';
  }

  private async handleAvatarFiles(files: File[]): Promise<void> {
    if (this.isLoadingAvatar) return;

    const modelFile = files.find((f) => f.name.toLowerCase().endsWith('.vrm'));
    if (!modelFile) {
      this.setAvatarLoading(false);
      this.elAvatarInput.value = '';
      this.showToast('.vrm ファイルを選択してください', true);
      return;
    }

    try {
      this.setAvatarLoading(true, 'モデルを読み込み中...');
      this.showToast('モデルを読み込み中...');
      await this.yieldToPaint();

      // Free previous custom avatar GPU resources BEFORE allocating the new one to avoid peak VRAM spikes
      if (this.climber.isCustomAvatar) {
        this.climber.resetToDefault();
        this.renderer.renderLists.dispose();
        await this.yieldToPaint();
      }

      const buffer = await modelFile.arrayBuffer();
      const loadedName = await this.loadAvatarFromBuffer(buffer, modelFile.name);
      this.showToast(`アバター変更完了：${loadedName}`);
    } catch (err) {
      console.error('Failed to load avatar:', err);
      this.updateAvatarUi();
      this.showToast('モデルの読み込みに失敗しました（.vrm 形式か確認してください）', true);
    } finally {
      this.setAvatarLoading(false);
      this.elAvatarInput.value = '';
      this.accumulator = 0;
    }
  }

  public async loadAvatarFromBuffer(buffer: ArrayBuffer, fileName: string): Promise<string> {
    const result = await this.climber.loadVrmFromBuffer(buffer, fileName);
    this.renderer.renderLists.dispose();
    this.updateAvatarUi();
    this.needsPauseRender = true;
    this.syncDebugState();
    return result.name;
  }

  public resetAvatar(silent = false): void {
    this.climber.resetToDefault();
    this.renderer.renderLists.dispose();
    this.updateAvatarUi();
    this.needsPauseRender = true;
    if (!silent) {
      this.showToast('デフォルトアバターに戻しました');
    }
    this.syncDebugState();
  }

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.fov = this.camera.aspect < 0.85 ? 64 : 54;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.needsPauseRender = true;
  };

  public setDifficulty(diff: DifficultyId): void {
    this.difficulty = diff;
    document.querySelectorAll('#difficulty-grid .diff-card').forEach((btn) => {
      btn.classList.toggle('selected', btn.getAttribute('data-diff') === diff);
    });
  }

  public setCameraMode(mode: CameraMode, notify = true): void {
    this.cameraMode = mode;
    this.updateCameraUi();
    void saveCameraMode(mode);
    if (notify) {
      this.showToast(
        mode === 'topDown' ? '視点切替：見下ろし視点' : '視点切替：標準視点',
      );
    }
    this.needsPauseRender = true;
    this.syncDebugState();
  }

  public toggleCameraMode(): CameraMode {
    const next: CameraMode = this.cameraMode === 'default' ? 'topDown' : 'default';
    this.setCameraMode(next, true);
    return next;
  }

  private updateCameraUi(): void {
    const isTopDown = this.cameraMode === 'topDown';
    if (this.elBtnCamTitle) {
      this.elBtnCamTitle.textContent = isTopDown ? '📷 視点：見下ろし視点' : '📷 視点：標準視点';
      this.elBtnCamTitle.classList.toggle('active-cam', isTopDown);
      this.elBtnCamTitle.setAttribute('aria-pressed', String(isTopDown));
    }
    if (this.elBtnCamHud) {
      this.elBtnCamHud.textContent = isTopDown ? '📷 見下ろし' : '📷 標準';
      this.elBtnCamHud.classList.toggle('active-cam', isTopDown);
      this.elBtnCamHud.setAttribute('aria-pressed', String(isTopDown));
    }
  }

  private refreshBestRecordLabels(): void {
    for (const id of ['easy', 'normal', 'hard'] as DifficultyId[]) {
      const el = document.getElementById(`best-${id}`);
      if (!el) continue;
      const val = this.bestRecords[id];
      el.textContent = val !== null ? `BEST ${formatTime(val)}` : 'BEST --:--.--';
    }
  }

  private setActiveScreen(name: GameScreen): void {
    this.screen = name;
    this.elScreens.title.classList.toggle('active', name === 'title');
    this.elScreens.hud.classList.toggle('active', name === 'playing' || name === 'paused' || name === 'falling');
    this.elScreens.pause.classList.toggle('active', name === 'paused');
    this.elScreens.clear.classList.toggle('active', name === 'clear');
    this.elScreens.gameover.classList.toggle('active', name === 'gameover');

    setTouchGamepadActive(name === 'playing');
  }

  private clearRunTimers(): void {
    if (this.scoreBumpTimer !== null) {
      window.clearTimeout(this.scoreBumpTimer);
      this.scoreBumpTimer = null;
    }
    if (this.damageFlashTimer !== null) {
      window.clearTimeout(this.damageFlashTimer);
      this.damageFlashTimer = null;
    }
    if (this.summitFlashTimer !== null) {
      window.clearTimeout(this.summitFlashTimer);
      this.summitFlashTimer = null;
    }
    this.elScorePill.classList.remove('bump');
    this.elDamageFlash.style.opacity = '0';
    this.elSummitFlash.style.opacity = '0';
    this.elScorePopups.replaceChildren();
    this.accumulator = 0;
  }

  private resetToTitlePose(): void {
    this.clearRunTimers();
    this.cameraSnapNeeded = true;
    this.playerX = 0;
    this.playerY = 0.2;
    this.playerZ = 1.25;
    this.vx = 0;
    this.vy = 0;
    this.lives = CLIFF_CONSTANTS.MAX_LIVES;
    this.score = 0;
    this.runTime = 0;
    this.invulnTimer = 0;
    this.hitStaggerTimer = 0;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.climber.setHitFlash(0);
    this.climber.setBlinkVisible(true);
    this.climber.clearEffects();
    this.climber.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.climber.resetPoseRotation(Math.PI, 'title');
    if (this.world) {
      this.world.finishTape.visible = true;
      this.world.updateSunFocus(0);
    }
    if (this.hazards) {
      this.hazards.clear();
    }
    if (this.gems) {
      this.gems.reset();
    }
    if (this.finale) {
      this.finale.stop();
    }
  }

  public returnToTitle(): void {
    this.audio.stopSummitFinale();
    this.audio.setBgmDuck(false);
    this.audio.stopBgm();
    this.keys.clear();
    this.elAvatarInput.value = '';
    // Automatically reset any loaded custom model back to default and release GPU resources
    // so subsequent runs and folder model changes stay fast and memory-clean.
    if (this.climber.isCustomAvatar) {
      this.climber.resetToDefault();
      this.updateAvatarUi();
    }
    this.renderer.renderLists.dispose();
    this.resetToTitlePose();
    this.setActiveScreen('title');
    this.syncDebugState();
  }

  public startRun(diff?: DifficultyId): void {
    if (diff && DIFFICULTIES[diff]) {
      this.setDifficulty(diff);
    }
    this.audio.stopSummitFinale();
    this.clearRunTimers();
    this.cameraSnapNeeded = true;
    this.playerX = 0;
    this.playerY = 0.6;
    this.playerZ = CLIFF_CONSTANTS.PLAYER_Z;
    this.vx = 0;
    this.vy = 0;
    this.lives = CLIFF_CONSTANTS.MAX_LIVES;
    this.score = 0;
    this.runTime = 0;
    this.peakAltitude = 0;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.dodgeDir = 0;
    this.invulnTimer = 0;
    this.hitStaggerTimer = 0;
    this.shakeTimer = 0;
    this.fallTimer = 0;

    this.climber.setHitFlash(0);
    this.climber.setBlinkVisible(true);
    this.climber.clearEffects();
    this.climber.resetPoseRotation(0, 'climbing');
    this.climber.group.position.set(this.playerX, this.playerY, this.playerZ);

    if (this.world) {
      this.world.finishTape.visible = true;
      this.world.updateSunFocus(this.playerY);
    }
    if (this.hazards) {
      this.hazards.clear();
    }
    if (this.gems) {
      this.gems.reset();
    }
    if (this.finale) {
      this.finale.stop();
    }
    this.renderer.renderLists.dispose();

    this.elDiffLabel.textContent = DIFFICULTIES[this.difficulty].labelJp;
    this.lastHudLives = -1;
    this.lastHudScore = -1;
    this.lastHudDodgeReady = null;
    this.updateHud();
    this.setActiveScreen('playing');
    this.audio.setBgmDuck(false);
    this.audio.startBgm();
    this.syncDebugState();
  }

  private handleGemCollected(x: number, y: number, points: number, colorHex: number): void {
    this.score += points;
    this.audio.play('gem_pickup');
    this.elScorePill.classList.add('bump');
    if (this.scoreBumpTimer !== null) {
      window.clearTimeout(this.scoreBumpTimer);
    }
    this.scoreBumpTimer = window.setTimeout(() => {
      this.elScorePill.classList.remove('bump');
      this.scoreBumpTimer = null;
    }, 150);

    // Project 3D gem position to screen coordinates for floating score popup
    this._tmpProj.set(x, y + 0.35, CLIFF_CONSTANTS.PLAYER_Z + 0.2);
    this._tmpProj.project(this.camera);
    const sx = (this._tmpProj.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-this._tmpProj.y * 0.5 + 0.5) * window.innerHeight;
    if (sx >= 0 && sx <= window.innerWidth && sy >= 0 && sy <= window.innerHeight) {
      const el = document.createElement('div');
      el.className = 'floating-score';
      el.textContent = `+${points}`;
      el.style.left = `${sx.toFixed(1)}px`;
      el.style.top = `${sy.toFixed(1)}px`;
      if (points >= 200) {
        el.style.color = '#ffd426';
        el.style.fontSize = '28px';
      } else {
        el.style.color = `#${colorHex.toString(16).padStart(6, '0')}`;
      }
      this.elScorePopups.appendChild(el);
      window.setTimeout(() => {
        el.remove();
      }, 860);
    }

    this.updateHud();
    this.syncDebugState();
  }

  public pauseGame(): void {
    if (this.screen !== 'playing') return;
    this.audio.setBgmDuck(true);
    this.needsPauseRender = true;
    this.setActiveScreen('paused');
    this.syncDebugState();
  }

  public resumeGame(): void {
    if (this.screen !== 'paused') return;
    this.audio.setBgmDuck(false);
    this.setActiveScreen('playing');
    this.syncDebugState();
  }

  private getMovementInput(): { ix: number; iy: number; dodgePressed: boolean } {
    let ix = 0;
    let iy = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy -= 1;

    let dodgePressed = false;
    if (this.hasGamepad) {
      try {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        for (let i = 0; i < pads.length; i++) {
          const pad = pads[i];
          if (!pad) continue;
          if (Math.abs(pad.axes[0]) > 0.25) ix = pad.axes[0];
          if (Math.abs(pad.axes[1]) > 0.25) iy = -pad.axes[1];
          if (pad.buttons[14]?.pressed) ix = -1;
          if (pad.buttons[15]?.pressed) ix = 1;
          if (pad.buttons[12]?.pressed) iy = 1;
          if (pad.buttons[13]?.pressed) iy = -1;
          const btnDodge = Boolean(pad.buttons[0]?.pressed || pad.buttons[1]?.pressed);
          if (btnDodge && !this.prevGamepadDodge) {
            dodgePressed = true;
          }
          this.prevGamepadDodge = btnDodge;
          break;
        }
      } catch {
        // Ignore gamepad access errors
      }
    }

    // In the 180-degree rotated top-down view, screen-left maps to +X and screen-right to -X.
    if (this.cameraMode === 'topDown') {
      ix = -ix;
    }

    this._inputState.ix = THREE.MathUtils.clamp(ix, -1, 1);
    this._inputState.iy = THREE.MathUtils.clamp(iy, -1, 1);
    this._inputState.dodgePressed = dodgePressed;
    return this._inputState;
  }

  private trySideStep(): void {
    if (this.dodgeCooldown > 0 || this.hitStaggerTimer > 0) return;
    const { ix } = this.getMovementInput();
    let dir = 0;
    if (ix < -0.15) dir = -1;
    else if (ix > 0.15) dir = 1;
    else dir = this.hazards ? this.hazards.getNearestDangerDirection(this.playerX) : 1;

    if (dir < 0 && this.playerX <= -CLIFF_CONSTANTS.HALF_PLAY_WIDTH + 0.35) dir = 1;
    if (dir > 0 && this.playerX >= CLIFF_CONSTANTS.HALF_PLAY_WIDTH - 0.35) dir = -1;

    this.dodgeDir = dir;
    this.dodgeTimer = 0.20;
    this.dodgeCooldown = 0.58;
    this.audio.play('sidestep');
  }

  public applyRockHit(): void {
    if (this.screen !== 'playing' || this.invulnTimer > 0) return;
    this.lives = Math.max(0, this.lives - 1);
    this.audio.play('rock_hit');
    this.shakeTimer = 0.32;
    this.elDamageFlash.style.opacity = '1';
    if (this.damageFlashTimer !== null) {
      window.clearTimeout(this.damageFlashTimer);
    }
    this.damageFlashTimer = window.setTimeout(() => {
      this.elDamageFlash.style.opacity = '0';
      this.damageFlashTimer = null;
    }, 160);

    if (this.lives <= 0) {
      this.triggerFallGameOver();
    } else {
      this.invulnTimer = 1.35;
      this.hitStaggerTimer = 0.32;
      this.playerY = Math.max(0.4, this.playerY - 1.35);
      this.updateHud();
    }
    this.syncDebugState();
  }

  private triggerFallGameOver(): void {
    this.setActiveScreen('falling');
    this.audio.setBgmDuck(true);
    this.audio.play('fall_gameover');
    this.fallVelY = 2.6;
    this.fallVelZ = 3.8;
    this.fallTimer = 0;
    this.updateHud();
  }

  public triggerSummitClear(): void {
    if (this.screen !== 'playing') return;
    this.playerY = CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.42;
    this.playerZ = -1.35;
    this.playerX = THREE.MathUtils.clamp(this.playerX, -2.2, 2.2);
    this.climber.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.climber.resetSummitAnim();
    this.climber.setHitFlash(0);
    this.climber.setBlinkVisible(true);

    if (this.world) {
      this.world.finishTape.visible = false;
      this.world.updateSunFocus(this.playerY);
    }
    if (this.hazards) {
      this.hazards.clear();
    }
    if (this.finale) {
      this.finale.start(this.playerX, this.playerY, this.playerZ);
    }

    // Celebratory golden-pink stage arrival flash
    this.elSummitFlash.style.opacity = '0.78';
    if (this.summitFlashTimer !== null) {
      window.clearTimeout(this.summitFlashTimer);
    }
    this.summitFlashTimer = window.setTimeout(() => {
      this.elSummitFlash.style.opacity = '0';
      this.summitFlashTimer = null;
    }, 110);

    this.audio.setBgmDuck(true);
    this.audio.playSummitFinale();

    const prevBest = this.bestRecords[this.difficulty];
    const isNewRecord = prevBest === null || this.runTime < prevBest;
    if (isNewRecord) {
      this.bestRecords[this.difficulty] = this.runTime;
      this.refreshBestRecordLabels();
      void saveBestRecords(this.bestRecords);
    }

    document.getElementById('clear-time')!.textContent = formatTime(this.runTime);
    document.getElementById('clear-new-record')!.style.display = isNewRecord ? 'inline-block' : 'none';
    document.getElementById('clear-score')!.textContent = String(this.score);
    document.getElementById('clear-diff')!.textContent = DIFFICULTIES[this.difficulty].labelJp;
    document.getElementById('clear-lives')!.textContent = '♥'.repeat(this.lives) + '♡'.repeat(CLIFF_CONSTANTS.MAX_LIVES - this.lives);

    this.summitElapsed = 0;
    this.cameraRoll = 0;
    this.camera.up.set(0, 1, 0);
    // Start from a dramatic hero angle with full headroom for the celebratory leap
    const initAngle = 0.52;
    const initRadius = this.camera.aspect < 0.85 ? 5.6 : 4.95;
    this.camera.position.set(
      this.playerX + Math.sin(initAngle) * initRadius,
      CLIFF_CONSTANTS.SUMMIT_HEIGHT + 2.1,
      this.playerZ + Math.cos(initAngle) * initRadius,
    );
    this._camLookCurrent.set(this.playerX, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 1.0, this.playerZ - 0.1);
    this.camera.lookAt(this._camLookCurrent);

    this.setActiveScreen('clear');
    this.syncDebugState();
  }

  private updateHud(): void {
    if (this.lives !== this.lastHudLives) {
      this.lastHudLives = this.lives;
      for (let i = 0; i < this.elHearts.length; i++) {
        this.elHearts[i].classList.toggle('lost', i >= this.lives);
      }
    }

    const timerStr = formatTime(this.runTime);
    if (timerStr !== this.lastHudTimer) {
      this.lastHudTimer = timerStr;
      this.elTimer.textContent = timerStr;
    }

    const altDisplay = Math.min(CLIFF_CONSTANTS.SUMMIT_HEIGHT, Math.max(0, this.playerY));
    const altStr = `${altDisplay.toFixed(1)}m / ${CLIFF_CONSTANTS.SUMMIT_HEIGHT}m`;
    if (altStr !== this.lastHudAlt) {
      this.lastHudAlt = altStr;
      this.elAltitude.textContent = altStr;
    }

    if (this.score !== this.lastHudScore) {
      this.lastHudScore = this.score;
      this.elScore.textContent = String(this.score);
    }

    const pct = Math.round(THREE.MathUtils.clamp(altDisplay / CLIFF_CONSTANTS.SUMMIT_HEIGHT, 0, 1) * 1000) / 10;
    if (pct !== this.lastHudPct) {
      this.lastHudPct = pct;
      const ratio = pct * 0.01;
      this.elAltFill.style.transform = `scaleY(${ratio.toFixed(4)})`;
      this.elAltMarker.style.bottom = `${Math.min(96, Math.max(4, pct))}%`;
    }

    const ready = this.dodgeCooldown <= 0;
    if (ready !== this.lastHudDodgeReady) {
      this.lastHudDodgeReady = ready;
      this.elDodgePill.classList.toggle('cooling', !ready);
      this.elDodgePill.textContent = ready ? '回避 OK [Space]' : '回避チャージ中...';
    }
  }

  private stepSimulation(dt: number): void {
    if (!this.ready) return;
    this.elapsed += dt;

    if (this.screen === 'title') {
      this.climber.updateAnim('title', dt, this.elapsed, 0, 0, 0);
      this.gems.update(dt, this.elapsed, false, this.playerX, this.playerY, this._noop, this._noop, this._noop);
      const sway = Math.sin(this.elapsed * 0.45) * 0.85;
      const bob = Math.sin(this.elapsed * 0.6) * 0.12;
      if (this.cameraMode === 'topDown') {
        const zDist = this.camera.aspect < 0.85 ? 3.9 : 3.15;
        this._tmpCamTarget.set(0.95 + sway * 0.25, 3.35 + bob * 0.4, zDist);
        this._camLookTarget.set(0.0, 1.15, 1.22);
      } else {
        const zDist = this.camera.aspect < 0.85 ? 5.1 : 4.45;
        this._tmpCamTarget.set(sway * 0.65, 1.48 + bob * 0.7, zDist);
        this._camLookTarget.set(0, 1.15, 1.25);
      }
      if (this.cameraSnapNeeded) {
        this.camera.position.copy(this._tmpCamTarget);
        this._camLookCurrent.copy(this._camLookTarget);
        this.cameraRoll = 0;
        this.cameraSnapNeeded = false;
      } else {
        const alpha = Math.min(1, dt * 7.5);
        this.camera.position.lerp(this._tmpCamTarget, alpha);
        this._camLookCurrent.lerp(this._camLookTarget, alpha);
        this.cameraRoll = THREE.MathUtils.lerp(this.cameraRoll, 0, alpha);
      }
      this.camera.up.set(Math.sin(this.cameraRoll), Math.cos(this.cameraRoll), 0);
      this.camera.lookAt(this._camLookCurrent);
      return;
    }

    if (this.screen === 'paused') {
      return;
    }

    if (this.screen === 'clear') {
      this.summitElapsed += dt;
      this.climber.updateAnim('summit', dt, this.elapsed, 0, 0, 0);
      this.hazards.update(dt, this.elapsed, false, this.playerX, this.playerY, DIFFICULTIES[this.difficulty], this._noop, this._noop);
      this.gems.update(dt, this.elapsed, false, this.playerX, this.playerY, this._noop, this._noop, this._noop);

      if (this.finale) {
        const cannonFired = this.finale.update(dt, this.elapsed);
        if (cannonFired) {
          this.audio.play('confetti_pop');
          this.audio.playSynthSparkleArpeggio();
        }
      }

      // Dynamic two-phase concert finale camera choreography:
      // Phase 1 (0..1.8s): Heroic swoop pulling back to reveal performer + cannons + golden arch
      // Phase 2 (1.8s+): Glamorous wide concert crane sweep keeping jumping performer prominent above the bottom card
      const isPortrait = this.camera.aspect < 0.85;
      const baseRadius = isPortrait ? 6.55 : 5.75;
      const introT = Math.min(1, this.summitElapsed / 1.8);
      const easeOut = 1 - Math.pow(1 - introT, 3);

      const orbitAngle =
        introT < 1
          ? THREE.MathUtils.lerp(0.52, -0.30, easeOut)
          : -0.30 * Math.cos((this.summitElapsed - 1.8) * 0.52) +
            Math.sin((this.summitElapsed - 1.8) * 0.46) * 0.72;
      const zoomBreath = introT < 1 ? 0 : Math.sin((this.summitElapsed - 1.8) * 0.72) * 0.32;
      const radius = THREE.MathUtils.lerp(isPortrait ? 5.6 : 4.95, baseRadius, easeOut) + zoomBreath;
      const craneY =
        THREE.MathUtils.lerp(CLIFF_CONSTANTS.SUMMIT_HEIGHT + 2.1, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 2.85, easeOut) +
        Math.sin(this.summitElapsed * 0.95) * 0.22;

      const camX = this.playerX + Math.sin(orbitAngle) * radius;
      const camZ = this.playerZ + Math.cos(orbitAngle) * radius;
      this._tmpCamTarget.set(camX, craneY, camZ);
      this._camLookTarget.set(
        this.playerX,
        CLIFF_CONSTANTS.SUMMIT_HEIGHT + 1.02 + Math.sin(this.summitElapsed * 1.1) * 0.06,
        this.playerZ - 0.12,
      );

      const followAlpha = Math.min(1, dt * 4.5);
      this.camera.position.lerp(this._tmpCamTarget, followAlpha);
      this._camLookCurrent.lerp(this._camLookTarget, followAlpha);
      this.cameraRoll = THREE.MathUtils.lerp(this.cameraRoll, 0, Math.min(1, dt * 6));
      this.camera.up.set(Math.sin(this.cameraRoll), Math.cos(this.cameraRoll), 0);
      this.camera.lookAt(this._camLookCurrent);
      return;
    }

    if (this.screen === 'falling' || this.screen === 'gameover') {
      this.fallTimer += dt;
      if (this.screen === 'falling') {
        this.fallVelY -= 19.5 * dt;
        this.playerY += this.fallVelY * dt;
        this.playerZ += this.fallVelZ * dt;
        this.climber.group.position.set(this.playerX, this.playerY, this.playerZ);
        this.climber.updateAnim('falling', dt, this.elapsed, 0, 0, 0);

        const safeCamY = Math.max(4.5, this.playerY + 4.2);
        this._tmpCamTarget.set(this.playerX * 0.45, safeCamY, Math.min(16, this.playerZ + 8.5));
        this.camera.position.lerp(this._tmpCamTarget, Math.min(1, dt * 4));
        this.cameraRoll = THREE.MathUtils.lerp(this.cameraRoll, 0, Math.min(1, dt * 5));
        this.camera.up.set(Math.sin(this.cameraRoll), Math.cos(this.cameraRoll), 0);
        this.camera.lookAt(this.playerX * 0.4, Math.max(2.0, this.playerY + 1.2), 0);

        if (this.fallTimer >= 1.15) {
          document.getElementById('go-score')!.textContent = String(this.score);
          document.getElementById('go-altitude')!.textContent =
            `${this.peakAltitude.toFixed(1)}m / ${CLIFF_CONSTANTS.SUMMIT_HEIGHT}m`;
          document.getElementById('go-time')!.textContent = formatTime(this.runTime);
          this.setActiveScreen('gameover');
          this.syncDebugState();
        }
      }
      this.hazards.update(dt, this.elapsed, false, this.playerX, this.playerY, DIFFICULTIES[this.difficulty], this._noop, this._noop);
      this.gems.update(dt, this.elapsed, false, this.playerX, this.playerY, this._noop, this._noop, this._noop);
      return;
    }

    // ================= ACTIVE GAMEPLAY ('playing') =================
    this.runTime += dt;

    const input = this.getMovementInput();
    const ix = input.ix;
    const iy = input.iy;
    if (input.dodgePressed) {
      this.trySideStep();
    }

    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitStaggerTimer > 0) this.hitStaggerTimer = Math.max(0, this.hitStaggerTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    const climbSpeedUp = 4.65;
    const climbSpeedDown = 3.2;
    const lateralSpeed = 5.4;
    const dodgeSpeed = 13.8;

    let targetVx = 0;
    let targetVy = 0;

    if (this.hitStaggerTimer > 0) {
      targetVx = 0;
      targetVy = 0;
    } else if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      targetVx = this.dodgeDir * dodgeSpeed;
      targetVy = iy > 0 ? climbSpeedUp * 0.45 : 0;
    } else {
      targetVx = ix * lateralSpeed;
      targetVy = iy >= 0 ? iy * climbSpeedUp : iy * climbSpeedDown;
    }

    const accel = this.dodgeTimer > 0 ? 28 : 16;
    this.vx = THREE.MathUtils.lerp(this.vx, targetVx, Math.min(1, dt * accel));
    this.vy = THREE.MathUtils.lerp(this.vy, targetVy, Math.min(1, dt * accel));

    this.playerX = THREE.MathUtils.clamp(
      this.playerX + this.vx * dt,
      -CLIFF_CONSTANTS.HALF_PLAY_WIDTH,
      CLIFF_CONSTANTS.HALF_PLAY_WIDTH,
    );
    this.playerY = Math.max(0.4, this.playerY + this.vy * dt);
    if (this.playerY > this.peakAltitude) {
      this.peakAltitude = Math.min(CLIFF_CONSTANTS.SUMMIT_HEIGHT, this.playerY);
    }

    this.climber.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.world.updateSunFocus(this.playerY);

    if (this.hitStaggerTimer > 0) {
      this.climber.setHitFlash(0.85);
      this.climber.setBlinkVisible(true);
    } else if (this.invulnTimer > 0) {
      this.climber.setHitFlash(0);
      this.climber.setBlinkVisible(Math.floor(this.elapsed * 18) % 2 === 0);
    } else {
      this.climber.setHitFlash(0);
      this.climber.setBlinkVisible(true);
    }

    const animMode: ClimberAnimMode = this.hitStaggerTimer > 0 ? 'hit' : 'climbing';
    const moveMag = Math.hypot(this.vx, this.vy);
    const stepped = this.climber.updateAnim(
      animMode,
      dt,
      this.elapsed,
      moveMag,
      this.vx,
      this.dodgeTimer > 0 ? this.dodgeDir : 0,
      this.cameraMode === 'topDown',
      this.cameraSnapNeeded,
    );
    if (stepped) {
      this.audio.play('climb_step');
    }

    const diffCfg = DIFFICULTIES[this.difficulty];
    this.hazards.update(
      dt,
      this.elapsed,
      true,
      this.playerX,
      this.playerY,
      diffCfg,
      this._onWarn,
      this._onHit,
    );

    this.gems.update(
      dt,
      this.elapsed,
      this.screen === 'playing',
      this.playerX,
      this.playerY,
      this._onGemCollected,
      this._onMolePop,
      this._onHit,
    );

    if (this.playerY >= CLIFF_CONSTANTS.SUMMIT_HEIGHT) {
      this.triggerSummitClear();
      return;
    }

    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;
    const isPortrait = this.camera.aspect < 0.85;

    if (this.cameraMode === 'topDown') {
      // Dramatic high-angle / top-down close-up framing the climber prominently
      // while keeping incoming falling rocks and warning beams readable.
      const desiredCamX = this.playerX * 0.86 + 0.78 + shakeX;
      const desiredCamY = this.playerY + (isPortrait ? 4.05 : 3.55) + shakeY;
      const desiredCamZ = isPortrait ? 3.2 : 2.65;
      this._tmpCamTarget.set(desiredCamX, desiredCamY, desiredCamZ);
      this._camLookTarget.set(this.playerX * 0.84 + 0.08, this.playerY + 0.60, 0.40);
    } else {
      const desiredCamX = this.playerX * 0.72 + shakeX;
      const desiredCamY = this.playerY + 1.05 + shakeY;
      const desiredCamZ = isPortrait ? 7.5 : 6.1;
      this._tmpCamTarget.set(desiredCamX, desiredCamY, desiredCamZ);
      this._camLookTarget.set(this.playerX * 0.65, this.playerY + 2.35, 0.25);
    }

    const targetRoll = this.cameraMode === 'topDown' ? Math.PI : 0;
    if (this.cameraSnapNeeded) {
      this.camera.position.copy(this._tmpCamTarget);
      this._camLookCurrent.copy(this._camLookTarget);
      this.cameraRoll = targetRoll;
      this.cameraSnapNeeded = false;
    } else {
      const alpha = Math.min(1, dt * 7);
      this.camera.position.lerp(this._tmpCamTarget, alpha);
      this._camLookCurrent.lerp(this._camLookTarget, alpha);
      this.cameraRoll = THREE.MathUtils.lerp(this.cameraRoll, targetRoll, alpha);
    }
    this.camera.up.set(Math.sin(this.cameraRoll), Math.cos(this.cameraRoll), 0);
    this.camera.lookAt(this._camLookCurrent);
  }

  private loop = (time?: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    this.timer.update(time);
    const rawDt = Math.min(this.timer.getDelta(), 0.05);

    if (this.screen === 'paused') {
      if (this.needsPauseRender) {
        this.needsPauseRender = false;
        this.renderer.render(this.scene, this.camera);
      }
      return;
    }

    // Fixed-timestep accumulator with substep cap so slow frames never spiral
    this.accumulator += rawDt;
    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < MAX_SUBSTEPS) {
      this.stepSimulation(FIXED_DT);
      this.accumulator -= FIXED_DT;
      steps++;
    }
    if (steps === MAX_SUBSTEPS) {
      this.accumulator = 0;
    }

    // Update ambient background, HUD, and debug state once per rendered frame (not per substep)
    if (this.ready) {
      this.world.update(rawDt, this.elapsed);
      if (this.screen === 'playing') {
        this.updateHud();
        this.syncDebugState();
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  private syncDebugState(): void {
    if (!window.game) return;
    const st = window.game.state;
    st.screen =
      this.screen === 'title'
        ? 'title'
        : this.screen === 'gameover' || this.screen === 'clear'
          ? 'gameover'
          : 'playing';
    st.internalScreen = this.screen;
    st.difficulty = this.difficulty;
    st.cameraMode = this.cameraMode;
    st.score = this.score;
    st.lives = this.lives;
    st.time = Math.round(this.runTime * 100) / 100;
    st.altitude = Math.round(this.playerY * 100) / 100;
    st.summitHeight = CLIFF_CONSTANTS.SUMMIT_HEIGHT;
    st.activeRocks = this.hazards ? this.hazards.hazards.length : 0;
    st.gemsCollected = this.gems ? this.gems.gemsCollected : 0;
    st.totalGems = this.gems ? this.gems.totalGems : 0;
    st.activeMoles = this.gems ? this.gems.activePoppedMoles : 0;
    st.avatarName = this.climber.avatarName;
    st.isCustomAvatar = this.climber.isCustomAvatar;

    const p = st.player;
    p.x = Math.round(this.playerX * 100) / 100;
    p.y = Math.round(this.playerY * 100) / 100;
    p.z = Math.round(this.playerZ * 100) / 100;
    p.dodging = this.dodgeTimer > 0;
    p.invulnerable = this.invulnTimer > 0;
  }

  private registerDebugHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        internalScreen: 'title',
        difficulty: this.difficulty,
        cameraMode: this.cameraMode,
        score: 0,
        lives: CLIFF_CONSTANTS.MAX_LIVES,
        time: 0,
        altitude: 0,
        summitHeight: CLIFF_CONSTANTS.SUMMIT_HEIGHT,
        activeRocks: 0,
        gemsCollected: 0,
        totalGems: 0,
        activeMoles: 0,
        avatarName: this.climber.avatarName,
        isCustomAvatar: false,
        player: { x: 0, y: 0, z: 0, dodging: false, invulnerable: false },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(stepDt);
        }
        this.renderer.render(this.scene, this.camera);
        this.syncDebugState();
      },
      pause: () => this.pauseGame(),
      resume: () => this.resumeGame(),
      start: (diff?: DifficultyId) => this.startRun(diff),
      returnToTitle: () => this.returnToTitle(),
      setDifficulty: (diff: DifficultyId) => this.setDifficulty(diff),
      setCameraMode: (mode: CameraMode) => {
        this.setCameraMode(mode, false);
        this.cameraSnapNeeded = true;
        this.stepSimulation(FIXED_DT);
        this.renderer.render(this.scene, this.camera);
      },
      toggleCameraMode: () => {
        const next = this.toggleCameraMode();
        this.renderer.render(this.scene, this.camera);
        return next;
      },
      reachSummit: () => {
        if (this.screen === 'playing') {
          this.playerY = CLIFF_CONSTANTS.SUMMIT_HEIGHT;
          this.triggerSummitClear();
          this.renderer.render(this.scene, this.camera);
        }
      },
      triggerHit: () => {
        this.invulnTimer = 0;
        this.applyRockHit();
        this.renderer.render(this.scene, this.camera);
      },
      resetAvatar: () => this.resetAvatar(),
      loadAvatarFromBuffer: (buffer: ArrayBuffer, fileName: string) =>
        this.loadAvatarFromBuffer(buffer, fileName),
    };
  }
}

new SummitStarGame();
