import * as THREE from 'three';
import {
  HumanAppearance,
  TextureBundle,
  createFaceTexture,
  createHairTexture,
  createJeansTexture,
  createShirtTexture,
  createShoeTexture,
  createSkinTexture,
} from './textures';

export interface HumanLimbs {
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  lF: THREE.Group;
  rF: THREE.Group;
  lK: THREE.Group;
  rK: THREE.Group;
  headGroup: THREE.Group;
  torsoGroup: THREE.Group;
}

export const PLAYER_APPEARANCE: HumanAppearance = {
  skinHex: '#c89262',
  hairHex: '#181210',
  eyeHex: '#3b2514',
  beard: true,
  shirtStyle: 'jacket_denim',
  shirtHex: '#1f2937',
  shirtAccent: '#eab308',
  pantsHex: '#1e3a5f',
  shoeHex: '#111827',
  shoeAccent: '#f59e0b',
};

export const POLICE_APPEARANCE: HumanAppearance = {
  skinHex: '#c68d5d',
  hairHex: '#120e0b',
  eyeHex: '#2c1b10',
  beard: false,
  shirtStyle: 'police_co',
  shirtHex: '#2e5134',
  shirtAccent: '#84cc16',
  pantsHex: '#1d3221',
  shoeHex: '#0d0f12',
  shoeAccent: '#374151',
  capHex: '#1c3b22',
};

export function createPoliceOfficer(shadowTex?: THREE.Texture): THREE.Group {
  const g = createHumanCharacter(false, { appearance: POLICE_APPEARANCE, shadowTex });
  // Reflective lime badge band on cap
  const limbs = g.userData.limbs as HumanLimbs;
  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.04, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 })
  );
  badge.position.set(0, 0.255, 0.13);
  limbs.headGroup.add(badge);
  // Baton in right hand
  const baton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 0.44, 8),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.35 })
  );
  baton.rotation.x = Math.PI / 2;
  baton.position.set(0, -0.32, 0.18);
  limbs.rF.add(baton);
  // Shoulder radio clip
  const radio = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.09, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 })
  );
  radio.position.set(-0.18, 1.38, 0.12);
  limbs.torsoGroup.add(radio);
  return g;
}

const PED_PRESETS: HumanAppearance[] = [
  { skinHex: '#d9a473', hairHex: '#1a120e', eyeHex: '#3a2314', beard: false, shirtStyle: 'jersey_col', shirtHex: '#facc15', shirtAccent: '#1d4ed8', pantsHex: '#1d4ed8', shoeHex: '#f8fafc', shoeAccent: '#dc2626' },
  { skinHex: '#8c5833', hairHex: '#0d0a08', eyeHex: '#21140d', beard: true, shirtStyle: 'jersey_verde', shirtHex: '#15803d', shirtAccent: '#f8fafc', pantsHex: '#1e293b', shoeHex: '#1f2937', shoeAccent: '#22c55e' },
  { skinHex: '#e3b892', hairHex: '#3b2416', eyeHex: '#4f3a1e', beard: false, shirtStyle: 'hoodie', shirtHex: '#7f1d1d', shirtAccent: '#fef08a', pantsHex: '#334155', shoeHex: '#e5e7eb', shoeAccent: '#111827', capHex: '#111827' },
  { skinHex: '#c48653', hairHex: '#15100c', eyeHex: '#2d1b10', beard: true, shirtStyle: 'guayabera', shirtHex: '#f5f5f0', shirtAccent: '#0f172a', pantsHex: '#3f3f46', shoeHex: '#5c3a21', shoeAccent: '#d6d3d1' },
  { skinHex: '#a36a3f', hairHex: '#120d0a', eyeHex: '#24160e', beard: false, shirtStyle: 'polo_dark', shirtHex: '#1e3a8a', shirtAccent: '#f59e0b', pantsHex: '#475569', shoeHex: '#111827', shoeAccent: '#ffffff' },
  { skinHex: '#e6bc98', hairHex: '#2a1a10', eyeHex: '#3f2e1f', beard: false, shirtStyle: 'hoodie', shirtHex: '#374151', shirtAccent: '#38bdf8', pantsHex: '#1e3a5f', shoeHex: '#dc2626', shoeAccent: '#f8fafc', capHex: '#0f2c59' },
  { skinHex: '#704224', hairHex: '#0c0908', eyeHex: '#1c120c', beard: true, shirtStyle: 'jacket_denim', shirtHex: '#3f2e21', shirtAccent: '#f8fafc', pantsHex: '#1f2937', shoeHex: '#f1f5f9', shoeAccent: '#f59e0b' },
  { skinHex: '#d19b6b', hairHex: '#24150e', eyeHex: '#382213', beard: false, shirtStyle: 'polo_dark', shirtHex: '#9f1239', shirtAccent: '#fde68a', pantsHex: '#1e293b', shoeHex: '#18181b', shoeAccent: '#f43f5e' },
];

