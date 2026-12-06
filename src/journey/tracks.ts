import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createAsphaltTextures,
  createBallastTextures,
  createCobblestoneTextures,
  createMarbleFlagstoneTextures,
  createSongWindowLatticeTexture,
  createWaterSurfaceTexture,
} from './textures';

export const TRACK_METRICS = {
  innerRadius: 7.65,
  outerRadius: 14.35,
  laneRadii: [9.5, 12.5] as [number, number],
  surfaceY: 0.2,
};

export interface JourneyTrackEntry {
  root: THREE.Group;
  animate: (elapsedTime: number) => void;
}

function createRingBandGeometry(
  inner: number,
  outer: number,
  depth = 0.08,
  start = 0,
  end = Math.PI * 2,
  uvScale = 0.05
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  if (end - start >= Math.PI * 2 - 0.001) {
    shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  } else {
    shape.absarc(0, 0, outer, start, end, false);
    shape.absarc(0, 0, inner, end, start, true);
    shape.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: end - start > 6 ? 104 : 8,
  });
  geo.rotateX(-Math.PI / 2);

  // Normalize UVs cleanly into tiling space
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * uvScale, uv.getY(i) * uvScale);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number] = [0, 0, 0]
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Helper to place an object radially along the ring facing outward (+X local = outward radial) */
function placeOnRing(obj: THREE.Object3D, radius: number, angle: number, y = 0.2) {
  obj.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  obj.rotation.y = -angle;
}

