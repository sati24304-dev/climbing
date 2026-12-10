import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CLIFF_CONSTANTS } from './types';

export function createToonGradientMap(): THREE.DataTexture {
  const colors = new Uint8Array([105, 170, 225, 255]);
  const tex = new THREE.DataTexture(colors, colors.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.userData.sharedToon = true;
  tex.needsUpdate = true;
  return tex;
}

export function convertToCelMaterial(
  mat: THREE.Material,
  gradientMap: THREE.DataTexture,
): THREE.MeshToonMaterial {
  const std = mat as THREE.MeshStandardMaterial;
  const color = std.color ? std.color.clone() : new THREE.Color(0xffffff);
  const emissive = std.emissive ? std.emissive.clone() : new THREE.Color(0x000000);
  const emissiveIntensity = std.emissiveIntensity ?? 0;
  return new THREE.MeshToonMaterial({
    color,
    emissive,
    emissiveIntensity: emissive.getHex() === 0 ? 0 : Math.max(0.35, emissiveIntensity),
    map: std.map ?? null,
    gradientMap,
  });
}

/**
 * Merge a list of flat-colored static meshes into a single vertex-colored BufferGeometry
 * expressed in `spaceRoot`'s local coordinate space. Dramatically cuts draw calls.
 */
export function mergeMeshesToVertexColorGeometry(
  meshes: THREE.Mesh[],
  spaceRoot: THREE.Object3D,
): THREE.BufferGeometry | null {
  if (meshes.length === 0) return null;
  spaceRoot.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(spaceRoot.matrixWorld).invert();
  const relMat = new THREE.Matrix4();
  const normalMat = new THREE.Matrix3();
  const vPos = new THREE.Vector3();
  const vNorm = new THREE.Vector3();
  const col = new THREE.Color();

  let totalVerts = 0;
  let totalIndices = 0;
  for (let i = 0; i < meshes.length; i++) {
    const geo = meshes[i].geometry;
    const pos = geo.getAttribute('position');
    if (!pos) continue;
    totalVerts += pos.count;
    totalIndices += geo.index ? geo.index.count : pos.count;
  }
  if (totalVerts === 0) return null;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;

  for (let mIdx = 0; mIdx < meshes.length; mIdx++) {
    const mesh = meshes[mIdx];
    const geo = mesh.geometry;
    const pos = geo.getAttribute('position');
    if (!pos) continue;
    const norm = geo.getAttribute('normal');

    relMat.multiplyMatrices(invRoot, mesh.matrixWorld);
    normalMat.getNormalMatrix(relMat);

    // Extract flat color from MeshStandardMaterial / MeshToonMaterial
    const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const std = rawMat as THREE.MeshStandardMaterial | undefined;
    if (std?.color) {
      col.copy(std.color);
    } else {
      col.setHex(0xffffff);
    }
    if (std?.emissive && std.emissive.getHex() !== 0) {
      // Slightly lift emissive accent colors (e.g. gold/lime/eye-shine) so they stay vibrant
      col.r = Math.min(1, col.r + std.emissive.r * 0.45);
      col.g = Math.min(1, col.g + std.emissive.g * 0.45);
      col.b = Math.min(1, col.b + std.emissive.b * 0.45);
    }

    const count = pos.count;
    for (let i = 0; i < count; i++) {
      vPos.fromBufferAttribute(pos, i).applyMatrix4(relMat);
      const o3 = (vOffset + i) * 3;
      positions[o3] = vPos.x;
      positions[o3 + 1] = vPos.y;
      positions[o3 + 2] = vPos.z;

      if (norm) {
        vNorm.fromBufferAttribute(norm, i).applyMatrix3(normalMat).normalize();
      } else {
        vNorm.set(0, 1, 0);
      }
      normals[o3] = vNorm.x;
      normals[o3 + 1] = vNorm.y;
      normals[o3 + 2] = vNorm.z;

      colors[o3] = col.r;
      colors[o3 + 1] = col.g;
      colors[o3 + 2] = col.b;
    }

    if (geo.index) {
      const idxAttr = geo.index;
      for (let i = 0; i < idxAttr.count; i++) {
        indices[iOffset++] = idxAttr.getX(i) + vOffset;
      }
    } else {
      for (let i = 0; i < count; i++) {
        indices[iOffset++] = vOffset + i;
      }
    }

    vOffset += count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

interface CloudDef {
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
  phase: number;
}

interface FlagDef {
  x: number;
  y: number;
  z: number;
  rotZ: number;
}

export interface WorldHandles {
  gradientMap: THREE.DataTexture;
  finishTape: THREE.Mesh;
  findNearestHold(x: number, y: number, maxDist: number, out: THREE.Vector3): boolean;
  updateSunFocus(focusY: number): void;
  update(dt: number, elapsed: number): void;
}

export async function buildWorld(
  scene: THREE.Scene,
  loader: GLTFLoader,
  texLoader: THREE.TextureLoader,
): Promise<WorldHandles> {
  const gradientMap = createToonGradientMap();
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // ---- Sunny Anime Sky Dome ----
  const skyGeo = new THREE.SphereGeometry(320, 16, 12);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0284c7) },
      midColor: { value: new THREE.Color(0x38bdf8) },
      horizonColor: { value: new THREE.Color(0xe0f7ff) },
      groundColor: { value: new THREE.Color(0x7dd3fc) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 groundColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.28, h);
          float t2 = smoothstep(0.22, 0.85, h);
          col = mix(horizonColor, midColor, t1);
          col = mix(col, topColor, t2);
        } else {
          col = mix(horizonColor, groundColor, smoothstep(0.0, -0.35, h));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.matrixAutoUpdate = false;
  skyMesh.updateMatrix();
  scene.add(skyMesh);

  // Bright airy atmospheric fog matching horizon
  scene.fog = new THREE.Fog(0xbce8ff, 95, 290);

  // ---- Lighting (Single shadow-casting sun + HemisphereLight for fast fragment shading) ----
  const hemi = new THREE.HemisphereLight(0xeef9ff, 0x7cb342, 1.65);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff8e7, 2.25);
  sun.position.set(14, 20, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 60;
  sun.shadow.camera.left = -9.0;
  sun.shadow.camera.right = 9.0;
  sun.shadow.camera.top = 11;
  sun.shadow.camera.bottom = -9;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  scene.add(sun.target);

  // ---- Load Tileable Cliff Rock Texture ----
  const cliffTex = await texLoader.loadAsync('assets/textures/cliff_rock.png');
  cliffTex.colorSpace = THREE.SRGBColorSpace;
  cliffTex.wrapS = THREE.RepeatWrapping;
  cliffTex.wrapT = THREE.RepeatWrapping;
  cliffTex.minFilter = THREE.LinearMipmapNearestFilter;
  cliffTex.repeat.set(2.4, 17.0);

  const cliffMat = new THREE.MeshToonMaterial({
    map: cliffTex,
    color: new THREE.Color(0xfff4e0),
    gradientMap,
  });

  const cliffSideTex = cliffTex.clone();
  cliffSideTex.needsUpdate = true;
  cliffSideTex.minFilter = THREE.LinearMipmapNearestFilter;
  cliffSideTex.repeat.set(1.5, 17.0);
  const cliffSideMat = new THREE.MeshToonMaterial({
    map: cliffSideTex,
    color: new THREE.Color(0xdcc29e),
    gradientMap,
  });

  // ---- Main Bounded Vertical Cliff Wall ----
  const wallH = CLIFF_CONSTANTS.SUMMIT_HEIGHT + 12;
  const wallDepth = 14;
  const wallGeo = new THREE.BoxGeometry(CLIFF_CONSTANTS.WALL_WIDTH, wallH, wallDepth);
  const wallMesh = new THREE.Mesh(wallGeo, cliffMat);
  wallMesh.position.set(0, CLIFF_CONSTANTS.SUMMIT_HEIGHT - wallH * 0.5, -wallDepth * 0.5);
  wallMesh.receiveShadow = true;
  wallMesh.castShadow = false;
  wallMesh.matrixAutoUpdate = false;
  wallMesh.updateMatrix();
  scene.add(wallMesh);

  // Flanking side cliff buttresses (visual boundaries at x = +/- 5.8)
  const buttressGeo = new THREE.BoxGeometry(3.8, wallH + 1.2, wallDepth + 1.8);
  const railGeo = new THREE.CylinderGeometry(0.06, 0.06, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 1, 6);
  const railMat = new THREE.MeshToonMaterial({ color: 0xff2a85, gradientMap });

  for (const sx of [-1, 1]) {
    const buttress = new THREE.Mesh(buttressGeo, cliffSideMat);
    buttress.position.set(
      sx * (CLIFF_CONSTANTS.WALL_WIDTH * 0.5 + 1.6),
      CLIFF_CONSTANTS.SUMMIT_HEIGHT - wallH * 0.5 - 0.6,
      -wallDepth * 0.5 + 0.5,
    );
    buttress.receiveShadow = false;
    buttress.castShadow = false;
    buttress.matrixAutoUpdate = false;
    buttress.updateMatrix();
    scene.add(buttress);

    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(sx * (CLIFF_CONSTANTS.HALF_PLAY_WIDTH + 0.65), CLIFF_CONSTANTS.SUMMIT_HEIGHT * 0.5, 0.14);
    rail.matrixAutoUpdate = false;
    rail.updateMatrix();
    scene.add(rail);
  }

  // ---- Starting Base Platform (y = 0) ----
  const grassMat = new THREE.MeshToonMaterial({ color: 0x4ade80, gradientMap });
  const grassDarkMat = new THREE.MeshToonMaterial({ color: 0x22c55e, gradientMap });
  const woodMat = new THREE.MeshToonMaterial({ color: 0xe6a868, gradientMap });

  const basePlatform = new THREE.Mesh(new THREE.BoxGeometry(12.4, 1.2, 5.0), grassMat);
  basePlatform.position.set(0, -0.6, 2.4);
  basePlatform.receiveShadow = true;
  basePlatform.matrixAutoUpdate = false;
  basePlatform.updateMatrix();
  scene.add(basePlatform);

  const startDeck = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.25, 2.2), woodMat);
  startDeck.position.set(0, 0.05, 1.2);
  startDeck.receiveShadow = true;
  startDeck.matrixAutoUpdate = false;
  startDeck.updateMatrix();
  scene.add(startDeck);

  // ---- Colorful 3D Climbing Holds (Single InstancedMesh = 1 Draw Call, no shadow sampling) ----
  const holdColors = [0xff2a85, 0x00d4ff, 0xffd426, 0xa6f72e, 0xff7b29];
  const holdGeo = new THREE.DodecahedronGeometry(0.22, 0);
  const holdMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const holdTransforms: Array<{
    x: number;
    y: number;
    z: number;
    sx: number;
    sy: number;
    rz: number;
    colorHex: number;
  }> = [];

  for (let y = 0.85; y < CLIFF_CONSTANTS.SUMMIT_HEIGHT - 0.6; y += 0.82) {
    const count = 4 + Math.floor(rand() * 2);
    for (let i = 0; i < count; i++) {
      // Spread holds evenly across lanes with natural jitter so climbers always have reachable holds
      const laneT = (i + 0.15 + rand() * 0.7) / count;
      const hx = (laneT * 2 - 1) * CLIFF_CONSTANTS.HALF_PLAY_WIDTH;
      const hy = y + (rand() - 0.5) * 0.36;
      holdTransforms.push({
        x: hx,
        y: hy,
        z: 0.06,
        sx: 1.05 + rand() * 0.45,
        sy: 0.62 + rand() * 0.38,
        rz: (rand() - 0.5) * 1.1,
        colorHex: holdColors[Math.floor(rand() * holdColors.length)],
      });
    }
  }

  // Spatial Y buckets (1m per bucket) for O(1) zero-allocation nearest-hold lookups
  const holdBucketCount = Math.ceil(CLIFF_CONSTANTS.SUMMIT_HEIGHT) + 2;
  const holdBuckets: Array<Array<{ x: number; y: number; z: number }>> = Array.from(
    { length: holdBucketCount },
    () => [],
  );

  const holdsInstanced = new THREE.InstancedMesh(holdGeo, holdMat, holdTransforms.length);
  holdsInstanced.castShadow = false;
  holdsInstanced.receiveShadow = false;
  for (let i = 0; i < holdTransforms.length; i++) {
    const h = holdTransforms[i];
    dummy.position.set(h.x, h.y, h.z);
    dummy.rotation.set(0, 0, h.rz);
    dummy.scale.set(h.sx, h.sy, 0.55);
    dummy.updateMatrix();
    holdsInstanced.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(h.colorHex);
    holdsInstanced.setColorAt(i, tmpColor);

    const bIdx = Math.max(0, Math.min(holdBucketCount - 1, Math.floor(h.y)));
    holdBuckets[bIdx].push({ x: h.x, y: h.y, z: h.z + 0.045 });
  }
  holdsInstanced.instanceMatrix.needsUpdate = true;
  if (holdsInstanced.instanceColor) holdsInstanced.instanceColor.needsUpdate = true;
  holdsInstanced.matrixAutoUpdate = false;
  holdsInstanced.updateMatrix();
  scene.add(holdsInstanced);

  // ---- Altitude Milestone Markers every 10m (Instanced: 3 Draw Calls total!) ----
  const milestones = [10, 20, 30, 40, 50, 60, 70, 80];
  const lineGeo = new THREE.BoxGeometry(CLIFF_CONSTANTS.HALF_PLAY_WIDTH * 2 + 1.0, 0.1, 0.06);
  const lineMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    gradientMap,
  });
  const stripesInstanced = new THREE.InstancedMesh(lineGeo, lineMat, milestones.length);
  for (let i = 0; i < milestones.length; i++) {
    dummy.position.set(0, milestones[i], 0.05);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    stripesInstanced.setMatrixAt(i, dummy.matrix);
  }
  stripesInstanced.instanceMatrix.needsUpdate = true;
  stripesInstanced.matrixAutoUpdate = false;
  stripesInstanced.updateMatrix();
  scene.add(stripesInstanced);

  const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6);
  const poleMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });
  const polesInstanced = new THREE.InstancedMesh(poleGeo, poleMat, milestones.length * 2);

  const flagGeo = new THREE.ConeGeometry(0.28, 0.72, 3);
  const flagMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });
  const flagsInstanced = new THREE.InstancedMesh(flagGeo, flagMat, milestones.length * 2);
  flagsInstanced.frustumCulled = false;

  const flagDefs: FlagDef[] = [];
  let pfIdx = 0;
  for (let m = 0; m < milestones.length; m++) {
    const h = milestones[m];
    for (const sx of [-1, 1]) {
      dummy.position.set(sx * (CLIFF_CONSTANTS.HALF_PLAY_WIDTH + 0.9), h + 0.2, 0.3);
      dummy.rotation.set(0, 0, sx * -0.5);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      polesInstanced.setMatrixAt(pfIdx, dummy.matrix);

      const fx = sx * (CLIFF_CONSTANTS.HALF_PLAY_WIDTH + 1.25);
      const fy = h + 0.45;
      const fz = 0.35;
      const fRotZ = sx * -Math.PI * 0.5;
      flagDefs.push({ x: fx, y: fy, z: fz, rotZ: fRotZ });

      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0, 0, fRotZ);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      flagsInstanced.setMatrixAt(pfIdx, dummy.matrix);
      tmpColor.setHex(h === 80 ? 0xffd426 : 0x00d4ff);
      flagsInstanced.setColorAt(pfIdx, tmpColor);
      pfIdx++;
    }
  }
  polesInstanced.instanceMatrix.needsUpdate = true;
  polesInstanced.matrixAutoUpdate = false;
  polesInstanced.updateMatrix();
  scene.add(polesInstanced);

  flagsInstanced.instanceMatrix.needsUpdate = true;
  if (flagsInstanced.instanceColor) flagsInstanced.instanceColor.needsUpdate = true;
  flagsInstanced.matrixAutoUpdate = false;
  flagsInstanced.updateMatrix();
  scene.add(flagsInstanced);

  // ---- Summit Grassy Terrace & Celebratory Arch (y = 90.0m) ----
  const summitTop = new THREE.Mesh(
    new THREE.BoxGeometry(CLIFF_CONSTANTS.WALL_WIDTH + 4.4, 0.65, wallDepth + 0.8),
    grassMat,
  );
  summitTop.position.set(0, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.1, -wallDepth * 0.5);
  summitTop.receiveShadow = true;
  summitTop.matrixAutoUpdate = false;
  summitTop.updateMatrix();
  scene.add(summitTop);

  // Decorative sunlit bushes on summit edges (Single InstancedMesh)
  const bushGeo = new THREE.DodecahedronGeometry(0.55, 1);
  const bushesInstanced = new THREE.InstancedMesh(bushGeo, grassDarkMat, 8);
  for (let i = 0; i < 8; i++) {
    const bx = (i < 4 ? -1 : 1) * (4.6 + (i % 4) * 0.65);
    const bz = -1.2 - (i % 4) * 2.1;
    dummy.position.set(bx, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.55, bz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(1.2, 0.85, 1.1);
    dummy.updateMatrix();
    bushesInstanced.setMatrixAt(i, dummy.matrix);
  }
  bushesInstanced.instanceMatrix.needsUpdate = true;
  bushesInstanced.matrixAutoUpdate = false;
  bushesInstanced.updateMatrix();
  scene.add(bushesInstanced);

  // Load Summit Finish Arch GLB and merge its 18 static meshes into 1 single vertex-colored mesh
  const archGltf = await loader.loadAsync('assets/models/summit_arch.glb');
  const archMeshes: THREE.Mesh[] = [];
  archGltf.scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      archMeshes.push(child as THREE.Mesh);
    }
  });
  const mergedArchGeo = mergeMeshesToVertexColorGeometry(archMeshes, archGltf.scene);
  if (mergedArchGeo) {
    const archMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap });
    const archMesh = new THREE.Mesh(mergedArchGeo, archMat);
    archMesh.position.set(0, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.35, -0.45);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    archMesh.matrixAutoUpdate = false;
    archMesh.updateMatrix();
    scene.add(archMesh);
    // Dispose unmerged source geometries/materials
    for (let i = 0; i < archMeshes.length; i++) {
      archMeshes[i].geometry.dispose();
      const mat = archMeshes[i].material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    }
  } else {
    archGltf.scene.position.set(0, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 0.35, -0.45);
    archGltf.scene.matrixAutoUpdate = false;
    archGltf.scene.updateMatrix();
    scene.add(archGltf.scene);
  }

  // Bright gold finish tape stretched across the arch
  const finishTape = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 0.24, 0.05),
    new THREE.MeshToonMaterial({ color: 0xffd426, emissive: 0xff9900, emissiveIntensity: 0.25, gradientMap }),
  );
  finishTape.position.set(0, CLIFF_CONSTANTS.SUMMIT_HEIGHT + 1.35, -0.35);
  finishTape.matrixAutoUpdate = false;
  finishTape.updateMatrix();
  scene.add(finishTape);

  // ---- Distant Panoramic Coastal Valley, Ocean & Fluffy Clouds ----
  const ocean = new THREE.Mesh(
    new THREE.CircleGeometry(240, 20),
    new THREE.MeshToonMaterial({ color: 0x0ea5e9, gradientMap }),
  );
  ocean.rotation.x = -Math.PI * 0.5;
  ocean.position.set(0, -14, 0);
  ocean.matrixAutoUpdate = false;
  ocean.updateMatrix();
  scene.add(ocean);

  // Distant emerald coastal islands (Single InstancedMesh)
  const islandPositions: Array<[number, number, number, number, number]> = [
    [-46, -13, 38, 26, 18],
    [52, -13, 44, 30, 22],
    [-68, -13, -32, 34, 28],
    [64, -13, -38, 36, 25],
    [8, -13, 76, 42, 20],
    [-16, -13, -84, 48, 30],
    [35, -13, -90, 38, 24],
  ];
  const islandGeo = new THREE.ConeGeometry(1, 1, 7);
  const islandMat = new THREE.MeshToonMaterial({ color: 0x34d399, gradientMap });
  const islandsInstanced = new THREE.InstancedMesh(islandGeo, islandMat, islandPositions.length);
  for (let i = 0; i < islandPositions.length; i++) {
    const [ix, iy, iz, ir, ih] = islandPositions[i];
    dummy.position.set(ix, iy + ih * 0.5, iz);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(ir, ih, ir);
    dummy.updateMatrix();
    islandsInstanced.setMatrixAt(i, dummy.matrix);
  }
  islandsInstanced.instanceMatrix.needsUpdate = true;
  islandsInstanced.matrixAutoUpdate = false;
  islandsInstanced.updateMatrix();
  scene.add(islandsInstanced);

  // Stylized anime fluffy 3D clouds (Single InstancedMesh = 1 Draw Call!)
  const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });
  const cloudPuffGeo = new THREE.IcosahedronGeometry(1, 1);
  const puffOffsets: Array<[number, number, number, number]> = [
    [0, 0, 0, 2.2],
    [-1.9, -0.35, 0.2, 1.55],
    [1.9, -0.3, -0.1, 1.65],
    [-0.8, 0.85, -0.2, 1.45],
    [0.95, 0.75, 0.25, 1.35],
  ];
  const cloudCoords: Array<[number, number, number, number]> = [
    [-26, 18, 24, 1.3],
    [28, 26, 22, 1.5],
    [-34, 38, -12, 1.8],
    [34, 46, -8, 1.6],
    [-18, 54, 36, 1.4],
    [22, 62, 32, 1.7],
    [0, 58, -42, 2.0],
    [-44, 68, 12, 1.5],
    [46, 74, 16, 1.6],
    [-28, 82, -18, 1.8],
    [30, 88, 24, 1.7],
    [-20, 96, 34, 1.5],
    [18, 102, -28, 1.8],
    [0, 106, -44, 2.0],
  ];

  const clouds: CloudDef[] = cloudCoords.map(([cx, cy, cz, cs], idx) => ({
    x: cx,
    y: cy,
    z: cz,
    scale: cs,
    speed: 0.45 + (idx % 4) * 0.16,
    phase: idx * 1.1,
  }));

  const cloudInstanced = new THREE.InstancedMesh(
    cloudPuffGeo,
    cloudMat,
    clouds.length * puffOffsets.length,
  );
  cloudInstanced.frustumCulled = false;
  scene.add(cloudInstanced);

  const updateCloudInstances = (elapsed: number) => {
    let idx = 0;
    for (let cIdx = 0; cIdx < clouds.length; cIdx++) {
      const c = clouds[cIdx];
      const bobY = Math.sin(elapsed * 0.7 + c.phase) * 0.35;
      for (let pIdx = 0; pIdx < puffOffsets.length; pIdx++) {
        const [px, py, pz, pr] = puffOffsets[pIdx];
        const s = pr * c.scale;
        dummy.position.set(c.x + px * c.scale, c.y + bobY + py * c.scale, c.z + pz * c.scale);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s * 1.2, s * 0.82, s * 0.95);
        dummy.updateMatrix();
        cloudInstanced.setMatrixAt(idx++, dummy.matrix);
      }
    }
    cloudInstanced.instanceMatrix.needsUpdate = true;
  };
  updateCloudInstances(0);

  let lastSunFocusY = -999;
  let envAnimAccum = 0;

  return {
    gradientMap,
    finishTape,
    findNearestHold(x: number, y: number, maxDist: number, out: THREE.Vector3): boolean {
      const maxDistSq = maxDist * maxDist;
      const minB = Math.max(0, Math.floor(y - maxDist));
      const maxB = Math.min(holdBucketCount - 1, Math.floor(y + maxDist));
      let bestDistSq = maxDistSq;
      let found = false;
      for (let b = minB; b <= maxB; b++) {
        const bucket = holdBuckets[b];
        for (let i = 0; i < bucket.length; i++) {
          const h = bucket[i];
          const dx = h.x - x;
          const dy = h.y - y;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            out.set(h.x, h.y, h.z);
            found = true;
          }
        }
      }
      return found;
    },
    updateSunFocus(focusY: number) {
      // Snap shadow light target in 0.5m steps to avoid shadow shimmering while keeping frustum tight
      const clampedY = Math.max(0, Math.min(CLIFF_CONSTANTS.SUMMIT_HEIGHT + 2, focusY));
      if (Math.abs(clampedY - lastSunFocusY) < 0.5) return;
      lastSunFocusY = clampedY;
      sun.position.set(14, clampedY + 18, 22);
      sun.target.position.set(0, clampedY + 1.5, 0);
      sun.target.updateMatrixWorld();
    },
    update(dt: number, elapsed: number) {
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        c.x += c.speed * dt;
        if (c.x > 68) c.x = -68;
      }
      // Throttle background cloud & flag instance matrix uploads to ~30Hz
      envAnimAccum += dt;
      if (envAnimAccum >= 0.032) {
        envAnimAccum = 0;
        updateCloudInstances(elapsed);
        for (let i = 0; i < flagDefs.length; i++) {
          const f = flagDefs[i];
          dummy.position.set(f.x, f.y, f.z);
          dummy.rotation.set(0, Math.sin(elapsed * 5.2 + i) * 0.25, f.rotZ);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          flagsInstanced.setMatrixAt(i, dummy.matrix);
        }
        flagsInstanced.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
