import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CLIFF_CONSTANTS } from './types';
import { mergeMeshesToVertexColorGeometry } from './world';

const MOLE_CYCLE_PERIOD = 2.0;
const MOLE_TELEGRAPH_START = 1.0;
const MOLE_POP_START = 1.3;
const MOLE_POP_DURATION = MOLE_CYCLE_PERIOD - MOLE_POP_START; // 0.70s

const MAX_SPARKLES = 96;
const VISIBLE_RANGE_Y = 18.0; // Distance cull spots far above/below player camera

interface GemTheme {
  color: number;
  points: number;
  scale: number;
}

const GEM_THEMES: GemTheme[] = [
  { color: 0x00e5ff, points: 100, scale: 1.0 }, // Cyan sapphire
  { color: 0xff2a85, points: 100, scale: 1.0 }, // Pink ruby
  { color: 0x34d399, points: 100, scale: 1.0 }, // Emerald green
  { color: 0xffd426, points: 200, scale: 1.18 }, // Rare star gold
];

interface SparkleParticle {
  active: boolean;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  rvx: number;
  rvy: number;
  rvz: number;
  baseScale: number;
  life: number;
  maxLife: number;
  colorHex: number;
}

export interface GemMoleSpot {
  id: number;
  x: number;
  y: number;
  points: number;
  colorHex: number;
  baseScale: number;
  phase: number;
  state: 'gem' | 'mole_trap';
  cycleTimer: number;
  emergeAmount: number;
  popSoundPlayed: boolean;
}

export class GemMoleManager {
  public readonly spots: GemMoleSpot[] = [];
  private readonly group = new THREE.Group();
  private readonly dummy = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();

  // Instanced meshes (6 draw calls total for ALL 22 gems, halos, burrows, warning rings, and moles!)
  private gemInstanced: THREE.InstancedMesh | null = null;
  private haloInstanced: THREE.InstancedMesh | null = null;
  private holeInstanced: THREE.InstancedMesh | null = null;
  private rimInstanced: THREE.InstancedMesh | null = null;
  private warnRingInstanced: THREE.InstancedMesh | null = null;
  private moleInstanced: THREE.InstancedMesh | null = null;

  private sparkleInstanced: THREE.InstancedMesh;
  private sparklePool: SparkleParticle[] = [];