/** 1. 2026 AI Era — Modern Smart City Boulevard with Granular Asphalt, Glass Shelters, Trees & Pulsing Studs */
export function createModernRoadTrack(): JourneyTrackEntry {
  const group = new THREE.Group();
  group.name = 'track-ai-2026';

  const asphaltTex = createAsphaltTextures();

  const foundation = new THREE.MeshStandardMaterial({ color: '#aba08b', roughness: 0.96 });
  const sidewalk = new THREE.MeshStandardMaterial({ color: '#ddd4c2', roughness: 0.9 });
  const asphalt = new THREE.MeshStandardMaterial({
    map: asphaltTex.map,
    bumpMap: asphaltTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.9,
    metalness: 0.02,
  });
  const curb = new THREE.MeshStandardMaterial({ color: '#ebe0c9', roughness: 0.88 });
  const marking = new THREE.MeshStandardMaterial({ color: '#f5e7c2', roughness: 0.85 });
  const brushedMetal = new THREE.MeshStandardMaterial({ color: '#505a68', roughness: 0.35, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#9ec5e6',
    roughness: 0.12,
    metalness: 0.2,
    transparent: true,
    opacity: 0.52,
  });
  const warmLed = new THREE.MeshStandardMaterial({
    color: '#fff6dc',
    emissive: '#ffd88a',
    emissiveIntensity: 0.85,
  });
  const aiBlueStud = new THREE.MeshStandardMaterial({
    color: '#7ab3ff',
    emissive: '#3b82f6',
    emissiveIntensity: 0.85,
  });
  const sageLeaf = new THREE.MeshStandardMaterial({ color: '#6b8c73', roughness: 0.88 });
  const darkSage = new THREE.MeshStandardMaterial({ color: '#53735b', roughness: 0.9 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b5542', roughness: 0.92 });

  // Foundation, inner pedestrian boulevard & two-lane asphalt
  addMesh(group, createRingBandGeometry(7.65, 14.35, 0.18), foundation, [0, -0.08, 0]);
  addMesh(group, createRingBandGeometry(7.85, 9.55, 0.11), sidewalk, [0, 0.11, 0]);
  addMesh(group, createRingBandGeometry(9.55, 14.04, 0.1), asphalt, [0, 0.1, 0]);

  for (const r of [7.88, 9.55, 14.06]) {
    const edge = addMesh(group, new THREE.TorusGeometry(r, 0.085, 10, 160), curb, [0, 0.22, 0]);
    edge.rotation.x = Math.PI / 2;
  }

  // Edge stripes & dashed lane divider
  for (const r of [9.82, 13.74]) {
    addMesh(group, createRingBandGeometry(r - 0.032, r + 0.032, 0.007), marking, [0, 0.203, 0]);
  }
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    addMesh(group, createRingBandGeometry(11.1, 11.2, 0.008, a, a + 0.045), marking, [0, 0.204, 0]);
  }

  // Pedestrian zebra crosswalk strips at scenic intervals
  for (const crossAngle of [-0.48, 0.56]) {
    for (let s = 0; s < 6; s++) {
      const r = 10.05 + s * 0.65;
      addMesh(
        group,
        createRingBandGeometry(r, r + 0.34, 0.008, crossAngle - 0.035, crossAngle + 0.035),
        marking,
        [0, 0.205, 0]
      );
    }
  }

  // Sleek arched modernist streetlights around inner promenade
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.12;
    const lamp = new THREE.Group();
    placeOnRing(lamp, 9.2, a, 0.22);
    addMesh(lamp, new THREE.CylinderGeometry(0.042, 0.055, 1.52, 10), brushedMetal, [0, 0.76, 0]);
    addMesh(lamp, new THREE.BoxGeometry(0.46, 0.045, 0.06), brushedMetal, [0.22, 1.52, 0]);
    addMesh(lamp, new THREE.BoxGeometry(0.28, 0.035, 0.1), warmLed, [0.34, 1.49, 0]);
    group.add(lamp);
  }

  // Curved glass-and-aluminum smart transit shelters at scenic upper & lower arcs
  for (const shelterAngle of [-0.74, 0.78]) {
    const shelter = new THREE.Group();
    placeOnRing(shelter, 8.65, shelterAngle, 0.22);
    // Low architectural bench & concrete plinth
    addMesh(shelter, new RoundedBoxGeometry(0.76, 0.08, 1.95, 2, 0.02), curb, [0, 0.04, 0]);
    addMesh(shelter, new RoundedBoxGeometry(0.32, 0.22, 1.25, 2, 0.03), trunkMat, [-0.14, 0.19, 0]);
    // Steel posts & frosted curved canopy
    for (const sz of [-0.78, 0.78]) {
      addMesh(shelter, new THREE.CylinderGeometry(0.03, 0.03, 1.15, 8), brushedMetal, [-0.26, 0.62, sz]);
    }
    addMesh(shelter, new RoundedBoxGeometry(0.86, 0.06, 1.95, 2, 0.02), brushedMetal, [0.02, 1.22, 0]);
    addMesh(shelter, new THREE.BoxGeometry(0.04, 0.96, 1.52), glassMat, [-0.26, 0.62, 0]);
    // Glowing smart transit info totem strip
    addMesh(shelter, new THREE.BoxGeometry(0.14, 0.98, 0.28), brushedMetal, [-0.04, 0.56, 0.82]);
    addMesh(shelter, new THREE.BoxGeometry(0.16, 0.52, 0.18), aiBlueStud, [-0.04, 0.66, 0.82]);
    group.add(shelter);
  }

  // Sculpted minimalist geometric boulevard trees in low stone planters
  const treeAngles = [-1.06, -0.34, 0.36, 1.06, 2.2, 3.6, 4.9];
  for (const ta of treeAngles) {
    const tree = new THREE.Group();
    placeOnRing(tree, 8.52, ta, 0.22);
    addMesh(tree, new THREE.CylinderGeometry(0.34, 0.36, 0.18, 12), curb, [0, 0.09, 0]);
    addMesh(tree, new THREE.CylinderGeometry(0.055, 0.075, 0.52, 8), trunkMat, [0, 0.38, 0]);
    const crown1 = addMesh(tree, new THREE.DodecahedronGeometry(0.42, 1), sageLeaf, [0, 0.86, 0]);
    crown1.scale.set(1.05, 0.9, 1.05);
    const crown2 = addMesh(tree, new THREE.DodecahedronGeometry(0.28, 1), darkSage, [0.16, 0.72, 0.12]);
    crown2.scale.set(1, 0.85, 1);
    group.add(tree);
  }

  // Embedded glowing AI optical road studs pulsing softly along outer road margin
  const studMeshes: THREE.Mesh[] = [];
  const studGeo = new THREE.BoxGeometry(0.08, 0.025, 0.16);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, aiBlueStud.clone());
    placeOnRing(stud, 13.74, a, 0.215);
    group.add(stud);
    studMeshes.push(stud);
  }

  return {
    root: group,
    animate: (elapsedTime) => {
      for (let i = 0; i < studMeshes.length; i++) {
        const mat = studMeshes[i].material as THREE.MeshStandardMaterial;
        const pulse = 0.45 + 0.55 * Math.sin(elapsedTime * 2.8 - i * 0.45);
        mat.emissiveIntensity = pulse;
      }
    },
  };
}