export function createHumanCharacter(
  isSeated = false,
  opts: { isPlayer?: boolean; appearance?: HumanAppearance; shadowTex?: THREE.Texture } = {}
): THREE.Group {
  const g = new THREE.Group();
  const app =
    opts.appearance ??
    (opts.isPlayer
      ? PLAYER_APPEARANCE
      : PED_PRESETS[Math.floor(Math.random() * PED_PRESETS.length)]);

  const faceTex = createFaceTexture(app);
  const skinTex = createSkinTexture(app.skinHex);
  const hairTex = createHairTexture(app.hairHex);
  const shirtTex = createShirtTexture(app);
  const jeansTex = createJeansTexture(app.pantsHex);
  const shoeTex = createShoeTexture(app.shoeHex, app.shoeAccent);

  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.56,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    map: skinTex,
    roughness: 0.58,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    map: hairTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: shirtTex,
    roughness: 0.78,
    metalness: 0.02,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: app.shirtHex,
    roughness: 0.8,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    map: jeansTex,
    roughness: 0.84,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    map: shoeTex,
    roughness: 0.55,
    metalness: 0.08,
  });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x1c1510, roughness: 0.45, metalness: 0.1 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.22, metalness: 0.88 });

  const baseY = isSeated ? -0.35 : 0;

  // Ground contact shadow blob
  if (!isSeated && opts.shadowTex) {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.9),
      new THREE.MeshBasicMaterial({
        map: opts.shadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    g.add(sh);
  }

  // Torso group (anatomically tapered shoulders & chest)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = baseY;
  g.add(torsoGroup);

  const chestGeo = new THREE.CylinderGeometry(0.225, 0.175, 0.5, 16);
  const chest = new THREE.Mesh(chestGeo, shirtMat);
  chest.scale.set(1.05, 1, 0.68);
  chest.position.y = 1.21;
  // Rotate so shirt front graphic faces +Z
  chest.rotation.y = Math.PI;
  torsoGroup.add(chest);

  // Shoulders cap for natural silhouette
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 10), sleeveMat);
  shoulders.scale.set(1.22, 0.42, 0.68);
  shoulders.position.y = 1.43;
  torsoGroup.add(shoulders);

  // Collar / hoodie rim
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.025, 8, 16), sleeveMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.475;
  torsoGroup.add(collar);

  // Subtle gold chain on protagonist
  if (opts.isPlayer) {
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.008, 6, 16),
      buckleMat
    );
    chain.rotation.x = Math.PI * 0.42;
    chain.position.set(0, 1.42, 0.05);
    torsoGroup.add(chain);
  }

  // Pelvis & leather belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.176, 0.184, 0.19, 14), pantsMat);
  pelvis.scale.set(1.02, 1, 0.72);
  pelvis.position.y = 0.89;
  torsoGroup.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.181, 0.181, 0.048, 14), beltMat);
  belt.scale.set(1.02, 1, 0.73);
  belt.position.y = 0.965;
  torsoGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.05, 0.025), buckleMat);
  buckle.position.set(0, 0.965, 0.132);
  torsoGroup.add(buckle);

  // Neck + sculpted head with high-res procedural face texture
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.49, 0);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.13, 12), skinMat);
  neck.position.y = 0.045;
  headGroup.add(neck);

  // Head mesh (rotated -PI/2 so u=0.5 face texture faces +Z)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.122, 22, 18), faceMat);
  head.scale.set(0.92, 1.09, 1.0);
  head.rotation.y = -Math.PI / 2;
  head.position.y = 0.165;
  headGroup.add(head);

  // Subtle rounded nose bridge & tip (natural human silhouette)
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.044, 0.028), skinMat);
  noseBridge.position.set(0, 0.16, 0.114);
  noseBridge.rotation.x = -0.18;
  headGroup.add(noseBridge);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), skinMat);
  noseTip.scale.set(1.05, 0.85, 0.95);
  noseTip.position.set(0, 0.141, 0.123);
  headGroup.add(noseTip);

  // Sculpted ears
  [-0.112, 0.112].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), skinMat);
    ear.scale.set(0.45, 1.15, 0.85);
    ear.position.set(ex, 0.165, -0.005);
    headGroup.add(ear);
  });

  // Layered hair cap OR urban cap/gorra
  if (app.capHex) {
    const capMat = new THREE.MeshStandardMaterial({ color: app.capHex, roughness: 0.72 });
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      capMat
    );
    crown.scale.set(0.96, 1.06, 1.04);
    crown.position.set(0, 0.19, -0.006);
    headGroup.add(crown);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.016, 0.12), capMat);
    brim.position.set(0, 0.215, 0.13);
    brim.rotation.x = 0.14;
    headGroup.add(brim);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.129, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hair.scale.set(0.96, 1.06, 1.03);
    hair.position.set(0, 0.188, -0.012);
    headGroup.add(hair);

    // Volume top hair
    const topHair = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), hairMat);
    topHair.scale.set(1.1, 0.5, 1.2);
    topHair.position.set(0, 0.275, 0.015);
    headGroup.add(topHair);
  }

  if (isSeated) {
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = false;
    });
    return g;
  }

  // Arms with shoulder/sleeve/forearm/hand anatomy
  const isLongSleeve = app.shirtStyle === 'hoodie' || app.shirtStyle === 'jacket_denim';
  const makeArm = (sx: number) => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.268, 1.41, 0);

    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), sleeveMat);
    arm.add(delt);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.29, 10), sleeveMat);
    upper.position.y = -0.15;
    arm.add(upper);

    const fore = new THREE.Group();
    fore.position.y = -0.295;
    fore.rotation.x = -0.22;

    const elbow = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      isLongSleeve ? sleeveMat : skinMat
    );
    fore.add(elbow);

    const lower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.038, 0.27, 10),
      isLongSleeve ? sleeveMat : skinMat
    );
    lower.position.y = -0.14;
    fore.add(lower);

    // Hand with thumb silhouette
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.095, 0.082), skinMat);
    hand.position.set(0, -0.305, 0.008);
    fore.add(hand);

    // Watch on left wrist of player
    if (opts.isPlayer && sx === -1) {
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.025, 10), buckleMat);
      watch.position.y = -0.25;
      fore.add(watch);
    }

    arm.add(fore);
    g.add(arm);
    return { arm, fore };
  };

  // Legs with textured denim jeans & detailed sneakers
  const makeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.105, 0.85, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.072, 0.41, 12), pantsMat);
    thigh.position.y = -0.205;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.y = -0.41;

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.071, 10, 8), pantsMat);
    shin.add(knee);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.052, 0.37, 12), pantsMat);
    calf.position.y = -0.185;
    shin.add(calf);

    // Shoe cuff
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 10), pantsMat);
    cuff.position.y = -0.35;
    shin.add(cuff);

    // Sneaker (rounded toe box + rubber sole)
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.085, 0.25), shoeMat);
    shoe.position.set(0, -0.405, 0.045);
    shin.add(shoe);

    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.122, 0.026, 0.265),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 })
    );
    sole.position.set(0, -0.438, 0.046);
    shin.add(sole);

    leg.add(shin);
    g.add(leg);
    return { leg, shin };
  };

  const A = makeArm(-1);
  const B = makeArm(1);
  const L = makeLeg(-1);
  const R = makeLeg(1);

  const limbs: HumanLimbs = {
    leftArm: A.arm,
    rightArm: B.arm,
    leftLeg: L.leg,
    rightLeg: R.leg,
    lF: A.fore,
    rF: B.fore,
    lK: L.shin,
    rK: R.shin,
    headGroup,
    torsoGroup,
  };
  g.userData.limbs = limbs;

  if (opts.isPlayer) {
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o.receiveShadow !== undefined) {
        o.castShadow = true;
      }
    });
  }
  return g;
}

export function poseJoints(l: HumanLimbs) {
  l.lK.rotation.x = Math.max(0, l.leftLeg.rotation.x) * 1.28;
  l.rK.rotation.x = Math.max(0, l.rightLeg.rotation.x) * 1.28;
  l.lF.rotation.x = -0.22 - Math.max(0, -l.leftArm.rotation.x) * 0.78;
  l.rF.rotation.x = -0.22 - Math.max(0, -l.rightArm.rotation.x) * 0.78;
}