  private _gemsCollected = 0;
  private _activePoppedMoles = 0;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);

    // Instanced sparkle burst pool (1 draw call, hidden when empty)
    const sparkleGeo = new THREE.OctahedronGeometry(0.12, 0);
    const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.sparkleInstanced = new THREE.InstancedMesh(sparkleGeo, sparkleMat, MAX_SPARKLES);
    this.sparkleInstanced.frustumCulled = false;
    this.sparkleInstanced.count = 0;
    this.sparkleInstanced.visible = false;

    for (let i = 0; i < MAX_SPARKLES; i++) {
      this.tmpColor.setHex(0xffd426);
      this.sparkleInstanced.setColorAt(i, this.tmpColor);
      this.sparklePool.push({
        active: false,
        px: 0, py: 0, pz: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        rvx: 0, rvy: 0, rvz: 0,
        baseScale: 1,
        life: 0,
        maxLife: 0.6,
        colorHex: 0xffd426,
      });
    }
    if (this.sparkleInstanced.instanceColor) {
      this.sparkleInstanced.instanceColor.needsUpdate = true;
    }
    this.group.add(this.sparkleInstanced);
  }

  public async load(loader: GLTFLoader, gradientMap: THREE.DataTexture): Promise<void> {
    const [gemGltf, moleGltf] = await Promise.all([
      loader.loadAsync('assets/models/gem.glb'),
      loader.loadAsync('assets/models/mole.glb'),
    ]);

    // Deterministic, scenic, well-spaced gem positions across the 90m cliff wall
    const layoutCoords: Array<[number, number, number]> = [
      // [x, y, themeIndex]
      [0.0, 2.7, 0],
      [-1.9, 4.5, 1],
      [2.1, 6.2, 2],
      [-0.4, 8.2, 0],
      [2.8, 10.1, 3], // Gold
      [-2.7, 11.8, 1],
      [0.6, 13.7, 2],
      [-1.5, 15.6, 0],
      [2.4, 17.5, 1],
      [-0.2, 19.4, 3], // Gold
      [-3.1, 21.3, 2],
      [1.4, 23.1, 0],
      [-1.8, 25.0, 1],
      [2.9, 26.9, 2],
      [0.0, 28.8, 3], // Gold
      [-2.5, 30.7, 0],
      [1.8, 32.5, 1],
      [-0.7, 34.4, 2],
      [2.6, 36.2, 0],
      [-2.4, 38.1, 3], // Gold
      [0.8, 40.0, 1],
      [-0.9, 42.1, 2],
      [2.2, 44.2, 0],
      [-2.1, 46.2, 1],
      [0.3, 48.2, 3], // Gold
      [3.0, 50.2, 2],
      [-1.4, 52.2, 0],
      [1.9, 54.2, 1],
      [-2.9, 56.2, 2],
      [-0.1, 58.2, 3], // Gold
      [2.5, 60.2, 0],
      [-1.7, 62.2, 1],
      [0.9, 64.2, 2],
      [-2.8, 66.2, 0],
      [2.3, 68.2, 3], // Gold
      [-0.6, 70.2, 1],
      [2.9, 72.2, 2],
      [-2.2, 74.2, 0],
      [1.2, 76.2, 1],
      [-0.3, 78.2, 3], // Gold
      [-3.0, 80.2, 2],
      [2.4, 82.2, 0],
      [-1.5, 84.3, 1],
      [0.7, 86.5, 3], // Final summit Gold
    ];
    const maxSpots = layoutCoords.length;

    // Extract single gem geometry (bake scene transform)
    const gemMeshes: THREE.Mesh[] = [];
    gemGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) gemMeshes.push(obj as THREE.Mesh);
    });
    const gemGeo =
      mergeMeshesToVertexColorGeometry(gemMeshes, gemGltf.scene) ??
      new THREE.OctahedronGeometry(0.32, 0);
    // Strip vertex color on gem so per-instance color tints cleanly
    gemGeo.deleteAttribute('color');
    for (let i = 0; i < gemMeshes.length; i++) {
      gemMeshes[i].geometry.dispose();
      const mat = gemMeshes[i].material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    }

    // Merge all 22 sub-meshes of mole.glb into 1 single vertex-colored geometry!
    const moleMeshes: THREE.Mesh[] = [];
    moleGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) moleMeshes.push(obj as THREE.Mesh);
    });
    const moleGeo =
      mergeMeshesToVertexColorGeometry(moleMeshes, moleGltf.scene) ??
      new THREE.SphereGeometry(0.35, 10, 8);
    for (let i = 0; i < moleMeshes.length; i++) {
      moleMeshes[i].geometry.dispose();
      const mat = moleMeshes[i].material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    }

    // Instanced Gems (1 draw call)
    const gemMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      emissive: 0x334155,
      emissiveIntensity: 0.35,
      gradientMap,
    });
    this.gemInstanced = new THREE.InstancedMesh(gemGeo, gemMat, maxSpots);
    this.gemInstanced.frustumCulled = false;
    this.gemInstanced.count = 0;
    this.group.add(this.gemInstanced);

    // Instanced Halos (1 draw call)
    const haloGeo = new THREE.TorusGeometry(0.42, 0.032, 6, 16);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.haloInstanced = new THREE.InstancedMesh(haloGeo, haloMat, maxSpots);
    this.haloInstanced.frustumCulled = false;
    this.haloInstanced.count = 0;
    this.group.add(this.haloInstanced);

    // Instanced Burrow Holes & Rims (2 draw calls)
    const holeGeo = new THREE.CircleGeometry(0.42, 14);
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x1a100c });
    this.holeInstanced = new THREE.InstancedMesh(holeGeo, holeMat, maxSpots);
    this.holeInstanced.frustumCulled = false;
    this.holeInstanced.count = 0;
    this.holeInstanced.visible = false;
    this.group.add(this.holeInstanced);

    const rimGeo = new THREE.TorusGeometry(0.43, 0.10, 6, 14);
    const rimMat = new THREE.MeshToonMaterial({ color: 0x8b5a3c, gradientMap });
    this.rimInstanced = new THREE.InstancedMesh(rimGeo, rimMat, maxSpots);
    this.rimInstanced.frustumCulled = false;
    this.rimInstanced.count = 0;
    this.rimInstanced.visible = false;
    this.group.add(this.rimInstanced);

    // Instanced Warning Rings (1 draw call)
    const warnRingGeo = new THREE.RingGeometry(0.48, 0.64, 16);
    const warnRingMat = new THREE.MeshBasicMaterial({
      color: 0xff2b4a,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    this.warnRingInstanced = new THREE.InstancedMesh(warnRingGeo, warnRingMat, maxSpots);
    this.warnRingInstanced.frustumCulled = false;
    this.warnRingInstanced.count = 0;
    this.warnRingInstanced.visible = false;
    this.group.add(this.warnRingInstanced);

    // Instanced Moles (1 draw call for ALL visible moles!)
    const moleMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap });
    this.moleInstanced = new THREE.InstancedMesh(moleGeo, moleMat, maxSpots);
    this.moleInstanced.frustumCulled = false;
    this.moleInstanced.count = 0;
    this.moleInstanced.visible = false;
    this.group.add(this.moleInstanced);

    for (let i = 0; i < layoutCoords.length; i++) {
      const [x, y, themeIdx] = layoutCoords[i];
      const theme = GEM_THEMES[themeIdx];
      this.spots.push({
        id: i + 1,
        x,
        y,
        points: theme.points,
        colorHex: theme.color,
        baseScale: theme.scale,
        phase: i * 0.85,
        state: 'gem',
        cycleTimer: 0,
        emergeAmount: 0,
        popSoundPlayed: false,
      });
    }
  }

  public reset(): void {
    this._gemsCollected = 0;
    this._activePoppedMoles = 0;
    for (let i = 0; i < this.spots.length; i++) {
      const s = this.spots[i];
      s.state = 'gem';
      s.cycleTimer = 0;
      s.emergeAmount = 0;
      s.popSoundPlayed = false;
    }

    if (this.holeInstanced) {
      this.holeInstanced.count = 0;
      this.holeInstanced.visible = false;
    }
    if (this.rimInstanced) {
      this.rimInstanced.count = 0;
      this.rimInstanced.visible = false;
    }
    if (this.warnRingInstanced) {
      this.warnRingInstanced.count = 0;
      this.warnRingInstanced.visible = false;
    }
    if (this.moleInstanced) {
      this.moleInstanced.count = 0;
      this.moleInstanced.visible = false;
    }

    for (let i = 0; i < this.sparklePool.length; i++) {
      this.sparklePool[i].active = false;
    }
    this.sparkleInstanced.count = 0;
    this.sparkleInstanced.visible = false;
  }

  public get totalGems(): number {
    return this.spots.length;
  }

  public get gemsCollected(): number {
    return this._gemsCollected;
  }

  public get activePoppedMoles(): number {
    return this._activePoppedMoles;
  }

  public spawnGemSparkles(x: number, y: number, z: number, colorHex: number): void {
    let spawned = 0;
    for (let i = 0; i < this.sparklePool.length && spawned < 18; i++) {
      const p = this.sparklePool[i];
      if (p.active) continue;
      p.active = true;
      p.px = x;
      p.py = y;
      p.pz = z;
      const angle = (spawned / 18) * Math.PI * 2 + Math.random() * 0.35;
      const speed = 2.0 + Math.random() * 3.2;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed + 1.2;
      p.vz = 1.0 + Math.random() * 2.4;
      p.rx = Math.random() * 6;
      p.ry = Math.random() * 6;
      p.rz = Math.random() * 6;
      p.rvx = (Math.random() - 0.5) * 14;
      p.rvy = (Math.random() - 0.5) * 14;
      p.rvz = (Math.random() - 0.5) * 14;
      p.baseScale = 0.7 + Math.random() * 0.75;
      p.life = 0;
      p.maxLife = 0.48 + Math.random() * 0.25;
      p.colorHex = spawned % 3 === 0 ? 0xffffff : colorHex;
      spawned++;
    }
  }

  private updateSparkles(dt: number): void {
    let activeCount = 0;
    for (let i = 0; i < this.sparklePool.length; i++) {
      const p = this.sparklePool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy -= 5.2 * dt;
      p.px += p.vx * dt;
      p.py += p.vy * dt;
      p.pz += p.vz * dt;
      p.rx += p.rvx * dt;
      p.ry += p.rvy * dt;
      p.rz += p.rvz * dt;
      const s = p.baseScale * Math.max(0.01, 1 - p.life / p.maxLife);
      this.dummy.position.set(p.px, p.py, p.pz);
      this.dummy.rotation.set(p.rx, p.ry, p.rz);
      this.dummy.scale.setScalar(s);
      this.dummy.updateMatrix();
      this.sparkleInstanced.setMatrixAt(activeCount, this.dummy.matrix);
      this.tmpColor.setHex(p.colorHex);
      this.sparkleInstanced.setColorAt(activeCount, this.tmpColor);
      activeCount++;
    }
    this.sparkleInstanced.count = activeCount;
    this.sparkleInstanced.visible = activeCount > 0;
    if (activeCount > 0) {
      this.sparkleInstanced.instanceMatrix.needsUpdate = true;
      if (this.sparkleInstanced.instanceColor) {
        this.sparkleInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  public update(
    dt: number,
    elapsed: number,
    gameplayActive: boolean,
    playerX: number,
    playerY: number,
    onGemCollected: (x: number, y: number, points: number, colorHex: number) => void,
    onMolePop: () => void,
    onMoleHit: () => void,
  ): void {
    const playerCenterY = playerY + 0.85;
    let gemCount = 0;
    let burrowCount = 0;
    let warnCount = 0;
    let moleCount = 0;
    let poppedMoles = 0;

    for (let i = 0; i < this.spots.length; i++) {
      const s = this.spots[i];
      const distY = Math.abs(s.y - playerY);
      const inView = distY <= VISIBLE_RANGE_Y;

      if (s.state === 'gem') {
        // Check pickup collision with player (only when close)
        if (gameplayActive && distY < 2.2) {
          const dx = s.x - playerX;
          const dy = s.y - playerCenterY;
          const pickupRadius = 0.88;
          if (dx * dx + dy * dy < pickupRadius * pickupRadius) {
            s.state = 'mole_trap';
            s.cycleTimer = 0;
            s.emergeAmount = 0;
            s.popSoundPlayed = false;
            this._gemsCollected++;

            this.spawnGemSparkles(s.x, s.y, CLIFF_CONSTANTS.PLAYER_Z + 0.12, s.colorHex);
            onGemCollected(s.x, s.y, s.points, s.colorHex);
            // Fall through to render newly created burrow below
          }
        }

        if (s.state === 'gem') {
          if (inView && this.gemInstanced && this.haloInstanced) {
            const bobY = s.y + Math.sin(elapsed * 3.2 + s.phase) * 0.11;
            const z = CLIFF_CONSTANTS.PLAYER_Z + 0.04;

            this.dummy.position.set(s.x, bobY, z);
            this.dummy.rotation.set(0, elapsed * 2.3 + s.phase, 0);
            this.dummy.scale.setScalar(s.baseScale);
            this.dummy.updateMatrix();
            this.gemInstanced.setMatrixAt(gemCount, this.dummy.matrix);
            this.tmpColor.setHex(s.colorHex);
            this.gemInstanced.setColorAt(gemCount, this.tmpColor);

            const pulse = 0.94 + Math.sin(elapsed * 4.5 + s.phase) * 0.08;
            this.dummy.rotation.set(0, 0, -elapsed * 1.8 + s.phase);
            this.dummy.scale.setScalar(pulse * s.baseScale);
            this.dummy.updateMatrix();
            this.haloInstanced.setMatrixAt(gemCount, this.dummy.matrix);
            this.haloInstanced.setColorAt(gemCount, this.tmpColor);
            gemCount++;
          }
          continue;
        }
      }

      // ---- Mole Trap 2-Second Cycle ----
      if (gameplayActive) {
        s.cycleTimer += dt;
        if (s.cycleTimer >= MOLE_CYCLE_PERIOD) {
          s.cycleTimer -= MOLE_CYCLE_PERIOD;
          s.popSoundPlayed = false;
        }
      }

      let bx = s.x;
      let by = s.y;
      const bz = CLIFF_CONSTANTS.CLIFF_Z + 0.03;

      if (s.cycleTimer < MOLE_TELEGRAPH_START) {
        s.emergeAmount = 0;
      } else if (s.cycleTimer < MOLE_POP_START) {
        const tProg = (s.cycleTimer - MOLE_TELEGRAPH_START) / (MOLE_POP_START - MOLE_TELEGRAPH_START);
        s.emergeAmount = 0;

        if (inView) {
          bx = s.x + Math.sin(elapsed * 58 + s.phase) * 0.045;
          by = s.y + Math.cos(elapsed * 52 + s.phase) * 0.03;

          if (this.warnRingInstanced) {
            const ringScale = 0.92 + Math.sin(tProg * Math.PI * 3) * 0.16;
            this.dummy.position.set(bx, by, bz + 0.05);
            this.dummy.rotation.set(0, 0, 0);
            this.dummy.scale.setScalar(ringScale);
            this.dummy.updateMatrix();
            this.warnRingInstanced.setMatrixAt(warnCount++, this.dummy.matrix);
          }

          if (this.moleInstanced) {
            this.dummy.position.set(bx, by, bz - 0.22 + tProg * 0.14);
            this.dummy.rotation.set(0, 0, 0);
            this.dummy.scale.setScalar(0.55 + tProg * 0.2);
            this.dummy.updateMatrix();
            this.moleInstanced.setMatrixAt(moleCount++, this.dummy.matrix);
          }
        }
      } else {
        const popElapsed = s.cycleTimer - MOLE_POP_START;
        const inTime = 0.12;
        const outTime = 0.14;
        let emerge = 1;
        if (popElapsed < inTime) {
          const u = popElapsed / inTime;
          emerge = 1 - (1 - u) * (1 - u);
        } else if (popElapsed > MOLE_POP_DURATION - outTime) {
          const u = Math.max(0, (MOLE_POP_DURATION - popElapsed) / outTime);
          emerge = u * u;
        }
        s.emergeAmount = emerge;
        if (emerge > 0.35) poppedMoles++;

        if (!s.popSoundPlayed && gameplayActive) {
          s.popSoundPlayed = true;
          if (distY < 11.5) {
            onMolePop();
          }
        }

        if (inView) {
          if (this.warnRingInstanced) {
            this.dummy.position.set(bx, by, bz + 0.05);
            this.dummy.rotation.set(0, 0, 0);
            this.dummy.scale.setScalar(1.06 + Math.sin(elapsed * 26) * 0.08);
            this.dummy.updateMatrix();
            this.warnRingInstanced.setMatrixAt(warnCount++, this.dummy.matrix);
          }

          if (this.moleInstanced && emerge > 0.02) {
            this.dummy.position.set(bx, by, bz + THREE.MathUtils.lerp(-0.20, 0.48, emerge));
            this.dummy.rotation.set(
              0,
              Math.sin(elapsed * 16 + s.phase) * 0.16,
              Math.sin(elapsed * 22 + s.phase) * 0.12,
            );
            this.dummy.scale.setScalar(0.68 + 0.34 * emerge);
            this.dummy.updateMatrix();
            this.moleInstanced.setMatrixAt(moleCount++, this.dummy.matrix);
          }
        }

        // Damage check when mole is popped out
        if (gameplayActive && emerge > 0.35 && distY < 2.2) {
          const dx = s.x - playerX;
          const dy = s.y - playerCenterY;
          const hitRadius = 0.70;
          if (dx * dx + dy * dy < hitRadius * hitRadius) {
            onMoleHit();
          }
        }
      }

      if (inView && this.holeInstanced && this.rimInstanced) {
        this.dummy.position.set(bx, by, bz + 0.01);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.holeInstanced.setMatrixAt(burrowCount, this.dummy.matrix);

        this.dummy.position.set(bx, by, bz + 0.03);
        this.dummy.updateMatrix();
        this.rimInstanced.setMatrixAt(burrowCount, this.dummy.matrix);
        burrowCount++;
      }
    }

    this._activePoppedMoles = poppedMoles;

    if (this.gemInstanced) {
      this.gemInstanced.count = gemCount;
      this.gemInstanced.visible = gemCount > 0;
      if (gemCount > 0) {
        this.gemInstanced.instanceMatrix.needsUpdate = true;
        if (this.gemInstanced.instanceColor) this.gemInstanced.instanceColor.needsUpdate = true;
      }
    }
    if (this.haloInstanced) {
      this.haloInstanced.count = gemCount;
      this.haloInstanced.visible = gemCount > 0;
      if (gemCount > 0) {
        this.haloInstanced.instanceMatrix.needsUpdate = true;
        if (this.haloInstanced.instanceColor) this.haloInstanced.instanceColor.needsUpdate = true;
      }
    }
    if (this.holeInstanced) {
      this.holeInstanced.count = burrowCount;
      this.holeInstanced.visible = burrowCount > 0;
      if (burrowCount > 0) this.holeInstanced.instanceMatrix.needsUpdate = true;
    }
    if (this.rimInstanced) {
      this.rimInstanced.count = burrowCount;
      this.rimInstanced.visible = burrowCount > 0;
      if (burrowCount > 0) this.rimInstanced.instanceMatrix.needsUpdate = true;
    }
    if (this.warnRingInstanced) {
      this.warnRingInstanced.count = warnCount;
      this.warnRingInstanced.visible = warnCount > 0;
      if (warnCount > 0) this.warnRingInstanced.instanceMatrix.needsUpdate = true;
    }
    if (this.moleInstanced) {
      this.moleInstanced.count = moleCount;
      this.moleInstanced.visible = moleCount > 0;
      if (moleCount > 0) this.moleInstanced.instanceMatrix.needsUpdate = true;
    }

    this.updateSparkles(dt);
  }
}