/** 2. 1851 London — Victorian Railway Viaduct, Crystal Palace Glass Canopy, Clock Pillar & Gas Lamps */
export function createRailwayTrack(): JourneyTrackEntry {
  const group = new THREE.Group();
  group.name = 'track-london-1851';

  const ballastTex = createBallastTextures();
  const cobbleTex = createCobblestoneTextures();

  const brickBase = new THREE.MeshStandardMaterial({ color: '#7b5f50', roughness: 0.92 });
  const stoneCoping = new THREE.MeshStandardMaterial({ color: '#b8aa98', roughness: 0.88 });
  const ballast = new THREE.MeshStandardMaterial({
    map: ballastTex.map,
    bumpMap: ballastTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.98,
  });
  const cobble = new THREE.MeshStandardMaterial({
    map: cobbleTex.map,
    bumpMap: cobbleTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.78,
  });
  const wood = new THREE.MeshStandardMaterial({ color: '#583f2d', roughness: 0.9 });
  const steel = new THREE.MeshStandardMaterial({ color: '#c0c8cf', roughness: 0.32, metalness: 0.72 });
  const castIron = new THREE.MeshStandardMaterial({ color: '#2b3237', roughness: 0.54, metalness: 0.48 });
  const brass = new THREE.MeshStandardMaterial({ color: '#d4aa58', roughness: 0.3, metalness: 0.7 });
  const signalRed = new THREE.MeshStandardMaterial({ color: '#a8362e', roughness: 0.6 });
  const clockFace = new THREE.MeshStandardMaterial({
    color: '#fcf4df',
    emissive: '#f5d999',
    emissiveIntensity: 0.35,
  });
  const crystalGlass = new THREE.MeshStandardMaterial({
    color: '#b8d4de',
    roughness: 0.16,
    metalness: 0.18,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
  });
  const gasGlow = new THREE.MeshStandardMaterial({
    color: '#ffdf9e',
    emissive: '#f5b041',
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });
  const signalGreen = new THREE.MeshStandardMaterial({
    color: '#7ef0b4',
    emissive: '#2fb873',
    emissiveIntensity: 0.9,
  });

  // Brick viaduct base, damp Victorian cobblestone platform & granite ballast bed
  addMesh(group, createRingBandGeometry(7.65, 14.35, 0.18), brickBase, [0, -0.08, 0]);
  addMesh(group, createRingBandGeometry(7.85, 10.62, 0.12), cobble, [0, 0.11, 0]);
  addMesh(group, createRingBandGeometry(10.62, 14.1, 0.11), ballast, [0, 0.1, 0]);

  // Platform stone edge coping + brick viaduct outer parapet with stone piers
  addMesh(group, new THREE.TorusGeometry(7.88, 0.1, 10, 160), stoneCoping, [0, 0.24, 0]).rotation.x = Math.PI / 2;
  addMesh(group, new THREE.TorusGeometry(10.62, 0.085, 8, 160), stoneCoping, [0, 0.24, 0]).rotation.x = Math.PI / 2;
  addMesh(group, new THREE.TorusGeometry(14.12, 0.13, 10, 160), brickBase, [0, 0.26, 0]).rotation.x = Math.PI / 2;
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const pier = addMesh(group, new THREE.BoxGeometry(0.32, 0.36, 0.34), stoneCoping);
    placeOnRing(pier, 14.14, a, 0.28);
  }

  // 84 Radial wooden railway sleepers with iron rail tie plates
  const sleeperGeo = new THREE.BoxGeometry(2.38, 0.08, 0.27);
  const plateGeo = new THREE.BoxGeometry(0.24, 0.025, 0.16);
  for (let i = 0; i < 84; i++) {
    const a = (i / 84) * Math.PI * 2;
    const sleeper = addMesh(group, sleeperGeo, wood);
    sleeper.castShadow = false;
    placeOnRing(sleeper, 12.5, a, 0.215);
    for (const r of [11.82, 13.18]) {
      const tp = new THREE.Mesh(plateGeo, castIron);
      placeOnRing(tp, r, a, 0.255);
      group.add(tp);
    }
  }

  // Dual gleaming steel rails
  for (const r of [11.82, 13.18]) {
    const rail = addMesh(group, new THREE.TorusGeometry(r, 0.056, 8, 180), steel, [0, 0.28, 0]);
    rail.castShadow = false;
    rail.rotation.x = Math.PI / 2;
  }

  // Ornate Victorian Cast-Iron Gas Lamps (fluted pedestal + scrollwork + glowing hex lantern + spire)
  const lampBulbs: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.14;
    const lamp = new THREE.Group();
    placeOnRing(lamp, 8.28, a, 0.24);
    addMesh(lamp, new THREE.CylinderGeometry(0.11, 0.16, 0.28, 8), castIron, [0, 0.14, 0]);
    addMesh(lamp, new THREE.CylinderGeometry(0.05, 0.085, 1.24, 10), castIron, [0, 0.88, 0]);
    addMesh(lamp, new THREE.BoxGeometry(0.32, 0.04, 0.04), castIron, [0, 1.42, 0]);
    const bMat = gasGlow.clone();
    lampBulbs.push(bMat);
    addMesh(lamp, new THREE.CylinderGeometry(0.14, 0.09, 0.26, 6), bMat, [0, 1.62, 0]);
    addMesh(lamp, new THREE.ConeGeometry(0.18, 0.16, 6), castIron, [0, 1.82, 0]);
    addMesh(lamp, new THREE.SphereGeometry(0.04, 8, 8), brass, [0, 1.92, 0]);
    group.add(lamp);
  }

  // Miniature 1851 Crystal Palace Iron-and-Glass Vaulted Station Canopy (upper-right arc)
  const canopy = new THREE.Group();
  placeOnRing(canopy, 9.3, -0.66, 0.24);
  const archGeo = new THREE.TorusGeometry(0.84, 0.045, 8, 24, Math.PI);
  for (const z of [-1.25, -0.42, 0.42, 1.25]) {
    for (const sx of [-0.82, 0.82]) {
      addMesh(canopy, new THREE.CylinderGeometry(0.045, 0.06, 1.05, 8), castIron, [sx, 0.52, z]);
    }
    addMesh(canopy, archGeo, castIron, [0, 1.04, z]);
  }
  const glassVaultGeo = new THREE.CylinderGeometry(0.83, 0.83, 2.55, 22, 1, true, -Math.PI / 2, Math.PI);
  glassVaultGeo.rotateZ(Math.PI / 2);
  glassVaultGeo.rotateY(Math.PI / 2);
  addMesh(canopy, glassVaultGeo, crystalGlass, [0, 1.04, 0]);
  // Cast-iron ridge crest & waiting bench underneath
  addMesh(canopy, new THREE.BoxGeometry(0.08, 0.08, 2.58), castIron, [0, 1.88, 0]);
  addMesh(canopy, new RoundedBoxGeometry(0.36, 0.24, 1.5, 2, 0.03), wood, [0, 0.18, 0]);
  group.add(canopy);

  // Miniature Victorian Railway Standard-Time Clock Pillar ("时钟打卡")
  const clockTower = new THREE.Group();
  placeOnRing(clockTower, 9.48, 0.42, 0.24);
  addMesh(clockTower, new THREE.CylinderGeometry(0.18, 0.26, 0.42, 8), castIron, [0, 0.21, 0]);
  addMesh(clockTower, new THREE.CylinderGeometry(0.1, 0.14, 1.18, 10), castIron, [0, 0.96, 0]);
  addMesh(clockTower, new THREE.BoxGeometry(0.46, 0.46, 0.46), castIron, [0, 1.72, 0]);
  for (const rotY of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), clockFace);
    face.position.set(Math.sin(rotY) * 0.24, 1.72, Math.cos(rotY) * 0.24);
    face.rotation.y = rotY;
    clockTower.add(face);
  }
  addMesh(clockTower, new THREE.ConeGeometry(0.32, 0.34, 4), castIron, [0, 2.12, 0]).rotation.y = Math.PI / 4;
  group.add(clockTower);

  // Victorian Mechanical Semaphore Railway Signal Post (animated arm!)
  const signalPost = new THREE.Group();
  placeOnRing(signalPost, 10.18, 0.72, 0.24);
  addMesh(signalPost, new THREE.BoxGeometry(0.1, 2.15, 0.1), stoneCoping, [0, 1.07, 0]);
  const signalArmPivot = new THREE.Group();
  signalArmPivot.position.set(0, 1.92, 0.08);
  addMesh(signalArmPivot, new THREE.BoxGeometry(0.68, 0.14, 0.04), signalRed, [0.3, 0, 0]);
  addMesh(signalArmPivot, new THREE.BoxGeometry(0.1, 0.14, 0.045), clockFace, [0.46, 0, 0]);
  signalPost.add(signalArmPivot);
  addMesh(signalPost, new THREE.SphereGeometry(0.08, 10, 10), signalGreen, [0, 1.72, 0.08]);
  group.add(signalPost);

  return {
    root: group,
    animate: (elapsedTime) => {
      // Gentle gas-lamp warm flicker
      for (let i = 0; i < lampBulbs.length; i++) {
        lampBulbs[i].emissiveIntensity = 0.85 + Math.sin(elapsedTime * 3.1 + i * 1.4) * 0.16;
      }
      // Subtle mechanical semaphore signal sway
      signalArmPivot.rotation.z = -0.35 + Math.sin(elapsedTime * 0.8) * 0.08;
    },
  };
}