// ============================================================
// VEHICLES (SPORT, SUV, TAXI, BUS COLOMBIANO, POLICÍA NACIONAL)
// ============================================================

export type VehicleType = 'supercar' | 'sport' | 'suv' | 'taxi' | 'bus' | 'police';

export interface VehicleResult {
  group: THREE.Group;
  bodyMat: THREE.MeshPhysicalMaterial;
  frontPivots: THREE.Group[];
  allWheels: THREE.Group[];
  brakeLights: THREE.MeshStandardMaterial[];
  headLights: THREE.MeshStandardMaterial[];
  sirenRed?: THREE.MeshStandardMaterial;
  sirenBlue?: THREE.MeshStandardMaterial;
  plate: string;
}

const PLATE_LETTERS = ['MDE', 'ENV', 'ITG', 'BEL', 'ANT', 'COL', 'FHK', 'KLM'];
function randomPlate(): string {
  const l = PLATE_LETTERS[Math.floor(Math.random() * PLATE_LETTERS.length)];
  const n = Math.floor(100 + Math.random() * 899);
  return `${l} ${n}`;
}

export function createVehicle(
  tex: TextureBundle,
  opts: {
    color?: number;
    type?: VehicleType;
    isPlayer?: boolean;
    plate?: string;
  }
): VehicleResult {
  const type = opts.type ?? 'sport';
  const group = new THREE.Group();
  const isPublic = type === 'taxi' || type === 'bus' || type === 'police';
  const plateStr = opts.plate ?? randomPlate();

  const baseColor =
    type === 'taxi'
      ? 0xf5b800
      : type === 'police'
      ? 0xf8fafc
      : type === 'bus'
      ? 0xe2e8f0
      : opts.color ?? (type === 'supercar' ? 0xfacc15 : 0x1e40af);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    metalness: type === 'bus' ? 0.35 : type === 'supercar' ? 0.78 : 0.62,
    roughness: type === 'bus' ? 0.42 : type === 'supercar' ? 0.16 : 0.26,
    clearcoat: 1.0,
    clearcoatRoughness: type === 'supercar' ? 0.04 : 0.08,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1624,
    metalness: 0.85,
    roughness: 0.08,
    clearcoat: 1.0,
  });

  const darkTrim = new THREE.MeshStandardMaterial({ color: 0x0f1319, roughness: 0.68, metalness: 0.25 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.88, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.88, roughness: 0.22 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff7dc,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: 0xdc2626,
    emissiveIntensity: 1.3,
    roughness: 0.2,
  });

  const frontPivots: THREE.Group[] = [];
  const allWheels: THREE.Group[] = [];
  let sirenRed: THREE.MeshStandardMaterial | undefined;
  let sirenBlue: THREE.MeshStandardMaterial | undefined;

  if (type === 'bus') {
    // Classic Medellín Urban Bus (Buseta / Padrón)
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.35, 7.6), bodyMat);
    hull.position.set(0, 1.62, 0);
    group.add(hull);

    // Lower green & blue Colombian transit stripe
    const stripeGreen = new THREE.Mesh(
      new THREE.BoxGeometry(2.43, 0.52, 7.64),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4 })
    );
    stripeGreen.position.set(0, 0.9, 0);
    group.add(stripeGreen);

    const stripeYellow = new THREE.Mesh(
      new THREE.BoxGeometry(2.44, 0.14, 7.65),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    stripeYellow.position.set(0, 1.24, 0);
    group.add(stripeYellow);

    // Panoramic tinted windows
    const winSide = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.88, 6.7), glassMat);
    winSide.position.set(0, 2.02, -0.1);
    group.add(winSide);

    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.25, 0.12), glassMat);
    frontGlass.position.set(0, 1.9, 3.79);
    group.add(frontGlass);

    // Route destination LED board
    const routeBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.26, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x09090b, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
    );
    routeBoard.position.set(0, 2.58, 3.81);
    group.add(routeBoard);

    // Bumper
    const fB = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.34, 0.24), darkTrim);
    fB.position.set(0, 0.52, 3.85);
    group.add(fB);

    [-0.85, 0.85].forEach((lx) => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.12), headMat);
      h.position.set(lx, 0.88, 3.82);
      group.add(h);
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.12), tailMat);
      t.position.set(lx, 0.88, -3.82);
      group.add(t);
    });

    // AC Roof pods
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 2.2), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 }));
    ac.position.set(0, 2.92, 0.2);
    group.add(ac);

    // Wheels
    const wheelPositions = [
      { x: -1.16, y: 0.5, z: 2.35, front: true },
      { x: 1.16, y: 0.5, z: 2.35, front: true },
      { x: -1.16, y: 0.5, z: -2.25, front: false },
      { x: 1.16, y: 0.5, z: -2.25, front: false },
    ];
    const tGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.36, 18);
    tGeo.rotateZ(Math.PI / 2);
    const rGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.38, 10);
    rGeo.rotateZ(Math.PI / 2);
    wheelPositions.forEach((wp) => {
      const pivot = new THREE.Group();
      pivot.position.set(wp.x, wp.y, wp.z);
      const wheel = new THREE.Group();
      wheel.add(new THREE.Mesh(tGeo, tireMat));
      wheel.add(new THREE.Mesh(rGeo, rimMat));
      pivot.add(wheel);
      group.add(pivot);
      allWheels.push(wheel);
      if (wp.front) frontPivots.push(pivot);
    });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 8.6),
      new THREE.MeshBasicMaterial({ map: tex.radialShadow, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    group.add(shadow);
  } else {
    // Sleek beveled ExtrudeGeometry silhouette for Sport / SUV / Taxi / Policía
    const shape = new THREE.Shape();
    const isSuper = type === 'supercar';
    const isTall = type === 'suv' || type === 'police';
    if (isSuper) {
      // Dramatic low-slung Lamborghini wedge silhouette
      shape.moveTo(-2.38, 0.24);
      shape.lineTo(2.42, 0.24);
      shape.lineTo(2.58, 0.44);
      shape.lineTo(2.4, 0.62);
      shape.lineTo(1.18, 0.88);
      shape.lineTo(0.24, 1.24);
      shape.lineTo(-0.82, 1.23);
      shape.lineTo(-2.12, 0.94);
      shape.lineTo(-2.46, 0.76);
      shape.lineTo(-2.48, 0.36);
      shape.closePath();
    } else if (isTall) {
      shape.moveTo(-2.32, 0.36);
      shape.lineTo(2.32, 0.36);
      shape.quadraticCurveTo(2.48, 0.36, 2.48, 0.66);
      shape.lineTo(2.36, 1.06);
      shape.lineTo(1.22, 1.18);
      shape.lineTo(0.62, 1.84);
      shape.lineTo(-1.82, 1.85);
      shape.lineTo(-2.32, 1.12);
      shape.lineTo(-2.42, 0.6);
      shape.closePath();
    } else {
      shape.moveTo(-2.36, 0.32);
      shape.lineTo(2.36, 0.32);
      shape.quadraticCurveTo(2.54, 0.34, 2.52, 0.64);
      shape.lineTo(2.38, 0.9);
      shape.quadraticCurveTo(1.86, 1.04, 1.16, 1.07);
      shape.lineTo(0.32, 1.54);
      shape.lineTo(-1.04, 1.54);
      shape.lineTo(-1.9, 1.1);
      shape.lineTo(-2.4, 0.94);
      shape.lineTo(-2.46, 0.54);
      shape.closePath();
    }

    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: isSuper ? 2.08 : 1.92,
      bevelEnabled: true,
      bevelThickness: isSuper ? 0.12 : 0.14,
      bevelSize: isSuper ? 0.08 : 0.1,
      bevelSegments: 3,
    });
    bodyGeo.translate(0, 0, isSuper ? -1.04 : -0.96);
    bodyGeo.rotateY(-Math.PI / 2);

    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(bodyMesh);

    // Cabin glass block + side windows + angled windshield
    const cabinH = isSuper ? 0.28 : isTall ? 0.55 : 0.42;
    const cabinL = isSuper ? 1.55 : isTall ? 2.4 : 1.7;
    const cabinY = isSuper ? 1.06 : isTall ? 1.5 : 1.26;
    const cabinGlass = new THREE.Mesh(
      new THREE.BoxGeometry(isSuper ? 1.88 : 1.96, cabinH, cabinL),
      glassMat
    );
    cabinGlass.position.set(0, cabinY, isSuper ? -0.18 : -0.25);
    group.add(cabinGlass);

    // Windshield & rear window flush panels
    const addGlassSlope = (y1: number, z1: number, y2: number, z2: number, hw: number) => {
      const dy = y2 - y1;
      const dz = z2 - z1;
      const L = Math.hypot(dy, dz);
      let ny = -dz / L;
      let nz = dy / L;
      if (ny < 0) {
        ny = -ny;
        nz = -nz;
      }
      const p = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.035, L), glassMat);
      p.rotation.x = -Math.atan2(dy, dz);
      p.position.set(0, (y1 + y2) / 2 + ny * 0.125, (z1 + z2) / 2 + nz * 0.125);
      group.add(p);
    };
    if (isSuper) {
      addGlassSlope(0.86, 1.16, 1.22, 0.26, 0.86);
      addGlassSlope(0.95, -2.02, 1.21, -0.86, 0.82);
    } else if (isTall) {
      addGlassSlope(1.25, 1.15, 1.8, 0.66, 0.9);
      addGlassSlope(1.2, -2.28, 1.8, -1.86, 0.9);
    } else {
      addGlassSlope(1.12, 1.1, 1.5, 0.38, 0.9);
      addGlassSlope(1.14, -1.85, 1.5, -1.05, 0.9);
    }

    // Authentic Policía Nacional de Colombia green stripe & flashing lightbar
    if (type === 'police') {
      const policeGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35, metalness: 0.25 });
      const policeLime = new THREE.MeshStandardMaterial({ color: 0x84cc16, emissive: 0x4d7c0f, emissiveIntensity: 0.45, roughness: 0.3 });
      [-1, 1].forEach((s) => {
        const gStripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 4.35), policeGreen);
        gStripe.position.set(s * 1.11, 0.72, -0.05);
        group.add(gStripe);
        const lStripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 4.36), policeLime);
        lStripe.position.set(s * 1.115, 0.89, -0.05);
        group.add(lStripe);
      });

      const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.34), darkTrim);
      barBase.position.set(0, 1.98, -0.15);
      group.add(barBase);

      sirenRed = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.2 });
      sirenBlue = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 2.2 });
      const leftLight = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.28), sirenRed);
      leftLight.position.set(-0.34, 2.08, -0.15);
      group.add(leftLight);
      const rightLight = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.28), sirenBlue);
      rightLight.position.set(0.34, 2.08, -0.15);
      group.add(rightLight);
    }

    // Taxi roof sign
    if (type === 'taxi') {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.22, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef08a, emissiveIntensity: 0.75 })
      );
      sign.position.set(0, 1.72, -0.18);
      group.add(sign);
      // Black/white taxi checkerboard strip
      [-1, 1].forEach((s) => {
        const st = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.12, 3.6),
          darkTrim
        );
        st.position.set(s * 1.11, 0.76, -0.05);
        group.add(st);
      });
    }

    // Grille & bumpers
    const grill = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.28, 0.1), darkTrim);
    grill.position.set(0, 0.58, 2.54);
    group.add(grill);

    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.2, 0.18), darkTrim);
    fBumper.position.set(0, 0.39, 2.56);
    group.add(fBumper);
    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.22, 0.18), darkTrim);
    rBumper.position.set(0, 0.42, -2.54);
    group.add(rBumper);

    // Side skirts, chrome door handles, B-pillars, wheel arch flares & exhaust
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.14 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.35 });
    const wheelWellMat = new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.92 });
    const pillarY = type === 'suv' || type === 'police' ? 1.5 : 1.28;
    const pillarH = type === 'suv' || type === 'police' ? 0.54 : 0.44;
    [-1, 1].forEach((s) => {
      const sk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 2.75), darkTrim);
      sk.position.set(s * 1.04, 0.34, 0);
      group.add(sk);
      // Chrome beltline accent
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 2.7), chromeMat);
      belt.position.set(s * 1.11, type === 'suv' || type === 'police' ? 1.19 : 1.02, -0.05);
      group.add(belt);
      // Door handles
      [0.35, -0.58].forEach((hz) => {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.22), chromeMat);
        handle.position.set(s * 1.12, type === 'suv' || type === 'police' ? 1.05 : 0.92, hz);
        group.add(handle);
      });
      // B-pillar separating front & rear side windows
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, pillarH, 0.13), darkTrim);
      bPillar.position.set(s * 0.985, pillarY, -0.18);
      group.add(bPillar);
      // Recessed dark wheel arches
      [1.48, -1.46].forEach((az) => {
        const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.18, 16, 1, false, 0, Math.PI), wheelWellMat);
        arch.rotation.z = Math.PI / 2;
        arch.rotation.x = Math.PI / 2;
        arch.position.set(s * 1.02, 0.41, az);
        group.add(arch);
      });
      // Twin chrome exhaust tips
      const ex = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.24, 12),
        chromeMat
      );
      ex.rotation.x = Math.PI / 2;
      ex.position.set(s * 0.62, 0.36, -2.59);
      group.add(ex);
    });

    // Hood contour crease & sharkfin roof antenna
    const hoodDome = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.045, 1.15), bodyMat);
    hoodDome.position.set(0, type === 'suv' || type === 'police' ? 1.16 : 1.04, 1.65);
    hoodDome.rotation.x = type === 'suv' || type === 'police' ? 0.08 : 0.12;
    group.add(hoodDome);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.24), darkTrim);
    fin.position.set(0, type === 'suv' || type === 'police' ? 1.98 : 1.72, -1.05);
    group.add(fin);

    // Multi-part LED headlight housings & layered tail light bar
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.6 });
    [-0.76, 0.76].forEach((lx) => {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.12), lensMat);
      housing.position.set(lx, 0.78, 2.5);
      group.add(housing);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.08), headMat);
      led.position.set(lx, 0.79, 2.55);
      group.add(led);
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.08), chromeMat);
      drl.position.set(lx, 0.72, 2.56);
      group.add(drl);
    });
    const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.18, 0.12), lensMat);
    tailHousing.position.set(0, 0.86, -2.48);
    group.add(tailHousing);
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.095, 0.08), tailMat);
    tailBar.position.set(0, 0.87, -2.53);
    group.add(tailBar);

    // Side mirrors with dark stalks
    [-1.13, 1.13].forEach((mx) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.18), bodyMat);
      mirror.position.set(mx, 1.12, 0.64);
      group.add(mirror);
    });

    // Supercar (Lamborghini) aero kit: carbon splitter, side intakes, V12 louvers, diffuser, quad exhaust & GT wing
    if (isSuper) {
      const carbonMat = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.42, metalness: 0.48 });
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.06, 0.42), carbonMat);
      splitter.position.set(0, 0.23, 2.52);
      group.add(splitter);
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.22, 0.24), carbonMat);
      diffuser.position.set(0, 0.33, -2.52);
      group.add(diffuser);
      [-1, 1].forEach((s) => {
        const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 1.05), carbonMat);
        intake.position.set(s * 1.14, 0.64, -0.78);
        group.add(intake);
        const sideBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 2.45), carbonMat);
        sideBlade.position.set(s * 1.18, 0.24, 0.05);
        group.add(sideBlade);
        [-0.22, -0.44].forEach((exX) => {
          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 8), chromeMat);
          pipe.rotation.x = Math.PI / 2;
          pipe.position.set(s * Math.abs(exX), 0.38, -2.6);
          group.add(pipe);
        });
      });
      // Rear engine deck louvers
      for (let lv = 0; lv < 4; lv++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.035, 0.14), carbonMat);
        louver.position.set(0, 1.12 - lv * 0.055, -1.12 - lv * 0.24);
        louver.rotation.x = -0.22;
        group.add(louver);
      }
      // Aggressive GT Wing
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.065, 0.42), carbonMat);
      wing.position.set(0, 1.24, -2.28);
      wing.rotation.x = 0.08;
      group.add(wing);
      [-0.78, 0.78].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.22), carbonMat);
        strut.position.set(sx, 1.04, -2.22);
        group.add(strut);
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.52), bodyMat);
        endplate.position.set(sx > 0 ? 1.12 : -1.12, 1.24, -2.28);
        group.add(endplate);
      });
      // Signature sharp Y-shaped LED DRL accents
      [-0.76, 0.76].forEach((lx) => {
        const yLed = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.1), headMat);
        yLed.position.set(lx, 0.56, 2.54);
        yLed.rotation.z = lx > 0 ? 0.2 : -0.2;
        group.add(yLed);
      });
    } else if (type === 'suv') {
      // Mafia / armored 4x4 roof rails & bull bar
      [-0.72, 0.72].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 2.25), darkTrim);
        rail.position.set(rx, 1.98, -0.55);
        group.add(rail);
      });
      const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.38, 0.14), chromeMat);
      bullBar.position.set(0, 0.68, 2.66);
      group.add(bullBar);
    } else if (opts.isPlayer) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.075, 0.36), darkTrim);
      wing.position.set(0, 1.25, -2.24);
      group.add(wing);
      [-0.72, 0.72].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.16), darkTrim);
        strut.position.set(sx, 1.12, -2.2);
        group.add(strut);
      });
    }

    // Authentic Colombian License Plates (front & back!)
    const plateMat = new THREE.MeshStandardMaterial({
      map: tex.plate(plateStr, isPublic),
      roughness: 0.45,
      metalness: 0.2,
    });
    const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.24), plateMat);
    rearPlate.rotation.y = Math.PI;
    rearPlate.position.set(0, 0.47, -2.65);
    group.add(rearPlate);

    const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.24), plateMat);
    frontPlate.position.set(0, 0.45, 2.66);
    group.add(frontPlate);

    // Soft radial contact shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.95, 5.85),
      new THREE.MeshBasicMaterial({
        map: tex.radialShadow,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    group.add(shadow);

    // Detailed alloy wheels with brake disc & red caliper
    const tireGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.32, 22);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.33, 14);
    rimGeo.rotateZ(Math.PI / 2);
    const discGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.22, 12);
    discGeo.rotateZ(Math.PI / 2);
    const wheelOffset = isSuper ? 1.12 : 1.04;
    const wheelCoords = [
      { x: -wheelOffset, y: 0.44, z: 1.48, front: true },
      { x: wheelOffset, y: 0.44, z: 1.48, front: true },
      { x: -wheelOffset, y: 0.44, z: -1.46, front: false },
      { x: wheelOffset, y: 0.44, z: -1.46, front: false },
    ];
    const superSpokeMat = isSuper
      ? new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 })
      : rimMat;
    wheelCoords.forEach((wp) => {
      const pivot = new THREE.Group();
      pivot.position.set(wp.x, wp.y, wp.z);
      const wheel = new THREE.Group();
      wheel.add(new THREE.Mesh(tireGeo, tireMat));
      wheel.add(new THREE.Mesh(rimGeo, darkTrim));
      wheel.add(new THREE.Mesh(discGeo, chromeMat));
      const spokeCount = isSuper ? 7 : 5;
      for (let sp = 0; sp < spokeCount; sp++) {
        const spoke = new THREE.Mesh(
          new THREE.BoxGeometry(0.35, 0.05, 0.06),
          superSpokeMat
        );
        spoke.rotation.x = sp * ((Math.PI * 2) / spokeCount);
        wheel.add(spoke);
      }
      // Subtle hubcap ring
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 10), chromeMat);
      cap.rotation.z = Math.PI / 2;
      wheel.add(cap);
      // Red brake caliper mounted to pivot (non-spinning)
      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.11), caliperMat);
      caliper.position.set(wp.x > 0 ? 0.06 : -0.06, 0.05, 0.16);
      pivot.add(caliper);
      pivot.add(wheel);
      group.add(pivot);
      allWheels.push(wheel);
      if (wp.front) frontPivots.push(pivot);
    });
  }

  if (opts.isPlayer) {
    group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
  }

  return {
    group,
    bodyMat,
    frontPivots,
    allWheels,
    brakeLights: [tailMat],
    headLights: [headMat],
    sirenRed,
    sirenBlue,
    plate: plateStr,
  };
}

