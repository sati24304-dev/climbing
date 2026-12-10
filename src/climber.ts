import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CLIFF_CONSTANTS } from './types';
import { mergeMeshesToVertexColorGeometry } from './world';

export type ClimberAnimMode = 'title' | 'climbing' | 'hit' | 'falling' | 'summit';

const MAX_CUSTOM_TEXTURE_DIM = 1024;
const HIGH_POLY_SHADOW_THRESHOLD = 15000;

function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size * 0.5;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(15, 23, 42, 0.74)');
    grad.addColorStop(0.45, 'rgba(15, 23, 42, 0.42)');
    grad.addColorStop(0.78, 'rgba(15, 23, 42, 0.12)');
    grad.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface DefaultJoints {
  pelvis?: THREE.Object3D;
  torso?: THREE.Object3D;
  head?: THREE.Object3D;
  ponytail?: THREE.Object3D;
  leftUpperArm?: THREE.Object3D;
  leftForearm?: THREE.Object3D;
  rightUpperArm?: THREE.Object3D;
  rightForearm?: THREE.Object3D;
  leftThigh?: THREE.Object3D;
  leftShin?: THREE.Object3D;
  rightThigh?: THREE.Object3D;
  rightShin?: THREE.Object3D;
}

type VrmBoneKey =
  | 'hips'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | 'leftUpperArm'
  | 'leftLowerArm'
  | 'rightUpperArm'
  | 'rightLowerArm'
  | 'leftUpperLeg'
  | 'leftLowerLeg'
  | 'rightUpperLeg'
  | 'rightLowerLeg';

interface MappedBone {
  node: THREE.Object3D;
  restQuat: THREE.Quaternion;
  restPosY: number;
}

interface FlashEntry {
  mat: THREE.Material & { color?: THREE.Color };
  origColor: THREE.Color;
}

const TARGET_AVATAR_HEIGHT = 1.62;
const DEFAULT_AVATAR_NAME = 'デフォルト';

const FALLBACK_BONE_PATTERNS: Record<VrmBoneKey, RegExp[]> = {
  hips: [/^hips$/i, /j_bip_c_hips/i, /pelvis/i, /mixamorig.*hips/i],
  spine: [/^spine$/i, /j_bip_c_spine/i, /mixamorig.*spine/i],
  chest: [/^chest$/i, /upperchest/i, /j_bip_c_chest/i, /j_bip_c_upperchest/i, /mixamorig.*spine2/i],
  neck: [/^neck$/i, /j_bip_c_neck/i, /mixamorig.*neck/i],
  head: [/^head$/i, /j_bip_c_head/i, /mixamorig.*head/i],
  leftUpperArm: [/leftupperarm/i, /j_bip_l_upperarm/i, /left.*arm$/i, /upperarm.*l$/i, /mixamorig.*leftarm/i],
  leftLowerArm: [/leftlowerarm/i, /j_bip_l_lowerarm/i, /left.*forearm/i, /lowerarm.*l$/i, /mixamorig.*leftforearm/i],
  rightUpperArm: [/rightupperarm/i, /j_bip_r_upperarm/i, /right.*arm$/i, /upperarm.*r$/i, /mixamorig.*rightarm/i],
  rightLowerArm: [/rightlowerarm/i, /j_bip_r_lowerarm/i, /right.*forearm/i, /lowerarm.*r$/i, /mixamorig.*rightforearm/i],
  leftUpperLeg: [/leftupperleg/i, /j_bip_l_upperleg/i, /left.*thigh/i, /upperleg.*l$/i, /mixamorig.*leftupleg/i],
  leftLowerLeg: [/leftlowerleg/i, /j_bip_l_lowerleg/i, /left.*shin/i, /left.*leg$/i, /lowerleg.*l$/i, /mixamorig.*leftleg/i],
  rightUpperLeg: [/rightupperleg/i, /j_bip_r_upperleg/i, /right.*thigh/i, /upperleg.*r$/i, /mixamorig.*rightupleg/i],
  rightLowerLeg: [/rightlowerleg/i, /j_bip_r_lowerleg/i, /right.*shin/i, /right.*leg$/i, /lowerleg.*r$/i, /mixamorig.*rightleg/i],
};

function disposeTextureResource(
  tex: THREE.Texture,
  disposedTex: Set<THREE.Texture>,
): void {
  if (disposedTex.has(tex) || tex.userData?.sharedToon) return;
  disposedTex.add(tex);
  const img = tex.image as ({ close?: () => void; width?: number; height?: number } | HTMLCanvasElement) | undefined;
  if (img) {
    if (typeof (img as ImageBitmap).close === 'function') {
      try {
        (img as ImageBitmap).close();
      } catch {
        // Ignore already-closed ImageBitmap
      }
    } else if (typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement) {
      img.width = 0;
      img.height = 0;
    }
  }
  tex.dispose();
}

function disposeObjectTree(root: THREE.Object3D): void {
  const disposedTex = new Set<THREE.Texture>();
  const disposedGeo = new Set<THREE.BufferGeometry>();
  const disposedMat = new Set<THREE.Material>();
  root.traverse((obj) => {
    const skinned = obj as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh && skinned.skeleton) {
      skinned.skeleton.dispose();
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      if (mesh.geometry && !disposedGeo.has(mesh.geometry)) {
        disposedGeo.add(mesh.geometry);
        mesh.geometry.dispose();
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m || disposedMat.has(m)) continue;
        disposedMat.add(m);
        const anyMat = m as unknown as Record<string, unknown>;
        for (const key of Object.keys(anyMat)) {
          const val = anyMat[key];
          if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
            disposeTextureResource(val as THREE.Texture, disposedTex);
          }
        }
        m.dispose();
      }
    }
  });
  root.clear();
}

