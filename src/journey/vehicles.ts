import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createBambooWeaveTextures,
  createBoilerRivetTextures,
  createContactShadowTexture,
  createGreekMeanderTexture,
  createLocomotivePlateTexture,
  createRenaissanceSailTexture,
  createSongLanternTexture,
  createSongWindowLatticeTexture,
  createWoodPlankTexture,
} from './textures';

export interface JourneyVehicleEntry {
  root: THREE.Group;
  projectionOrigin: THREE.Object3D;
  yOffset: number;
  rearPivotZ: number;
  partCount: number;
  partSummary: string;
  setExplode: (amount: number) => void;
  animate: (angle: number, restAngle: number, elapsedTime: number, laneRadius: number) => void;
}

interface ExplodablePart {
  object: THREE.Object3D;
  restPos: THREE.Vector3;
  explodePos: THREE.Vector3;
}

function createExplodeController() {
  const parts: ExplodablePart[] = [];
  function register(object: THREE.Object3D, offset: [number, number, number]) {
    const restPos = object.position.clone();
    const explodePos = restPos.clone().add(new THREE.Vector3(offset[0], offset[1], offset[2]));
    parts.push({ object, restPos, explodePos });
  }
  function apply(amount: number) {
    const t = THREE.MathUtils.clamp(amount, 0, 1);
    for (const p of parts) {
      p.object.position.lerpVectors(p.restPos, p.explodePos, t);
    }
  }
  return { register, apply, get count() { return parts.length; } };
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

function addContactShadow(
  parent: THREE.Object3D,
  shadowTex: THREE.CanvasTexture,
  width: number,
  length: number,
  y = 0.03,
  z = 0,
  opacity = 0.82
) {
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(0, y, z);
  parent.add(plane);
  return plane;
}

function addTube(
  parent: THREE.Object3D,
  points: Array<[number, number, number]>,
  radius: number,
  mat: THREE.Material,
  tubularSegments = 20,
  radialSegments = 8
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  return addMesh(parent, geo, mat);
}

/** 1. 2026 AI Era — Sculpted Retro-Modern Car with Explodable Sub-Assemblies */
export function createModernCarVehicle(
  color = '#32589B',
  shadowTex: THREE.CanvasTexture
): JourneyVehicleEntry {
  const car = new THREE.Group();
  car.name = 'vehicle-ai-2026';
  const explode = createExplodeController();

  addContactShadow(car, shadowTex, 2.7, 4.1, 0.07, 0.05, 0.82);

  const lowerBodyGroup = new THREE.Group();
  const cabinGroup = new THREE.Group();
  const frontTrimGroup = new THREE.Group();
  const rearTrimGroup = new THREE.Group();
  car.add(lowerBodyGroup, cabinGroup, frontTrimGroup, rearTrimGroup);

  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.14 });
  const trim = new THREE.MeshStandardMaterial({ color: '#343642', roughness: 0.68, metalness: 0.12 });
  const glass = new THREE.MeshStandardMaterial({ color: '#1b2438', roughness: 0.18, metalness: 0.35 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#2b2630', roughness: 0.88 });
  const rim = new THREE.MeshStandardMaterial({ color: '#d0d2da', roughness: 0.32, metalness: 0.65 });
  const white = new THREE.MeshStandardMaterial({
    color: '#fff8ec',
    emissive: '#ffefc7',
    emissiveIntensity: 0.18,
    roughness: 0.38,
  });
  const yellow = new THREE.MeshStandardMaterial({ color: '#edd864', roughness: 0.52 });
  const seam = new THREE.MeshStandardMaterial({ color: '#213b6e', roughness: 0.65 });
  const tail = new THREE.MeshStandardMaterial({
    color: '#b42f45',
    emissive: '#8f1e30',
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });

  function box(
    size: [number, number, number],
    r: number,
    mat: THREE.Material,
    pos: [number, number, number],
    parent: THREE.Object3D
  ) {
    return addMesh(parent, new RoundedBoxGeometry(size[0], size[1], size[2], 4, r), mat, pos);
  }

  function profile(shape: THREE.Shape, width: number, bevel: number, mat: THREE.Material, parent: THREE.Object3D) {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: width - 2 * bevel,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 5,
      steps: 1,
      curveSegments: 30,
    });
    geo.translate(0, 0, -(width - 2 * bevel) / 2);
    geo.rotateY(-Math.PI / 2);
    geo.deleteAttribute('uv');
    geo.deleteAttribute('normal');
    const smooth = mergeVertices(geo);
    smooth.computeVertexNormals();
    return addMesh(parent, smooth, mat);
  }

  // Sculpted lower body with genuine open wheel arches
  const body = new THREE.Shape();
  body.moveTo(-1.36, 0.46);
  body.lineTo(-1.36, 1.13);
  body.quadraticCurveTo(-1.35, 1.35, -1.12, 1.37);
  body.lineTo(0.64, 1.37);
  body.lineTo(1.25, 1.19);
  body.quadraticCurveTo(1.48, 1.12, 1.48, 0.94);
  body.lineTo(1.48, 0.47);
  body.lineTo(1.29, 0.47);
  body.absarc(0.87, 0.46, 0.42, 0, Math.PI, false);
  body.lineTo(-0.5, 0.46);
  body.absarc(-0.92, 0.46, 0.42, 0, Math.PI, false);
  body.lineTo(-1.36, 0.46);
  profile(body, 1.73, 0.085, paint, lowerBodyGroup);

  // Rounded tall greenhouse cabin
  const cabin = new THREE.Shape();
  cabin.moveTo(-1.18, 1.27);
  cabin.lineTo(-1.03, 2.1);
  cabin.quadraticCurveTo(-0.99, 2.34, -0.79, 2.36);
  cabin.lineTo(0.22, 2.36);
  cabin.quadraticCurveTo(0.42, 2.36, 0.51, 2.13);
  cabin.lineTo(0.84, 1.32);
  cabin.closePath();
  profile(cabin, 1.58, 0.12, paint, cabinGroup);

  function panel(
    points: Array<[number, number]>,
    origin: [number, number, number],
    u: [number, number, number],
    v: [number, number, number],
    mat: THREE.Material,
    parent: THREE.Object3D,
    radius = 0.065
  ) {
    const shape = new THREE.Shape();
    for (let i = 0; i < points.length; i++) {
      const a = new THREE.Vector2(...points[(i + points.length - 1) % points.length]);
      const b = new THREE.Vector2(...points[i]);
      const c = new THREE.Vector2(...points[(i + 1) % points.length]);
      const p = b.clone().add(a.sub(b).normalize().multiplyScalar(radius));
      const q = b.clone().add(c.sub(b).normalize().multiplyScalar(radius));
      if (!i) shape.moveTo(p.x, p.y);
      else shape.lineTo(p.x, p.y);
      shape.quadraticCurveTo(b.x, b.y, q.x, q.y);
    }
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape, 12);
    const posAttr = geo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      posAttr.setXYZ(
        i,
        origin[0] + u[0] * x + v[0] * y,
        origin[1] + u[1] * x + v[1] * y,
        origin[2] + u[2] * x + v[2] * y
      );
    }
    geo.computeVertexNormals();
    const m = mat.clone();
    m.side = THREE.DoubleSide;
    return addMesh(parent, geo, m);
  }

  // Windshield, side windows, roof rack lidar pod (2026 AI detail!)
  panel([[-0.66, 0], [0.66, 0], [0.64, 0.65], [-0.64, 0.65]], [0, 1.49, 0.962], [1, 0, 0], [0, 1, -0.407], trim, cabinGroup);
  panel([[-0.62, 0.045], [0.62, 0.045], [0.6, 0.605], [-0.6, 0.605]], [0, 1.49, 0.967], [1, 0, 0], [0, 1, -0.407], glass, cabinGroup);
  panel([[-0.57, 0], [0.57, 0], [0.53, 0.48], [-0.53, 0.48]], [0, 1.59, -1.27], [1, 0, 0], [0, 1, 0.18], glass, cabinGroup);

  // Subtle 2026 autonomous roof sensor bar
  box([0.52, 0.11, 0.24], 0.04, trim, [0, 2.41, 0.12], cabinGroup);
  box([0.36, 0.055, 0.05], 0.02, white, [0, 2.41, 0.24], cabinGroup);

  const wheels: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    panel([[0.68, 1.48], [-0.13, 1.48], [-0.13, 2.16], [0.39, 2.16]], [s * 0.795, 0, 0], [0, 0, 1], [0, 1, 0], trim, cabinGroup);
    panel([[0.619, 1.53], [-0.08, 1.53], [-0.08, 2.11], [0.36, 2.11]], [s * 0.801, 0, 0], [0, 0, 1], [0, 1, 0], glass, cabinGroup);
    panel([[-0.24, 1.51], [-1.035, 1.51], [-0.925, 2.16], [-0.24, 2.16]], [s * 0.795, 0, 0], [0, 0, 1], [0, 1, 0], trim, cabinGroup);
    panel([[-0.29, 1.56], [-0.978, 1.56], [-0.88, 2.11], [-0.29, 2.11]], [s * 0.801, 0, 0], [0, 0, 1], [0, 1, 0], glass, cabinGroup);

    // Door seam tube & handle
    addTube(
      lowerBodyGroup,
      [
        [s * 0.873, 1.42, 0.68],
        [s * 0.873, 1.28, 0.6],
        [s * 0.873, 0.98, 0.51],
        [s * 0.873, 0.64, 0.36],
        [s * 0.873, 0.64, -0.22],
        [s * 0.873, 1.41, -0.25],
      ],
      0.01,
      seam,
      36,
      6
    );
    box([0.03, 0.067, 0.14], 0.025, white, [s * 0.883, 1.29, -0.09], lowerBodyGroup);
    const stalk = box([0.21, 0.055, 0.055], 0.02, trim, [s * 0.95, 1.45, 0.51], cabinGroup);
    stalk.rotation.z = s * 0.25;
    box([0.16, 0.19, 0.25], 0.067, trim, [s * 1.075, 1.51, 0.49], cabinGroup);

    for (const z of [0.87, -0.92]) {
      const wheelMount = new THREE.Group();
      wheelMount.position.set(s * 0.86, 0.46, z);
      car.add(wheelMount);

      const wheel = new THREE.Group();
      wheelMount.add(wheel);
      wheels.push(wheel);
      wheel.userData.side = s;
      wheel.userData.zPos = z;

      const tire = addMesh(wheel, new THREE.CylinderGeometry(0.405, 0.405, 0.28, 36, 1), rubber);
      tire.rotation.z = Math.PI / 2;
      const shoulder = addMesh(wheel, new THREE.TorusGeometry(0.315, 0.09, 10, 36), rubber, [s * 0.12, 0, 0]);
      shoulder.rotation.y = Math.PI / 2;
      const hub = addMesh(wheel, new THREE.CylinderGeometry(0.238, 0.238, 0.017, 28), trim, [s * 0.215, 0, 0]);
      hub.rotation.z = Math.PI / 2;
      const ring = addMesh(wheel, new THREE.TorusGeometry(0.211, 0.022, 8, 32), rim, [s * 0.229, 0, 0]);
      ring.rotation.y = Math.PI / 2;
      for (let sp = 0; sp < 3; sp++) {
        const a = (sp * Math.PI * 2) / 3;
        const spoke = box([0.018, 0.115, 0.033], 0.012, rim, [s * 0.26, Math.cos(a) * 0.105, Math.sin(a) * 0.105], wheel);
        spoke.rotation.x = a;
      }

      explode.register(wheelMount, [s * 0.62, -0.04, z > 0 ? 0.22 : -0.22]);
    }
  }

  // Front fascia & rear assembly
  const scoop = box([0.46, 0.075, 0.33], 0.07, trim, [0, 1.369, 1.065], frontTrimGroup);
  scoop.rotation.x = -0.12;
  box([1.36, 0.35, 0.15], 0.14, rim, [0, 0.87, 1.54], frontTrimGroup);
  box([1.22, 0.29, 0.105], 0.12, white, [0, 0.87, 1.625], frontTrimGroup);
  for (const x of [-0.43, 0.43]) box([0.29, 0.245, 0.065], 0.09, white, [x, 0.89, 1.685], frontTrimGroup);
  box([0.31, 0.16, 0.045], 0.07, trim, [0, 0.875, 1.69], frontTrimGroup);
  box([0.53, 0.15, 0.09], 0.045, yellow, [0, 0.62, 1.635], frontTrimGroup);

  box([1.25, 0.14, 0.13], 0.055, trim, [0, 0.65, -1.465], rearTrimGroup);
  box([0.42, 0.15, 0.045], 0.025, yellow, [0, 0.92, -1.454], rearTrimGroup);
  for (const s of [-1, 1]) box([0.24, 0.2, 0.065], 0.065, tail, [s * 0.56, 1.05, -1.453], rearTrimGroup);

  explode.register(cabinGroup, [0, 1.38, -0.08]);
  explode.register(frontTrimGroup, [0, 0.28, 0.92]);
  explode.register(rearTrimGroup, [0, 0.24, -0.88]);

  const projectionOrigin = new THREE.Object3D();
  projectionOrigin.position.set(0, 1.774, 0.947);
  cabinGroup.add(projectionOrigin);

  return {
    root: car,
    projectionOrigin,
    yOffset: -(0.46 - 0.405),
    rearPivotZ: -0.92,
    partCount: explode.count + 1,
    partSummary: '底盘车身 · 传感座舱 · 前后灯组 · 四轮悬挂',
    setExplode: explode.apply,
    animate: (angle, restAngle, _elapsed, laneRadius) => {
      for (const w of wheels) {
        const s = (w.userData.side as number) ?? 1;
        const z = (w.userData.zPos as number) ?? 0;
        const r = laneRadius + s * 0.86;
        const front = z > 0;
        w.rotation.order = 'YXZ';
        w.rotation.y = front ? -Math.atan2(1.79, r) : 0;
        w.rotation.x = ((angle - restAngle) * (front ? Math.hypot(r, 1.79) : r)) / 0.405;
      }
    },
  };
}