// ============================================================
// LANDMARKS & COLOMBIAN STREET FURNITURE
// ============================================================

export function buildColtejer(scene: THREE.Scene, x: number, z: number) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.38, metalness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.65 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(34, 15, 26), darkMat);
  base.position.y = 7.5;
  g.add(base);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(24, 72, 19), whiteMat);
  tower.position.y = 51;
  g.add(tower);

  // Recessed dark vertical window bands
  [-6, 0, 6].forEach((ox) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(24.6, 66, 3.2), darkMat);
    band.position.set(0, 50, ox);
    g.add(band);
  });

  // Iconic needle peak
  const needleL = new THREE.Mesh(new THREE.BoxGeometry(11.5, 40, 16), whiteMat);
  needleL.position.set(-5.2, 102, 0);
  needleL.rotation.z = -0.22;
  g.add(needleL);
  const needleR = new THREE.Mesh(new THREE.BoxGeometry(11.5, 40, 16), whiteMat);
  needleR.position.set(5.2, 102, 0);
  needleR.rotation.z = 0.22;
  g.add(needleR);

  // Needle eye cutout accent
  const eye = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.4, 18, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 })
  );
  eye.rotation.x = Math.PI / 2;
  eye.position.set(0, 106, 0);
  g.add(eye);

  g.position.set(x, 0, z);
  scene.add(g);
}