function optimizeCustomTextures(root: THREE.Object3D): void {
  const seen = new Set<THREE.Texture>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      const anyMat = m as unknown as Record<string, unknown>;
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap']) {
        const tex = anyMat[key] as THREE.Texture | undefined;
        if (!tex || seen.has(tex) || tex.userData?.sharedToon) continue;
        seen.add(tex);

        tex.minFilter = THREE.LinearMipmapNearestFilter;
        const img = tex.image as (ImageBitmap | HTMLImageElement | HTMLCanvasElement) | undefined;
        if (!img || typeof document === 'undefined') continue;
        const w = (img as ImageBitmap).width || (img as HTMLImageElement).naturalWidth || 0;
        const h = (img as ImageBitmap).height || (img as HTMLImageElement).naturalHeight || 0;
        if (w > MAX_CUSTOM_TEXTURE_DIM || h > MAX_CUSTOM_TEXTURE_DIM) {
          const scale = MAX_CUSTOM_TEXTURE_DIM / Math.max(w, h);
          const nw = Math.max(1, Math.round(w * scale));
          const nh = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = nw;
          canvas.height = nh;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img as CanvasImageSource, 0, 0, nw, nh);
            if (typeof (img as ImageBitmap).close === 'function') {
              try {
                (img as ImageBitmap).close();
              } catch {
                // Ignore
              }
            }
            tex.image = canvas;
            tex.needsUpdate = true;
          }
        }
      }
    }
  });
}

export class ClimberRig {
  public readonly group = new THREE.Group();
  public avatarName = DEFAULT_AVATAR_NAME;
  public isCustomAvatar = false;

  private readonly bodyPivot = new THREE.Group();
  private activeRoot: THREE.Object3D | null = null;
  private defaultRoot: THREE.Object3D | null = null;
  private customRoot: THREE.Object3D | null = null;
  private blobShadow: THREE.Mesh;
  private blobShadowMat: THREE.MeshBasicMaterial;
  private useBlobShadow = false;
  private isBlinkVisible = true;
  private lastAnimMode: ClimberAnimMode = 'title';

  private defaultJoints: DefaultJoints = {};
  private vrmBones: Partial<Record<VrmBoneKey, MappedBone>> = {};
  private hasVrmBones = false;
  private vrmIs10 = false; // VRM 0.0 faces -Z in glTF space (vrmIs10=false), VRM 1.0 / glTF 2.0 face +Z (vrmIs10=true)

  private defaultFlashEntries: FlashEntry[] = [];
  private activeFlashEntries: FlashEntry[] = [];
  private lastFlashAmount = 0;

  private climbPhase = 0;
  private summitTime = 0;
  private overheadLookBlend = 0;

  // Pre-allocated math temporaries (zero per-frame allocations)
  private readonly _hitColor = new THREE.Color(0xff4d6d);
  private readonly _tmpEuler = new THREE.Euler(0, 0, 0, 'XYZ');
  private readonly _tmpQuat = new THREE.Quaternion();
  private readonly _tmpBox = new THREE.Box3();
  private readonly _tmpSize = new THREE.Vector3();
  private readonly _tmpCenter = new THREE.Vector3();
  private readonly _summitState = {
    jumpHeight: 0,
    airFactor: 0,
    crouchFactor: 0,
    squashX: 1,
    squashY: 1,
    spinY: 0,
  };

  constructor() {
    this.group.add(this.bodyPivot);

    // Lightweight soft radial-gradient drop shadow used for ultra-high-poly custom avatars
    // to skip the 2nd GPU skinning pass. Kept as a direct child of `this.group` (unrotated)
    // so it always lies flat on the ground (title/summit) or flush on the cliff wall (climbing).
    const blobGeo = new THREE.PlaneGeometry(1, 1);
    this.blobShadowMat = new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.blobShadow = new THREE.Mesh(blobGeo, this.blobShadowMat);
    this.blobShadow.visible = false;
    this.group.add(this.blobShadow);
  }

