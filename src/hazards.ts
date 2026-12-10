import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CLIFF_CONSTANTS, DifficultyConfig } from './types';

export interface RockHazard {
  id: number;
  active: boolean;
  x: number;
  y: number;
  radius: number;
  speed: number;
  state: 'warning' | 'falling';
  warningTotal: number;
  warningLeft: number;
  rotSpeedX: number;
  rotSpeedY: number;
  rotSpeedZ: number;
  warnGroup: THREE.Group;
  warnBeamMat: THREE.MeshBasicMaterial;
  warnCoreMat: THREE.MeshBasicMaterial;
  warnBadge: THREE.Mesh;
  boulderMesh: THREE.Object3D;
  shadowMesh: THREE.Mesh;
  hitPlayer: boolean;
}

interface InstancedParticle {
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
  gravity: number;
}

const MAX_POOLED_HAZARDS = 12;
const MAX_DEBRIS = 48;
const MAX_CONFETTI = 160;
const CONFETTI_COLORS = [0xff2a85, 0x00d4ff, 0xffd426, 0xa6f72e, 0xffffff, 0xff8fab];

function createWarningBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  // Red warning triangle with white border
  ctx.beginPath();
  ctx.moveTo(64, 12);
  ctx.lineTo(116, 108);
  ctx.lineTo(12, 108);
  ctx.closePath();
  ctx.fillStyle = '#ff2244';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#ffffff';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Exclamation mark
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(57, 42, 14, 34);
  ctx.beginPath();
  ctx.arc(64, 91, 8, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class HazardManager {
  public readonly hazards: RockHazard[] = [];
  private readonly pool: RockHazard[] = [];
  private readonly scene: THREE.Scene;
  private readonly group = new THREE.Group();

  private warnBadgeTex: THREE.CanvasTexture;
  private beamGeo: THREE.PlaneGeometry;
  private coreGeo: THREE.PlaneGeometry;
  private badgeGeo: THREE.PlaneGeometry;
  private shadowGeo: THREE.CircleGeometry;
  private sharedBadgeMat: THREE.MeshBasicMaterial;
  private sharedShadowMat: THREE.MeshBasicMaterial;

  // Instanced particle pools (1 draw call each, zero per-frame allocations)
  private debrisInstanced: THREE.InstancedMesh;
  private debrisPool: InstancedParticle[] = [];
  private confettiInstanced: THREE.InstancedMesh;
  private confettiPool: InstancedParticle[] = [];
  private readonly dummy = new THREE.Object3D();

  private spawnTimer = 0.8;
  private nextId = 1;

  constructor(scene: THREE.Scene, gradientMap: THREE.DataTexture) {
    this.scene = scene;
    this.scene.add(this.group);
    this.warnBadgeTex = createWarningBadgeTexture();
    this.beamGeo = new THREE.PlaneGeometry(0.95, 24);
    this.coreGeo = new THREE.PlaneGeometry(0.16, 24);
    this.badgeGeo = new THREE.PlaneGeometry(1.05, 1.05);
    this.shadowGeo = new THREE.CircleGeometry(0.75, 12);

    this.sharedBadgeMat = new THREE.MeshBasicMaterial({
      map: this.warnBadgeTex,
      transparent: true,
      depthWrite: false,
    });
    this.sharedShadowMat = new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });

    // Debris InstancedMesh
    const debrisGeo = new THREE.DodecahedronGeometry(0.18, 0);
    const debrisMat = new THREE.MeshToonMaterial({ color: 0x64748b, gradientMap });
    this.debrisInstanced = new THREE.InstancedMesh(debrisGeo, debrisMat, MAX_DEBRIS);
    this.debrisInstanced.frustumCulled = false;
    this.debrisInstanced.count = 0;
    this.debrisInstanced.visible = false;
    this.group.add(this.debrisInstanced);

    for (let i = 0; i < MAX_DEBRIS; i++) {
      this.debrisPool.push({
        active: false,
        px: 0, py: 0, pz: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        rvx: 0, rvy: 0, rvz: 0,
        baseScale: 1,
        life: 0,
        maxLife: 1,
        gravity: 16,
      });
    }

    // Confetti / Sparkle InstancedMesh
    const confettiGeo = new THREE.PlaneGeometry(0.26, 0.26);
    const confettiMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.confettiInstanced = new THREE.InstancedMesh(confettiGeo, confettiMat, MAX_CONFETTI);
    this.confettiInstanced.frustumCulled = false;
    this.confettiInstanced.count = 0;
    this.confettiInstanced.visible = false;
    const tmpCol = new THREE.Color();
    for (let i = 0; i < MAX_CONFETTI; i++) {
      tmpCol.setHex(CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
      this.confettiInstanced.setColorAt(i, tmpCol);
      this.confettiPool.push({
        active: false,
        px: 0, py: 0, pz: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        rvx: 0, rvy: 0, rvz: 0,
        baseScale: 1,
        life: 0,
        maxLife: 1,
        gravity: 3.4,
      });
    }
    if (this.confettiInstanced.instanceColor) {
      this.confettiInstanced.instanceColor.needsUpdate = true;
    }
    this.group.add(this.confettiInstanced);
  }

  public async load(
    loader: GLTFLoader,
    texLoader: THREE.TextureLoader,
    gradientMap: THREE.DataTexture,
  ): Promise<void> {
    const [boulderGltf, boulderTex] = await Promise.all([
      loader.loadAsync('assets/models/boulder.glb'),
      texLoader.loadAsync('assets/textures/boulder_rock.png'),
    ]);
    boulderTex.colorSpace = THREE.SRGBColorSpace;
    boulderTex.wrapS = THREE.RepeatWrapping;
    boulderTex.wrapT = THREE.RepeatWrapping;
    boulderTex.minFilter = THREE.LinearMipmapNearestFilter;

    const rockMat = new THREE.MeshToonMaterial({
      map: boulderTex,
      color: new THREE.Color(0xcbd5e1),
      gradientMap,
    });

    // Boulders already project a lightweight drop-shadow disc on the cliff wall, so skip castShadow
    boulderGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.material = rockMat;
        m.castShadow = false;
        m.receiveShadow = false;
      }
    });

    // Pre-build reusable hazard pool so zero meshes/materials are allocated during gameplay
    for (let i = 0; i < MAX_POOLED_HAZARDS; i++) {
      const warnGroup = new THREE.Group();
      const warnBeamMat = new THREE.MeshBasicMaterial({
        color: 0xff002b,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beam = new THREE.Mesh(this.beamGeo, warnBeamMat);
      beam.position.set(0, 0, 0.08);
      warnGroup.add(beam);

      const warnCoreMat = new THREE.MeshBasicMaterial({
        color: 0xff4d6d,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const core = new THREE.Mesh(this.coreGeo, warnCoreMat);
      core.position.set(0, 0, 0.10);
      warnGroup.add(core);

      const warnBadge = new THREE.Mesh(this.badgeGeo, this.sharedBadgeMat);
      warnBadge.position.set(0, 2.1, 0.25);
      warnGroup.add(warnBadge);
      warnGroup.visible = false;
      this.group.add(warnGroup);

      const boulderMesh = boulderGltf.scene.clone(true);
      boulderMesh.visible = false;
      this.group.add(boulderMesh);

      const shadowMesh = new THREE.Mesh(this.shadowGeo, this.sharedShadowMat);
      shadowMesh.visible = false;
      this.group.add(shadowMesh);

      this.pool.push({
        id: 0,
        active: false,
        x: 0,
        y: 0,
        radius: 0.75,
        speed: 15,
        state: 'warning',
        warningTotal: 1,
        warningLeft: 1,
        rotSpeedX: 0,
        rotSpeedY: 0,
        rotSpeedZ: 0,
        warnGroup,
        warnBeamMat,
        warnCoreMat,
        warnBadge,
        boulderMesh,
        shadowMesh,
        hitPlayer: false,
      });
    }
  }

  public clear(): void {
    for (let i = 0; i < this.hazards.length; i++) {
      this.releaseHazard(this.hazards[i]);
    }
    this.hazards.length = 0;

    for (let i = 0; i < this.debrisPool.length; i++) {
      this.debrisPool[i].active = false;
    }
    this.debrisInstanced.count = 0;
    this.debrisInstanced.visible = false;

    for (let i = 0; i < this.confettiPool.length; i++) {
      this.confettiPool[i].active = false;
    }
    this.confettiInstanced.count = 0;
    this.confettiInstanced.visible = false;
    this.spawnTimer = 0.65;
  }

  private acquireHazard(): RockHazard | null {
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active) {
        this.pool[i].active = true;
        return this.pool[i];
      }
    }
    return null;
  }

  private releaseHazard(h: RockHazard): void {
    h.active = false;
    h.warnGroup.visible = false;
    h.boulderMesh.visible = false;
    h.shadowMesh.visible = false;
  }

  public getNearestDangerDirection(playerX: number): number {
    let closestDx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < this.hazards.length; i++) {
      const h = this.hazards[i];
      const dist = Math.abs(h.x - playerX);
      if (dist < bestDist) {
        bestDist = dist;
        closestDx = h.x - playerX;
      }
    }
    if (bestDist > 2.2) {
      return playerX >= 0 ? -1 : 1;
    }
    if (Math.abs(closestDx) < 0.15) {
      return playerX >= 0 ? -1 : 1;
    }
    return closestDx > 0 ? -1 : 1;
  }

  private pickSpawnX(playerX: number, diff: DifficultyConfig): number {
    const halfW = CLIFF_CONSTANTS.HALF_PLAY_WIDTH - 0.15;
    for (let attempt = 0; attempt < 8; attempt++) {
      let x: number;
      if (attempt === 0 && Math.random() < diff.aimedBias) {
        x = THREE.MathUtils.clamp(playerX + (Math.random() - 0.5) * 1.4, -halfW, halfW);
      } else {
        x = (Math.random() * 2 - 1) * halfW;
      }
      let tooClose = false;
      for (let i = 0; i < this.hazards.length; i++) {
        const h = this.hazards[i];
        if (h.state === 'warning' && Math.abs(h.x - x) < 1.55) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) return x;
    }
    return (Math.random() * 2 - 1) * halfW;
  }

  private spawnHazard(playerX: number, playerY: number, diff: DifficultyConfig, onWarn: () => void): void {
    const h = this.acquireHazard();
    if (!h) return;

    const x = this.pickSpawnX(playerX, diff);
    const radius = diff.rockRadius * (0.9 + Math.random() * 0.22);
    const startY = Math.min(CLIFF_CONSTANTS.SUMMIT_HEIGHT + 9.5, playerY + 13.5);

    h.id = this.nextId++;
    h.x = x;
    h.y = startY;
    h.radius = radius;
    h.speed = diff.rockSpeed * (0.94 + Math.random() * 0.14);
    h.state = 'warning';
    h.warningTotal = diff.warningTime;
    h.warningLeft = diff.warningTime;
    h.rotSpeedX = (Math.random() - 0.5) * 7;
    h.rotSpeedY = (Math.random() - 0.5) * 6;
    h.rotSpeedZ = (Math.random() - 0.5) * 8;
    h.hitPlayer = false;

    h.warnGroup.position.set(x, playerY + 2.5, CLIFF_CONSTANTS.CLIFF_Z);
    h.warnGroup.visible = true;
    h.warnBadge.visible = true;
    h.warnBeamMat.opacity = 0.42;
    h.warnCoreMat.opacity = 0.95;

    h.boulderMesh.scale.setScalar(radius / 0.85);
    h.boulderMesh.position.set(x, startY, CLIFF_CONSTANTS.PLAYER_Z + 0.12);
    h.boulderMesh.rotation.set(0, 0, 0);
    h.boulderMesh.visible = false;

    h.shadowMesh.scale.setScalar(radius / 0.72);
    h.shadowMesh.position.set(x, startY, CLIFF_CONSTANTS.CLIFF_Z + 0.07);
    h.shadowMesh.visible = false;

    this.hazards.push(h);
    onWarn();
  }

  public spawnRockShatter(x: number, y: number, z: number): void {
    let spawned = 0;
    for (let i = 0; i < this.debrisPool.length && spawned < 12; i++) {
      const p = this.debrisPool[i];
      if (p.active) continue;
      p.active = true;
      p.px = x;
      p.py = y;
      p.pz = z;
      p.vx = (Math.random() - 0.5) * 7.5;
      p.vy = 2.0 + Math.random() * 4.5;
      p.vz = 1.2 + Math.random() * 4.5;
      p.rx = Math.random() * 6;
      p.ry = Math.random() * 6;
      p.rz = Math.random() * 6;
      p.rvx = (Math.random() - 0.5) * 14;
      p.rvy = (Math.random() - 0.5) * 14;
      p.rvz = (Math.random() - 0.5) * 14;
      p.baseScale = 0.6 + Math.random() * 0.9;
      p.life = 0;
      p.maxLife = 0.7 + Math.random() * 0.4;
      p.gravity = 16.0;
      spawned++;
    }
  }

  public spawnSummitConfetti(x: number, y: number, z: number, count = 64): void {
    let spawned = 0;
    for (let i = 0; i < this.confettiPool.length && spawned < count; i++) {
      const p = this.confettiPool[i];
      if (p.active) continue;
      p.active = true;
      p.px = x + (Math.random() - 0.5) * 3.8;
      p.py = y + 0.8 + Math.random() * 2.2;
      p.pz = z + (Math.random() - 0.5) * 2.4;
      const angle = Math.random() * Math.PI * 2;
      const spread = 1.4 + Math.random() * 3.6;
      p.vx = Math.cos(angle) * spread;
      p.vy = 3.8 + Math.random() * 5.2;
      p.vz = Math.sin(angle) * spread;
      p.rx = Math.random() * 6;
      p.ry = Math.random() * 6;
      p.rz = Math.random() * 6;
      p.rvx = (Math.random() - 0.5) * 11;
      p.rvy = (Math.random() - 0.5) * 11;
      p.rvz = (Math.random() - 0.5) * 11;
      p.baseScale = 0.75 + Math.random() * 0.75;
      p.life = 0;
      p.maxLife = 2.0 + Math.random() * 1.4;
      p.gravity = 3.2;
      spawned++;
    }
  }

  private updateParticlePool(
    pool: InstancedParticle[],
    instanced: THREE.InstancedMesh,
    dt: number,
  ): void {
    let activeCount = 0;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy -= p.gravity * dt;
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
      instanced.setMatrixAt(activeCount++, this.dummy.matrix);
    }
    instanced.count = activeCount;
    instanced.visible = activeCount > 0;
    if (activeCount > 0) {
      instanced.instanceMatrix.needsUpdate = true;
    }
  }

  public update(
    dt: number,
    elapsed: number,
    spawningEnabled: boolean,
    playerX: number,
    playerY: number,
    diff: DifficultyConfig,
    onWarn: () => void,
    onPlayerHit: (hazard: RockHazard) => void,
  ): void {
    // ---- Spawn scheduler ----
    if (spawningEnabled && playerY < CLIFF_CONSTANTS.SUMMIT_HEIGHT - 1.5) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.hazards.length < diff.maxActiveRocks) {
        this.spawnHazard(playerX, playerY, diff, onWarn);
        const progress = THREE.MathUtils.clamp(playerY / CLIFF_CONSTANTS.SUMMIT_HEIGHT, 0, 1);
        const interval = THREE.MathUtils.lerp(diff.spawnInterval, diff.minSpawnInterval, progress);
        this.spawnTimer = interval * (0.85 + Math.random() * 0.3);
      }
    }

    // ---- Update hazards ----
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.state === 'warning') {
        h.warningLeft -= dt;
        h.warnGroup.position.y = playerY + 2.5;
        const urgency = 1 - Math.max(0, h.warningLeft / h.warningTotal);
        const pulseSpeed = 10 + urgency * 24;
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * pulseSpeed);
        h.warnBeamMat.opacity = 0.22 + pulse * (0.28 + urgency * 0.22);
        h.warnCoreMat.opacity = 0.55 + pulse * 0.45;
        const badgeScale = 0.85 + pulse * 0.28 + urgency * 0.2;
        h.warnBadge.scale.setScalar(badgeScale);

        if (h.warningLeft <= 0) {
          h.state = 'falling';
          h.y = Math.min(CLIFF_CONSTANTS.SUMMIT_HEIGHT + 9.0, playerY + 13.5);
          h.boulderMesh.position.set(h.x, h.y, CLIFF_CONSTANTS.PLAYER_Z + 0.12);
          h.boulderMesh.visible = true;
          h.shadowMesh.position.set(h.x, h.y, CLIFF_CONSTANTS.CLIFF_Z + 0.07);
          h.shadowMesh.visible = true;
          h.warnBadge.visible = false;
          h.warnBeamMat.opacity = 0.16;
          h.warnCoreMat.opacity = 0.3;
        }
      } else {
        h.y -= h.speed * dt;
        h.boulderMesh.position.y = h.y;
        h.boulderMesh.rotation.x += h.rotSpeedX * dt;
        h.boulderMesh.rotation.y += h.rotSpeedY * dt;
        h.boulderMesh.rotation.z += h.rotSpeedZ * dt;
        h.shadowMesh.position.y = h.y;
        if (h.warnGroup.visible) {
          h.warnBeamMat.opacity = Math.max(0, h.warnBeamMat.opacity - dt * 0.35);
          h.warnCoreMat.opacity = Math.max(0, h.warnCoreMat.opacity - dt * 0.6);
          if (h.warnBeamMat.opacity <= 0.005 && h.warnCoreMat.opacity <= 0.005) {
            h.warnGroup.visible = false;
          }
        }

        // Collision check against climber torso center (playerY + 0.85)
        if (!h.hitPlayer && spawningEnabled) {
          const dx = h.x - playerX;
          const dy = h.y - (playerY + 0.85);
          const hitDist = h.radius * 0.76 + 0.38;
          if (dx * dx + dy * dy < hitDist * hitDist) {
            h.hitPlayer = true;
            this.spawnRockShatter(h.x, h.y, CLIFF_CONSTANTS.PLAYER_Z + 0.2);
            onPlayerHit(h);
            this.releaseHazard(h);
            this.hazards.splice(i, 1);
            continue;
          }
        }

        if (h.y < Math.min(-4, playerY - 12)) {
          this.releaseHazard(h);
          this.hazards.splice(i, 1);
        }
      }
    }

    // ---- Update instanced particles ----
    this.updateParticlePool(this.debrisPool, this.debrisInstanced, dt);
    this.updateParticlePool(this.confettiPool, this.confettiInstanced, dt);
  }
}