/** 3. 1500 Florence — Animated Tuscan Sea Channel, Florentine Watchtower, Lighthouse & Compass Parapet */
export function createSeaChannelTrack(): JourneyTrackEntry {
  const group = new THREE.Group();
  group.name = 'track-florence-1500';

  const waterTex = createWaterSurfaceTexture('#355e78', '#4f7e99', '#a6cadc');

  const stoneQuay = new THREE.MeshStandardMaterial({ color: '#d8c29e', roughness: 0.88 });
  const warmPlaster = new THREE.MeshStandardMaterial({ color: '#e9d8b8', roughness: 0.86 });
  const terracotta = new THREE.MeshStandardMaterial({ color: '#b45a49', roughness: 0.82 });
  const deepSea = new THREE.MeshStandardMaterial({
    map: waterTex,
    roughness: 0.34,
    metalness: 0.16,
  });
  const waveShimmer = new THREE.MeshStandardMaterial({
    color: '#9fc4d6',
    transparent: true,
    opacity: 0.36,
    roughness: 0.3,
  });
  const brass = new THREE.MeshStandardMaterial({ color: '#d4aa58', roughness: 0.3, metalness: 0.72 });
  const woodCrate = new THREE.MeshStandardMaterial({ color: '#8f653e', roughness: 0.86 });
  const beaconGlow = new THREE.MeshStandardMaterial({
    color: '#ffeab0',
    emissive: '#f5a638',
    emissiveIntensity: 1.15,
  });

  // Sandstone harbour rim & deep Mediterranean sea channel
  addMesh(group, createRingBandGeometry(7.65, 14.35, 0.18), stoneQuay, [0, -0.08, 0]);
  addMesh(group, createRingBandGeometry(7.85, 9.28, 0.14), stoneQuay, [0, 0.12, 0]);
  addMesh(group, createRingBandGeometry(9.28, 13.9, 0.09, 0, Math.PI * 2, 0.06), deepSea, [0, 0.09, 0]);

  // Slowly rotating translucent sea-current ripple group
  const rippleGroup = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = i % 2 === 0 ? 10.65 : 12.65;
    addMesh(rippleGroup, createRingBandGeometry(r - 0.045, r + 0.045, 0.008, a, a + 0.14), waveShimmer, [0, 0.185, 0]);
  }
  group.add(rippleGroup);

  // Inner harbour quay coping & outer terracotta maritime parapet with brass compass ticks
  addMesh(group, new THREE.TorusGeometry(7.9, 0.11, 10, 160), stoneQuay, [0, 0.27, 0]).rotation.x = Math.PI / 2;
  addMesh(group, new THREE.TorusGeometry(9.28, 0.1, 10, 160), stoneQuay, [0, 0.26, 0]).rotation.x = Math.PI / 2;
  addMesh(group, new THREE.TorusGeometry(14.08, 0.14, 10, 160), terracotta, [0, 0.25, 0]).rotation.x = Math.PI / 2;

  // Brass astrolabe / compass rose ticks along outer rim
  const tickGeo = new THREE.BoxGeometry(0.32, 0.025, 0.065);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const isMajor = i % 4 === 0;
    const tick = new THREE.Mesh(tickGeo, brass);
    tick.scale.set(isMajor ? 1.55 : 0.82, 1, isMajor ? 1.65 : 1);
    placeOnRing(tick, 14.06, a, 0.39);
    group.add(tick);
  }

  // Harbor stone mooring bollards & spice crates along inner Tuscan quay
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.1;
    const bollard = new THREE.Group();
    placeOnRing(bollard, 9.0, a, 0.26);
    addMesh(bollard, new THREE.CylinderGeometry(0.08, 0.11, 0.26, 10), stoneQuay, [0, 0.13, 0]);
    addMesh(bollard, new THREE.SphereGeometry(0.095, 10, 8), brass, [0, 0.26, 0]);
    group.add(bollard);
  }

  // Miniature Florentine Terracotta Harbor Loggia / Watchtower (upper-right arc)
  const tower = new THREE.Group();
  placeOnRing(tower, 8.48, -0.72, 0.26);
  addMesh(tower, new RoundedBoxGeometry(0.95, 1.35, 0.95, 2, 0.03), warmPlaster, [0, 0.68, 0]);
  addMesh(tower, new THREE.ConeGeometry(0.76, 0.45, 4), terracotta, [0, 1.56, 0]).rotation.y = Math.PI / 4;
  // Warm arched tower windows
  addMesh(tower, new THREE.BoxGeometry(0.18, 0.28, 0.98), beaconGlow, [0, 1.02, 0]);
  addMesh(tower, new THREE.BoxGeometry(0.98, 0.28, 0.18), beaconGlow, [0, 1.02, 0]);
  // Adjacent low arcade warehouse with terracotta pitched roof
  addMesh(tower, new RoundedBoxGeometry(0.78, 0.68, 1.15, 2, 0.03), warmPlaster, [-0.04, 0.34, 1.02]);
  addMesh(tower, new THREE.BoxGeometry(0.86, 0.12, 1.22), terracotta, [-0.04, 0.72, 1.02]);
  // Stacked spice crates & barrels on quay
  addMesh(tower, new THREE.BoxGeometry(0.24, 0.24, 0.24), woodCrate, [0.45, 0.12, 0.65]);
  addMesh(tower, new THREE.BoxGeometry(0.2, 0.2, 0.2), woodCrate, [0.48, 0.1, 0.92]);
  group.add(tower);

  // Miniature Coastal Stone Lighthouse with Rotating Golden Beacon (lower-right arc)
  const lighthouse = new THREE.Group();
  placeOnRing(lighthouse, 8.56, 0.72, 0.26);
  addMesh(lighthouse, new THREE.CylinderGeometry(0.24, 0.36, 1.55, 16), warmPlaster, [0, 0.78, 0]);
  addMesh(lighthouse, new THREE.CylinderGeometry(0.32, 0.3, 0.12, 16), terracotta, [0, 1.56, 0]);
  addMesh(lighthouse, new THREE.CylinderGeometry(0.2, 0.2, 0.28, 12), beaconGlow, [0, 1.74, 0]);
  addMesh(lighthouse, new THREE.ConeGeometry(0.28, 0.26, 12), terracotta, [0, 1.98, 0]);
  // Rotating lighthouse light cone
  const beaconSweep = new THREE.Group();
  beaconSweep.position.set(0, 1.74, 0);
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#ffe7a6',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.2, 14, 1, true), coneMat);
  beamCone.rotation.z = -Math.PI / 2;
  beamCone.position.x = 1.1;
  beaconSweep.add(beamCone);
  lighthouse.add(beaconSweep);
  group.add(lighthouse);

  return {
    root: group,
    animate: (elapsedTime) => {
      rippleGroup.rotation.y = elapsedTime * 0.028;
      beaconSweep.rotation.y = elapsedTime * 0.85;
    },
  };
}