export function buildAtanasioStadium(scene: THREE.Scene, x: number, z: number) {
  const g = new THREE.Group();
  const field = new THREE.Mesh(
    new THREE.CylinderGeometry(33, 33, 0.4, 32),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 })
  );
  field.scale.set(1.15, 1, 0.85);
  field.position.y = 0.25;
  g.add(field);

  const stand = new THREE.Mesh(
    new THREE.TorusGeometry(39, 10.5, 12, 36),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
  );
  stand.scale.set(1.15, 0.85, 1.35);
  stand.rotation.x = Math.PI / 2;
  stand.position.y = 8;
  g.add(stand);

  const roof = new THREE.Mesh(
    new THREE.TorusGeometry(42, 3.2, 8, 36),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.42 })
  );
  roof.scale.set(1.15, 0.85, 1);
  roof.rotation.x = Math.PI / 2;
  roof.position.y = 19.5;
  g.add(roof);

  // 4 Floodlight towers
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef9c3, emissiveIntensity: 1.6 });
  [
    [-40, -30],
    [40, -30],
    [-40, 30],
    [40, 30],
  ].forEach(([tx, tz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 32, 6), towerMat);
    p.position.set(tx, 16, tz);
    g.add(p);
    const l = new THREE.Mesh(new THREE.BoxGeometry(5, 2.5, 1.2), lampMat);
    l.position.set(tx, 32.5, tz);
    l.lookAt(0, 0, 0);
    g.add(l);
  });

  g.position.set(x, 0, z);
  scene.add(g);
}

