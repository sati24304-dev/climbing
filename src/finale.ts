import * as THREE from 'three';
import { CLIFF_CONSTANTS } from './types';

interface FinaleParticle {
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
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  twinkle: boolean;
}

interface SpotlightRig {
  pivot: THREE.Group;
  mat: THREE.MeshBasicMaterial;
  baseYaw: number;
  basePitch: number;
  sweepAmp: number;
  sweepFreq: number;
  phase: number;
}

interface PulseRingRig {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
  active: boolean;
}

const MAX_CONFETTI = 340;
const MAX_STARS = 120;
const MAX_SPARKLES = 150;
const MAX_STREAMERS = 72;

const CONCERT_PALETTE = [
  0xff2a85, // Vibrant neon pink
  0x00d4ff, // Electric cyan
  0xffd426, // Stage gold
  0xa6f72e, // Neon lime
  0xc084fc, // Concert violet
  0xff6b9d, // Coral rose
  0xffffff, // Pure spotlight white
  0x38bdf8, // Sky sparkle
];

const STAR_PALETTE = [0xffd426, 0xffffff, 0xff5ca8, 0x7ef2ff, 0xfef08a];

function createStarShapeGeometry(points: number, outerR: number, innerR: number): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  const step = Math.PI / points;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = i * step - Math.PI * 0.5;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function createWavyStreamerGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(0.13, 1.35, 1, 6);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = (y / 1.35 + 0.5) * Math.PI * 2.2;
    pos.setZ(i, Math.sin(t) * 0.14);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createSpotlightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.34)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStageFloorTexture(): THREE.CanvasTexture {
  const size = 256;
  const half = size * 0.5;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Soft radial neon stage glow
  const bgGrad = ctx.createRadialGradient(half, half, 8, half, half, half);
  bgGrad.addColorStop(0.0, 'rgba(255, 245, 180, 0.85)');
  bgGrad.addColorStop(0.32, 'rgba(255, 42, 133, 0.42)');
  bgGrad.addColorStop(0.68, 'rgba(0, 212, 255, 0.24)');
  bgGrad.addColorStop(1.0, 'rgba(0, 212, 255, 0.0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Crisp glowing outer concert rings
  ctx.strokeStyle = 'rgba(255, 212, 38, 0.92)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(half, half, half - 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0, 212, 255, 0.85)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(half, half, half - 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center 5-point stage star emblem
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 64 : 28;
    const angle = (i * Math.PI) / 5 - Math.PI * 0.5;
    const x = half + Math.cos(angle) * r;
    const y = half + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 253, 224, 0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 4;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEmptyPool(count: number): FinaleParticle[] {
  const pool: FinaleParticle[] = [];
  for (let i = 0; i < count; i++) {
    pool.push({
      active: false,
      px: 0,
      py: 0,
      pz: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      rvx: 0,
      rvy: 0,
      rvz: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      life: 0,
      maxLife: 1,
      gravity: 3,
      drag: 0.98,
      swayAmp: 0,
      swayFreq: 0,
      phase: 0,
      twinkle: false,
    });
  }
  return pool;
}

export class SummitFinaleEffects {
  private readonly group = new THREE.Group();
  private readonly dummy = new THREE.Object3D();

  // Instanced particle systems (4 draw calls total for 680+ particles)
  private confettiMesh: THREE.InstancedMesh;
  private confettiPool: FinaleParticle[];
  private starMesh: THREE.InstancedMesh;
  private starPool: FinaleParticle[];
  private sparkleMesh: THREE.InstancedMesh;
  private sparklePool: FinaleParticle[];
  private streamerMesh: THREE.InstancedMesh;
  private streamerPool: FinaleParticle[];

  // Stage glow & sweeping spotlights
  private stageFloorMesh: THREE.Mesh;
  private stageFloorMat: THREE.MeshBasicMaterial;
  private pulseRings: PulseRingRig[] = [];
  private spotlights: SpotlightRig[] = [];
  private stageLight: THREE.PointLight;

  // Runtime state
  private active = false;
  private centerX = 0;
  private centerY: number = CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.42;
  private centerZ = -1.35;
  private finaleTime = 0;
  private volleyTimer = 0;
  private showerTimer = 0;
  private pulseTimer = 0;
  private volleySide = 1;

  constructor(scene: THREE.Scene) {
    this.group.visible = false;
    scene.add(this.group);

    const tmpCol = new THREE.Color();

    // 1. Fluttering foil confetti (InstancedMesh)
    const confettiGeo = new THREE.PlaneGeometry(0.24, 0.14);
    const confettiMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    });
    this.confettiMesh = new THREE.InstancedMesh(confettiGeo, confettiMat, MAX_CONFETTI);
    this.confettiMesh.frustumCulled = false;
    this.confettiMesh.count = 0;
    this.confettiMesh.visible = false;
    this.confettiPool = createEmptyPool(MAX_CONFETTI);
    for (let i = 0; i < MAX_CONFETTI; i++) {
      tmpCol.setHex(CONCERT_PALETTE[i % CONCERT_PALETTE.length]);
      this.confettiMesh.setColorAt(i, tmpCol);
    }
    if (this.confettiMesh.instanceColor) this.confettiMesh.instanceColor.needsUpdate = true;
    this.group.add(this.confettiMesh);

    // 2. Shimmering 5-point stars (InstancedMesh)
    const starGeo = createStarShapeGeometry(5, 0.22, 0.095);
    const starMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    });
    this.starMesh = new THREE.InstancedMesh(starGeo, starMat, MAX_STARS);
    this.starMesh.frustumCulled = false;
    this.starMesh.count = 0;
    this.starMesh.visible = false;
    this.starPool = createEmptyPool(MAX_STARS);
    for (let i = 0; i < MAX_STARS; i++) {
      tmpCol.setHex(STAR_PALETTE[i % STAR_PALETTE.length]);
      this.starMesh.setColorAt(i, tmpCol);
    }
    if (this.starMesh.instanceColor) this.starMesh.instanceColor.needsUpdate = true;
    this.group.add(this.starMesh);

    // 3. Additive 4-point stage sparkle motes (InstancedMesh)
    const sparkleGeo = createStarShapeGeometry(4, 0.16, 0.036);
    const sparkleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.sparkleMesh = new THREE.InstancedMesh(sparkleGeo, sparkleMat, MAX_SPARKLES);
    this.sparkleMesh.frustumCulled = false;
    this.sparkleMesh.count = 0;
    this.sparkleMesh.visible = false;
    this.sparklePool = createEmptyPool(MAX_SPARKLES);
    for (let i = 0; i < MAX_SPARKLES; i++) {
      tmpCol.setHex(STAR_PALETTE[i % STAR_PALETTE.length]);
      this.sparkleMesh.setColorAt(i, tmpCol);
    }
    if (this.sparkleMesh.instanceColor) this.sparkleMesh.instanceColor.needsUpdate = true;
    this.group.add(this.sparkleMesh);

    // 4. Colorful wavy concert streamers / ribbons (InstancedMesh)
    const streamerGeo = createWavyStreamerGeometry();
    const streamerMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    });
    this.streamerMesh = new THREE.InstancedMesh(streamerGeo, streamerMat, MAX_STREAMERS);
    this.streamerMesh.frustumCulled = false;
    this.streamerMesh.count = 0;
    this.streamerMesh.visible = false;
    this.streamerPool = createEmptyPool(MAX_STREAMERS);
    for (let i = 0; i < MAX_STREAMERS; i++) {
      tmpCol.setHex(CONCERT_PALETTE[i % CONCERT_PALETTE.length]);
      this.streamerMesh.setColorAt(i, tmpCol);
    }
    if (this.streamerMesh.instanceColor) this.streamerMesh.instanceColor.needsUpdate = true;
    this.group.add(this.streamerMesh);

    // 5. Glowing Star Stage Floor Emblem
    const stageTex = createStageFloorTexture();
    this.stageFloorMat = new THREE.MeshBasicMaterial({
      map: stageTex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.stageFloorMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), this.stageFloorMat);
    this.stageFloorMesh.rotation.x = -Math.PI * 0.5;
    this.group.add(this.stageFloorMesh);

    // 6. Expanding Stage Beat Pulse Rings
    const ringGeo = new THREE.RingGeometry(0.88, 1.0, 32);
    const ringColors = [0xffd426, 0xff2a85];
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: ringColors[i],
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.visible = false;
      this.group.add(mesh);
      this.pulseRings.push({
        mesh,
        mat,
        age: 0,
        duration: 1.35,
        active: false,
      });
    }

    // 7. Sweeping Concert Spotlight Cones (4 additive volumetric beams)
    const beamTex = createSpotlightBeamTexture();
    const beamHeight = 13.5;
    const beamGeo = new THREE.ConeGeometry(1.75, beamHeight, 16, 1, true);
    // Shift geometry so origin is at the narrow emitter apex (y = 0) and cone extends upward along +Y
    beamGeo.translate(0, -beamHeight * 0.5, 0);
    beamGeo.rotateX(Math.PI);

    const beamDefs = [
      { ox: -4.2, oz: 0.6, color: 0xff2a85, yaw: 0.25, pitch: 0.34, amp: 0.26, freq: 1.45, phase: 0.0 },
      { ox: 4.2, oz: 0.6, color: 0x00d4ff, yaw: -0.25, pitch: -0.34, amp: 0.26, freq: 1.55, phase: 1.6 },
      { ox: -3.2, oz: -2.8, color: 0xffd426, yaw: 0.15, pitch: 0.24, amp: 0.22, freq: 1.25, phase: 3.1 },
      { ox: 3.2, oz: -2.8, color: 0xc084fc, yaw: -0.15, pitch: -0.24, amp: 0.22, freq: 1.35, phase: 4.5 },
    ];

    for (let i = 0; i < beamDefs.length; i++) {
      const d = beamDefs[i];
      const pivot = new THREE.Group();
      pivot.userData.ox = d.ox;
      pivot.userData.oz = d.oz;
      const mat = new THREE.MeshBasicMaterial({
        map: beamTex,
        color: d.color,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const cone = new THREE.Mesh(beamGeo, mat);
      pivot.add(cone);
      this.group.add(pivot);
      this.spotlights.push({
        pivot,
        mat,
        baseYaw: d.yaw,
        basePitch: d.pitch,
        sweepAmp: d.amp,
        sweepFreq: d.freq,
        phase: d.phase,
      });
    }

    // 8. Dynamic Stage Accent PointLight (active only during summit finale)
    this.stageLight = new THREE.PointLight(0xffe082, 0, 14, 2);
    this.group.add(this.stageLight);
  }

  public start(x: number, y: number, z: number): void {
    this.active = true;
    this.centerX = x;
    this.centerY = y;
    this.centerZ = z;
    this.finaleTime = 0;
    this.volleyTimer = 1.45;
    this.showerTimer = 0.08;
    this.pulseTimer = 1.1;
    this.volleySide = 1;

    this.clearPools();
    this.group.visible = true;

    // Anchor stage floor emblem & spotlights around the performer
    const floorY = CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.445;
    this.stageFloorMesh.position.set(x, floorY, z);
    this.stageFloorMesh.scale.setScalar(0.15);

    for (let i = 0; i < this.spotlights.length; i++) {
      const s = this.spotlights[i];
      const ox = s.pivot.userData.ox as number;
      const oz = s.pivot.userData.oz as number;
      s.pivot.position.set(x + ox, floorY - 0.05, z + oz);
    }

    this.stageLight.position.set(x, y + 2.35, z + 2.4);
    this.stageLight.intensity = 4.2;

    // Trigger immediate expanding stage pulse ring
    this.triggerPulseRing(0);

    // Grand Opening Concert Salvo: twin left/right stage cannons + star halo + sparkle fountain!
    this.spawnCannonBurst(-1, 88, 20);
    this.spawnCannonBurst(1, 88, 20);
    this.spawnStarHalo(56);
    this.spawnSparkleFountain(72);
    this.spawnOverheadShower(24);
  }

  public stop(): void {
    this.active = false;
    this.group.visible = false;
    this.stageLight.intensity = 0;
    this.clearPools();
  }

  private clearPools(): void {
    const pools = [this.confettiPool, this.starPool, this.sparklePool, this.streamerPool];
    for (let p = 0; p < pools.length; p++) {
      const pool = pools[p];
      for (let i = 0; i < pool.length; i++) {
        pool[i].active = false;
      }
    }
    this.confettiMesh.count = 0;
    this.confettiMesh.visible = false;
    this.starMesh.count = 0;
    this.starMesh.visible = false;
    this.sparkleMesh.count = 0;
    this.sparkleMesh.visible = false;
    this.streamerMesh.count = 0;
    this.streamerMesh.visible = false;
    for (let i = 0; i < this.pulseRings.length; i++) {
      this.pulseRings[i].active = false;
      this.pulseRings[i].mesh.visible = false;
    }
  }

  private triggerPulseRing(slotIndex?: number): void {
    const ring =
      slotIndex !== undefined
        ? this.pulseRings[slotIndex % this.pulseRings.length]
        : this.pulseRings.find((r) => !r.active) ?? this.pulseRings[0];
    ring.active = true;
    ring.age = 0;
    ring.mesh.position.set(this.centerX, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.455, this.centerZ);
    ring.mesh.scale.setScalar(0.5);
    ring.mat.opacity = 0.85;
    ring.mesh.visible = true;
  }

  private spawnCannonBurst(side: -1 | 1, confettiCount: number, streamerCount: number): void {
    const originX = this.centerX + side * 3.6;
    const originY = this.centerY + 0.45;
    const originZ = this.centerZ + 0.35;

    // Confetti cannon blast arcing inward & framing the performer + summit arch
    let spawned = 0;
    for (let i = 0; i < this.confettiPool.length && spawned < confettiCount; i++) {
      const p = this.confettiPool[i];
      if (p.active) continue;
      p.active = true;
      p.px = originX + (Math.random() - 0.5) * 0.8;
      p.py = originY + Math.random() * 0.6;
      p.pz = originZ + (Math.random() - 0.5) * 1.1;
      p.vx = -side * (2.2 + Math.random() * 4.2) + (Math.random() - 0.5) * 1.8;
      p.vy = 3.2 + Math.random() * 3.8;
      p.vz = (Math.random() - 0.5) * 3.8;
      p.rx = Math.random() * Math.PI * 2;
      p.ry = Math.random() * Math.PI * 2;
      p.rz = Math.random() * Math.PI * 2;
      p.rvx = (Math.random() - 0.5) * 14;
      p.rvy = (Math.random() - 0.5) * 14;
      p.rvz = (Math.random() - 0.5) * 12;
      const s = 0.8 + Math.random() * 0.85;
      p.scaleX = s;
      p.scaleY = s * (0.7 + Math.random() * 0.5);
      p.scaleZ = 1;
      p.life = 0;
      p.maxLife = 3.4 + Math.random() * 2.0;
      p.gravity = 2.05;
      p.drag = 0.962;
      p.swayAmp = 0.95 + Math.random() * 1.35;
      p.swayFreq = 3.2 + Math.random() * 2.8;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = false;
      spawned++;
    }

    // Long colorful concert streamers shooting across the sky
    let sSpawned = 0;
    for (let i = 0; i < this.streamerPool.length && sSpawned < streamerCount; i++) {
      const p = this.streamerPool[i];
      if (p.active) continue;
      p.active = true;
      p.px = originX + (Math.random() - 0.5) * 0.5;
      p.py = originY + 0.25 + Math.random() * 0.4;
      p.pz = originZ + (Math.random() - 0.5) * 0.8;
      p.vx = -side * (2.4 + Math.random() * 3.5) + (Math.random() - 0.5) * 1.3;
      p.vy = 3.6 + Math.random() * 3.4;
      p.vz = (Math.random() - 0.5) * 3.2;
      p.rx = (Math.random() - 0.5) * 1.6;
      p.ry = Math.random() * Math.PI * 2;
      p.rz = -side * (0.4 + Math.random() * 0.7);
      p.rvx = (Math.random() - 0.5) * 3.8;
      p.rvy = (Math.random() - 0.5) * 6.5;
      p.rvz = (Math.random() - 0.5) * 3.2;
      p.scaleX = 0.85 + Math.random() * 0.45;
      p.scaleY = 0.8 + Math.random() * 0.65;
      p.scaleZ = 1;
      p.life = 0;
      p.maxLife = 2.8 + Math.random() * 1.6;
      p.gravity = 2.65;
      p.drag = 0.972;
      p.swayAmp = 0.65 + Math.random() * 0.8;
      p.swayFreq = 2.6 + Math.random() * 2.0;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = false;
      sSpawned++;
    }
  }

  private spawnStarHalo(count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.starPool.length && spawned < count; i++) {
      const p = this.starPool[i];
      if (p.active) continue;
      p.active = true;
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.75 + Math.random() * 2.8;
      p.px = this.centerX + Math.cos(angle) * radius;
      p.py = this.centerY + 0.5 + Math.random() * 2.6;
      p.pz = this.centerZ + Math.sin(angle) * radius;
      const outSpeed = 1.0 + Math.random() * 2.1;
      p.vx = Math.cos(angle) * outSpeed;
      p.vy = 1.3 + Math.random() * 2.4;
      p.vz = Math.sin(angle) * outSpeed;
      p.rx = (Math.random() - 0.5) * 0.6;
      p.ry = Math.random() * Math.PI * 2;
      p.rz = Math.random() * Math.PI * 2;
      p.rvx = (Math.random() - 0.5) * 2.5;
      p.rvy = (Math.random() - 0.5) * 5.0;
      p.rvz = (Math.random() - 0.5) * 5.5;
      const s = 0.58 + Math.random() * 0.85;
      p.scaleX = s;
      p.scaleY = s;
      p.scaleZ = s;
      p.life = 0;
      p.maxLife = 2.0 + Math.random() * 1.4;
      p.gravity = 0.95;
      p.drag = 0.97;
      p.swayAmp = 0.45;
      p.swayFreq = 3.5;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = true;
      spawned++;
    }
  }

  private spawnSparkleFountain(count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.sparklePool.length && spawned < count; i++) {
      const p = this.sparklePool[i];
      if (p.active) continue;
      p.active = true;
      const angle = Math.random() * Math.PI * 2;
      const r = 0.45 + Math.random() * 3.4;
      p.px = this.centerX + Math.cos(angle) * r;
      p.py = this.centerY + Math.random() * 1.6;
      p.pz = this.centerZ + Math.sin(angle) * r;
      p.vx = Math.cos(angle) * (0.35 + Math.random() * 1.1);
      p.vy = 1.4 + Math.random() * 2.4;
      p.vz = Math.sin(angle) * (0.35 + Math.random() * 1.1);
      p.rx = 0;
      p.ry = Math.random() * Math.PI;
      p.rz = Math.random() * Math.PI;
      p.rvx = 0;
      p.rvy = (Math.random() - 0.5) * 4.0;
      p.rvz = (Math.random() - 0.5) * 4.0;
      const s = 0.6 + Math.random() * 0.95;
      p.scaleX = s;
      p.scaleY = s;
      p.scaleZ = s;
      p.life = 0;
      p.maxLife = 1.3 + Math.random() * 1.2;
      p.gravity = -0.32; // Gently floats upward like stage fairy glitter!
      p.drag = 0.97;
      p.swayAmp = 0.5;
      p.swayFreq = 4.2;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = true;
      spawned++;
    }
  }

  private spawnOverheadShower(confettiCount = 12): void {
    // Lush continuous snowfall of confetti, stars & rising stage sparkles
    let spawned = 0;
    for (let i = 0; i < this.confettiPool.length && spawned < confettiCount; i++) {
      const p = this.confettiPool[i];
      if (p.active) continue;
      p.active = true;
      p.px = this.centerX + (Math.random() - 0.5) * 8.4;
      p.py = this.centerY + 3.4 + Math.random() * 2.4;
      p.pz = this.centerZ + (Math.random() - 0.5) * 4.8;
      p.vx = (Math.random() - 0.5) * 1.1;
      p.vy = -0.55 - Math.random() * 0.9;
      p.vz = (Math.random() - 0.5) * 1.1;
      p.rx = Math.random() * 6;
      p.ry = Math.random() * 6;
      p.rz = Math.random() * 6;
      p.rvx = (Math.random() - 0.5) * 10;
      p.rvy = (Math.random() - 0.5) * 10;
      p.rvz = (Math.random() - 0.5) * 10;
      const s = 0.8 + Math.random() * 0.8;
      p.scaleX = s;
      p.scaleY = s * 0.78;
      p.scaleZ = 1;
      p.life = 0;
      p.maxLife = 3.2 + Math.random() * 1.6;
      p.gravity = 1.15;
      p.drag = 0.985;
      p.swayAmp = 1.1 + Math.random() * 1.1;
      p.swayFreq = 2.8 + Math.random() * 2.2;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = false;
      spawned++;
    }

    this.spawnStarHalo(2);
    this.spawnSparkleFountain(5);
  }

  private updatePool(
    pool: FinaleParticle[],
    mesh: THREE.InstancedMesh,
    dt: number,
    elapsed: number,
  ): void {
    let activeCount = 0;
    const dragPow = dt * 60;
    const floorLimit = CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.45;

    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }

      const d = Math.pow(p.drag, dragPow);
      p.vx *= d;
      p.vz *= d;
      p.vy = Math.max(-2.4, p.vy - p.gravity * dt);

      const sway = p.swayAmp > 0 ? Math.sin(p.life * p.swayFreq + p.phase) * p.swayAmp : 0;
      p.px += (p.vx + sway) * dt;
      p.py += p.vy * dt;
      p.pz += (p.vz + sway * 0.45) * dt;

      if (p.py < floorLimit && p.vy < 0) {
        p.py = floorLimit;
        p.vy = 0;
        p.vx *= 0.85;
        p.vz *= 0.85;
        p.rvx *= 0.8;
        p.rvy *= 0.8;
        p.rvz *= 0.8;
      }

      p.rx += p.rvx * dt;
      p.ry += p.rvy * dt;
      p.rz += p.rvz * dt;

      const t = p.life / p.maxLife;
      const fadeIn = Math.min(1, p.life / 0.12);
      const fadeOut = t > 0.72 ? Math.max(0.01, (1 - t) / 0.28) : 1;
      let env = fadeIn * fadeOut;
      if (p.twinkle) {
        env *= 0.58 + 0.42 * Math.sin(elapsed * 14.0 + p.phase);
      }

      this.dummy.position.set(p.px, p.py, p.pz);
      this.dummy.rotation.set(p.rx, p.ry, p.rz);
      this.dummy.scale.set(
        Math.max(0.005, p.scaleX * env),
        Math.max(0.005, p.scaleY * env),
        Math.max(0.005, p.scaleZ * env),
      );
      this.dummy.updateMatrix();
      mesh.setMatrixAt(activeCount++, this.dummy.matrix);
    }

    mesh.count = activeCount;
    mesh.visible = activeCount > 0;
    if (activeCount > 0) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /**
   * Advances the finale effects. Returns true on frames where a periodic stage cannon volley fires
   * so the caller can play a synchronized confetti pop SFX.
   */
  public update(dt: number, elapsed: number): boolean {
    if (!this.active) return false;
    this.finaleTime += dt;
    let cannonFired = false;

    // Periodic stage cannon volleys + star halo
    this.volleyTimer -= dt;
    if (this.volleyTimer <= 0) {
      this.volleyTimer = 1.55;
      const side = this.volleySide as -1 | 1;
      this.volleySide = -this.volleySide;
      this.spawnCannonBurst(side, 68, 16);
      this.spawnStarHalo(26);
      this.spawnSparkleFountain(28);
      cannonFired = true;
    }

    // Continuous shimmering overhead confetti & rising glitter
    this.showerTimer -= dt;
    if (this.showerTimer <= 0) {
      this.showerTimer = 0.14;
      this.spawnOverheadShower(12);
    }

    // Expanding beat pulse ring
    this.pulseTimer -= dt;
    if (this.pulseTimer <= 0) {
      this.pulseTimer = 1.25;
      this.triggerPulseRing();
    }

    // Animate glowing stage floor star emblem
    const floorGrow = Math.min(1, this.finaleTime / 0.45);
    const easeOutBack = 1 - Math.pow(1 - floorGrow, 3);
    const pulse = 1 + Math.sin(this.finaleTime * 5.2) * 0.05;
    this.stageFloorMesh.scale.setScalar(easeOutBack * pulse);
    this.stageFloorMesh.rotation.z = this.finaleTime * 0.42;
    this.stageFloorMat.opacity = 0.78 + Math.sin(this.finaleTime * 6.0) * 0.16;

    // Animate expanding beat rings
    for (let i = 0; i < this.pulseRings.length; i++) {
      const r = this.pulseRings[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.duration) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const u = r.age / r.duration;
      const scale = 0.55 + u * 4.2;
      r.mesh.scale.setScalar(scale);
      r.mat.opacity = (1 - u) * (1 - u) * 0.75;
    }

    // Animate sweeping concert spotlights
    const beamFadeIn = Math.min(1, this.finaleTime / 0.5);
    for (let i = 0; i < this.spotlights.length; i++) {
      const s = this.spotlights[i];
      const sweep = Math.sin(this.finaleTime * s.sweepFreq + s.phase) * s.sweepAmp;
      const swayZ = Math.cos(this.finaleTime * (s.sweepFreq * 0.75) + s.phase) * 0.14;
      s.pivot.rotation.set(s.baseYaw + swayZ, 0, s.basePitch + sweep);
      s.mat.opacity = beamFadeIn * (0.24 + 0.10 * Math.sin(this.finaleTime * 3.8 + s.phase));
    }

    // Gentle warm-pink concert accent light (kept subtle so cel-shaded colors stay rich & vibrant)
    const beat = 0.5 + 0.5 * Math.sin(this.finaleTime * 6.2);
    this.stageLight.intensity = 3.2 + beat * 2.2;
    this.stageLight.color.setHSL((0.92 + Math.sin(this.finaleTime * 0.8) * 0.08 + 1) % 1, 0.75, 0.72);

    // Update all 4 instanced particle pools
    this.updatePool(this.confettiPool, this.confettiMesh, dt, elapsed);
    this.updatePool(this.starPool, this.starMesh, dt, elapsed);
    this.updatePool(this.sparklePool, this.sparkleMesh, dt, elapsed);
    this.updatePool(this.streamerPool, this.streamerMesh, dt, elapsed);

    return cannonFired;
  }
}