/** 2. 1851 London — High-Craft Victorian Steam Locomotive with Lathe Stack, Rivets, Cylinders & Exploded Parts */
export function createSteamLocomotiveVehicle(
  accentColor = '#43646E',
  shadowTex: THREE.CanvasTexture
): JourneyVehicleEntry {
  const train = new THREE.Group();
  train.name = 'vehicle-london-1851';
  const explode = createExplodeController();

  addContactShadow(train, shadowTex, 2.5, 5.8, 0.05, -0.25, 0.86);

  const chassisGroup = new THREE.Group();
  const boilerGroup = new THREE.Group();
  const driveTrainGroup = new THREE.Group();
  const cabGroup = new THREE.Group();
  const tenderGroup = new THREE.Group();
  train.add(chassisGroup, boilerGroup, driveTrainGroup, cabGroup, tenderGroup);

  const rivetTex = createBoilerRivetTextures(accentColor);
  const plateTex = createLocomotivePlateTexture();

  const iron = new THREE.MeshStandardMaterial({ color: '#282f34', roughness: 0.56, metalness: 0.36 });
  const boilerMat = new THREE.MeshStandardMaterial({
    map: rivetTex.map,
    bumpMap: rivetTex.bumpMap,
    bumpScale: 0.035,
    roughness: 0.5,
    metalness: 0.24,
  });
  const brass = new THREE.MeshStandardMaterial({ color: '#d4aa58', roughness: 0.28, metalness: 0.72 });
  const copper = new THREE.MeshStandardMaterial({ color: '#b96f45', roughness: 0.32, metalness: 0.65 });
  const crimson = new THREE.MeshStandardMaterial({ color: '#9c362e', roughness: 0.52, metalness: 0.14 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#4c3629', roughness: 0.82 });
  const steel = new THREE.MeshStandardMaterial({ color: '#c4ccd2', roughness: 0.32, metalness: 0.72 });
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.38, metalness: 0.45 });
  const lampGlow = new THREE.MeshStandardMaterial({
    color: '#fff4d4',
    emissive: '#f5b857',
    emissiveIntensity: 1.0,
    roughness: 0.22,
  });
  const fireboxGlow = new THREE.MeshStandardMaterial({
    color: '#ff9642',
    emissive: '#e85a1c',
    emissiveIntensity: 1.15,
    roughness: 0.4,
  });

  // --- A. Chassis, Running Boards & Slatted Cowcatcher ---
  addMesh(chassisGroup, new RoundedBoxGeometry(1.56, 0.24, 3.72, 3, 0.035), iron, [0, 0.62, 0.12]);
  // Raised side running boards with brass trim edge
  for (const s of [-1, 1]) {
    addMesh(chassisGroup, new THREE.BoxGeometry(0.16, 0.055, 2.75), iron, [s * 0.82, 0.82, 0.42]);
    addMesh(chassisGroup, new THREE.BoxGeometry(0.03, 0.04, 2.75), brass, [s * 0.9, 0.82, 0.42]);
  }
  // Red front buffer beam + spring buffers + drawbar hook
  addMesh(chassisGroup, new RoundedBoxGeometry(1.74, 0.28, 0.22, 3, 0.035), crimson, [0, 0.62, 2.0]);
  for (const s of [-0.54, 0.54]) {
    const housing = addMesh(chassisGroup, new THREE.CylinderGeometry(0.11, 0.13, 0.18, 16), iron, [s, 0.62, 2.15]);
    housing.rotation.x = Math.PI / 2;
    const pad = addMesh(chassisGroup, new THREE.CylinderGeometry(0.14, 0.14, 0.04, 18), steel, [s, 0.62, 2.26]);
    pad.rotation.x = Math.PI / 2;
  }
  // Slatted Victorian cowcatcher
  addMesh(chassisGroup, new THREE.BoxGeometry(1.36, 0.05, 0.08), iron, [0, 0.24, 2.16]);
  for (let i = -3; i <= 3; i++) {
    const bar = addMesh(
      chassisGroup,
      new THREE.BoxGeometry(0.055, 0.44, 0.055),
      iron,
      [i * 0.17, 0.42, 2.08 - Math.abs(i) * 0.025]
    );
    bar.rotation.x = 0.52;
    bar.rotation.y = -i * 0.08;
  }

  // --- B. Riveted Boiler, Lathe Smokestack, Brass Domes & Curved Steam Pipes ---
  const boiler = addMesh(boilerGroup, new THREE.CylinderGeometry(0.62, 0.62, 2.18, 32), boilerMat, [0, 1.36, 0.56]);
  boiler.rotation.x = Math.PI / 2;

  const smokebox = addMesh(boilerGroup, new THREE.CylinderGeometry(0.64, 0.64, 0.64, 32), iron, [0, 1.36, 1.62]);
  smokebox.rotation.x = Math.PI / 2;

  // Convex hinged front smokebox door + central brass locking dart
  const frontDoor = addMesh(boilerGroup, new THREE.SphereGeometry(0.56, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.35), iron, [0, 1.36, 1.82]);
  frontDoor.rotation.x = Math.PI / 2;
  const dartHub = addMesh(boilerGroup, new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12), brass, [0, 1.36, 2.04]);
  dartHub.rotation.x = Math.PI / 2;
  addMesh(boilerGroup, new THREE.BoxGeometry(0.32, 0.035, 0.035), brass, [0, 1.36, 2.09]);

  // Polished brass boiler straps & builder nameplates
  for (const z of [-0.18, 0.38, 0.94, 1.32]) {
    addMesh(boilerGroup, new THREE.TorusGeometry(0.635, 0.032, 10, 36), brass, [0, 1.36, z]);
  }
  for (const s of [-1, 1]) {
    const plate = addMesh(boilerGroup, new THREE.BoxGeometry(0.025, 0.24, 0.62), plateMat, [s * 0.64, 1.42, 0.56]);
    plate.rotation.y = 0;
    // Handrail along boiler sides
    addTube(
      boilerGroup,
      [
        [s * 0.68, 1.66, -0.35],
        [s * 0.68, 1.66, 0.6],
        [s * 0.68, 1.66, 1.58],
      ],
      0.02,
      brass,
      14,
      8
    );
    // Curved exterior copper steam feed pipes sweeping down to cylinders
    addTube(
      boilerGroup,
      [
        [s * 0.24, 2.04, 0.62],
        [s * 0.68, 1.84, 0.95],
        [s * 0.8, 1.15, 1.32],
        [s * 0.84, 0.64, 1.42],
      ],
      0.042,
      copper,
      20,
      8
    );
  }

  // LatheGeometry sculpted flared Victorian smokestack
  const stackProfile = [
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.18, 0.12),
    new THREE.Vector2(0.155, 0.45),
    new THREE.Vector2(0.18, 0.78),
    new THREE.Vector2(0.29, 0.98),
    new THREE.Vector2(0.31, 1.06),
    new THREE.Vector2(0.22, 1.08),
    new THREE.Vector2(0.18, 0.92),
  ];
  addMesh(boilerGroup, new THREE.LatheGeometry(stackProfile, 28), iron, [0, 1.9, 1.56]);
  addMesh(boilerGroup, new THREE.TorusGeometry(0.295, 0.032, 10, 28), brass, [0, 2.94, 1.56]).rotation.x = Math.PI / 2;

  // LatheGeometry sculpted brass steam dome + smaller sand dome + whistle
  const domeProfile = [
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.26, 0.1),
    new THREE.Vector2(0.25, 0.42),
    new THREE.Vector2(0.21, 0.56),
    new THREE.Vector2(0.12, 0.64),
    new THREE.Vector2(0.0, 0.66),
  ];
  addMesh(boilerGroup, new THREE.LatheGeometry(domeProfile, 26), brass, [0, 1.92, 0.58]);
  addMesh(boilerGroup, new THREE.CylinderGeometry(0.18, 0.22, 0.34, 20), boilerMat, [0, 2.02, -0.02]);
  addMesh(boilerGroup, new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), brass, [0.18, 2.1, -0.25]);

  // Ornate brass headlamp mounted ahead of smokestack
  addMesh(boilerGroup, new THREE.BoxGeometry(0.28, 0.28, 0.24), brass, [0, 1.92, 1.94]);
  const lens = addMesh(boilerGroup, new THREE.CylinderGeometry(0.12, 0.12, 0.05, 18), lampGlow, [0, 1.92, 2.07]);
  lens.rotation.x = Math.PI / 2;
  addMesh(boilerGroup, new THREE.ConeGeometry(0.16, 0.12, 12), brass, [0, 2.12, 1.94]);

  // --- C. Drive Train: Cylinders, Flanged Spoked Driving Wheels & Eccentric Rods ---
  const wheelEntries: Array<{ mesh: THREE.Group; radius: number }> = [];
  const rods: THREE.Mesh[] = [];
  const wheelSpecs = [
    { z: 1.52, r: 0.34 },
    { z: 0.48, r: 0.5 },
    { z: -0.62, r: 0.5 },
  ];

  for (const s of [-1, 1]) {
    // External horizontal steam cylinder & valve chest
    const cyl = addMesh(driveTrainGroup, new THREE.CylinderGeometry(0.23, 0.23, 0.66, 20), iron, [s * 0.82, 0.56, 1.48]);
    cyl.rotation.x = Math.PI / 2;
    addMesh(driveTrainGroup, new THREE.TorusGeometry(0.235, 0.022, 8, 20), brass, [s * 0.82, 0.56, 1.79]);
    addMesh(driveTrainGroup, new THREE.TorusGeometry(0.235, 0.022, 8, 20), brass, [s * 0.82, 0.56, 1.17]);

    for (const spec of wheelSpecs) {
      const wg = new THREE.Group();
      wg.position.set(s * 0.76, spec.r + 0.06, spec.z);
      driveTrainGroup.add(wg);
      wheelEntries.push({ mesh: wg, radius: spec.r });

      const rimMesh = addMesh(wg, new THREE.TorusGeometry(spec.r - 0.04, 0.055, 10, 28), steel);
      rimMesh.rotation.y = Math.PI / 2;
      const innerRim = addMesh(wg, new THREE.TorusGeometry(spec.r - 0.085, 0.035, 8, 28), crimson);
      innerRim.rotation.y = Math.PI / 2;
      const hub = addMesh(wg, new THREE.CylinderGeometry(spec.r * 0.32, spec.r * 0.32, 0.14, 18), crimson);
      hub.rotation.z = Math.PI / 2;
      const cap = addMesh(wg, new THREE.CylinderGeometry(spec.r * 0.15, spec.r * 0.15, 0.17, 14), brass);
      cap.rotation.z = Math.PI / 2;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const sp = addMesh(wg, new THREE.BoxGeometry(0.036, spec.r * 1.78, 0.032), crimson);
        sp.rotation.x = a;
      }
    }

    // Animated side coupling rod linking driving wheels
    const rod = addMesh(driveTrainGroup, new THREE.BoxGeometry(0.06, 0.08, 1.24), steel, [s * 0.87, 0.56, -0.07]);
    rods.push(rod);
  }

  // --- D. Victorian Cab with Arched Windows, Curved Roof & Glowing Firebox ---
  addMesh(cabGroup, new RoundedBoxGeometry(1.58, 0.94, 1.24, 3, 0.04), boilerMat, [0, 1.2, -1.02]);
  // Glowing coal firebox door visible inside cab
  addMesh(cabGroup, new RoundedBoxGeometry(0.56, 0.42, 0.16, 2, 0.04), fireboxGlow, [0, 1.28, -0.52]);
  for (const sx of [-0.72, 0.72]) {
    for (const sz of [-0.46, -1.56]) {
      addMesh(cabGroup, new THREE.CylinderGeometry(0.045, 0.05, 0.92, 10), brass, [sx, 2.06, sz]);
    }
    // Arched brass window cornice
    addMesh(cabGroup, new THREE.BoxGeometry(0.06, 0.06, 1.14), brass, [sx, 2.48, -1.01]);
  }
  // Curved arched cab roof (ExtrudeGeometry)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.92, 0);
  roofShape.quadraticCurveTo(0, 0.28, 0.92, 0);
  roofShape.lineTo(0.92, 0.09);
  roofShape.quadraticCurveTo(0, 0.37, -0.92, 0.09);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 1.56, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  roofGeo.translate(0, 0, -0.78);
  addMesh(cabGroup, roofGeo, iron, [0, 2.46, -1.02]);

  // --- E. Panelled Coal Tender ---
  addMesh(tenderGroup, new RoundedBoxGeometry(1.48, 0.22, 1.38, 3, 0.03), iron, [0, 0.62, -2.44]);
  addMesh(tenderGroup, new RoundedBoxGeometry(1.44, 0.78, 1.28, 3, 0.04), darkWood, [0, 1.12, -2.44]);
  addMesh(tenderGroup, new RoundedBoxGeometry(1.52, 0.08, 1.36, 2, 0.02), brass, [0, 1.52, -2.44]);
  const coalMound = addMesh(tenderGroup, new THREE.DodecahedronGeometry(0.58, 1), iron, [0, 1.56, -2.44]);
  coalMound.scale.set(1.06, 0.48, 0.96);
  for (const s of [-1, 1]) {
    for (const z of [-2.08, -2.8]) {
      const tw = new THREE.Group();
      tw.position.set(s * 0.74, 0.38, z);
      tenderGroup.add(tw);
      wheelEntries.push({ mesh: tw, radius: 0.34 });
      addMesh(tw, new THREE.TorusGeometry(0.3, 0.05, 8, 22), steel).rotation.y = Math.PI / 2;
      addMesh(tw, new THREE.CylinderGeometry(0.11, 0.11, 0.12, 14), crimson).rotation.z = Math.PI / 2;
    }
  }

  // Animated 3D billowing steam puffs emerging from the Lathe smokestack
  const steamGroup = new THREE.Group();
  boilerGroup.add(steamGroup);
  const steamPuffs: Array<{ mesh: THREE.Mesh; phase: number; mat: THREE.MeshStandardMaterial }> = [];
  const puffGeo = new THREE.SphereGeometry(0.28, 14, 10);
  for (let i = 0; i < 10; i++) {
    const pMat = new THREE.MeshStandardMaterial({
      color: '#faf6ef',
      roughness: 1,
      metalness: 0,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const puff = new THREE.Mesh(puffGeo, pMat);
    steamGroup.add(puff);
    steamPuffs.push({ mesh: puff, phase: i / 10, mat: pMat });
  }

  // Register dramatic exploded-view part offsets (strong vertical + lateral lift for 33° camera!)
  explode.register(boilerGroup, [0.22, 1.55, 0.42]);
  explode.register(cabGroup, [-0.24, 1.22, -0.68]);
  explode.register(driveTrainGroup, [0.35, -0.25, 0.52]);
  explode.register(tenderGroup, [-0.18, 0.42, -1.45]);

  const projectionOrigin = new THREE.Object3D();
  projectionOrigin.position.set(0, 3.0, 1.56);
  boilerGroup.add(projectionOrigin);

  return {
    root: train,
    projectionOrigin,
    yOffset: 0.04,
    rearPivotZ: -0.4,
    partCount: explode.count + 1,
    partSummary: '铆钉锅炉 · 铜管烟囱 · 连杆动轮 · 驾驶室 · 煤水车',
    setExplode: explode.apply,
    animate: (angle, restAngle, elapsedTime, laneRadius) => {
      const dist = (angle - restAngle) * laneRadius;
      for (const w of wheelEntries) {
        w.mesh.rotation.x = dist / w.radius;
      }
      const crankAngle = dist / 0.5 + elapsedTime * 1.8;
      for (const rod of rods) {
        rod.position.y = 0.56 + Math.sin(crankAngle) * 0.095;
        rod.position.z = -0.07 + Math.cos(crankAngle) * 0.095;
      }
      for (const puff of steamPuffs) {
        const life = (elapsedTime * 0.38 + puff.phase) % 1;
        const rise = life * 2.65;
        const trailZ = -life * 2.55;
        const driftX = Math.sin(life * 5 + puff.phase * 12) * 0.22 + life * 0.48;
        puff.mesh.position.set(driftX, 3.05 + rise, 1.56 + trailZ);
        const sc = 0.52 + life * 2.15;
        puff.mesh.scale.set(sc * 1.15, sc * 0.88, sc * 1.12);
        puff.mat.opacity = Math.sin(life * Math.PI) * 0.64;
      }
    },
  };
}

/** 3. 1500 Florence — Sculpted Renaissance Caravel Ship with Woven Compass Sails, Rigging & Anchors */
export function createRenaissanceCaravelVehicle(
  accentColor = '#AC5246',
  shadowTex: THREE.CanvasTexture
): JourneyVehicleEntry {
  const ship = new THREE.Group();
  ship.name = 'vehicle-florence-1500';
  const explode = createExplodeController();

  addContactShadow(ship, shadowTex, 2.7, 5.1, 0.08, 0.0, 0.55);

  const hullGroup = new THREE.Group();
  const deckCastleGroup = new THREE.Group();
  const riggingGroup = new THREE.Group();
  ship.add(hullGroup, deckCastleGroup, riggingGroup);

  const woodTex = createWoodPlankTexture('#8c5d3c', '#452b18');
  const deckTex = createWoodPlankTexture('#cca476', '#6b4c30');
  const sailTex = createRenaissanceSailTexture(accentColor);

  const hullWood = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.78,
  });
  const darkOak = new THREE.MeshStandardMaterial({ color: '#4a2f1e', roughness: 0.85 });
  const deckWood = new THREE.MeshStandardMaterial({
    map: deckTex.map,
    bumpMap: deckTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.82,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    map: sailTex,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const plainSailMat = new THREE.MeshStandardMaterial({
    color: '#f5e8ce',
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const crimsonAccent = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const brass = new THREE.MeshStandardMaterial({ color: '#d4aa58', roughness: 0.34, metalness: 0.65 });
  const iron = new THREE.MeshStandardMaterial({ color: '#383d42', roughness: 0.55, metalness: 0.45 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#bfa174', roughness: 0.92 });
  const warmWindow = new THREE.MeshStandardMaterial({
    color: '#ffe8b4',
    emissive: '#ef9e3e',
    emissiveIntensity: 0.75,
  });

  // --- A. Tapered Double-Curved Oak Hull, Wale Strips, Rudder & Iron Anchors ---
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 2.38);
  hullShape.bezierCurveTo(0.92, 1.72, 1.1, 0.32, 0.88, -1.68);
  hullShape.lineTo(0.58, -2.08);
  hullShape.lineTo(-0.58, -2.08);
  hullShape.lineTo(-0.88, -1.68);
  hullShape.bezierCurveTo(-1.1, 0.32, -0.92, 1.72, 0, 2.38);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.92,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.11,
    bevelSegments: 4,
    curveSegments: 28,
  });
  hullGeo.rotateX(Math.PI / 2);
  addMesh(hullGroup, hullGeo, hullWood, [0, 1.0, 0]);

  // Projecting horizontal hull wales (rub-rails) & bow beakhead
  for (const s of [-1, 1]) {
    addTube(
      hullGroup,
      [
        [0, 1.02, 2.48],
        [s * 0.76, 0.88, 1.45],
        [s * 1.02, 0.82, 0.1],
        [s * 0.85, 0.96, -1.55],
        [s * 0.62, 1.08, -2.06],
      ],
      0.048,
      darkOak,
      24,
      8
    );
    // Miniature iron anchor hung at bow
    const anchorGroup = new THREE.Group();
    anchorGroup.position.set(s * 0.72, 0.88, 1.65);
    anchorGroup.rotation.z = s * 0.18;
    addMesh(anchorGroup, new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), iron, [0, -0.1, 0]);
    addMesh(anchorGroup, new THREE.BoxGeometry(0.05, 0.05, 0.24), darkOak, [0, 0.06, 0]);
    const fluke = addMesh(anchorGroup, new THREE.TorusGeometry(0.14, 0.024, 6, 16, Math.PI), iron, [0, -0.22, 0]);
    fluke.rotation.z = Math.PI;
    fluke.rotation.y = Math.PI / 2;
    hullGroup.add(anchorGroup);
  }
  // Stern wooden rudder
  addMesh(hullGroup, new RoundedBoxGeometry(0.12, 0.72, 0.36, 2, 0.02), darkOak, [0, 0.52, -2.22]);

  // --- B. Planked Deck, Stepped Aft Poop Castle, Barrels & Poop Lantern ---
  const deckGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.06, bevelEnabled: false, curveSegments: 22 });
  deckGeo.rotateX(Math.PI / 2);
  deckGeo.scale(0.88, 1, 0.92);
  addMesh(deckCastleGroup, deckGeo, deckWood, [0, 1.08, 0]);

  // Stepped Renaissance aft castle
  addMesh(deckCastleGroup, new RoundedBoxGeometry(1.42, 0.66, 1.24, 3, 0.05), darkOak, [0, 1.42, -1.38]);
  addMesh(deckCastleGroup, new RoundedBoxGeometry(1.52, 0.11, 1.32, 2, 0.03), crimsonAccent, [0, 1.76, -1.38]);
  // Raised forecastle beak deck
  addMesh(deckCastleGroup, new RoundedBoxGeometry(1.06, 0.36, 0.78, 3, 0.05), darkOak, [0, 1.26, 1.56]);
  addMesh(deckCastleGroup, new RoundedBoxGeometry(1.14, 0.08, 0.84, 2, 0.02), crimsonAccent, [0, 1.46, 1.56]);

  // Stern warm mullioned gallery windows + sculpted brass poop lantern
  for (const x of [-0.36, 0, 0.36]) {
    addMesh(deckCastleGroup, new THREE.BoxGeometry(0.22, 0.24, 0.05), brass, [x, 1.42, -2.01]);
    addMesh(deckCastleGroup, new THREE.BoxGeometry(0.16, 0.18, 0.06), warmWindow, [x, 1.42, -2.02]);
  }
  addMesh(deckCastleGroup, new THREE.CylinderGeometry(0.03, 0.03, 0.32, 8), brass, [0, 1.94, -1.96]);
  addMesh(deckCastleGroup, new THREE.OctahedronGeometry(0.16, 0), warmWindow, [0, 2.16, -1.96]);
  addMesh(deckCastleGroup, new THREE.ConeGeometry(0.16, 0.14, 6), brass, [0, 2.34, -1.96]);

  // Deck cargo barrels & coiled rope spools
  for (const [bx, bz] of [[-0.45, 0.6], [-0.42, 0.28], [0.46, -0.35]]) {
    addMesh(deckCastleGroup, new THREE.CylinderGeometry(0.13, 0.13, 0.28, 12), hullWood, [bx, 1.22, bz]);
    addMesh(deckCastleGroup, new THREE.TorusGeometry(0.135, 0.015, 6, 16), iron, [bx, 1.28, bz]).rotation.x = Math.PI / 2;
    addMesh(deckCastleGroup, new THREE.TorusGeometry(0.135, 0.015, 6, 16), iron, [bx, 1.16, bz]).rotation.x = Math.PI / 2;
  }

  // --- C. Twin Square Masts, Lateen Mizzen Sail, Billowing Canvas & Standing Rigging ---
  const bowsprit = addMesh(riggingGroup, new THREE.CylinderGeometry(0.038, 0.075, 1.65, 10), darkOak, [0, 1.46, 2.58]);
  bowsprit.rotation.x = Math.PI / 3;

  function createBillowingSail(w: number, h: number, bulge: number, mat: THREE.Material) {
    const geo = new THREE.PlaneGeometry(w, h, 14, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const nx = x / (w * 0.5);
      const ny = y / (h * 0.5);
      const z = Math.cos(nx * Math.PI * 0.46) * Math.cos(ny * Math.PI * 0.48) * bulge;
      pos.setZ(i, z);
    }
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  // Main mast + crow's nest + Florentine compass-cross billowing main sail
  addMesh(riggingGroup, new THREE.CylinderGeometry(0.055, 0.095, 3.35, 14), darkOak, [0, 2.66, 0.18]);
  addMesh(riggingGroup, new THREE.CylinderGeometry(0.042, 0.042, 2.38, 10), darkOak, [0, 3.44, 0.28]).rotation.z = Math.PI / 2;
  const mainSail = createBillowingSail(2.22, 1.64, 0.48, sailMat);
  mainSail.position.set(0, 2.6, 0.3);
  mainSail.castShadow = true;
  riggingGroup.add(mainSail);

  // Crow's nest & fluttering crimson pennant
  addMesh(riggingGroup, new THREE.CylinderGeometry(0.28, 0.21, 0.24, 14), brass, [0, 3.74, 0.18]);
  const pennant = addMesh(riggingGroup, new THREE.ConeGeometry(0.12, 0.72, 4), crimsonAccent, [0, 4.2, -0.18]);
  pennant.rotation.x = -Math.PI / 2;

  // Fore mast + billowing fore sail
  addMesh(riggingGroup, new THREE.CylinderGeometry(0.042, 0.068, 2.35, 12), darkOak, [0, 2.18, 1.44]);
  addMesh(riggingGroup, new THREE.CylinderGeometry(0.034, 0.034, 1.64, 10), darkOak, [0, 2.74, 1.5]).rotation.z = Math.PI / 2;
  const foreSail = createBillowingSail(1.48, 1.08, 0.34, sailMat);
  foreSail.position.set(0, 2.18, 1.52);
  foreSail.castShadow = true;
  riggingGroup.add(foreSail);

  // Aft Mizzen mast + iconic triangular Mediterranean lateen sail
  addMesh(riggingGroup, new THREE.CylinderGeometry(0.036, 0.055, 1.95, 10), darkOak, [0, 2.52, -1.28]);
  const lateenYard = addMesh(riggingGroup, new THREE.CylinderGeometry(0.025, 0.025, 1.75, 8), darkOak, [0, 2.86, -1.28]);
  lateenYard.rotation.x = 0.62;
  const lateenShape = new THREE.Shape();
  lateenShape.moveTo(0, 0);
  lateenShape.lineTo(0.85, 0.55);
  lateenShape.quadraticCurveTo(0.15, -0.15, -0.58, -0.45);
  lateenShape.closePath();
  const lateenGeo = new THREE.ShapeGeometry(lateenShape, 10);
  lateenGeo.rotateY(Math.PI / 2);
  const lateenSail = addMesh(riggingGroup, lateenGeo, plainSailMat, [0.06, 2.65, -1.28]);
  lateenSail.rotation.y = 0.14;

  // Taut standing rigging shrouds & forestays (TubeGeometry)
  addTube(riggingGroup, [[0, 3.85, 0.18], [0, 2.8, 1.44], [0, 1.85, 3.1]], 0.015, ropeMat, 16, 6);
  addTube(riggingGroup, [[0, 3.85, 0.18], [0, 3.35, -1.28]], 0.014, ropeMat, 10, 6);
  for (const s of [-1, 1]) {
    addTube(riggingGroup, [[0, 3.68, 0.18], [s * 0.92, 1.05, 0.02]], 0.015, ropeMat, 8, 6);
    addTube(riggingGroup, [[0, 3.68, 0.18], [s * 0.88, 1.05, 0.35]], 0.015, ropeMat, 8, 6);
    addTube(riggingGroup, [[0, 2.8, 1.44], [s * 0.7, 1.08, 1.38]], 0.013, ropeMat, 8, 6);
  }

  explode.register(deckCastleGroup, [-0.22, 0.96, -0.35]);
  explode.register(riggingGroup, [0.28, 1.85, 0.2]);

  const projectionOrigin = new THREE.Object3D();
  projectionOrigin.position.set(0, 2.62, 0.78);
  riggingGroup.add(projectionOrigin);

  return {
    root: ship,
    projectionOrigin,
    yOffset: -0.06,
    rearPivotZ: -0.25,
    partCount: explode.count + 1,
    partSummary: '橡木船体与铁锚 · 船尾楼 · 三桅鼓风罗盘帆索',
    setExplode: explode.apply,
    animate: (_angle, _restAngle, elapsedTime) => {
      ship.rotation.z = Math.sin(elapsedTime * 1.65) * 0.045;
      ship.rotation.x = Math.cos(elapsedTime * 1.25) * 0.028;
      pennant.rotation.z = Math.sin(elapsedTime * 4.2) * 0.18;
    },
  };
}