export function buildTrafficLight(x: number, z: number, ry: number): {
  group: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.7, roughness: 0.35 });
  const yellowBox = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5, metalness: 0.2 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.4, 8), poleMat);
  pole.position.y = 3.2;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.8, 8), poleMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(2.4, 6.2, 0);
  g.add(arm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.55, 0.42), yellowBox);
  head.position.set(4.1, 5.6, 0);
  g.add(head);

  const redMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0x422006, emissive: 0xfacc15, emissiveIntensity: 0 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 2.2 });

  [
    { y: 6.04, mat: redMat },
    { y: 5.6, mat: yellowMat },
    { y: 5.16, mat: greenMat },
  ].forEach((b) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), b.mat);
    bulb.position.set(4.1, b.y, 0.2);
    g.add(bulb);
  });

  g.position.set(x, 0, z);
  g.rotation.y = ry;
  return { group: g, redMat, yellowMat, greenMat };
}

export function buildBusStop(tex: TextureBundle, x: number, z: number, ry: number): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.3 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 2.2), metal);
  roof.position.y = 2.95;
  g.add(roof);

  // Back glass panel
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.2, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.35, roughness: 0.15 })
  );
  glass.position.set(0, 1.5, -0.9);
  g.add(glass);

  // Side pillars
  [-2.5, 2.5].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.95, 8), metal);
    p.position.set(px, 1.48, -0.88);
    g.add(p);
  });

  // Bench
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.12, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
  );
  bench.position.set(0, 0.52, -0.45);
  g.add(bench);

  // Ad board on left
  const ad = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.1, 1.5),
    new THREE.MeshStandardMaterial({ map: tex.billboards[Math.floor(Math.random() * tex.billboards.length)], roughness: 0.4 })
  );
  ad.position.set(2.58, 1.5, 0);
  g.add(ad);

  g.position.set(x, 0.18, z);
  g.rotation.y = ry;
  return g;
}

export function buildBillboard(tex: THREE.CanvasTexture, x: number, z: number, ry: number): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.48, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 })
  );
  pole.position.y = 6;
  g.add(pole);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 5.2, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
  );
  frame.position.y = 13.8;
  g.add(frame);

  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 4.7), faceMat);
  front.position.set(0, 13.8, 0.28);
  g.add(front);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 4.7), faceMat);
  back.rotation.y = Math.PI;
  back.position.set(0, 13.8, -0.28);
  g.add(back);

  g.position.set(x, 0, z);
  g.rotation.y = ry;
  return g;
}