/** 4. 1082 Northern Song — Jade Bianhe Canal, Waterside Bookstore Pavilion, Weeping Willows & Lantern Reflections */
export function createBianheCanalTrack(): JourneyTrackEntry {
  const group = new THREE.Group();
  group.name = 'track-northern-song';

  const waterTex = createWaterSurfaceTexture('#3f685f', '#588279', '#a9cbc2');
  const latticeTex = createSongWindowLatticeTexture();

  const bluestone = new THREE.MeshStandardMaterial({ color: '#9a9a90', roughness: 0.92 });
  const warmStone = new THREE.MeshStandardMaterial({ color: '#d8cab0', roughness: 0.88 });
  const canalWater = new THREE.MeshStandardMaterial({
    map: waterTex,
    roughness: 0.34,
    metalness: 0.12,
  });
  const jadeRipple = new THREE.MeshStandardMaterial({
    color: '#9ec2b8',
    transparent: true,
    opacity: 0.36,
    roughness: 0.4,
  });
  const timber = new THREE.MeshStandardMaterial({ color: '#5b3926', roughness: 0.84 });
  const songTile = new THREE.MeshStandardMaterial({ color: '#394043', roughness: 0.78 });
  const latticeMat = new THREE.MeshStandardMaterial({
    map: latticeTex,
    emissiveMap: latticeTex,
    emissive: '#ef9c42',
    emissiveIntensity: 0.6,
  });
  const willowLeaf = new THREE.MeshStandardMaterial({ color: '#6b8e78', roughness: 0.9 });
  const redLantern = new THREE.MeshStandardMaterial({
    color: '#e5683d',
    emissive: '#ef7b2f',
    emissiveIntensity: 0.85,
    roughness: 0.35,
  });
  const waterGlow = new THREE.MeshBasicMaterial({
    color: '#f5a54d',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });

  // Embankment promenade & jade Bianhe canal
  addMesh(group, createRingBandGeometry(7.65, 14.35, 0.18), bluestone, [0, -0.08, 0]);
  addMesh(group, createRingBandGeometry(7.85, 9.35, 0.14), warmStone, [0, 0.12, 0]);
  addMesh(group, createRingBandGeometry(9.35, 13.85, 0.09, 0, Math.PI * 2, 0.06), canalWater, [0, 0.09, 0]);

  // Gently drifting canal ripple ring
  const rippleGroup = new THREE.Group();
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const r = i % 2 === 0 ? 10.95 : 12.95;
    addMesh(rippleGroup, createRingBandGeometry(r - 0.04, r + 0.04, 0.008, a, a + 0.1), jadeRipple, [0, 0.185, 0]);
  }
  group.add(rippleGroup);

  // Carved stone waterfront curbs + lotus-bud stone balustrade posts (望柱)
  addMesh(group, new THREE.TorusGeometry(7.92, 0.11, 10, 160), warmStone, [0, 0.26, 0]).rotation.x = Math.PI / 2;
  addMesh(group, new THREE.TorusGeometry(9.32, 0.1, 10, 160), bluestone, [0, 0.25, 0]).rotation.x = Math.PI / 2;
  addMesh(group, new THREE.TorusGeometry(14.0, 0.14, 10, 160), bluestone, [0, 0.25, 0]).rotation.x = Math.PI / 2;

  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const post = addMesh(group, new THREE.BoxGeometry(0.11, 0.32, 0.11), warmStone);
    placeOnRing(post, 9.26, a, 0.36);
  }

  // Timber waterfront lantern posts + shimmering amber water reflections
  const reflections: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.16;
    const postGroup = new THREE.Group();
    placeOnRing(postGroup, 9.05, a, 0.25);

    addMesh(postGroup, new THREE.CylinderGeometry(0.055, 0.07, 1.15, 8), timber, [0, 0.58, 0]);
    addMesh(postGroup, new THREE.BoxGeometry(0.42, 0.05, 0.05), timber, [0.18, 1.08, 0]);
    const lantern = addMesh(postGroup, new THREE.SphereGeometry(0.14, 12, 10), redLantern, [0.36, 0.9, 0]);
    lantern.scale.set(0.84, 1.28, 0.84);
    group.add(postGroup);

    // Warm shimmer reflection disc floating on the canal surface below lantern
    const refl = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), waterGlow.clone());
    refl.rotation.x = -Math.PI / 2;
    refl.position.set(Math.cos(a) * 9.55, 0.192, Math.sin(a) * 9.55);
    group.add(refl);
    reflections.push(refl);
  }

  // Miniature Northern Song Waterside Bookstore / Teahouse Pavilion (临水书坊亭, upper-right arc)
  const pavilion = new THREE.Group();
  placeOnRing(pavilion, 8.52, -0.68, 0.25);
  // Stone plinth + timber pillars + warm glowing Song lattice cabin
  addMesh(pavilion, new RoundedBoxGeometry(1.05, 0.14, 1.35, 2, 0.02), bluestone, [0, 0.07, 0]);
  addMesh(pavilion, new THREE.BoxGeometry(0.76, 0.72, 1.02), latticeMat, [0, 0.5, 0]);
  for (const [px, pz] of [[-0.44, -0.58], [0.44, -0.58], [-0.44, 0.58], [0.44, 0.58]]) {
    addMesh(pavilion, new THREE.CylinderGeometry(0.04, 0.045, 0.84, 8), timber, [px, 0.52, pz]);
  }
  // Sweeping upturned Song tiled roof (双层飞檐)
  const lowerRoof = addMesh(pavilion, new THREE.ConeGeometry(0.95, 0.36, 4), songTile, [0, 1.04, 0]);
  lowerRoof.rotation.y = Math.PI / 4;
  lowerRoof.scale.set(1.0, 1.0, 1.25);
  const upperRoof = addMesh(pavilion, new THREE.ConeGeometry(0.62, 0.28, 4), songTile, [0, 1.3, 0]);
  upperRoof.rotation.y = Math.PI / 4;
  upperRoof.scale.set(1.0, 1.0, 1.2);
  // Roof ridge beam + small timber mooring pier projecting slightly into water
  addMesh(pavilion, new THREE.BoxGeometry(0.07, 0.08, 0.65), warmStone, [0, 1.44, 0]);
  addMesh(pavilion, new THREE.BoxGeometry(0.55, 0.08, 0.72), timber, [0.76, 0.06, 0]);
  group.add(pavilion);

  // Graceful Northern Song Weeping Willow Trees (汴河垂柳) along inner bank
  for (const wa of [-0.28, 0.56, 0.94]) {
    const willow = new THREE.Group();
    placeOnRing(willow, 8.58, wa, 0.25);
    const trunk = addMesh(willow, new THREE.CylinderGeometry(0.05, 0.09, 0.78, 8), timber, [0, 0.38, 0]);
    trunk.rotation.z = -0.18;
    const crown = addMesh(willow, new THREE.DodecahedronGeometry(0.46, 1), willowLeaf, [0.14, 0.94, 0]);
    crown.scale.set(1.15, 0.78, 1.15);
    // Drooping willow frond clusters
    for (const [fx, fz] of [[0.38, 0.14], [0.22, -0.28], [-0.14, 0.24]]) {
      const frond = addMesh(willow, new THREE.ConeGeometry(0.14, 0.56, 7), willowLeaf, [fx, 0.68, fz]);
      frond.rotation.z = Math.PI;
    }
    group.add(willow);
  }

  return {
    root: group,
    animate: (elapsedTime) => {
      rippleGroup.rotation.y = -elapsedTime * 0.022;
      for (let i = 0; i < reflections.length; i++) {
        const s = 0.88 + Math.sin(elapsedTime * 2.4 + i * 0.9) * 0.18;
        reflections[i].scale.set(s, s * 1.25, 1);
      }
    },
  };
}