/** 4. 1082 Northern Song — Exquisite Bianhe Canal Boat (乌篷灯舫) with Woven Bamboo, Lattice Windows, Tea Table & Lanterns */
export function createSongCanalBoatVehicle(
  accentColor = '#457668',
  shadowTex: THREE.CanvasTexture
): JourneyVehicleEntry {
  const boat = new THREE.Group();
  boat.name = 'vehicle-northern-song';
  const explode = createExplodeController();

  addContactShadow(boat, shadowTex, 2.3, 5.4, 0.07, 0.0, 0.52);

  const hullGroup = new THREE.Group();
  const pavilionGroup = new THREE.Group();
  const deckPropsGroup = new THREE.Group();
  const lanternsAndOarGroup = new THREE.Group();
  boat.add(hullGroup, pavilionGroup, deckPropsGroup, lanternsAndOarGroup);

  const woodTex = createWoodPlankTexture('#60412c', '#2e1d12');
  const deckTex = createWoodPlankTexture('#c49b6c', '#6e4e30');
  const bambooTex = createBambooWeaveTextures();
  const latticeTex = createSongWindowLatticeTexture();
  const lanternTex = createSongLanternTexture();

  const hullWood = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.82,
  });
  const deckTimber = new THREE.MeshStandardMaterial({
    map: deckTex.map,
    bumpMap: deckTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.84,
  });
  const bambooCanopy = new THREE.MeshStandardMaterial({
    map: bambooTex.map,
    bumpMap: bambooTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const latticeWindowMat = new THREE.MeshStandardMaterial({
    map: latticeTex,
    emissiveMap: latticeTex,
    emissive: '#f09e44',
    emissiveIntensity: 0.55,
    roughness: 0.45,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    map: lanternTex,
    emissiveMap: lanternTex,
    emissive: '#ef8633',
    emissiveIntensity: 0.82,
    roughness: 0.35,
  });
  const lacquerRed = new THREE.MeshStandardMaterial({ color: '#8f3526', roughness: 0.46, metalness: 0.08 });
  const celadon = new THREE.MeshStandardMaterial({ color: '#8bb6a8', roughness: 0.25, metalness: 0.1 });
  const jadeTrim = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.65 });
  const paperBook = new THREE.MeshStandardMaterial({ color: '#f4e7cb', roughness: 0.9 });

  // --- A. Poetic Upturned Crescent Bianhe Hull ---
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 2.65);
  hullShape.quadraticCurveTo(0.9, 1.38, 0.78, -0.4);
  hullShape.quadraticCurveTo(0.68, -1.72, 0, -2.42);
  hullShape.quadraticCurveTo(-0.68, -1.72, -0.78, -0.4);
  hullShape.quadraticCurveTo(-0.9, 1.38, 0, 2.65);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 26,
  });
  hullGeo.rotateX(Math.PI / 2);
  addMesh(hullGroup, hullGeo, hullWood, [0, 0.7, 0]);

  const deckGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.05, bevelEnabled: false, curveSegments: 22 });
  deckGeo.rotateX(Math.PI / 2);
  deckGeo.scale(0.86, 1, 0.92);
  addMesh(hullGroup, deckGeo, deckTimber, [0, 0.76, 0]);

  // Gently sweeping upturned gunwale rails fore & aft
  for (const s of [-1, 1]) {
    addTube(
      hullGroup,
      [
        [0, 1.02, 2.66],
        [s * 0.68, 0.84, 1.55],
        [s * 0.79, 0.78, 0.0],
        [s * 0.64, 0.84, -1.55],
        [0, 0.96, -2.42],
      ],
      0.042,
      lacquerRed,
      24,
      8
    );
  }

  // --- B. Woven Bamboo Arched Canopy (乌篷) + Glowing Song Lattice Windows ---
  const canopyGeo = new THREE.CylinderGeometry(0.76, 0.8, 2.15, 28, 1, true, -Math.PI / 2, Math.PI);
  canopyGeo.rotateZ(Math.PI / 2);
  canopyGeo.rotateY(Math.PI / 2);
  addMesh(pavilionGroup, canopyGeo, bambooCanopy, [0, 0.98, -0.18]);

  // Layered eaves & carved bamboo arched ribs
  for (const z of [-1.22, -0.72, -0.18, 0.36, 0.86]) {
    addMesh(pavilionGroup, new THREE.TorusGeometry(0.795, 0.036, 8, 26, Math.PI), jadeTrim, [0, 0.98, z]);
  }
  // Glowing wooden lattice cabin walls on both sides
  for (const s of [-1, 1]) {
    addMesh(pavilionGroup, new THREE.BoxGeometry(0.06, 0.44, 1.72), latticeWindowMat, [s * 0.68, 1.0, -0.18]);
    // Miniature vermilion balustrades along deck
    addMesh(pavilionGroup, new THREE.BoxGeometry(0.045, 0.05, 2.18), lacquerRed, [s * 0.72, 1.0, -0.18]);
    for (const pz of [-1.15, -0.5, 0.15, 0.8]) {
      addMesh(pavilionGroup, new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6), lacquerRed, [s * 0.72, 0.88, pz]);
    }
  }
  // Warm rear cabin screen
  addMesh(pavilionGroup, new THREE.BoxGeometry(1.18, 0.62, 0.06), latticeWindowMat, [0, 1.12, -1.16]);

  // --- C. Foredeck Song Tea Table, Celadon Teapot & Stacked Woodblock Books ---
  addMesh(deckPropsGroup, new RoundedBoxGeometry(0.68, 0.06, 0.44, 2, 0.015), lacquerRed, [0, 1.02, 1.24]);
  for (const [lx, lz] of [[-0.28, 1.06], [0.28, 1.06], [-0.28, 1.42], [0.28, 1.42]]) {
    addMesh(deckPropsGroup, new THREE.BoxGeometry(0.04, 0.24, 0.04), lacquerRed, [lx, 0.88, lz]);
  }
  // Miniature Ru-ware celadon teapot (LatheGeometry) & teacups
  const potProfile = [
    new THREE.Vector2(0.06, 0),
    new THREE.Vector2(0.11, 0.06),
    new THREE.Vector2(0.1, 0.14),
    new THREE.Vector2(0.05, 0.18),
    new THREE.Vector2(0.07, 0.2),
    new THREE.Vector2(0.0, 0.22),
  ];
  addMesh(deckPropsGroup, new THREE.LatheGeometry(potProfile, 16), celadon, [-0.12, 1.05, 1.24]);
  addMesh(deckPropsGroup, new THREE.CylinderGeometry(0.04, 0.028, 0.06, 12), celadon, [0.06, 1.08, 1.18]);
  addMesh(deckPropsGroup, new THREE.CylinderGeometry(0.04, 0.028, 0.06, 12), celadon, [0.16, 1.08, 1.28]);
  // Neatly stacked Northern Song woodblock books
  addMesh(deckPropsGroup, new THREE.BoxGeometry(0.2, 0.045, 0.26), paperBook, [0.18, 1.07, 1.32]);
  addMesh(deckPropsGroup, new THREE.BoxGeometry(0.19, 0.045, 0.25), jadeTrim, [0.17, 1.115, 1.31]);

  // --- D. Arched Bamboo Poles, Lathe Ribbed Paper Lanterns & Stern Sculling Oar (橹) ---
  addTube(
    lanternsAndOarGroup,
    [
      [0, 0.8, 1.72],
      [0, 1.65, 1.9],
      [0, 2.28, 2.08],
      [0, 2.18, 2.26],
    ],
    0.03,
    lacquerRed,
    18,
    8
  );
  const lanternProfile = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.1, 0.03),
    new THREE.Vector2(0.19, 0.12),
    new THREE.Vector2(0.22, 0.26),
    new THREE.Vector2(0.19, 0.4),
    new THREE.Vector2(0.1, 0.49),
    new THREE.Vector2(0.0, 0.52),
  ];
  const lanternGeo = new THREE.LatheGeometry(lanternProfile, 22);

  const bowLantern = new THREE.Group();
  bowLantern.position.set(0, 2.16, 2.26);
  lanternsAndOarGroup.add(bowLantern);
  addMesh(bowLantern, lanternGeo, lanternMat, [0, -0.52, 0]);
  addMesh(bowLantern, new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12), lacquerRed, [0, -0.02, 0]);
  addMesh(bowLantern, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), lacquerRed, [0, -0.52, 0]);
  addMesh(bowLantern, new THREE.CylinderGeometry(0.015, 0.03, 0.24, 8), lacquerRed, [0, -0.66, 0]);

  // Stern glowing lantern & swaying sculling oar
  addTube(lanternsAndOarGroup, [[0, 0.86, -1.78], [0, 1.75, -1.94], [0, 1.68, -2.1]], 0.024, lacquerRed, 12, 8);
  const sternLantern = addMesh(lanternsAndOarGroup, lanternGeo, lanternMat, [0, 1.24, -2.1]);
  sternLantern.scale.setScalar(0.76);

  const oar = new THREE.Group();
  oar.position.set(0.38, 0.82, -1.85);
  addMesh(oar, new THREE.CylinderGeometry(0.026, 0.032, 1.65, 8), deckTimber, [0, -0.18, -0.52]).rotation.x = Math.PI / 2 + 0.34;
  addMesh(oar, new THREE.BoxGeometry(0.16, 0.03, 0.56), hullWood, [0, -0.45, -1.32]).rotation.x = 0.34;
  lanternsAndOarGroup.add(oar);

  explode.register(pavilionGroup, [-0.2, 1.42, -0.15]);
  explode.register(deckPropsGroup, [0.32, 0.86, 0.78]);
  explode.register(lanternsAndOarGroup, [0.18, 1.15, 0.52]);

  const projectionOrigin = new THREE.Object3D();
  projectionOrigin.position.set(0, 1.92, 2.26);
  lanternsAndOarGroup.add(projectionOrigin);

  return {
    root: boat,
    projectionOrigin,
    yOffset: -0.02,
    rearPivotZ: -0.2,
    partCount: explode.count + 1,
    partSummary: '弯月船体 · 竹编乌篷与格窗 · 汝窑茶案 · 汴京纸灯',
    setExplode: explode.apply,
    animate: (_angle, _restAngle, elapsedTime) => {
      boat.rotation.z = Math.sin(elapsedTime * 1.4) * 0.032;
      boat.rotation.x = Math.cos(elapsedTime * 1.1) * 0.02;
      bowLantern.rotation.z = Math.sin(elapsedTime * 2.3) * 0.09;
      oar.rotation.y = Math.sin(elapsedTime * 2.1) * 0.24;
    },
  };
}