export function buildPalmTreeGeometry(): {
  trunkGeo: THREE.BufferGeometry;
  frondGeo: THREE.BufferGeometry;
} {
  // Subtle curved tropical palm trunk using Lathe/Cylinder taper
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 9.2, 7);
  trunkGeo.translate(0, 4.6, 0);

  // Lush palm crown cluster
  const frondGeo = new THREE.ConeGeometry(2.6, 2.2, 7);
  frondGeo.scale(1.15, 0.52, 1.15);
  return { trunkGeo, frondGeo };
}

// ============================================================
// BOAT, HELICOPTER & AIRPLANE (ALL ENTERABLE & FLYABLE/DRIVABLE)
// ============================================================

export function createBoat(tex: TextureBundle, color = 0xf8fafc): { group: THREE.Group; pilotSeat: THREE.Group } {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.2, metalness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.08 });
  const lowerHullMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.35, clearcoat: 0.9 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.35 });
  const teakMat = new THREE.MeshStandardMaterial({ map: tex.teakWood, roughness: 0.68, metalness: 0.05 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.15 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x9a5b32, roughness: 0.62, metalness: 0.05 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.55 });

  // Lower V-hull dark waterline body
  const sh = new THREE.Shape();
  sh.moveTo(-1.38, -3.25);
  sh.lineTo(1.38, -3.25);
  sh.lineTo(1.52, 0.7);
  sh.quadraticCurveTo(1.12, 2.75, 0, 3.9);
  sh.quadraticCurveTo(-1.12, 2.75, -1.52, 0.7);
  sh.closePath();

  const lowerGeo = new THREE.ExtrudeGeometry(sh, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  lowerGeo.rotateX(-Math.PI / 2);
  lowerGeo.translate(0, 0.06, 0);
  group.add(new THREE.Mesh(lowerGeo, lowerHullMat));

  // Upper sculpted white fiberglass hull
  const upperGeo = new THREE.ExtrudeGeometry(sh, {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 3,
  });
  upperGeo.rotateX(-Math.PI / 2);
  upperGeo.translate(0, 0.46, 0);
  group.add(new THREE.Mesh(upperGeo, hullMat));

  // Racing side stripes + stainless rub rail
  [-1.56, 1.56].forEach((sx) => {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 4.4), stripeMat);
    st.position.set(sx, 0.76, -0.75);
    group.add(st);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 4.6), chromeMat);
    rail.position.set(sx * 1.01, 1.06, -0.65);
    group.add(rail);
  });

  // Teakwood planked cockpit deck & swim platform at stern
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 3.9), teakMat);
  deck.position.set(0, 1.08, -0.85);
  group.add(deck);
  const swim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.62), teakMat);
  swim.position.set(0, 0.56, -3.55);
  group.add(swim);

  // Luxury bow sunpad cushion
  const sunpad = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 1.85), cushionMat);
  sunpad.position.set(0, 1.24, 1.65);
  group.add(sunpad);

  // Chrome bow safety rails
  [-0.95, 0.95].forEach((rx) => {
    const railBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.25, 8), chromeMat);
    railBar.rotation.x = Math.PI / 2;
    railBar.position.set(rx, 1.48, 1.65);
    group.add(railBar);
    [0.7, 2.4].forEach((rz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 6), chromeMat);
      post.position.set(rx, 1.32, rz);
      group.add(post);
    });
  });

  // Curved tinted panoramic windshield with aluminum frame
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c3450,
    transparent: true,
    opacity: 0.62,
    roughness: 0.06,
    metalness: 0.5,
    clearcoat: 1.0,
  });
  const shield = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.68, 0.1), glassMat);
  shield.position.set(0, 1.5, 0.62);
  shield.rotation.x = -0.52;
  group.add(shield);
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.06, 0.12), chromeMat);
  topFrame.position.set(0, 1.8, 0.45);
  group.add(topFrame);
  [-1.21, 1.21].forEach((wx) => {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 1.05), glassMat);
    sideWin.position.set(wx, 1.46, 0.05);
    group.add(sideWin);
  });

  // Helm console with steering wheel & glowing gauges
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.56, 0.62), darkMat);
  consoleBox.position.set(0, 1.32, 0.25);
  group.add(consoleBox);
  const gauge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.22),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  gauge.rotation.x = -0.35;
  gauge.position.set(0, 1.44, -0.07);
  group.add(gauge);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 16), chromeMat);
  wheel.position.set(0, 1.36, -0.14);
  wheel.rotation.x = 0.45;
  group.add(wheel);

  // Padded leather captain seat & stern lounge bench
  const rearSeat = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.34, 0.72), leatherMat);
  rearSeat.position.set(0, 1.26, -2.28);
  group.add(rearSeat);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.48, 0.22), leatherMat);
  rearBack.position.set(0, 1.56, -2.6);
  group.add(rearBack);
  const helmSeat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.3, 0.64), leatherMat);
  helmSeat.position.set(0, 1.28, -0.58);
  group.add(helmSeat);
  const helmBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.16), leatherMat);
  helmBack.position.set(0, 1.54, -0.84);
  group.add(helmBack);

  // Dual-tone outboard engine with stainless prop
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.78, 0.76), darkMat);
  cowl.position.set(0, 1.18, -3.56);
  group.add(cowl);
  const cowlCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.7), stripeMat);
  cowlCap.position.set(0, 1.58, -3.56);
  group.add(cowlCap);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.32), chromeMat);
  shaft.position.set(0, 0.56, -3.65);
  group.add(shaft);
  const prop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 10), chromeMat);
  prop.rotation.x = Math.PI / 2;
  prop.position.set(0, 0.25, -3.82);
  group.add(prop);

  // Navigation lights (Red port / Green starboard)
  const portLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2 })
  );
  portLight.position.set(-1.35, 1.24, 1.15);
  group.add(portLight);
  const starLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2 })
  );
  starLight.position.set(1.35, 1.24, 1.15);
  group.add(starLight);

  // Colombian tricolor flag at stern
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.5, 8), chromeMat);
  mast.position.set(1.02, 1.82, -2.75);
  group.add(mast);
  const fy = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.04), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
  fy.position.set(1.38, 2.42, -2.75);
  const fb = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.04), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }));
  fb.position.set(1.38, 2.27, -2.75);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.04), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
  fr.position.set(1.38, 2.17, -2.75);
  group.add(fy, fb, fr);

  // Subtle white stern wake foam strips
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, depthWrite: false });
  [-0.95, 0.95].forEach((wx) => {
    const wk = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.6), wakeMat);
    wk.rotation.x = -Math.PI / 2;
    wk.rotation.z = wx > 0 ? -0.18 : 0.18;
    wk.position.set(wx, 0.09, -4.6);
    group.add(wk);
  });

  // Seated pilot anchor
  const pilotSeat = new THREE.Group();
  pilotSeat.position.set(0, 1.38, -0.58);
  group.add(pilotSeat);

  // Water contact shadow
  const shPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 8.2),
    new THREE.MeshBasicMaterial({ map: tex.radialShadow, transparent: true, opacity: 0.5, depthWrite: false })
  );
  shPlane.rotation.x = -Math.PI / 2;
  shPlane.position.y = 0.05;
  group.add(shPlane);

  return { group, pilotSeat };
}