  public async load(loader: GLTFLoader, gradientMap: THREE.DataTexture): Promise<void> {
    const gltf = await loader.loadAsync('assets/models/climber.glb');
    const root = gltf.scene;

    // Merge rigid direct mesh children under each joint into 1 vertex-colored Mesh (49 -> 12 draw calls!)
    const sharedClimberMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      vertexColors: true,
      gradientMap,
    });

    const jointNames = [
      'Pelvis',
      'Torso',
      'Head',
      'Ponytail',
      'LeftUpperArm',
      'LeftForearm',
      'RightUpperArm',
      'RightForearm',
      'LeftThigh',
      'LeftShin',
      'RightThigh',
      'RightShin',
    ];

    root.updateMatrixWorld(true);
    for (let jIdx = 0; jIdx < jointNames.length; jIdx++) {
      const joint = root.getObjectByName(jointNames[jIdx]);
      if (!joint) continue;
      const directMeshes: THREE.Mesh[] = [];
      for (let c = 0; c < joint.children.length; c++) {
        const child = joint.children[c] as THREE.Mesh;
        if (child.isMesh) {
          directMeshes.push(child);
        }
      }
      if (directMeshes.length === 0) continue;
      const mergedGeo = mergeMeshesToVertexColorGeometry(directMeshes, joint);
      if (!mergedGeo) continue;

      const mergedMesh = new THREE.Mesh(mergedGeo, sharedClimberMat);
      mergedMesh.name = `${jointNames[jIdx]}_Merged`;
      mergedMesh.castShadow = true;
      mergedMesh.receiveShadow = false;
      joint.add(mergedMesh);

      for (let k = 0; k < directMeshes.length; k++) {
        const old = directMeshes[k];
        joint.remove(old);
        old.geometry.dispose();
        const m = old.material;
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
        else m?.dispose();
      }
    }

    this.defaultFlashEntries = [{ mat: sharedClimberMat, origColor: sharedClimberMat.color.clone() }];

    this._tmpBox.setFromObject(root);
    root.position.y -= this._tmpBox.min.y;

    this.defaultRoot = root;
    this.defaultJoints = {
      pelvis: root.getObjectByName('Pelvis'),
      torso: root.getObjectByName('Torso'),
      head: root.getObjectByName('Head'),
      ponytail: root.getObjectByName('Ponytail'),
      leftUpperArm: root.getObjectByName('LeftUpperArm'),
      leftForearm: root.getObjectByName('LeftForearm'),
      rightUpperArm: root.getObjectByName('RightUpperArm'),
      rightForearm: root.getObjectByName('RightForearm'),
      leftThigh: root.getObjectByName('LeftThigh'),
      leftShin: root.getObjectByName('LeftShin'),
      rightThigh: root.getObjectByName('RightThigh'),
      rightShin: root.getObjectByName('RightShin'),
    };

    this.activateDefaultModel();
  }

  private activateDefaultModel(): void {
    if (this.activeRoot) {
      this.bodyPivot.remove(this.activeRoot);
    }
    this.activeRoot = this.defaultRoot;
    this.activeFlashEntries = this.defaultFlashEntries;
    this.isCustomAvatar = false;
    this.avatarName = DEFAULT_AVATAR_NAME;
    this.useBlobShadow = false;
    this.blobShadow.visible = false;
    this.lastFlashAmount = -1;
    this.setHitFlash(0);
    if (this.activeRoot) {
      this.activeRoot.position.set(0, this.activeRoot.position.y, 0);
      this.activeRoot.scale.set(1, 1, 1);
      this.activeRoot.visible = this.isBlinkVisible;
      this.bodyPivot.add(this.activeRoot);
    }
  }

  public resetToDefault(): void {
    if (this.customRoot) {
      this.bodyPivot.remove(this.customRoot);
      disposeObjectTree(this.customRoot);
      this.customRoot = null;
    }
    this.vrmBones = {};
    this.hasVrmBones = false;
    this.activateDefaultModel();
  }

  private finalizeCustomAvatar(
    inner: THREE.Object3D,
    mapped: Partial<Record<VrmBoneKey, MappedBone>>,
    displayName: string,
    facesPositiveZ: boolean,
  ): { name: string; boneCount: number } {
    // Downscale oversized textures (>1024px) & switch to fast mipmap filter
    optimizeCustomTextures(inner);

    // Measure total triangle count to decide whether real-time shadow skinning is affordable
    let totalTris = 0;
    inner.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      const idx = mesh.geometry.index;
      const pos = mesh.geometry.getAttribute('position');
      if (idx) totalTris += idx.count / 3;
      else if (pos) totalTris += pos.count / 3;
    });
    const useRealtimeShadow = totalTris <= HIGH_POLY_SHADOW_THRESHOLD;

    // Wrap loaded model in a normalized container
    const wrapper = new THREE.Group();
    inner.rotation.y = facesPositiveZ ? Math.PI : 0;
    wrapper.add(inner);

    // Configure meshes & collect flash materials
    const flashEntries: FlashEntry[] = [];
    const seenMats = new Set<THREE.Material>();
    inner.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
          mesh.frustumCulled = false;
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        let isOpaque = true;
        for (const m of mats) {
          if (!m) continue;
          if (m.transparent && m.opacity < 0.85) isOpaque = false;
          if (!seenMats.has(m)) {
            seenMats.add(m);
            const colored = m as THREE.Material & { color?: THREE.Color };
            if (colored.color) {
              flashEntries.push({ mat: colored, origColor: colored.color.clone() });
            }
          }
        }
        mesh.castShadow = useRealtimeShadow && isOpaque;
        mesh.receiveShadow = false;
      }
    });

    // Normalize scale and ground feet at y = 0
    wrapper.updateMatrixWorld(true);
    this._tmpBox.setFromObject(inner);
    this._tmpBox.getSize(this._tmpSize);
    this._tmpBox.getCenter(this._tmpCenter);

    let measuredHeight = this._tmpSize.y;
    if (!Number.isFinite(measuredHeight) || measuredHeight < 0.05) {
      measuredHeight = TARGET_AVATAR_HEIGHT;
    }

    const scale = THREE.MathUtils.clamp(TARGET_AVATAR_HEIGHT / measuredHeight, 0.01, 25);
    inner.scale.setScalar(scale);
    wrapper.updateMatrixWorld(true);

    this._tmpBox.setFromObject(inner);
    this._tmpBox.getCenter(this._tmpCenter);
    inner.position.x -= this._tmpCenter.x;
    inner.position.z -= this._tmpCenter.z;
    inner.position.y -= this._tmpBox.min.y;

    // Swap active model & dispose previous custom model
    if (this.customRoot) {
      this.bodyPivot.remove(this.customRoot);
      disposeObjectTree(this.customRoot);
      this.customRoot = null;
    }
    if (this.activeRoot) {
      this.bodyPivot.remove(this.activeRoot);
    }

    this.customRoot = wrapper;
    this.activeRoot = wrapper;
    this.activeFlashEntries = flashEntries;
    this.vrmBones = mapped;
    this.hasVrmBones = Object.keys(mapped).length >= 3;
    this.vrmIs10 = facesPositiveZ;
    this.isCustomAvatar = true;
    this.avatarName = displayName;
    this.useBlobShadow = !useRealtimeShadow;
    this.lastFlashAmount = -1;
    this.setHitFlash(0);
    wrapper.visible = this.isBlinkVisible;
    this.bodyPivot.add(wrapper);
    this.updateBlobShadow(this.lastAnimMode, 0, 0);

    return { name: displayName, boneCount: Object.keys(mapped).length };
  }

  public async loadVrmFromBuffer(
    buffer: ArrayBuffer,
    fileName: string,
  ): Promise<{ name: string; boneCount: number }> {
    const loader = new GLTFLoader();
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      loader.parse(buffer, '', resolve, (err) => reject(err));
    });

    const parserJson = (gltf.parser as unknown as {
      json?: {
        extensions?: {
          VRM?: {
            meta?: { title?: string };
            humanoid?: { humanBones?: Array<{ bone: string; node: number }> };
          };
          VRMC_vrm?: {
            meta?: { name?: string };
            humanoid?: { humanBones?: Record<string, { node: number }> };
          };
        };
      };
    }).json;

    const vrm0 = parserJson?.extensions?.VRM;
    const vrm1 = parserJson?.extensions?.VRMC_vrm;
    // VRM 0.0 models face -Z natively in glTF space; VRM 1.0 (and standard glTF 2.0) face +Z.
    const isVrm0 = Boolean(vrm0 && !vrm1);
    const isVrm10 = !isVrm0;

    // Determine display name
    const cleanFileName = fileName.replace(/\.(vrm|glb)$/i, '').trim();
    const displayName =
      (vrm0?.meta?.title && vrm0.meta.title.trim()) ||
      (vrm1?.meta?.name && vrm1.meta.name.trim()) ||
      cleanFileName ||
      'カスタムアバター';

    // Map humanoid bones
    const mapped: Partial<Record<VrmBoneKey, MappedBone>> = {};
    const wantedKeys = new Set<VrmBoneKey>([
      'hips', 'spine', 'chest', 'neck', 'head',
      'leftUpperArm', 'leftLowerArm', 'rightUpperArm', 'rightLowerArm',
      'leftUpperLeg', 'leftLowerLeg', 'rightUpperLeg', 'rightLowerLeg',
    ]);

    const registerBone = (key: VrmBoneKey, node: THREE.Object3D | null | undefined) => {
      if (!node || mapped[key]) return;
      mapped[key] = {
        node,
        restQuat: node.quaternion.clone(),
        restPosY: node.position.y,
      };
    };

    if (vrm0?.humanoid?.humanBones && Array.isArray(vrm0.humanoid.humanBones)) {
      for (const hb of vrm0.humanoid.humanBones) {
        const key = hb.bone as VrmBoneKey;
        if (!wantedKeys.has(key) || typeof hb.node !== 'number') continue;
        try {
          const node = (await gltf.parser.getDependency('node', hb.node)) as THREE.Object3D;
          registerBone(key, node);
        } catch {
          // Ignore missing node
        }
      }
    } else if (vrm1?.humanoid?.humanBones) {
      for (const [boneName, info] of Object.entries(vrm1.humanoid.humanBones)) {
        const key = boneName as VrmBoneKey;
        if (!wantedKeys.has(key) || typeof info?.node !== 'number') continue;
        try {
          const node = (await gltf.parser.getDependency('node', info.node)) as THREE.Object3D;
          registerBone(key, node);
        } catch {
          // Ignore missing node
        }
      }
    }

    // Fallback: match by standard humanoid bone names if VRM extension was absent or partial
    if (Object.keys(mapped).length < 4) {
      gltf.scene.traverse((obj) => {
        if (!obj.name) return;
        for (const key of wantedKeys) {
          if (mapped[key]) continue;
          const patterns = FALLBACK_BONE_PATTERNS[key];
          for (let i = 0; i < patterns.length; i++) {
            if (patterns[i].test(obj.name)) {
              registerBone(key, obj);
              break;
            }
          }
        }
      });
    }

    return this.finalizeCustomAvatar(gltf.scene, mapped, displayName, isVrm10);
  }

  public resetPoseRotation(rotY: number, mode?: ClimberAnimMode): void {
    this.group.rotation.set(0, 0, 0);
    this.bodyPivot.rotation.set(0, rotY, 0);
    if (mode) {
      this.lastAnimMode = mode;
      this.updateBlobShadow(mode, 0, 0);
    }
  }

  public resetSummitAnim(): void {
    this.summitTime = 0;
    this.lastAnimMode = 'summit';
    if (this.activeRoot) {
      this.activeRoot.position.y = this.isCustomAvatar ? 0 : this.activeRoot.position.y;
      this.activeRoot.scale.set(1, 1, 1);
    }
    this.updateBlobShadow('summit', 0, 0);
  }

  public setHitFlash(flashAmount: number): void {
    if (Math.abs(flashAmount - this.lastFlashAmount) < 0.001) return;
    this.lastFlashAmount = flashAmount;
    for (let i = 0; i < this.activeFlashEntries.length; i++) {
      const entry = this.activeFlashEntries[i];
      if (entry.mat.color) {
        entry.mat.color.copy(entry.origColor).lerp(this._hitColor, flashAmount);
      }
    }
  }

  public setBlinkVisible(visible: boolean): void {
    this.isBlinkVisible = visible;
    if (this.activeRoot) {
      this.activeRoot.visible = visible;
    }
    if (this.useBlobShadow) {
      this.blobShadow.visible = visible && this.lastAnimMode !== 'falling';
    }
  }

  private updateBlobShadow(mode: ClimberAnimMode, jumpHeight: number, airFactor: number): void {
    if (!this.useBlobShadow || !this.isBlinkVisible || mode === 'falling') {
      this.blobShadow.visible = false;
      return;
    }

    this.blobShadow.visible = true;

    if (mode === 'title') {
      // Flat horizontal contact shadow on startDeck (top at world y = 0.175, group at y = 0.20)
      // Slightly offset toward -X, -Z away from the sun at (+14, +18, +22)
      this.blobShadow.rotation.set(-Math.PI * 0.5, 0, 0);
      this.blobShadow.position.set(-0.14, -0.018, -0.18);
      this.blobShadow.scale.set(1.15, 0.95, 1);
      this.blobShadowMat.opacity = 0.72;
      return;
    }

    if (mode === 'summit') {
      // Flat horizontal contact shadow on summitTop grass (top at world y = 90.425, group at y = 90.42)
      // Stays anchored on the ground while customRoot jumps vertically; shifts & softens with jump height
      const scaleShrink = 1 - airFactor * 0.24;
      this.blobShadow.rotation.set(-Math.PI * 0.5, 0, 0);
      this.blobShadow.position.set(
        -0.12 - jumpHeight * 0.35,
        0.016,
        -0.16 - jumpHeight * 0.45,
      );
      this.blobShadow.scale.set(1.12 * scaleShrink, 0.92 * scaleShrink, 1);
      this.blobShadowMat.opacity = 0.72 * (1 - airFactor * 0.38);
      return;
    }

    // Climbing / Hit modes: flush against the vertical cliff wall (world z = 0.0, group at z = PLAYER_Z)
    // Projected down-left along the sun direction so it reads as a natural shadow on the rock face
    const wallLocalZ = CLIFF_CONSTANTS.CLIFF_Z - CLIFF_CONSTANTS.PLAYER_Z + 0.025;
    this.blobShadow.rotation.set(0, 0, 0);
    this.blobShadow.position.set(-0.26, 0.52, wallLocalZ);
    this.blobShadow.scale.set(0.92, 1.48, 1);
    this.blobShadowMat.opacity = 0.52;
  }

  private setVrmBoneDelta(key: VrmBoneKey, rx: number, ry: number, rz: number): void {
    const b = this.vrmBones[key];
    if (!b) return;
    this._tmpEuler.set(rx, ry, rz, 'XYZ');
    this._tmpQuat.setFromEuler(this._tmpEuler);
    b.node.quaternion.copy(b.restQuat).multiply(this._tmpQuat);
  }

  private computeSummitJumpState(): {
    jumpHeight: number;
    airFactor: number;
    crouchFactor: number;
    squashX: number;
    squashY: number;
    spinY: number;
  } {
    // Energetic repeated celebratory jumps (each cycle ~0.82s)
    const cycleRate = 1.22;
    const totalCycles = this.summitTime * cycleRate;
    const cycleIndex = Math.floor(totalCycles);
    const phase = totalCycles - cycleIndex;

    let jumpHeight = 0;
    let airFactor = 0;
    let crouchFactor = 0;
    let squashX = 1;
    let squashY = 1;
    let spinY = 0;

    if (phase < 0.16) {
      // Anticipation crouch
      const t = phase / 0.16;
      crouchFactor = Math.sin(t * Math.PI);
      squashX = 1 + crouchFactor * 0.08;
      squashY = 1 - crouchFactor * 0.10;
    } else if (phase < 0.84) {
      // Joyful parabolic leap into the air!
      const t = (phase - 0.16) / 0.68;
      const parabola = 4 * t * (1 - t); // 0 -> 1 -> 0
      jumpHeight = parabola * 0.85;
      airFactor = parabola;
      // Subtle vertical stretch near takeoff/landing, full star pose at apex
      const stretch = Math.sin(t * Math.PI) * 0.06;
      squashX = 1 - stretch * 0.6;
      squashY = 1 + stretch;
      // Every 2nd jump: joyful 360-degree celebratory spin!
      if (cycleIndex % 2 === 1) {
        const smoothT = t * t * (3 - 2 * t);
        spinY = smoothT * Math.PI * 2;
      }
    } else {
      // Soft happy landing bounce
      const t = (phase - 0.84) / 0.16;
      const impact = Math.sin(t * Math.PI);
      crouchFactor = impact * 0.75;
      squashX = 1 + impact * 0.09;
      squashY = 1 - impact * 0.10;
    }

    const st = this._summitState;
    st.jumpHeight = jumpHeight;
    st.airFactor = airFactor;
    st.crouchFactor = crouchFactor;
    st.squashX = squashX;
    st.squashY = squashY;
    st.spinY = spinY;
    return st;
  }

  public updateAnim(
    mode: ClimberAnimMode,
    dt: number,
    elapsed: number,
    moveSpeed: number,
    vx: number,
    dodgeDir: number,
    isOverheadCamera = false,
    snapHeadTilt = false,
  ): boolean {
    let stepped = false;
    this.lastAnimMode = mode;

    const targetLookUp = mode === 'climbing' && isOverheadCamera ? 1 : 0;
    if (snapHeadTilt || mode === 'title' || mode === 'summit' || mode === 'falling') {
      this.overheadLookBlend = targetLookUp;
    } else {
      this.overheadLookBlend = THREE.MathUtils.lerp(
        this.overheadLookBlend,
        targetLookUp,
        Math.min(1, dt * 12),
      );
    }

    if (mode === 'climbing') {
      const prevHalf = Math.floor(this.climbPhase / Math.PI);
      const phaseVel = moveSpeed > 0.15 ? 2.4 + moveSpeed * 1.45 : 0;
      this.climbPhase += phaseVel * dt;
      const nextHalf = Math.floor(this.climbPhase / Math.PI);
      if (nextHalf > prevHalf && moveSpeed > 0.25) {
        stepped = true;
      }
    }

    if (mode === 'summit') {
      this.summitTime += dt;
    } else {
      this.summitTime = 0;
      if (this.activeRoot) {
        this.activeRoot.scale.set(1, 1, 1);
        if (this.isCustomAvatar) {
          this.activeRoot.position.y = 0;
        }
      }
    }

    if (this.isCustomAvatar) {
      this.updateCustomAvatarAnim(mode, dt, elapsed, vx, dodgeDir);
    } else {
      this.updateDefaultRigAnim(mode, dt, elapsed, vx, dodgeDir);
    }

    if (this.useBlobShadow) {
      const jh = mode === 'summit' ? this._summitState.jumpHeight : 0;
      const af = mode === 'summit' ? this._summitState.airFactor : 0;
      this.updateBlobShadow(mode, jh, af);
    }

    return stepped;
  }

  private updateDefaultRigAnim(
    mode: ClimberAnimMode,
    dt: number,
    elapsed: number,
    vx: number,
    dodgeDir: number,
  ): void {
    const j = this.defaultJoints;

    if (mode === 'title') {
      if (this.defaultRoot) {
        this.defaultRoot.position.y = 0;
        this.defaultRoot.scale.set(1, 1, 1);
      }
      this.bodyPivot.rotation.set(0, Math.PI, 0);
      const bob = Math.sin(elapsed * 3.2) * 0.04;
      if (j.pelvis) j.pelvis.position.y = 0.82 + bob;
      if (j.torso) j.torso.rotation.set(0.05, Math.sin(elapsed * 1.6) * 0.08, 0);
      if (j.head) j.head.rotation.set(-0.05, Math.sin(elapsed * 1.8) * 0.12, Math.sin(elapsed * 2.2) * 0.06);
      if (j.ponytail) j.ponytail.rotation.set(0.1 + Math.sin(elapsed * 3.2) * 0.14, 0, Math.sin(elapsed * 2.0) * 0.1);
      if (j.rightUpperArm) j.rightUpperArm.rotation.set(0.2, 0, 2.55 + Math.sin(elapsed * 7.5) * 0.25);
      if (j.rightForearm) j.rightForearm.rotation.set(0, 0, 0.35 + Math.sin(elapsed * 7.5) * 0.22);
      if (j.leftUpperArm) j.leftUpperArm.rotation.set(0.1, 0, -0.55);
      if (j.leftForearm) j.leftForearm.rotation.set(0.35, 0, 0.85);
      if (j.leftThigh) j.leftThigh.rotation.set(0.06, 0, -0.05);
      if (j.leftShin) j.leftShin.rotation.set(-0.08, 0, 0);
      if (j.rightThigh) j.rightThigh.rotation.set(-0.04, 0, 0.05);
      if (j.rightShin) j.rightShin.rotation.set(-0.05, 0, 0);
      return;
    }

    if (mode === 'summit') {
      const { jumpHeight, airFactor, crouchFactor, squashX, squashY, spinY } = this.computeSummitJumpState();
      const wave = Math.sin(this.summitTime * 11.0) * 0.22;
      // Face camera (+Z) with joyful periodic spin
      this.bodyPivot.rotation.set(0, Math.PI + spinY, Math.sin(this.summitTime * 4.5) * 0.06 * airFactor);
      if (this.defaultRoot) {
        this.defaultRoot.position.y = jumpHeight;
        this.defaultRoot.scale.set(squashX, squashY, squashX);
      }
      if (j.pelvis) j.pelvis.position.y = 0.82 - crouchFactor * 0.12;
      if (j.torso) j.torso.rotation.set(-0.08 - airFactor * 0.08, Math.sin(this.summitTime * 3.2) * 0.14, 0);
      if (j.head) j.head.rotation.set(0.14 * airFactor, Math.sin(this.summitTime * 3.2) * 0.12, Math.sin(this.summitTime * 5.0) * 0.08);
      if (j.ponytail) j.ponytail.rotation.set(0.3 + airFactor * 0.5 + Math.sin(this.summitTime * 10) * 0.2, 0, 0);
      // Both arms thrown high into a V-cheer!
      if (j.leftUpperArm) j.leftUpperArm.rotation.set(0.22, 0, -2.55 - airFactor * 0.35 - wave);
      if (j.leftForearm) j.leftForearm.rotation.set(0, 0, -0.25 - wave * 0.5);
      if (j.rightUpperArm) j.rightUpperArm.rotation.set(0.22, 0, 2.55 + airFactor * 0.35 + wave);
      if (j.rightForearm) j.rightForearm.rotation.set(0, 0, 0.25 + wave * 0.5);
      // Energetic mid-air knee tuck & happy V-spread (climber.glb faces -Z: +X lifts thigh forward, -X bends knee naturally)
      if (j.leftThigh) j.leftThigh.rotation.set(0.15 + crouchFactor * 0.45 + airFactor * 0.55, 0, -0.14 - airFactor * 0.22);
      if (j.leftShin) j.leftShin.rotation.set(-(0.2 + crouchFactor * 0.65 + airFactor * 0.95), 0, 0);
      if (j.rightThigh) j.rightThigh.rotation.set(0.15 + crouchFactor * 0.45 + airFactor * 0.55, 0, 0.14 + airFactor * 0.22);
      if (j.rightShin) j.rightShin.rotation.set(-(0.2 + crouchFactor * 0.65 + airFactor * 0.95), 0, 0);
      return;
    }

    if (mode === 'falling') {
      if (this.defaultRoot) {
        this.defaultRoot.position.y = 0;
        this.defaultRoot.scale.set(1, 1, 1);
      }
      this.bodyPivot.rotation.x += dt * 5.2;
      this.bodyPivot.rotation.z += dt * 2.6;
      if (j.leftUpperArm) j.leftUpperArm.rotation.set(0.8, 0, -2.2 + Math.sin(elapsed * 16) * 0.4);
      if (j.rightUpperArm) j.rightUpperArm.rotation.set(0.8, 0, 2.2 - Math.sin(elapsed * 16) * 0.4);
      if (j.leftThigh) j.leftThigh.rotation.set(0.55, 0, -0.25);
      if (j.leftShin) j.leftShin.rotation.set(-0.55, 0, 0);
      if (j.rightThigh) j.rightThigh.rotation.set(-0.25, 0, 0.25);
      if (j.rightShin) j.rightShin.rotation.set(-0.35, 0, 0);
      if (j.ponytail) j.ponytail.rotation.set(-0.6, 0, Math.sin(elapsed * 18) * 0.3);
      return;
    }

    // Climbing / Hit modes
    if (this.defaultRoot) {
      this.defaultRoot.position.y = 0;
      this.defaultRoot.scale.set(1, 1, 1);
    }
    const leanZ = THREE.MathUtils.clamp(-vx * 0.055 - dodgeDir * 0.35, -0.45, 0.45);
    this.bodyPivot.rotation.set(0, 0, THREE.MathUtils.lerp(this.bodyPivot.rotation.z, leanZ, Math.min(1, dt * 14)));

    const s = Math.sin(this.climbPhase);
    const c = Math.cos(this.climbPhase);

    if (mode === 'hit') {
      if (j.pelvis) j.pelvis.position.y = 0.78;
      if (j.torso) j.torso.rotation.set(-0.28, 0, Math.sin(elapsed * 28) * 0.16);
      if (j.head) j.head.rotation.set(0.32, 0, 0);
      if (j.leftUpperArm) j.leftUpperArm.rotation.set(1.5, 0, -0.9);
      if (j.rightUpperArm) j.rightUpperArm.rotation.set(1.5, 0, 0.9);
      if (j.leftThigh) j.leftThigh.rotation.set(0.45, 0, -0.22);
      if (j.leftShin) j.leftShin.rotation.set(-0.65, 0, 0);
      if (j.rightThigh) j.rightThigh.rotation.set(0.45, 0, 0.22);
      if (j.rightShin) j.rightShin.rotation.set(-0.65, 0, 0);
      return;
    }

    const lookUp = this.overheadLookBlend;
    if (j.pelvis) j.pelvis.position.y = 0.82 + Math.abs(s) * 0.045;
    if (j.torso) j.torso.rotation.set(0.08 + lookUp * 0.10, s * 0.14, -s * 0.06);
    if (j.head) j.head.rotation.set(THREE.MathUtils.lerp(0.36, 1.40, lookUp), -s * 0.08, 0);
    if (j.ponytail) j.ponytail.rotation.set(0.28 - lookUp * 0.30 + Math.abs(c) * 0.22, 0, -vx * 0.08 + s * 0.16);

    if (j.leftUpperArm) j.leftUpperArm.rotation.set(2.35 + s * 0.55, 0, -0.32 - c * 0.12);
    if (j.leftForearm) j.leftForearm.rotation.set(0.45 - s * 0.35, 0, 0.22);
    if (j.rightUpperArm) j.rightUpperArm.rotation.set(2.35 - s * 0.55, 0, 0.32 - c * 0.12);
    if (j.rightForearm) j.rightForearm.rotation.set(0.45 + s * 0.35, 0, -0.22);

    // Climber faces -Z: +X rotates thigh forward toward cliff, -X bends shin backward naturally at knee
    if (j.leftThigh) j.leftThigh.rotation.set(0.72 - s * 0.45, 0, -0.26);
    if (j.leftShin) j.leftShin.rotation.set(-0.95 + s * 0.42, 0, 0);
    if (j.rightThigh) j.rightThigh.rotation.set(0.72 + s * 0.45, 0, 0.26);
    if (j.rightShin) j.rightShin.rotation.set(-0.95 - s * 0.42, 0, 0);
  }

  private updateCustomAvatarAnim(
    mode: ClimberAnimMode,
    dt: number,
    elapsed: number,
    vx: number,
    dodgeDir: number,
  ): void {
    // VRM 0.0 faces -Z in local T-pose (right arm +X, left arm -X) -> X/Z sign d = -1
    // VRM 1.0 faces +Z in local T-pose (left arm +X, right arm -X) -> X/Z sign d = +1
    // Local Y-axis rotations have the same anatomical sign in both VRM 0.0 and VRM 1.0.
    const d = this.vrmIs10 ? 1 : -1;

    if (mode === 'title') {
      this.bodyPivot.rotation.set(0, Math.PI, 0);
      const bob = Math.sin(elapsed * 3.2) * 0.035;
      if (this.customRoot) {
        this.customRoot.position.y = this.hasVrmBones ? bob * 0.5 : bob;
        this.customRoot.rotation.set(0, 0, 0);
        this.customRoot.scale.set(1, 1, 1);
      }
      if (this.hasVrmBones) {
        this.setVrmBoneDelta('spine', 0.04 * d, Math.sin(elapsed * 1.6) * 0.08, 0);
        this.setVrmBoneDelta('chest', 0.02 * d, Math.sin(elapsed * 1.6) * 0.06, 0);
        this.setVrmBoneDelta('neck', 0, 0, 0);
        this.setVrmBoneDelta('head', -0.05 * d, Math.sin(elapsed * 1.8) * 0.12, Math.sin(elapsed * 2.2) * 0.05 * d);
        // Right arm raised waving cheerfully (VRM 0.0: +Z raises right arm; VRM 1.0: -Z raises right arm)
        this.setVrmBoneDelta('rightUpperArm', 0.15 * d, 0.2, (-0.95 - Math.sin(elapsed * 7.2) * 0.22) * d);
        this.setVrmBoneDelta('rightLowerArm', 0, 0.15, (-0.45 - Math.sin(elapsed * 7.2) * 0.25) * d);
        // Left arm relaxed down at side (VRM 0.0: +Z lowers left arm; VRM 1.0: -Z lowers left arm)
        this.setVrmBoneDelta('leftUpperArm', 0.08 * d, -0.1, -1.15 * d);
        this.setVrmBoneDelta('leftLowerArm', 0, -0.25, -0.2 * d);
        this.setVrmBoneDelta('leftUpperLeg', -0.04 * d, 0, -0.04 * d);
        this.setVrmBoneDelta('leftLowerLeg', 0.06 * d, 0, 0);
        this.setVrmBoneDelta('rightUpperLeg', 0.04 * d, 0, 0.04 * d);
        this.setVrmBoneDelta('rightLowerLeg', 0.04 * d, 0, 0);
      }
      return;
    }

    if (mode === 'summit') {
      const { jumpHeight, airFactor, crouchFactor, squashX, squashY, spinY } = this.computeSummitJumpState();
      const wave = Math.sin(this.summitTime * 11.0) * 0.24;
      this.bodyPivot.rotation.set(0, Math.PI + spinY, Math.sin(this.summitTime * 4.5) * 0.07 * airFactor);

      if (this.customRoot) {
        this.customRoot.position.y = jumpHeight;
        this.customRoot.rotation.set(0, 0, 0);
        this.customRoot.scale.set(squashX, squashY, squashX);
      }

      if (this.hasVrmBones) {
        this.setVrmBoneDelta('spine', (-0.06 - airFactor * 0.08) * d, Math.sin(this.summitTime * 3.2) * 0.12, 0);
        this.setVrmBoneDelta('chest', -0.06 * airFactor * d, 0, 0);
        this.setVrmBoneDelta('neck', 0, 0, 0);
        this.setVrmBoneDelta('head', -0.14 * airFactor * d, Math.sin(this.summitTime * 3.2) * 0.1, Math.sin(this.summitTime * 5.0) * 0.08 * d);
        // Both arms thrown high into a V-cheer!
        this.setVrmBoneDelta('leftUpperArm', 0.15 * d, -0.15, (0.95 + airFactor * 0.28 + wave) * d);
        this.setVrmBoneDelta('leftLowerArm', 0, 0, (0.18 + wave * 0.4) * d);
        this.setVrmBoneDelta('rightUpperArm', 0.15 * d, 0.15, (-0.95 - airFactor * 0.28 - wave) * d);
        this.setVrmBoneDelta('rightLowerArm', 0, 0, (-0.18 - wave * 0.4) * d);
        // Happy mid-air knee tuck & crouch
        this.setVrmBoneDelta('leftUpperLeg', (-0.12 - crouchFactor * 0.4 - airFactor * 0.52) * d, 0, (0.08 + airFactor * 0.18) * d);
        this.setVrmBoneDelta('leftLowerLeg', (0.18 + crouchFactor * 0.65 + airFactor * 0.9) * d, 0, 0);
        this.setVrmBoneDelta('rightUpperLeg', (-0.12 - crouchFactor * 0.4 - airFactor * 0.52) * d, 0, (-0.08 - airFactor * 0.18) * d);
        this.setVrmBoneDelta('rightLowerLeg', (0.18 + crouchFactor * 0.65 + airFactor * 0.9) * d, 0, 0);
      }
      return;
    }

    if (mode === 'falling') {
      if (this.customRoot) {
        this.customRoot.position.y = 0;
        this.customRoot.rotation.set(0, 0, 0);
        this.customRoot.scale.set(1, 1, 1);
      }
      this.bodyPivot.rotation.x += dt * 5.2;
      this.bodyPivot.rotation.z += dt * 2.6;
      if (this.hasVrmBones) {
        this.setVrmBoneDelta('neck', 0, 0, 0);
        this.setVrmBoneDelta('leftUpperArm', -0.4 * d, -0.3, (0.8 + Math.sin(elapsed * 16) * 0.35) * d);
        this.setVrmBoneDelta('rightUpperArm', -0.4 * d, 0.3, (-0.8 - Math.sin(elapsed * 16) * 0.35) * d);
        this.setVrmBoneDelta('leftUpperLeg', -0.5 * d, 0, 0.2 * d);
        this.setVrmBoneDelta('rightUpperLeg', 0.35 * d, 0, -0.2 * d);
      }
      return;
    }

    // Climbing / Hit modes (facing cliff -Z)
    const leanZ = THREE.MathUtils.clamp(-vx * 0.055 - dodgeDir * 0.35, -0.45, 0.45);
    this.bodyPivot.rotation.set(0, 0, THREE.MathUtils.lerp(this.bodyPivot.rotation.z, leanZ, Math.min(1, dt * 14)));

    const s = Math.sin(this.climbPhase);
    const c = Math.cos(this.climbPhase);

    if (this.customRoot) {
      this.customRoot.position.y = this.hasVrmBones ? Math.abs(s) * 0.035 : Math.abs(s) * 0.08;
      this.customRoot.scale.set(1, 1, 1);
    }

    if (!this.hasVrmBones) {
      // Whole-body procedural motion fallback for non-humanoid models
      if (this.customRoot) {
        this.customRoot.rotation.z = mode === 'hit' ? Math.sin(elapsed * 28) * 0.2 : s * 0.1;
        this.customRoot.rotation.x = mode === 'hit' ? -0.25 : 0.06;
      }
      return;
    }

    if (mode === 'hit') {
      this.setVrmBoneDelta('spine', -0.25 * d, 0, Math.sin(elapsed * 28) * 0.16 * d);
      this.setVrmBoneDelta('neck', 0, 0, 0);
      this.setVrmBoneDelta('head', -0.3 * d, 0, 0);
      this.setVrmBoneDelta('leftUpperArm', -0.4 * d, -0.5, 0.5 * d);
      this.setVrmBoneDelta('rightUpperArm', -0.4 * d, 0.5, -0.5 * d);
      return;
    }

    // Active climbing cycle on VRM humanoid skeleton
    const lookUp = this.overheadLookBlend;
    const hasChest = Boolean(this.vrmBones.chest);
    const spinePitch = THREE.MathUtils.lerp(0.08, hasChest ? -0.10 : -0.24, lookUp);
    const chestPitch = THREE.MathUtils.lerp(0.05, -0.18, lookUp);
    this.setVrmBoneDelta('spine', spinePitch * d, s * 0.14, -s * 0.05 * d);
    this.setVrmBoneDelta('chest', chestPitch * d, s * 0.08, 0);
    if (this.vrmBones.neck) {
      // Distribute strong upward tilt smoothly across spine, chest, neck, and head
      // so the avatar's face clearly faces the overhead camera (~106 deg total pitch)
      this.setVrmBoneDelta('neck', THREE.MathUtils.lerp(0, -0.62, lookUp) * d, 0, 0);
      this.setVrmBoneDelta('head', THREE.MathUtils.lerp(-0.34, -0.96, lookUp) * d, -s * 0.08, 0);
    } else {
      this.setVrmBoneDelta('head', THREE.MathUtils.lerp(-0.34, -1.52, lookUp) * d, -s * 0.08, 0);
    }

    // Alternating climbing arms reaching UP and FORWARD toward the cliff
    this.setVrmBoneDelta('leftUpperArm', (0.35 + s * 0.25) * d, -0.95 - c * 0.12, (0.85 + s * 0.35) * d);
    this.setVrmBoneDelta('leftLowerArm', 0, -0.55 + s * 0.25, 0.25 * d);

    this.setVrmBoneDelta('rightUpperArm', (0.35 - s * 0.25) * d, 0.95 - c * 0.12, (-0.85 + s * 0.35) * d);
    this.setVrmBoneDelta('rightLowerArm', 0, 0.55 + s * 0.25, -0.25 * d);

    // Alternating climbing legs pushing off holds
    this.setVrmBoneDelta('leftUpperLeg', (-0.65 + s * 0.42) * d, 0, 0.22 * d);
    this.setVrmBoneDelta('leftLowerLeg', (0.88 - s * 0.38) * d, 0, 0);

    this.setVrmBoneDelta('rightUpperLeg', (-0.65 - s * 0.42) * d, 0, -0.22 * d);
    this.setVrmBoneDelta('rightLowerLeg', (0.88 + s * 0.38) * d, 0, 0);
  }
}