/** 5. BC 430 Athens — Classical Bronze & Terracotta Chariot with Greek Key Meander, Brazier & Papyrus Scrolls */
export function createAthenianChariotVehicle(
  accentColor = '#A8743B',
  shadowTex: THREE.CanvasTexture
): JourneyVehicleEntry {
  const chariot = new THREE.Group();
  chariot.name = 'vehicle-athens-bc430';
  const explode = createExplodeController();

  addContactShadow(chariot, shadowTex, 2.8, 4.3, 0.03, 0.45, 0.78);

  const chassisGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const wheelsGroup = new THREE.Group();
  const agoraPropsGroup = new THREE.Group();
  chariot.add(chassisGroup, bodyGroup, wheelsGroup, agoraPropsGroup);

  const meanderTex = createGreekMeanderTexture();

  const bronze = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.32, metalness: 0.68 });
  const antiqueGold = new THREE.MeshStandardMaterial({ color: '#d8ae5e', roughness: 0.28, metalness: 0.74 });
  const terracottaFrieze = new THREE.MeshStandardMaterial({
    map: meanderTex,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const marble = new THREE.MeshStandardMaterial({ color: '#f0e6d2', roughness: 0.78 });
  const oak = new THREE.MeshStandardMaterial({ color: '#6b4a30', roughness: 0.84 });
  const papyrus = new THREE.MeshStandardMaterial({ color: '#efe0bb', roughness: 0.9 });
  const flameGlow = new THREE.MeshStandardMaterial({
    color: '#ffe5a3',
    emissive: '#ef9632',
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });

  // --- A. Oak Platform, Turned Bronze Axle & Curved Pulling Shafts with Double-Arch Yoke ---
  addMesh(chassisGroup, new RoundedBoxGeometry(1.56, 0.14, 1.7, 3, 0.04), oak, [0, 0.82, -0.2]);
  addMesh(chassisGroup, new RoundedBoxGeometry(1.62, 0.06, 1.76, 2, 0.02), bronze, [0, 0.86, -0.2]);
  const axle = addMesh(chassisGroup, new THREE.CylinderGeometry(0.075, 0.075, 2.46, 16), bronze, [0, 0.78, -0.28]);
  axle.rotation.z = Math.PI / 2;

  // Sweeping S-curved wooden pulling shafts & sculpted double-arch bronze yoke
  for (const s of [-1, 1]) {
    addTube(
      chassisGroup,
      [
        [s * 0.44, 0.8, 0.45],
        [s * 0.44, 0.84, 1.35],
        [s * 0.44, 1.1, 2.15],
        [s * 0.44, 1.24, 2.58],
      ],
      0.042,
      oak,
      20,
      8
    );
  }
  addTube(
    chassisGroup,
    [
      [-0.86, 1.14, 2.52],
      [-0.44, 1.32, 2.56],
      [0, 1.18, 2.56],
      [0.44, 1.32, 2.56],
      [0.86, 1.14, 2.52],
    ],
    0.052,
    antiqueGold,
    24,
    10
  );

  // --- B. Curved Terracotta Breastwork with Greek Key Meander & Embossed Shield Boss ---
  const wallGeo = new THREE.CylinderGeometry(0.78, 0.73, 1.0, 32, 1, true, -Math.PI * 0.68, Math.PI * 1.36);
  addMesh(bodyGroup, wallGeo, terracottaFrieze, [0, 1.36, -0.02]);

  // Hammered bronze top & bottom rims + classical side grab loops
  const topRim = addMesh(bodyGroup, new THREE.TorusGeometry(0.78, 0.058, 10, 32, Math.PI * 1.36), antiqueGold, [0, 1.86, -0.02]);
  topRim.rotation.x = Math.PI / 2;
  topRim.rotation.z = -Math.PI * 0.18;

  const botRim = addMesh(bodyGroup, new THREE.TorusGeometry(0.73, 0.048, 10, 32, Math.PI * 1.36), bronze, [0, 0.88, -0.02]);
  botRim.rotation.x = Math.PI / 2;
  botRim.rotation.z = -Math.PI * 0.18;

  for (const s of [-1, 1]) {
    addTube(
      bodyGroup,
      [
        [s * 0.72, 1.86, -0.42],
        [s * 0.82, 2.02, -0.64],
        [s * 0.74, 1.66, -0.82],
      ],
      0.036,
      antiqueGold,
      14,
      8
    );
  }
  // Embossed circular bronze shield medallion on front prow
  const shield = addMesh(bodyGroup, new THREE.CylinderGeometry(0.32, 0.36, 0.08, 24), antiqueGold, [0, 1.36, 0.77]);
  shield.rotation.x = Math.PI / 2;
  addMesh(bodyGroup, new THREE.SphereGeometry(0.11, 16, 12), bronze, [0, 1.36, 0.81]);

  // --- C. Two Monumental 8-Spoke Tapered Bronze-Rimmed Chariot Wheels ---
  const wheels: THREE.Group[] = [];
  const wheelRadius = 0.8;
  const hubProfile = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.1, 0.02),
    new THREE.Vector2(0.17, 0.12),
    new THREE.Vector2(0.17, 0.24),
    new THREE.Vector2(0.11, 0.34),
    new THREE.Vector2(0.0, 0.38),
  ];
  const hubGeo = new THREE.LatheGeometry(hubProfile, 20);
  hubGeo.translate(0, -0.19, 0);
  hubGeo.rotateZ(Math.PI / 2);

  for (const s of [-1, 1]) {
    const wheelMount = new THREE.Group();
    wheelMount.position.set(s * 1.08, wheelRadius, -0.28);
    wheelsGroup.add(wheelMount);

    const wg = new THREE.Group();
    wheelMount.add(wg);
    wheels.push(wg);

    addMesh(wg, new THREE.TorusGeometry(wheelRadius - 0.05, 0.064, 10, 36), bronze).rotation.y = Math.PI / 2;
    addMesh(wg, new THREE.TorusGeometry(wheelRadius - 0.11, 0.048, 8, 36), oak).rotation.y = Math.PI / 2;
    addMesh(wg, hubGeo, antiqueGold);

    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const spoke = addMesh(wg, new THREE.CylinderGeometry(0.024, 0.034, wheelRadius * 1.82, 8), oak);
      spoke.rotation.x = a;
    }

    explode.register(wheelMount, [s * 0.72, 0.0, 0]);
  }

  // --- D. Fluted Doric Marble Pedestal, Lathe Bronze Brazier & Papyrus Scrolls ---
  addMesh(agoraPropsGroup, new THREE.BoxGeometry(0.46, 0.1, 0.46), marble, [0, 0.94, 0.06]);
  addMesh(agoraPropsGroup, new THREE.CylinderGeometry(0.17, 0.21, 0.54, 12), marble, [0, 1.24, 0.06]);
  const brazierProfile = [
    new THREE.Vector2(0.12, 0),
    new THREE.Vector2(0.14, 0.08),
    new THREE.Vector2(0.32, 0.2),
    new THREE.Vector2(0.36, 0.28),
    new THREE.Vector2(0.28, 0.28),
    new THREE.Vector2(0.18, 0.14),
  ];
  addMesh(agoraPropsGroup, new THREE.LatheGeometry(brazierProfile, 24), antiqueGold, [0, 1.5, 0.06]);
  const flame = addMesh(agoraPropsGroup, new THREE.OctahedronGeometry(0.22, 1), flameGlow, [0, 1.9, 0.06]);
  flame.scale.set(0.88, 1.28, 0.88);

  // Basket of rolled papyrus scrolls (Agora public debate scripts!)
  addMesh(agoraPropsGroup, new THREE.CylinderGeometry(0.18, 0.14, 0.34, 14), bronze, [-0.42, 1.06, -0.45]);
  for (const [sx, sz, rot] of [[-0.45, -0.42, 0.12], [-0.38, -0.48, -0.14], [-0.41, -0.45, 0.04]]) {
    const scroll = addMesh(agoraPropsGroup, new THREE.CylinderGeometry(0.038, 0.038, 0.44, 10), papyrus, [sx, 1.24, sz]);
    scroll.rotation.z = rot;
    scroll.rotation.x = rot * 0.6;
  }

  explode.register(bodyGroup, [-0.18, 1.28, 0.24]);
  explode.register(agoraPropsGroup, [0.26, 2.05, -0.18]);

  const projectionOrigin = new THREE.Object3D();
  projectionOrigin.position.set(0, 1.92, 0.18);
  agoraPropsGroup.add(projectionOrigin);

  return {
    root: chariot,
    projectionOrigin,
    yOffset: 0.0,
    rearPivotZ: -0.28,
    partCount: explode.count + 1,
    partSummary: '弯曲双辕与青铜轭 · 回纹战车厢 · 八辐大轮 · 火盆与纸莎草卷',
    setExplode: explode.apply,
    animate: (angle, restAngle, elapsedTime, laneRadius) => {
      const dist = (angle - restAngle) * laneRadius;
      for (const w of wheels) {
        w.rotation.x = dist / wheelRadius;
      }
      const flicker = 1 + Math.sin(elapsedTime * 6.5) * 0.08;
      flame.scale.set(0.88 * flicker, 1.28 * flicker, 0.88 * flicker);
    },
  };
}

export function createAllEraVehicles(): JourneyVehicleEntry[] {
  const shadowTex = createContactShadowTexture();
  return [
    createModernCarVehicle('#32589B', shadowTex),
    createSteamLocomotiveVehicle('#43646E', shadowTex),
    createRenaissanceCaravelVehicle('#AC5246', shadowTex),
    createSongCanalBoatVehicle('#457668', shadowTex),
    createAthenianChariotVehicle('#A8743B', shadowTex),
  ];
}