export function createHelicopter(tex: TextureBundle): {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  pilotSeat: THREE.Group;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.28, clearcoat: 1.0 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5, metalness: 0.3, roughness: 0.1 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.78, roughness: 0.3 });

  // Main rounded cabin fuselage
  const cabin = new THREE.Mesh(new THREE.SphereGeometry(1.55, 20, 16), bodyMat);
  cabin.scale.set(0.95, 0.88, 1.65);
  cabin.position.set(0, 1.85, 0.3);
  group.add(cabin);

  // Clear tinted canopy bubble in front
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.38, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), glassMat);
  canopy.rotation.x = Math.PI * 0.38;
  canopy.scale.set(0.96, 1.05, 1.05);
  canopy.position.set(0, 1.92, 1.25);
  group.add(canopy);

  // Medellín gold belly stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.28, 3.4), accentMat);
  stripe.position.set(0, 1.55, 0.1);
  group.add(stripe);

  // Tail boom & vertical stabilizer
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 5.8, 10), bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 2.05, -4.1);
  group.add(tail);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 0.95), accentMat);
  fin.position.set(0, 2.55, -6.75);
  fin.rotation.x = -0.25;
  group.add(fin);

  // Landing skids
  [-1.18, 1.18].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 8), metalMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.18, 0.3);
    group.add(skid);
    [-0.9, 1.2].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 6), metalMat);
      strut.position.set(sx * 0.85, 0.72, sz);
      strut.rotation.z = sx > 0 ? 0.28 : -0.28;
      group.add(strut);
    });
  });

  // Main rotor mast & blades
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.85, 10), metalMat);
  mast.position.set(0, 3.35, 0.15);
  group.add(mast);

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 3.78, 0.15);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.06, 0.42), bladeMat);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 10.8), bladeMat);
  mainRotor.add(b1, b2);
  group.add(mainRotor);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.28, 2.75, -6.9);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.18), accentMat);
  const tb2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 1.9), accentMat);
  tailRotor.add(tb, tb2);
  group.add(tailRotor);

  // Pilot seat anchor inside bubble
  const pilotSeat = new THREE.Group();
  pilotSeat.position.set(0, 1.55, 0.65);
  pilotSeat.scale.setScalar(0.82);
  group.add(pilotSeat);

  // Shadow
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 9.0),
    new THREE.MeshBasicMaterial({ map: tex.radialShadow, transparent: true, opacity: 0.5, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.05;
  group.add(sh);

  return { group, mainRotor, tailRotor, pilotSeat };
}

export function createAirplane(tex: TextureBundle): {
  group: THREE.Group;
  propeller: THREE.Group;
} {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.25, clearcoat: 1.0 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.2 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.45 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0c192c, roughness: 0.1, metalness: 0.85 });

  // Fuselage
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.42, 6.8), whiteMat);
  body.position.set(0, 1.45, 0);
  group.add(body);

  // Tapered nose cowling
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.78, 1.45, 14), redMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.42, 4.1);
  group.add(nose);

  // Side accent stripe (Colombian tricolor touch)
  const stripeY = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 6.7), yellowMat);
  stripeY.position.set(0, 1.38, -0.1);
  group.add(stripeY);

  // Tinted cockpit windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.68, 1.55), glassMat);
  windshield.position.set(0, 2.02, 1.25);
  group.add(windshield);

  // High Cessna-style wing
  const wing = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.18, 1.72), whiteMat);
  wing.position.set(0, 2.38, 0.5);
  group.add(wing);
  const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 1.74), redMat);
  tipL.position.set(-5.7, 2.38, 0.5);
  group.add(tipL);
  const tipR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 1.74), redMat);
  tipR.position.set(5.7, 2.38, 0.5);
  group.add(tipR);

  // Wing struts
  [-2.6, 2.6].forEach((wx) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6), darkMat);
    strut.position.set(wx * 0.65, 1.68, 0.5);
    strut.rotation.z = wx > 0 ? -0.95 : 0.95;
    group.add(strut);
  });

  // Tail fin & horizontal stabilizer
  const tailBoom = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.8, 10), whiteMat);
  tailBoom.rotation.x = -Math.PI / 2;
  tailBoom.position.set(0, 1.55, -4.65);
  group.add(tailBoom);

  const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.85, 1.45), redMat);
  vFin.position.set(0, 2.45, -4.95);
  vFin.rotation.x = -0.2;
  group.add(vFin);

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.14, 1.05), whiteMat);
  hStab.position.set(0, 1.72, -5.0);
  group.add(hStab);

  // Landing gear wheels
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  [
    { x: -1.15, y: 0.32, z: 0.45 },
    { x: 1.15, y: 0.32, z: 0.45 },
    { x: 0, y: 0.32, z: 3.1 },
  ].forEach((wp) => {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(wp.x, wp.y, wp.z);
    group.add(w);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), darkMat);
    strut.position.set(wp.x * 0.78, 0.72, wp.z);
    group.add(strut);
  });

  // Spinning front propeller
  const propeller = new THREE.Group();
  propeller.position.set(0, 1.42, 4.92);
  const hub = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 10), darkMat);
  hub.rotation.x = Math.PI / 2;
  propeller.add(hub);
  const pBlade = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.06), darkMat);
  propeller.add(pBlade);
  group.add(propeller);

  // Ground shadow
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 9.0),
    new THREE.MeshBasicMaterial({ map: tex.radialShadow, transparent: true, opacity: 0.52, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.05;
  group.add(sh);

  return { group, propeller };
}