/** 5. BC 430 Athens — Veined Pentelic Marble Agora, Curved Doric Stoa Colonnade, Olive Trees & Braziers */
export function createAgoraMarbleTrack(): JourneyTrackEntry {
  const group = new THREE.Group();
  group.name = 'track-athens-bc430';

  const marbleTex = createMarbleFlagstoneTextures();

  const limestone = new THREE.MeshStandardMaterial({ color: '#ddd0b6', roughness: 0.88 });
  const warmMarble = new THREE.MeshStandardMaterial({
    map: marbleTex.map,
    bumpMap: marbleTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.78,
  });
  const terracotta = new THREE.MeshStandardMaterial({ color: '#b46f44', roughness: 0.84 });
  const antiqueGold = new THREE.MeshStandardMaterial({ color: '#c89b4e', roughness: 0.35, metalness: 0.62 });
  const oliveLeaf = new THREE.MeshStandardMaterial({ color: '#788968', roughness: 0.9 });
  const oliveTrunk = new THREE.MeshStandardMaterial({ color: '#6b533b', roughness: 0.92 });
  const flameGlow = new THREE.MeshStandardMaterial({
    color: '#ffe5a3',
    emissive: '#ef9632',
    emissiveIntensity: 1.05,
  });

  // Stepped marble stylobate & veined marble Agora ring way
  addMesh(group, createRingBandGeometry(7.65, 14.35, 0.18), limestone, [0, -0.08, 0]);
  addMesh(group, createRingBandGeometry(7.92, 13.98, 0.1, 0, Math.PI * 2, 0.05), warmMarble, [0, 0.1, 0]);

  // Classical terracotta & gold border bands
  addMesh(group, createRingBandGeometry(9.45, 9.75, 0.01), terracotta, [0, 0.204, 0]);
  addMesh(group, createRingBandGeometry(13.52, 13.8, 0.01), terracotta, [0, 0.204, 0]);

  // Stepped marble curbs
  addMesh(group, new THREE.TorusGeometry(7.9, 0.12, 10, 160), limestone, [0, 0.24, 0]).rotation.x = Math.PI / 2;
  addMesh(group, new THREE.TorusGeometry(14.1, 0.12, 10, 160), limestone, [0, 0.24, 0]).rotation.x = Math.PI / 2;

  // Curved Doric Stoa Colonnades (upper-right arc & lower-right arc with continuous marble architrave + terracotta cornice!)
  const buildStoaArc = (startA: number, endA: number, colCount: number) => {
    const stoaRadius = 8.42;
    // Two-stepped marble stylobate base
    addMesh(group, createRingBandGeometry(7.92, 9.05, 0.14, startA - 0.06, endA + 0.06), limestone, [0, 0.2, 0]);
    // Continuous curved architrave & terracotta roof cornice sitting atop columns
    addMesh(group, createRingBandGeometry(8.04, 8.82, 0.22, startA - 0.05, endA + 0.05), warmMarble, [0, 1.62, 0]);
    addMesh(group, createRingBandGeometry(7.96, 8.92, 0.1, startA - 0.06, endA + 0.06), terracotta, [0, 1.84, 0]);

    for (let i = 0; i < colCount; i++) {
      const a = startA + (i / (colCount - 1)) * (endA - startA);
      const col = new THREE.Group();
      placeOnRing(col, stoaRadius, a, 0.34);
      addMesh(col, new THREE.BoxGeometry(0.42, 0.1, 0.42), limestone, [0, 0.05, 0]);
      addMesh(col, new THREE.CylinderGeometry(0.135, 0.175, 1.12, 14), warmMarble, [0, 0.64, 0]);
      addMesh(col, new THREE.CylinderGeometry(0.22, 0.14, 0.09, 14), limestone, [0, 1.22, 0]);
      addMesh(col, new THREE.BoxGeometry(0.4, 0.08, 0.4), limestone, [0, 1.28, 0]);
      group.add(col);
    }
  };
  buildStoaArc(-1.05, -0.34, 6);
  buildStoaArc(0.36, 1.05, 6);

  // Miniature Pnyx Curved Speaker's Stone Steps (公民演讲石阶) between the colonnades
  const bema = new THREE.Group();
  placeOnRing(bema, 8.55, 0.0, 0.2);
  addMesh(bema, new THREE.BoxGeometry(0.56, 0.14, 1.18), limestone, [-0.12, 0.07, 0]);
  addMesh(bema, new THREE.BoxGeometry(0.36, 0.28, 0.86), warmMarble, [-0.22, 0.14, 0]);
  group.add(bema);

  // Pair of glowing Bronze Agora Tripod Braziers flanking the colonnade opening + Terracotta Amphora jars
  const flames: THREE.Mesh[] = [];
  for (const ba of [-0.24, 0.25]) {
    const brazier = new THREE.Group();
    placeOnRing(brazier, 8.75, ba, 0.22);
    addMesh(brazier, new THREE.CylinderGeometry(0.1, 0.16, 0.56, 10), antiqueGold, [0, 0.28, 0]);
    addMesh(brazier, new THREE.CylinderGeometry(0.22, 0.1, 0.18, 14), antiqueGold, [0, 0.62, 0]);
    const fl = addMesh(brazier, new THREE.OctahedronGeometry(0.14, 1), flameGlow, [0, 0.8, 0]);
    fl.scale.set(0.85, 1.25, 0.85);
    flames.push(fl);
    group.add(brazier);
  }

  // Stylized Ancient Mediterranean Olive Trees & Terracotta Amphorae
  for (const oa of [-1.22, 1.24]) {
    const olive = new THREE.Group();
    placeOnRing(olive, 8.6, oa, 0.22);
    const trunk = addMesh(olive, new THREE.CylinderGeometry(0.06, 0.1, 0.62, 8), oliveTrunk, [0, 0.31, 0]);
    trunk.rotation.z = 0.14;
    addMesh(olive, new THREE.DodecahedronGeometry(0.38, 1), oliveLeaf, [0.08, 0.78, 0]).scale.set(1.2, 0.82, 1.1);
    addMesh(olive, new THREE.DodecahedronGeometry(0.24, 1), oliveLeaf, [-0.18, 0.68, 0.16]);
    // Pair of classical terracotta amphora jars beside the olive tree
    addMesh(olive, new THREE.SphereGeometry(0.12, 12, 10), terracotta, [0.32, 0.16, 0.22]).scale.set(0.85, 1.35, 0.85);
    addMesh(olive, new THREE.CylinderGeometry(0.05, 0.04, 0.12, 10), terracotta, [0.32, 0.34, 0.22]);
    group.add(olive);
  }

  return {
    root: group,
    animate: (elapsedTime) => {
      for (let i = 0; i < flames.length; i++) {
        const s = 1 + Math.sin(elapsedTime * 5.8 + i * 2.1) * 0.1;
        flames[i].scale.set(0.85 * s, 1.25 * s, 0.85 * s);
      }
    },
  };
}

export function createAllEraTracks(): JourneyTrackEntry[] {
  return [
    createModernRoadTrack(),
    createRailwayTrack(),
    createSeaChannelTrack(),
    createBianheCanalTrack(),
    createAgoraMarbleTrack(),
  ];
}
