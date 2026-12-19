import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ColombianAudio } from './audio';
import {
  HumanLimbs,
  VehicleType,
  buildAtanasioStadium,
  buildBillboard,
  buildBusStop,
  buildColtejer,
  buildPalmTreeGeometry,
  buildTrafficLight,
  createAirplane,
  createBoat,
  createHelicopter,
  createHumanCharacter,
  createPoliceOfficer,
  createVehicle,
  poseJoints,
} from './models';
import { TextureBundle, createTextureBundle } from './textures';
import {
  ActionLabel,
  ActiveMissionState,
  CameraMode,
  ControlsState,
  HudSnapshot,
  MissionDef,
  TimeOfDay,
  VehicleCategory,
} from './types';

export const WORLD_HALF = 5000;
const ROAD_WIDTH = 18;
const ROAD_HALF = ROAD_WIDTH / 2;
export const NS_ROADS: number[] = [];
for (let x = -4800; x <= 4800; x += 400) if (Math.abs(x) >= 100) NS_ROADS.push(x);
export const EW_ROADS: number[] = [];
for (let z = -4500; z <= 4500; z += 500) EW_ROADS.push(z);

export const RIVER_HALF_W = 20;
const BRIDGE_DECK_HALF_X = 36;
const RAMP_LENGTH = 56;
const BRIDGE_HEIGHT = 7.2;
const BRIDGE_HALF_Z = 10.5;
const GRAVITY = 28.0;
const GRID = 64;

const REGIONS: Record<string, string> = {
  '-1,-1': 'ROBLEDO',
  '0,-1': 'CASTILLA',
  '1,-1': 'BELLO',
  '-1,0': 'SAN JAVIER',
  '1,0': 'ENVIGADO',
  '-1,1': 'BELÉN',
  '0,1': 'GUAYABAL',
  '1,1': 'ITAGÜÍ',
};

const VEHICLE_SPECS: Record<
  VehicleType,
  { label: string; maxSpeed: number; accel: number; grip: number; radius: number }
> = {
  supercar: { label: 'Lamborghini', maxSpeed: 80.0, accel: 25.0, grip: 11.4, radius: 2.35 },
  sport: { label: 'Deportivo', maxSpeed: 60.0, accel: 18.0, grip: 9.8, radius: 2.35 },
  police: { label: 'Patrulla', maxSpeed: 62.0, accel: 19.0, grip: 10.0, radius: 2.4 },
  suv: { label: 'Camioneta 4x4', maxSpeed: 51.0, accel: 15.5, grip: 8.6, radius: 2.5 },
  taxi: { label: 'Taxi MDE', maxSpeed: 47.0, accel: 15.0, grip: 9.5, radius: 2.3 },
  bus: { label: 'Buseta', maxSpeed: 34.0, accel: 10.0, grip: 7.4, radius: 3.4 },
};

const MISSIONS: MissionDef[] = [
  {
    id: 'ajuste_cuentas',
    title: 'Ajuste de Cuentas',
    description: 'Elimina a 3 jefes rivales marcados en rojo por la ciudad.',
    reward: 280000,
    kind: 'mafia_hit',
    targetX: 220,
    targetZ: 460,
  },
  {
    id: 'golpe_banco',
    title: 'Golpe al Banco Central',
    description: 'Asalta el Banco en Centro y escapa de la policía.',
    reward: 380000,
    kind: 'heist',
    targetX: 255,
    targetZ: -75,
  },
  {
    id: 'robo_supercar',
    title: 'Encargo: Lamborghini',
    description: 'Lleva el superauto hasta el garaje secreto en Laureles.',
    reward: 260000,
    kind: 'steal',
    targetX: -500,
    targetZ: 500,
    timeLimit: 75,
  },
  {
    id: 'pelea_laureles',
    title: 'Respeto en la Calle',
    description: 'Derrota a 3 rivales a golpes (botón GOLPEAR / E).',
    reward: 200000,
    kind: 'fight',
    targetX: 170,
    targetZ: 500,
  },
  {
    id: 'carrera_oriental',
    title: 'Carrera por la Oriental',
    description: 'Cruza la ciudad a máxima velocidad hasta Torre Coltejer.',
    reward: 190000,
    kind: 'drive',
    targetX: 255,
    targetZ: -20,
    timeLimit: 55,
  },
  {
    id: 'fuga_policia',
    title: 'Fuga de la Policía',
    description: 'Escapa de las 2 estrellas de búsqueda policial.',
    reward: 250000,
    kind: 'escape',
    targetX: 0,
    targetZ: 0,
  },
  {
    id: 'lancha_rio',
    title: 'Fuga por el Río',
    description: 'Toma una lancha en el muelle y cruza 3 boyas.',
    reward: 220000,
    kind: 'boat',
    targetX: 0,
    targetZ: 340,
    waypoints: [
      { x: 0, z: 340, y: 0.5 },
      { x: 0, z: 140, y: 0.5 },
      { x: 0, z: -120, y: 0.5 },
    ],
  },
  {
    id: 'vuelo_medellin',
    title: 'Operación Aérea',
    description: 'Vuela sobre el Valle de Aburrá y cruza 3 puntos.',
    reward: 350000,
    kind: 'heli',
    targetX: 120,
    targetZ: 180,
    waypoints: [
      { x: 120, z: 180, y: 38 },
      { x: 255, z: -110, y: 65 },
      { x: -255, z: -110, y: 42 },
    ],
  },
];

// Pre-allocated math helpers
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _c = new THREE.Color();
const _e = new THREE.Euler();
const _desiredPos = new THREE.Vector3();
const _lookAtPos = new THREE.Vector3();

function gkey(gx: number, gz: number) {
  return (gx + 1000) * 4000 + (gz + 1000);
}

function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nearestIn(arr: number[], v: number): number {
  let b = arr[0];
  let bd = 1e9;
  for (let i = 0; i < arr.length; i++) {
    const d = Math.abs(arr[i] - v);
    if (d < bd) {
      bd = d;
      b = arr[i];
    }
  }
  return b;
}

export function getGroundHeight(x: number, z: number): number {
  const absX = Math.abs(x);
  for (let i = 0; i < EW_ROADS.length; i++) {
    const rz = EW_ROADS[i];
    if (Math.abs(z - rz) <= BRIDGE_HALF_Z) {
      if (absX <= BRIDGE_DECK_HALF_X) return BRIDGE_HEIGHT;
      if (absX <= BRIDGE_DECK_HALF_X + RAMP_LENGTH) {
        const t = 1 - (absX - BRIDGE_DECK_HALF_X) / RAMP_LENGTH;
        return BRIDGE_HEIGHT * (0.5 - 0.5 * Math.cos(t * Math.PI));
      }
    }
  }
  return 0;
}

function isOnBridgeDeckOrRamp(x: number, z: number): boolean {
  const absX = Math.abs(x);
  for (let i = 0; i < EW_ROADS.length; i++) {
    if (Math.abs(z - EW_ROADS[i]) <= BRIDGE_HALF_Z && absX <= BRIDGE_DECK_HALF_X + RAMP_LENGTH) {
      return true;
    }
  }
  return false;
}

interface Collider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  kind: string;
  maxHeight: number;
}

interface TrafficCar {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  dir: number;
  speed: number;
  x: number;
  z: number;
  lane: number;
  baseRot: number;
  radius: number;
  vx: number;
  vz: number;
  stun: number;
  yawVel: number;
  yawOff: number;
  color: number;
  type: VehicleType;
  plate: string;
  parked: boolean;
  isPolice?: boolean;
  sirenRed?: THREE.MeshStandardMaterial;
  sirenBlue?: THREE.MeshStandardMaterial;
}

interface SpecialVehicle {
  id: string;
  category: 'boat' | 'heli' | 'plane';
  name: string;
  plate: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  angle: number;
  speed: number;
  vy: number;
  pitch: number;
  roll: number;
  mainRotor?: THREE.Group;
  tailRotor?: THREE.Group;
  propeller?: THREE.Group;
  pilotSeat?: THREE.Group;
}

interface Pedestrian {
  g: THREE.Group;
  limbs: HumanLimbs;
  sp: number;
  cycle: number;
  fall: number;
  flee: number;
  axis: 'x' | 'z';
  sign: number;
  x: number;
  z: number;
  hp: number;
  hostile: boolean;
  punchCd: number;
  pauseT: number;
  turnCd: number;
  isMafiaTarget: boolean;
}

interface PoliceOfficer {
  g: THREE.Group;
  limbs: HumanLimbs;
  x: number;
  z: number;
  angle: number;
  cycle: number;
  fall: number;
  hp: number;
  hitCd: number;
  fromCar?: boolean;
}

interface DoorSpot {
  x: number;
  z: number;
  type: number;
}

interface InteriorDef {
  type: number;
  name: string;
  cx: number;
  cz: number;
  hw: number;
  hd: number;
  ceil: number;
  lightPos?: [number, number, number];
  lightColor?: number;
  actionSpot?: { x: number; z: number; label: string };
}

interface FxParticle {
  m: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  smoke: boolean;
}

interface TrafficLightRef {
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  phase: number;
}

export class MedellinGameEngine {
  private container: HTMLElement;
  private onHud: (snap: HudSnapshot) => void;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapCtx: CanvasRenderingContext2D | null = null;

  private isSoftwareGl = false;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private tex!: TextureBundle;
  private audio = new ColombianAudio();

  private frameId = 0;
  private disposed = false;
  private frameN = 0;
  private elapsed = 0;

  // Lighting
  private skyDome!: THREE.Mesh;
  private skyTexCache: Record<TimeOfDay, THREE.CanvasTexture> = {} as Record<TimeOfDay, THREE.CanvasTexture>;
  private hemiLight!: THREE.HemisphereLight;
  private ambientLight!: THREE.AmbientLight;
  private sunLight!: THREE.DirectionalLight;
  private interiorLight!: THREE.PointLight;
  private lampHeadMat!: THREE.MeshStandardMaterial;
  private brickMat!: THREE.MeshStandardMaterial;
  private midMat!: THREE.MeshStandardMaterial;
  private glassMat!: THREE.MeshPhysicalMaterial;

  // World
  private colGrid = new Map<number, Collider[]>();
  private chunkMeshes: { im: THREE.InstancedMesh; x: number; z: number; r: number }[] = [];
  private trafficCars: TrafficCar[] = [];
  private specialVehicles: SpecialVehicle[] = [];
  private activeSpecial: SpecialVehicle | null = null;
  private peds: Pedestrian[] = [];
  private policeOfficers: PoliceOfficer[] = [];
  private policeSpawnCd = 0;
  private policeAlerted = false;
  private doors: DoorSpot[] = [];
  private interiors: InteriorDef[] = [];
  private fx: FxParticle[] = [];
  private trafficLights: TrafficLightRef[] = [];
  private metroTrain: THREE.Group | null = null;
  private waterScroll = 0;

  // Interactive soccer ball inside Estadio Atanasio
  private soccerBall!: THREE.Mesh;
  private ballVel = new THREE.Vector3();
  private soccerGoals = 0;

  // Mission Marker in 3D World
  private missionBeacon!: THREE.Group;
  private activeMissionDef: MissionDef | null = null;
  private missionProgress = 0;
  private missionTimeLeft: number | null = null;
  private completedMissions = new Set<string>();
  private policeCooldownActive = false;

  // Player & Vehicle
  private playerCar!: THREE.Group;
  private playerBodyMat!: THREE.MeshPhysicalMaterial;
  private playerFrontPivots: THREE.Group[] = [];
  private playerAllWheels: THREE.Group[] = [];
  private playerBrakeLights: THREE.MeshStandardMaterial[] = [];
  private seatedPilotMesh!: THREE.Group;
  private walkingPerson!: THREE.Group;
  private personLimbs!: HumanLimbs;

  // Combat state
  private punchTimer = 0;
  private punchHand = 1;

  public controls: ControlsState = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    hand: false,
    jump: false,
    sprint: false,
    altUp: false,
    altDown: false,
  };
  public joy = { x: 0, y: 0, active: false };

  private started = false;
  private inVehicle = true;
  private cameraMode: CameraMode = 0;
  private timeOfDay: TimeOfDay = 'day';
  private curInterior: InteriorDef | null = null;
  private lastDoor: DoorSpot | null = null;
  private walkCycle = 0;
  private camOrbit = 0;
  private camYaw = -Math.PI / 2;
  private camDrag = false;
  private dragLastX = 0;
  private screenShake = 0;
  private impactFlash = 0;
  private skidT = 0;
  private smokeT = 0;
  private introAngle = 0;
  private bankRobbedCd = 0;

  // Gameplay stats
  private cash = 50000;
  private health = 100;
  private armor = 65;
  private wantedStars = 0;
  private wantedTimer = 0;
  private arrestProgress = 0;
  private toast: string | null = null;
  private toastTimer = 0;
  private vehiclePlate = 'MDE 428';
  private vehicleKind = 'Lamborghini';
  private vehicleType: VehicleType = 'supercar';
  private heistStage = 0;

  private carState = {
    x: 170,
    y: 0,
    z: 500,
    vy: 0,
    vx: 0,
    vz: 0,
    angle: -Math.PI / 2,
    speed: 0,
    lastSpeed: 0,
    radius: 2.35,
    steerVisual: 0,
    maxSpeed: 80.0,
    accel: 25.0,
    grip: 11.4,
    damage: 0,
    roll: 0,
    pitch: 0,
    pitchS: 0,
    rollS: 0,
    baseColor: null as THREE.Color | null,
    dead: false,
    deadT: 0,
    exploded: false,
    fireT: 0,
    fallPeakY: 0,
  };

  private personState = {
    x: 170,
    y: 0,
    z: 500,
    vy: 0,
    angle: -Math.PI / 2,
    speed: 0,
    radius: 0.7,
    fallPeakY: 0,
  };

  private cleanupListeners: (() => void)[] = [];

  constructor(container: HTMLElement, onHud: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHud = onHud;
    this.init();
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null) {
    this.minimapCanvas = canvas;
    this.minimapCtx = canvas ? canvas.getContext('2d') : null;
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private init() {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xc7dff2, 0.00024);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(w < h ? 66 : 56, w / h, 0.8, 10000);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.75));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.tex = createTextureBundle(maxAniso);

    this.initLighting();
    this.initSkyDomes();
    this.buildCity();
    this.initPlayer();
    this.buildSpecialVehiclesAndHubs();
    this.createTraffic();
    this.createPeds();
    this.initMissionBeacon();
    this.initFx();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.applyTimeOfDay('day');
    this.updateChunks();
    this.emitHud();
    this.startLoop();
  }

  private initLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xd9eeff, 0x3b5920, 0.92);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight(0xfff7ed, 0.28);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.48);
    this.sunLight.position.set(220, 320, 180);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    const sc = this.sunLight.shadow.camera;
    sc.left = -75;
    sc.right = 75;
    sc.top = 75;
    sc.bottom = -75;
    sc.near = 1;
    sc.far = 700;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.interiorLight = new THREE.PointLight(0xfff1d6, 0, 48);
    this.scene.add(this.interiorLight);
  }

  private createSkyTexture(mode: TimeOfDay): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 512);

    if (mode === 'day') {
      grad.addColorStop(0.0, '#1e5bbd');
      grad.addColorStop(0.38, '#5596e6');
      grad.addColorStop(0.6, '#a4d0f5');
      grad.addColorStop(0.75, '#d6e9f8');
      grad.addColorStop(1.0, '#c8dff0');
    } else if (mode === 'sunset') {
      grad.addColorStop(0.0, '#2a2257');
      grad.addColorStop(0.32, '#7c325b');
      grad.addColorStop(0.55, '#d95f43');
      grad.addColorStop(0.72, '#f59e0b');
      grad.addColorStop(1.0, '#fde68a');
    } else {
      grad.addColorStop(0.0, '#050814');
      grad.addColorStop(0.42, '#0d152a');
      grad.addColorStop(0.68, '#17233f');
      grad.addColorStop(1.0, '#0f172a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    if (mode === 'night') {
      const rnd = mulberry(91);
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.65})`;
        ctx.fillRect(rnd() * 1024, rnd() * 240, rnd() > 0.8 ? 2.5 : 1.5, rnd() > 0.8 ? 2.5 : 1.5);
      }
      const moon = ctx.createRadialGradient(710, 120, 4, 710, 120, 70);
      moon.addColorStop(0, 'rgba(241,245,249,0.95)');
      moon.addColorStop(0.25, 'rgba(203,213,225,0.4)');
      moon.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = moon;
      ctx.fillRect(640, 50, 140, 140);
    } else {
      const sunY = mode === 'sunset' ? 280 : 185;
      const sun = ctx.createRadialGradient(720, sunY, 5, 720, sunY, 180);
      sun.addColorStop(0, 'rgba(255,252,235,1)');
      sun.addColorStop(0.14, mode === 'sunset' ? 'rgba(251,146,60,0.85)' : 'rgba(255,244,200,0.85)');
      sun.addColorStop(1, 'rgba(255,200,150,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(520, sunY - 180, 400, 360);

      const rnd = mulberry(mode === 'sunset' ? 42 : 77);
      for (let i = 0; i < 55; i++) {
        const cx = rnd() * 1024;
        const cy = 140 + rnd() * 130;
        const r = 32 + rnd() * 64;
        for (let k = 0; k < 5; k++) {
          const px = cx + (rnd() - 0.5) * r * 1.6;
          const py = cy + (rnd() - 0.5) * r * 0.28;
          const rr = r * (0.4 + rnd() * 0.45);
          const g = ctx.createRadialGradient(px, py, 2, px, py, rr);
          g.addColorStop(0, mode === 'sunset' ? 'rgba(255,214,170,0.45)' : 'rgba(255,255,255,0.48)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.fillRect(px - rr, py - rr, rr * 2, rr * 2);
        }
      }
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  private initSkyDomes() {
    this.skyTexCache.day = this.createSkyTexture('day');
    this.skyTexCache.sunset = this.createSkyTexture('sunset');
    this.skyTexCache.night = this.createSkyTexture('night');
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(9200, 32, 18),
      new THREE.MeshBasicMaterial({ map: this.skyTexCache.day, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    this.skyDome.renderOrder = -1;
    this.scene.add(this.skyDome);
  }

  public applyTimeOfDay(mode: TimeOfDay) {
    this.timeOfDay = mode;
    const mat = this.skyDome.material as THREE.MeshBasicMaterial;
    mat.map = this.skyTexCache[mode];
    mat.needsUpdate = true;

    const fog = this.scene.fog as THREE.FogExp2;
    if (mode === 'day') {
      fog.color.setHex(0xc7dff2);
      fog.density = 0.00024;
      this.sunLight.color.setHex(0xfff4d6);
      this.sunLight.intensity = 1.48;
      this.hemiLight.color.setHex(0xd9eeff);
      this.hemiLight.groundColor.setHex(0x3b5920);
      this.hemiLight.intensity = 0.92;
      this.ambientLight.intensity = 0.28;
      this.renderer.toneMappingExposure = 1.1;
      if (this.lampHeadMat) this.lampHeadMat.emissiveIntensity = 0.08;
      if (this.brickMat) this.brickMat.emissiveIntensity = 0.0;
      if (this.midMat) this.midMat.emissiveIntensity = 0.0;
      if (this.glassMat) this.glassMat.emissiveIntensity = 0.0;
    } else if (mode === 'sunset') {
      fog.color.setHex(0xde8254);
      fog.density = 0.00032;
      this.sunLight.color.setHex(0xffb36b);
      this.sunLight.intensity = 1.5;
      this.hemiLight.color.setHex(0xffb085);
      this.hemiLight.groundColor.setHex(0x2a1f36);
      this.hemiLight.intensity = 0.72;
      this.ambientLight.intensity = 0.22;
      this.renderer.toneMappingExposure = 1.08;
      if (this.lampHeadMat) this.lampHeadMat.emissiveIntensity = 1.6;
      if (this.brickMat) this.brickMat.emissiveIntensity = 0.6;
      if (this.midMat) this.midMat.emissiveIntensity = 0.6;
      if (this.glassMat) this.glassMat.emissiveIntensity = 0.7;
    } else {
      fog.color.setHex(0x0b1324);
      fog.density = 0.00038;
      this.sunLight.color.setHex(0x93c5fd);
      this.sunLight.intensity = 0.42;
      this.hemiLight.color.setHex(0x1e3a5f);
      this.hemiLight.groundColor.setHex(0x090b12);
      this.hemiLight.intensity = 0.48;
      this.ambientLight.intensity = 0.16;
      this.renderer.toneMappingExposure = 1.15;
      if (this.lampHeadMat) this.lampHeadMat.emissiveIntensity = 2.8;
      if (this.brickMat) this.brickMat.emissiveIntensity = 1.15;
      if (this.midMat) this.midMat.emissiveIntensity = 1.1;
      if (this.glassMat) this.glassMat.emissiveIntensity = 1.3;
    }
    this.emitHud();
  }

  public cycleTimeOfDay(): TimeOfDay {
    const order: TimeOfDay[] = ['day', 'sunset', 'night'];
    const next = order[(order.indexOf(this.timeOfDay) + 1) % order.length];
    this.applyTimeOfDay(next);
    this.showToast(next === 'day' ? 'Día en Medellín' : next === 'sunset' ? 'Atardecer Paisa' : 'Noche en El Poblado');
    return next;
  }

  private addBoxCollider(cx: number, cz: number, w: number, d: number, kind = 'building', maxHeight = 999) {
    const c: Collider = {
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      kind,
      maxHeight,
    };
    for (let gx = Math.floor(c.minX / GRID); gx <= Math.floor(c.maxX / GRID); gx++) {
      for (let gz = Math.floor(c.minZ / GRID); gz <= Math.floor(c.maxZ / GRID); gz++) {
        const k = gkey(gx, gz);
        let l = this.colGrid.get(k);
        if (!l) {
          l = [];
          this.colGrid.set(k, l);
        }
        l.push(c);
      }
    }
  }

  private makeInst(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    list: { x: number; y: number; z: number; sx?: number; sy?: number; sz?: number; ry?: number; c?: number }[],
    vr = 750
  ) {
    const groups = new Map<string, typeof list>();
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      const k = `${Math.floor(o.x / 800)},${Math.floor(o.z / 800)}`;
      let g = groups.get(k);
      if (!g) {
        g = [];
        groups.set(k, g);
      }
      g.push(o);
    }
    groups.forEach((arr) => {
      const im = new THREE.InstancedMesh(geo, mat, arr.length);
      let sx = 0;
      let sz = 0;
      arr.forEach((o, i) => {
        sx += o.x;
        sz += o.z;
        _q.setFromEuler(_e.set(0, o.ry || 0, 0));
        _m.compose(_p.set(o.x, o.y, o.z), _q, _s.set(o.sx || 1, o.sy || 1, o.sz || 1));
        im.setMatrixAt(i, _m);
        if (o.c !== undefined) im.setColorAt(i, _c.setHex(o.c));
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false;
      im.receiveShadow = true;
      this.scene.add(im);
      this.chunkMeshes.push({ im, x: sx / arr.length, z: sz / arr.length, r: vr + 580 });
    });
  }

  private buildElevatedBridge(rz: number, asphaltMat: THREE.Material) {
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.68 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.52 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5 });

    const deckLen = BRIDGE_DECK_HALF_X * 2;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(deckLen, 0.95, BRIDGE_HALF_Z * 2), bridgeMat);
    deck.position.set(0, BRIDGE_HEIGHT - 0.45, rz);
    this.scene.add(deck);

    const deckRoad = new THREE.Mesh(new THREE.PlaneGeometry(deckLen, ROAD_WIDTH), asphaltMat);
    deckRoad.rotation.x = -Math.PI / 2;
    deckRoad.rotation.z = Math.PI / 2;
    deckRoad.position.set(0, BRIDGE_HEIGHT + 0.04, rz);
    this.scene.add(deckRoad);

    [-26, 26].forEach((px) => {
      [-7.5, 7.5].forEach((pz) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, BRIDGE_HEIGHT, 10), bridgeMat);
        pillar.position.set(px, BRIDGE_HEIGHT / 2, rz + pz);
        this.scene.add(pillar);
      });
    });

    [-BRIDGE_HALF_Z, BRIDGE_HALF_Z].forEach((oz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(deckLen, 1.25, 0.72), railMat);
      rail.position.set(0, BRIDGE_HEIGHT + 0.62, rz + oz);
      this.scene.add(rail);
      const yCap = new THREE.Mesh(new THREE.BoxGeometry(deckLen, 0.14, 0.76), stripeMat);
      yCap.position.set(0, BRIDGE_HEIGHT + 1.25, rz + oz);
      this.scene.add(yCap);
    });

    const segs = 8;
    [-1, 1].forEach((side) => {
      for (let i = 0; i < segs; i++) {
        const x0 = side * (BRIDGE_DECK_HALF_X + (i / segs) * RAMP_LENGTH);
        const x1 = side * (BRIDGE_DECK_HALF_X + ((i + 1) / segs) * RAMP_LENGTH);
        const y0 = getGroundHeight(x0, rz);
        const y1 = getGroundHeight(x1, rz);
        const midX = (x0 + x1) / 2;
        const midY = (y0 + y1) / 2;
        const dx = x1 - x0;
        const dy = y1 - y0;
        const segLen = Math.hypot(dx, dy);
        const slopeAngle = Math.atan2(dy, dx);

        const rSeg = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.25, 0.48, BRIDGE_HALF_Z * 2), asphaltMat);
        rSeg.position.set(midX, midY - 0.2, rz);
        rSeg.rotation.z = slopeAngle;
        this.scene.add(rSeg);

        if (midY > 0.6) {
          const support = new THREE.Mesh(
            new THREE.BoxGeometry(Math.abs(dx) + 0.15, midY, BRIDGE_HALF_Z * 2 - 0.5),
            bridgeMat
          );
          support.position.set(midX, midY / 2 - 0.2, rz);
          this.scene.add(support);
        }
      }
    });
  }

  private isInReservedPad(x: number, z: number): boolean {
    // Helipad plaza near El Poblado / Centro
    if (Math.abs(x - 145) < 38 && Math.abs(z - 365) < 38) return true;
    // Olaya Herrera Airport runway south-west
    if (x > -240 && x < -120 && z > 520 && z < 980) return true;
    // River boat dock access
    if (x > 16 && x < 55 && Math.abs(z - 455) < 28) return true;
    return false;
  }

  private buildCity() {
    const tg = new THREE.PlaneGeometry(18000, 18000, 160, 160);
    tg.rotateX(-Math.PI / 2);
    const tp = tg.attributes.position;
    const tcol = new Float32Array(tp.count * 3);
    const nz = (x: number, z: number) =>
      Math.sin(x * 0.0011) * Math.cos(z * 0.0013) +
      0.5 * Math.sin(x * 0.0029 + 1.3) * Math.sin(z * 0.0023) +
      0.25 * Math.sin(x * 0.007) * Math.cos(z * 0.0061);

    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i);
      const z = tp.getZ(i);
      const r = Math.max(Math.abs(x), Math.abs(z));
      let t = Math.min(1, Math.max(0, (r - 5120) / 1700));
      t = t * t * (3 - 2 * t);
      const hh = t * (680 + 440 * (nz(x, z) * 0.5 + 0.5)) + t * Math.abs(nz(x * 1.9, z * 1.9)) * 150;
      tp.setY(i, hh - 0.16);
      const k = Math.min(1, hh / 920);
      // Richer layered Valle de Aburrá mountain shading (lush tropical valley slopes → deep forest → rocky mist peak)
      const ridge = nz(x * 0.004, z * 0.004) * 0.08;
      const col =
        k < 0.18
          ? [0.68, 0.86, 0.58]
          : k < 0.42
          ? [0.46 + ridge, 0.68 + ridge, 0.42]
          : k < 0.72
          ? [0.36 + ridge, 0.52 + ridge, 0.34]
          : [0.58, 0.54, 0.49];
      tcol[i * 3] = col[0];
      tcol[i * 3 + 1] = col[1];
      tcol[i * 3 + 2] = col[2];
    }
    tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
    tg.computeVertexNormals();
    const ground = new THREE.Mesh(
      tg,
      new THREE.MeshStandardMaterial({ map: this.tex.grass, vertexColors: true, roughness: 0.96 })
    );
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Comuna hillside houses
    const comunaHouses: { x: number; y: number; z: number; sx: number; sy: number; sz: number; c: number }[] = [];
    const hrnd = mulberry(999);
    const comunaColors = [0xb45309, 0x9a3412, 0xd97706, 0x1d4ed8, 0x0f766e, 0xe11d48, 0xfde68a, 0xe2e8f0];
    for (let i = 0; i < 420; i++) {
      const ang = hrnd() * Math.PI * 2;
      const dist = 5280 + hrnd() * 900;
      const hx = Math.cos(ang) * dist;
      const hz = Math.sin(ang) * dist;
      const r = Math.max(Math.abs(hx), Math.abs(hz));
      let t = Math.min(1, Math.max(0, (r - 5120) / 1700));
      t = t * t * (3 - 2 * t);
      const hy = t * (680 + 440 * (nz(hx, hz) * 0.5 + 0.5)) + t * Math.abs(nz(hx * 1.9, hz * 1.9)) * 150;
      comunaHouses.push({
        x: hx,
        y: hy + 8,
        z: hz,
        sx: 30 + hrnd() * 35,
        sy: 20 + hrnd() * 24,
        sz: 30 + hrnd() * 35,
        c: comunaColors[Math.floor(hrnd() * comunaColors.length)],
      });
    }
    this.makeInst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.85 }), comunaHouses, 7000);

    // Río Medellín
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(RIVER_HALF_W * 2, WORLD_HALF * 2 + 80),
      new THREE.MeshPhysicalMaterial({ map: this.tex.water, roughness: 0.14, metalness: 0.25, clearcoat: 0.8 })
    );
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, 0.02, 0);
    this.scene.add(river);

    // River walls (with opening at Dock z=440..470 on east side so player can board boats!)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.72 });
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, WORLD_HALF * 2), wallMat);
    westWall.position.set(-RIVER_HALF_W, 0.72, 0);
    this.scene.add(westWall);
    this.addBoxCollider(-RIVER_HALF_W, 0, 1.6, WORLD_HALF * 2, 'river_wall', 3.5);

    const eastNorth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, WORLD_HALF + 435), wallMat);
    eastNorth.position.set(RIVER_HALF_W, 0.72, -WORLD_HALF + (WORLD_HALF + 435) / 2);
    this.scene.add(eastNorth);
    this.addBoxCollider(RIVER_HALF_W, eastNorth.position.z, 1.6, WORLD_HALF + 435, 'river_wall', 3.5);

    const eastSouth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, WORLD_HALF - 475), wallMat);
    eastSouth.position.set(RIVER_HALF_W, 0.72, 475 + (WORLD_HALF - 475) / 2);
    this.scene.add(eastSouth);
    this.addBoxCollider(RIVER_HALF_W, eastSouth.position.z, 1.6, WORLD_HALF - 475, 'river_wall', 3.5);

    // Wooden Boat Dock (Muelle Río Medellín)
    const dockMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.88 });
    const dock = new THREE.Mesh(new THREE.BoxGeometry(22, 0.45, 16), dockMat);
    dock.position.set(17, 0.25, 455);
    this.scene.add(dock);

    // Roads
    const roadMatNS = new THREE.MeshStandardMaterial({
      map: this.tex.asphaltNS.map,
      bumpMap: this.tex.asphaltNS.bump,
      bumpScale: 0.09,
      roughnessMap: this.tex.asphaltNS.rough,
      roughness: 0.82,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    NS_ROADS.forEach((rx) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, WORLD_HALF * 2), roadMatNS);
      road.rotation.x = -Math.PI / 2;
      road.position.set(rx, 0.05, 0);
      road.receiveShadow = true;
      this.scene.add(road);
    });

    const segLen = WORLD_HALF - (BRIDGE_DECK_HALF_X + RAMP_LENGTH);
    const roadMatEW = new THREE.MeshStandardMaterial({
      map: this.tex.asphaltEW.map,
      bumpMap: this.tex.asphaltEW.bump,
      bumpScale: 0.09,
      roughnessMap: this.tex.asphaltEW.rough,
      roughness: 0.82,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const plainAsphaltMat = new THREE.MeshStandardMaterial({
      map: this.tex.asphaltPlain.map,
      bumpMap: this.tex.asphaltPlain.bump,
      bumpScale: 0.06,
      roughness: 0.86,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });

    EW_ROADS.forEach((rz) => {
      [-1, 1].forEach((side) => {
        const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, segLen), roadMatEW);
        road.rotation.x = -Math.PI / 2;
        road.rotation.z = Math.PI / 2;
        road.position.set(side * (BRIDGE_DECK_HALF_X + RAMP_LENGTH + segLen / 2), 0.08, rz);
        road.receiveShadow = true;
        this.scene.add(road);
      });
      this.buildElevatedBridge(rz, plainAsphaltMat);
    });

    // Block Intervals
    const xe = [-WORLD_HALF, ...NS_ROADS.filter((x) => x < 0), -110];
    const xe2 = [110, ...NS_ROADS.filter((x) => x > 0), WORLD_HALF];
    const xInt: [number, number][] = [];
    [xe, xe2].forEach((L) => {
      for (let i = 0; i < L.length - 1; i++) xInt.push([L[i], L[i + 1]]);
    });
    const zL = [-WORLD_HALF, ...EW_ROADS, WORLD_HALF];
    const zInt: [number, number][] = [];
    for (let i = 0; i < zL.length - 1; i++) zInt.push([zL[i], zL[i + 1]]);

    const intersections: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
    const sidewalks: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
    const curbs: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
    const zebras: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry?: number }[] = [];
    const poles: { x: number; y: number; z: number }[] = [];
    const lampHeads: { x: number; y: number; z: number }[] = [];
    const palmTrunks: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }[] = [];
    const palmCrowns: { x: number; y: number; z: number; sx: number; sy: number; sz: number; c: number }[] = [];
    const treeTrunks: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
    const treeCrowns: { x: number; y: number; z: number; sx: number; sy: number; sz: number; c: number }[] = [];

    const rnd = mulberry(1234);

    NS_ROADS.forEach((rx) =>
      zInt.forEach(([z0, z1]) => {
        const len = z1 - z0 - ROAD_WIDTH - 2;
        const cz = (z0 + z1) / 2;
        [-1, 1].forEach((s) => {
          sidewalks.push({ x: rx + s * 11.4, y: 0.12, z: cz, sx: 4.4, sy: 0.24, sz: len });
          curbs.push({ x: rx + s * 9.2, y: 0.13, z: cz, sx: 0.42, sy: 0.26, sz: len });
          for (let z = z0 + 34; z < z1 - 34; z += 56) {
            poles.push({ x: rx + s * 10.6, y: 4.4, z });
            lampHeads.push({ x: rx + s * 9.4, y: 8.85, z });
          }
          for (let z = z0 + 44 + rnd() * 14; z < z1 - 36; z += 50) {
            if (this.isInReservedPad(rx + s * 12.6, z)) continue;
            if (rnd() > 0.48) {
              const hScale = 0.85 + rnd() * 0.4;
              palmTrunks.push({ x: rx + s * 12.6, y: 0.2, z, sx: 0.9, sy: hScale, sz: 0.9, ry: rnd() * 6.28 });
              palmCrowns.push({
                x: rx + s * 12.6,
                y: 0.2 + 9.2 * hScale,
                z,
                sx: 0.95 + rnd() * 0.25,
                sy: 0.95,
                sz: 0.95 + rnd() * 0.25,
                c: rnd() > 0.5 ? 0x2f7d3a : 0x3b8c3b,
              });
            } else {
              const blossom = rnd();
              const crownCol =
                blossom > 0.86
                  ? 0xfacc15
                  : blossom > 0.76
                  ? 0xf472b6
                  : [0x2a7035, 0x388437, 0x1e5c31][Math.floor(rnd() * 3)];
              treeTrunks.push({ x: rx + s * 12.6, y: 1.8, z, sx: 0.8, sy: 3.4, sz: 0.8 });
              treeCrowns.push({
                x: rx + s * 12.6,
                y: 5.0,
                z,
                sx: 1.8 + rnd() * 0.65,
                sy: 1.45 + rnd() * 0.5,
                sz: 1.8 + rnd() * 0.65,
                c: crownCol,
              });
            }
          }
        });
      })
    );

    EW_ROADS.forEach((rz) =>
      xInt.forEach(([x0, x1]) => {
        const len = x1 - x0 - ROAD_WIDTH - 2;
        const cx = (x0 + x1) / 2;
        [-1, 1].forEach((s) => {
          sidewalks.push({ x: cx, y: 0.12, z: rz + s * 11.4, sx: len, sy: 0.24, sz: 4.4 });
          curbs.push({ x: cx, y: 0.13, z: rz + s * 9.2, sx: len, sy: 0.26, sz: 0.42 });
          for (let x = x0 + 34; x < x1 - 34; x += 56) {
            poles.push({ x, y: 4.4, z: rz + s * 10.6 });
            lampHeads.push({ x, y: 8.85, z: rz + s * 9.4 });
          }
        });
      })
    );

    NS_ROADS.forEach((rx) =>
      EW_ROADS.forEach((rz) => {
        if (Math.abs(rx) < 110) return;
        intersections.push({ x: rx, y: 0.11, z: rz, sx: ROAD_WIDTH + 0.5, sy: 0.02, sz: ROAD_WIDTH + 0.5 });
        [-1, 1].forEach((s) => {
          zebras.push({ x: rx, y: 0.125, z: rz + s * 11.5, sx: 16.5, sy: 0.03, sz: 3.6 });
          zebras.push({ x: rx + s * 11.5, y: 0.125, z: rz, sx: 16.5, sy: 0.03, sz: 3.6, ry: Math.PI / 2 });
        });
        if (Math.abs(rx) <= 1200 && Math.abs(rz) <= 1500) {
          const tl1 = buildTrafficLight(rx - 10.2, rz + 10.2, 0);
          this.scene.add(tl1.group);
          this.trafficLights.push({ ...tl1, phase: (rx + rz) * 0.005 });
          const tl2 = buildTrafficLight(rx + 10.2, rz - 10.2, Math.PI);
          this.scene.add(tl2.group);
          this.trafficLights.push({ ...tl2, phase: (rx + rz) * 0.005 });
        }
      })
    );

    this.lampHeadMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd573, emissiveIntensity: 0.3 });
    this.makeInst(new THREE.BoxGeometry(1, 1, 1), plainAsphaltMat, intersections, 750);
    this.makeInst(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: this.tex.sidewalk.map, bumpMap: this.tex.sidewalk.bump, bumpScale: 0.05, roughness: 0.9 }),
      sidewalks,
      650
    );
    this.makeInst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: this.tex.curb, roughness: 0.85 }), curbs, 600);
    this.makeInst(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: this.tex.zebra, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
      zebras,
      650
    );
    this.makeInst(new THREE.CylinderGeometry(0.09, 0.13, 8.8, 6), new THREE.MeshStandardMaterial({ color: 0x2c3440, metalness: 0.65, roughness: 0.38 }), poles, 700);
    this.makeInst(new THREE.BoxGeometry(1.9, 0.22, 0.56), this.lampHeadMat, lampHeads, 700);

    const { trunkGeo, frondGeo } = buildPalmTreeGeometry();
    this.makeInst(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x6b5344, roughness: 0.92 }), palmTrunks, 700);
    this.makeInst(frondGeo, new THREE.MeshStandardMaterial({ roughness: 0.82, flatShading: true }), palmCrowns, 700);
    this.makeInst(new THREE.CylinderGeometry(0.22, 0.34, 1, 6), new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 }), treeTrunks, 700);
    this.makeInst(new THREE.IcosahedronGeometry(1.65, 0), new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), treeCrowns, 700);

    // Street Furniture
    [
      { x: 185, z: 511.5, ry: 0 },
      { x: 280, z: 488.5, ry: Math.PI },
      { x: 388.5, z: 360, ry: -Math.PI / 2 },
      { x: 230, z: -12, ry: Math.PI },
    ].forEach((p) => this.scene.add(buildBusStop(this.tex, p.x, p.z, p.ry)));

    [
      { x: 140, z: 468, ry: Math.PI * 0.15, i: 0 },
      { x: 350, z: 530, ry: -Math.PI * 0.8, i: 1 },
      { x: 145, z: -38, ry: 0.2, i: 3 },
      { x: 425, z: 220, ry: -Math.PI / 2, i: 0 },
    ].forEach((b) => this.scene.add(buildBillboard(this.tex.billboards[b.i], b.x, b.z, b.ry)));

    // Metro de Medellín Viaduct & Train
    const metroX = -72;
    const metroY = 12.5;
    const viaductMat = new THREE.MeshStandardMaterial({ color: 0xd6dbe2, roughness: 0.62 });
    const viaduct = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.6, WORLD_HALF * 2), viaductMat);
    viaduct.position.set(metroX, metroY, 0);
    this.scene.add(viaduct);
    const pil: { x: number; y: number; z: number }[] = [];
    for (let z = -4980; z <= 4980; z += 48) pil.push({ x: metroX, y: metroY / 2, z });
    this.makeInst(new THREE.CylinderGeometry(1.05, 1.25, metroY, 10), viaductMat, pil, 1800);

    this.metroTrain = new THREE.Group();
    const tBody = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.68, roughness: 0.22 });
    const tGreen = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.3 });
    const tGlass = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.12 });
    for (let i = 0; i < 4; i++) {
      const car = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.15, 13.2), tBody);
      car.position.z = i * 14.0;
      this.metroTrain.add(car);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.72, 13.3), tGreen);
      stripe.position.set(0, -0.7, i * 14.0);
      this.metroTrain.add(stripe);
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.85, 11.4), tGlass);
      win.position.set(0, 0.45, i * 14.0);
      this.metroTrain.add(win);
    }
    this.metroTrain.position.set(metroX, metroY + 2.35, -240);
    this.scene.add(this.metroTrain);

    // Landmarks
    buildColtejer(this.scene, 255, -110);
    this.addBoxCollider(255, -110, 34, 26, 'coltejer', 87);

    buildAtanasioStadium(this.scene, -255, -110);
    this.addBoxCollider(-255, -110, 96, 72, 'stadium', 20);
    this.doors.push({ x: -255, z: -110 + 39, type: 4 });
    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(9.5, 6.2, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.85 })
    );
    gate.position.set(-255, 3.1, -110 + 39.6);
    this.scene.add(gate);

    // Buildings
    const cats = {
      low: [] as { x: number; y: number; z: number; sx: number; sy: number; sz: number; c: number }[],
      mid: [] as { x: number; y: number; z: number; sx: number; sy: number; sz: number; c: number }[],
      tall: [] as { x: number; y: number; z: number; sx: number; sy: number; sz: number; c: number }[],
    };
    const doorList: { x: number; y: number; z: number; sx: number; sy: number; sz: number; c: number }[] = [];
    const roofs: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];

    xInt.forEach(([x0, x1]) =>
      zInt.forEach(([z0, z1]) => {
        for (let x = x0 + 32; x < x1 - 32; x += 64) {
          for (let z = z0 + 36; z < z1 - 36; z += 64) {
            if (rnd() < 0.16) continue;
            const bx = x + (rnd() - 0.5) * 6;
            const bz = z + (rnd() - 0.5) * 6;
            if (this.isInReservedPad(bx, bz)) continue;
            if (Math.hypot(bx - 255, bz + 110) < 62 || Math.hypot(bx + 255, bz + 110) < 92) continue;
            if (Math.abs(bx) < 108) continue;

            const w = 26 + rnd() * 16;
            const d = 26 + rnd() * 16;
            const dc = Math.min(1, Math.hypot(bx, bz) / 5000);
            const h = 11 + Math.pow(1 - dc, 1.55) * 95 * rnd() + rnd() * 15;
            const col = [0xffffff, 0xf8f3ee, 0xe8e1d9, 0xfdebd3, 0xe2eaf2][Math.floor(rnd() * 5)];

            (h < 22 ? cats.low : h < 44 ? cats.mid : cats.tall).push({
              x: bx,
              y: h / 2,
              z: bz,
              sx: w,
              sy: h,
              sz: d,
              c: col,
            });
            this.addBoxCollider(bx, bz, w, d, 'building', h);
            // Rooftop parapet trim + AC penthouse + water tank + antenna on tall skyscrapers
            roofs.push({ x: bx, y: h + 0.55, z: bz + d / 2 - 0.5, sx: w, sy: 1.1, sz: 1.0 });
            roofs.push({ x: bx, y: h + 0.55, z: bz - d / 2 + 0.5, sx: w, sy: 1.1, sz: 1.0 });
            roofs.push({ x: bx + (rnd() - 0.5) * w * 0.25, y: h + 1.25, z: bz, sx: w * 0.3, sy: 2.5, sz: d * 0.28 });
            roofs.push({ x: bx - w * 0.26, y: h + 0.95, z: bz - d * 0.22, sx: 3.4, sy: 1.9, sz: 2.8 });
            if (h > 55) roofs.push({ x: bx, y: h + 8.5, z: bz, sx: 0.45, sy: 15, sz: 0.45 });

            if (Math.abs(bx) < 1300 && Math.abs(bz) < 1300 && h < 44 && rnd() < 0.72) {
              const sTex = this.tex.storefronts[Math.floor(rnd() * this.tex.storefronts.length)];
              const sf = new THREE.Mesh(
                new THREE.PlaneGeometry(Math.min(w - 2, 19), 5.4),
                new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.58 })
              );
              sf.position.set(bx, 2.75, bz + d / 2 + 0.14);
              this.scene.add(sf);
            }

            if (h < 42 && rnd() < 0.1) {
              const t = Math.floor(rnd() * 4);
              this.doors.push({ x: bx, z: bz + d / 2, type: t });
              doorList.push({
                x: bx,
                y: 2.0,
                z: bz + d / 2 + 0.18,
                sx: 2.8,
                sy: 4.0,
                sz: 0.14,
                c: [0xf97316, 0xb45309, 0x2563eb, 0xa855f7][t],
              });
            }
          }
        }
      })
    );

    // Urban concrete plazas beneath central Medellín blocks (eliminates bare flat lawn around buildings)
    const plazas: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
    xInt.forEach(([x0, x1]) =>
      zInt.forEach(([z0, z1]) => {
        const cx = (x0 + x1) / 2;
        const cz = (z0 + z1) / 2;
        if (Math.abs(cx) > 2200 || Math.abs(cz) > 2200) return;
        const pw = x1 - x0 - ROAD_WIDTH - 6;
        const pd = z1 - z0 - ROAD_WIDTH - 6;
        if (pw > 30 && pd > 30 && !this.isInReservedPad(cx, cz)) {
          plazas.push({ x: cx, y: 0.02, z: cz, sx: pw, sy: 0.14, sz: pd });
        }
      })
    );
    this.makeInst(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: this.tex.concretePlaza, roughness: 0.92 }),
      plazas,
      900
    );

    this.brickMat = new THREE.MeshStandardMaterial({
      map: this.tex.brickFacade.map,
      bumpMap: this.tex.brickFacade.bump,
      bumpScale: 0.08,
      emissive: 0xffffff,
      emissiveMap: this.tex.brickFacade.emissive,
      emissiveIntensity: 0.05,
      roughness: 0.82,
    });
    this.midMat = new THREE.MeshStandardMaterial({
      map: this.tex.midFacade.map,
      emissive: 0xffffff,
      emissiveMap: this.tex.midFacade.emissive,
      emissiveIntensity: 0.05,
      roughness: 0.72,
    });
    this.glassMat = new THREE.MeshPhysicalMaterial({
      map: this.tex.glassFacade.map,
      emissive: 0xffffff,
      emissiveMap: this.tex.glassFacade.emissive,
      emissiveIntensity: 0.08,
      metalness: 0.65,
      roughness: 0.18,
      clearcoat: 0.8,
    });

    const bg = new THREE.BoxGeometry(1, 1, 1);
    this.makeInst(bg, this.brickMat, cats.low, 1900);
    this.makeInst(bg, this.midMat, cats.mid, 1900);
    this.makeInst(bg, this.glassMat, cats.tall, 2400);
    this.makeInst(bg, new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.8 }), roofs, 1300);
    this.makeInst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), doorList, 700);

    // Guaranteed accessible enterable locations right near start (El Poblado & Centro)
    const addGuaranteedDoor = (x: number, z: number, type: number, color: number) => {
      this.doors.push({ x, z, type });
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 4.2, 0.25),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7 })
      );
      marker.position.set(x, 2.1, z);
      this.scene.add(marker);
    };
    addGuaranteedDoor(170, 484, 1, 0xd97706); // Café Paisa
    addGuaranteedDoor(205, 484, 0, 0xf97316); // Tienda de Barrio
    addGuaranteedDoor(240, 484, 3, 0xa855f7); // Apartamento El Poblado
    addGuaranteedDoor(255, -75, 2, 0x2563eb); // Banco Central next to Coltejer

    this.buildInteriors();
  }

  private buildSpecialVehiclesAndHubs() {
    // 1. HELIPUERTO (H pad at x=145, z=365)
    const hPad = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 17, 0.35, 32),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
    );
    hPad.position.set(145, 0.16, 365);
    this.scene.add(hPad);
    const hRing = new THREE.Mesh(
      new THREE.RingGeometry(12.5, 13.8, 32),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    hRing.rotation.x = -Math.PI / 2;
    hRing.position.set(145, 0.35, 365);
    this.scene.add(hRing);

    const heli = createHelicopter(this.tex);
    heli.group.position.set(145, 0.35, 365);
    this.scene.add(heli.group);
    this.specialVehicles.push({
      id: 'heli_1',
      category: 'heli',
      name: 'Helicóptero MDE',
      plate: 'HK-501',
      mesh: heli.group,
      x: 145,
      y: 0.35,
      z: 365,
      angle: Math.PI,
      speed: 0,
      vy: 0,
      pitch: 0,
      roll: 0,
      mainRotor: heli.mainRotor,
      tailRotor: heli.tailRotor,
      pilotSeat: heli.pilotSeat,
    });

    // 2. AEROPUERTO OLAYA HERRERA (Runway at x=-180, z=560..950)
    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 420),
      new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.88 })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(-180, 0.09, 755);
    this.scene.add(runway);
    for (let rz = 580; rz <= 930; rz += 32) {
      const dash = new THREE.Mesh(
        new THREE.PlaneGeometry(1.4, 16),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      );
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(-180, 0.11, rz);
      this.scene.add(dash);
    }
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(10, 26, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    tower.position.set(-148, 13, 680);
    this.scene.add(tower);
    this.addBoxCollider(-148, 680, 10, 10, 'building', 22);
    const towerCab = new THREE.Mesh(
      new THREE.BoxGeometry(13, 4.5, 13),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.35 })
    );
    towerCab.position.set(-148, 28, 680);
    this.scene.add(towerCab);

    const plane = createAirplane(this.tex);
    plane.group.position.set(-180, 0.1, 610);
    this.scene.add(plane.group);
    this.specialVehicles.push({
      id: 'plane_1',
      category: 'plane',
      name: 'Avioneta Cessna',
      plate: 'HK-214',
      mesh: plane.group,
      x: -180,
      y: 0.1,
      z: 610,
      angle: 0,
      speed: 0,
      vy: 0,
      pitch: 0,
      roll: 0,
      propeller: plane.propeller,
    });

    // 3. LANCHAS / BARCOS en el Río Medellín junto al Muelle (z=455)
    [
      { x: 6, z: 455, color: 0xf8fafc, id: 'boat_1', plate: 'CP-102' },
      { x: -7, z: 432, color: 0xfacc15, id: 'boat_2', plate: 'CP-205' },
    ].forEach((b) => {
      const boat = createBoat(this.tex, b.color);
      boat.group.position.set(b.x, 0.1, b.z);
      boat.group.rotation.y = Math.PI;
      this.scene.add(boat.group);
      this.specialVehicles.push({
        id: b.id,
        category: 'boat',
        name: 'Lancha Deportiva',
        plate: b.plate,
        mesh: boat.group,
        x: b.x,
        y: 0.1,
        z: b.z,
        angle: Math.PI,
        speed: 0,
        vy: 0,
        pitch: 0,
        roll: 0,
        pilotSeat: boat.pilotSeat,
      });
    });
  }

  private ibox(w: number, h: number, d: number, color: number, x: number, z: number, col = true, y0 = 0) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.72 })
    );
    m.position.set(x, y0 + h / 2, z);
    m.receiveShadow = true;
    this.scene.add(m);
    if (col) this.addBoxCollider(x, z, w, d, 'prop');
    return m;
  }

  private roomShell(I: InteriorDef, floorC: number, wallC: number, ceil: number) {
    const { cx, cz, hw, hd } = I;
    this.ibox(hw * 2, 0.2, hd * 2, floorC, cx, cz, false, -0.2);
    [
      [0, -hd, hw * 2 + 0.8, 0.4],
      [0, hd, hw * 2 + 0.8, 0.4],
      [-hw, 0, 0.4, hd * 2],
      [hw, 0, 0.4, hd * 2],
    ].forEach(([dx, dz, w, d]) => this.ibox(w, ceil || 9, d, wallC, cx + dx, cz + dz, true));
    if (ceil) this.ibox(hw * 2 + 0.8, 0.2, hd * 2 + 0.8, 0xf8fafc, cx, cz, false, ceil);
    const ex = this.ibox(2.8, 3.3, 0.2, 0x22c55e, cx, cz + hd - 0.3, false);
    (ex.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x16a34a);
    (ex.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.85;

    // Interactive station ring marker inside interior
    if (I.actionSpot) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.45, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(I.cx + I.actionSpot.x, 0.06, I.cz + I.actionSpot.z);
      this.scene.add(ring);
    }
  }

  private npcAt(x: number, z: number, ry: number) {
    const n = createHumanCharacter(false, { shadowTex: this.tex.radialShadow });
    n.position.set(x, 0, z);
    n.rotation.y = ry;
    this.scene.add(n);
  }

  private buildInteriors() {
    const defs = [
      {
        type: 0,
        name: 'TIENDA DE BARRIO',
        floor: 0xd6c9a8,
        wall: 0xf1e7d0,
        hw: 9,
        hd: 8,
        ceil: 4.5,
        light: 0xfff1d6,
        actionSpot: { x: 4.5, z: 2.2, label: 'COMPRAR COMIDA ($5,000)' },
        props: [
          [10, 2, 0.8, 0x8b5a2b, -2, -3],
          [10, 2, 0.8, 0x8b5a2b, -2, 0.5],
          [5, 1.1, 1.2, 0x6b4423, 4.5, 4],
          [1.2, 2.4, 1.2, 0xdc2626, -8, 6],
        ],
        npcs: [[4.5, 5.6, Math.PI], [-4, 3, 0.5]],
      },
      {
        type: 1,
        name: 'CAFÉ PAISA',
        floor: 0x7c4a2d,
        wall: 0xf3d9b1,
        hw: 9,
        hd: 8,
        ceil: 4.5,
        light: 0xffe0b0,
        actionSpot: { x: 0, z: -3.5, label: 'TOMAR TINTO ($3,000)' },
        props: [
          [6, 1.1, 1.2, 0x3f2a1a, 0, -6],
          [1.4, 0.9, 1.4, 0xb45309, -5, 0],
          [1.4, 0.9, 1.4, 0xb45309, 0, 1],
          [1.4, 0.9, 1.4, 0xb45309, 5, 0],
        ],
        npcs: [[0, -7.3, 0], [-5, 1.2, Math.PI], [5, -1.3, 0]],
      },
      {
        type: 2,
        name: 'BANCO CENTRAL',
        floor: 0xcbd5e1,
        wall: 0xe2e8f0,
        hw: 11,
        hd: 9,
        ceil: 5.2,
        light: 0xe0f2fe,
        actionSpot: { x: 0, z: -2.5, label: 'ROBAR BANCO (+$150K)' },
        props: [
          [14, 1.1, 1.4, 0x1e3a8a, 0, -5],
          [1, 1.6, 1, 0x15803d, -9, 6],
          [1, 1.6, 1, 0x15803d, 9, 6],
        ],
        npcs: [[-4, -6.5, 0], [0, -6.5, 0], [4, -6.5, 0]],
      },
      {
        type: 3,
        name: 'APARTAMENTO EL POBLADO',
        floor: 0xa16207,
        wall: 0xfef3c7,
        hw: 8,
        hd: 7,
        ceil: 4.1,
        light: 0xfff7e0,
        actionSpot: { x: -3.2, z: -2.2, label: 'DESCANSAR (CURAR + QUITAR ★)' },
        props: [
          [3, 0.6, 2.2, 0x7c3aed, -4.5, -4.5],
          [3.4, 0.9, 1.2, 0x475569, 3, -5.5],
          [2.4, 0.9, 1.0, 0x111827, 3, 1],
          [4, 0.04, 3, 0xb91c1c, 2, 3],
        ],
        npcs: [[3, -3.5, Math.PI]],
      },
    ];

    defs.forEach((k, i) => {
      const I: InteriorDef = {
        type: k.type,
        name: k.name,
        cx: 9000,
        cz: 9000 + i * 100,
        hw: k.hw,
        hd: k.hd,
        ceil: k.ceil,
        lightPos: [9000, k.ceil - 0.6, 9000 + i * 100],
        lightColor: k.light,
        actionSpot: k.actionSpot,
      };
      this.interiors[i] = I;
      this.roomShell(I, k.floor, k.wall, k.ceil);
      k.props.forEach((p) => this.ibox(p[0], p[1], p[2], p[3], I.cx + p[4], I.cz + p[5], p[1] > 0.1));
      k.npcs.forEach((n) => this.npcAt(I.cx + n[0], I.cz + n[1], n[2]));
    });

    // Estadio Atanasio Girardot Interior + Kickable Soccer Ball!
    const S: InteriorDef = { type: 4, name: 'ESTADIO ATANASIO', cx: 9000, cz: 9500, hw: 85, hd: 66, ceil: 0 };
    this.interiors[4] = S;
    this.roomShell(S, 0x3a3f47, 0x94a3b8, 0);
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(105, 68),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.92 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(S.cx, 0.04, S.cz - 4);
    this.scene.add(pitch);
    const wl = 0xffffff;
    [
      [105, 0.3, -34],
      [105, 0.3, 34],
    ].forEach(([w, , z]) => this.ibox(w, 0.05, 0.35, wl, S.cx, S.cz - 4 + z, false, 0.04));
    [-52.5, 52.5].forEach((x) => {
      this.ibox(0.35, 0.05, 68, wl, S.cx + x, S.cz - 4, false, 0.04);
      this.ibox(0.2, 2.4, 0.2, wl, S.cx + x, S.cz - 4 - 3.6, true);
      this.ibox(0.2, 2.4, 0.2, wl, S.cx + x, S.cz - 4 + 3.6, true);
      this.ibox(0.2, 0.2, 7.4, wl, S.cx + x, S.cz - 4, false, 2.4);
    });
    this.ibox(0.35, 0.05, 68, wl, S.cx, S.cz - 4, false, 0.04);

    // Kickable soccer ball!
    this.soccerBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    this.soccerBall.position.set(S.cx, 0.46, S.cz - 4);
    this.scene.add(this.soccerBall);

    const rr = mulberry(77);
    const cols = [0x15803d, 0xf8fafc, 0xfacc15, 0xdc2626, 0x1d4ed8];
    const bodies: { x: number; y: number; z: number; sx: number; sy: number; sz: number; c: number }[] = [];
    const heads: { x: number; y: number; z: number; c: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const h = 1 + i * 1.1;
      [
        [0, -(40 + i * 3), 100, 3, 0],
        [-(58 + i * 3), 0, 3, 76, 1],
        [58 + i * 3, 0, 3, 76, 1],
      ].forEach(([dx, dz, w, d, v]) => {
        this.ibox(w, h, d, i % 2 === 0 ? 0x15803d : 0xe2e8f0, S.cx + dx, S.cz - 4 + dz, false);
        const n = Math.floor((v ? d : w) / 1.8);
        for (let j = 0; j < n; j++) {
          if (rr() < 0.8) {
            const px = v ? dx : dx - w / 2 + j * 1.8 + 0.9;
            const pz = v ? dz - d / 2 + j * 1.8 + 0.9 : dz;
            bodies.push({ x: S.cx + px, y: h + 0.45, z: S.cz - 4 + pz, c: cols[Math.floor(rr() * cols.length)], sx: 0.55, sy: 0.9, sz: 0.4 });
            heads.push({ x: S.cx + px, y: h + 1.05, z: S.cz - 4 + pz, c: [0xe0ac69, 0x8d5524, 0xf1c27d][Math.floor(rr() * 3)] });
          }
        }
      });
    }
    this.makeInst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), bodies, 400);
    this.makeInst(new THREE.SphereGeometry(0.17, 7, 5), new THREE.MeshStandardMaterial({ roughness: 0.7 }), heads, 400);
  }

  private initPlayer() {
    const car = createVehicle(this.tex, { color: 0xfacc15, type: 'supercar', isPlayer: true, plate: 'MDE 428' });
    this.playerCar = car.group;
    this.playerBodyMat = car.bodyMat;
    this.playerFrontPivots = car.frontPivots;
    this.playerAllWheels = car.allWheels;
    this.playerBrakeLights = car.brakeLights;
    this.vehiclePlate = car.plate;
    this.vehicleKind = VEHICLE_SPECS.supercar.label;
    this.vehicleType = 'supercar';
    this.carState.maxSpeed = VEHICLE_SPECS.supercar.maxSpeed;
    this.carState.accel = VEHICLE_SPECS.supercar.accel;
    this.carState.grip = VEHICLE_SPECS.supercar.grip;
    this.carState.radius = VEHICLE_SPECS.supercar.radius;

    // NOTE: Closed-roof cars use opaque dark tinted glass — NEVER stick a driver mesh above the roof!
    // seatedPilotMesh is attached ONLY to open/glass cockpits (Boat & Helicopter) when piloting!
    this.seatedPilotMesh = createHumanCharacter(true, { isPlayer: true });
    this.seatedPilotMesh.visible = false;

    this.playerCar.position.set(this.carState.x, this.carState.y, this.carState.z);
    this.playerCar.rotation.y = this.carState.angle;
    this.scene.add(this.playerCar);

    this.walkingPerson = createHumanCharacter(false, { isPlayer: true, shadowTex: this.tex.radialShadow });
    this.personLimbs = this.walkingPerson.userData.limbs as HumanLimbs;
    this.walkingPerson.visible = false;
    this.scene.add(this.walkingPerson);
  }

  private initMissionBeacon() {
    this.missionBeacon = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 55, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 27.5;
    this.missionBeacon.add(beam);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.45, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.6;
    this.missionBeacon.add(ring);

    this.missionBeacon.visible = false;
    this.scene.add(this.missionBeacon);
  }

  private createTraffic() {
    const palette: { color: number; type: VehicleType }[] = [
      { color: 0xf5b800, type: 'taxi' },
      { color: 0x111827, type: 'suv' },
      { color: 0xdc2626, type: 'supercar' },
      { color: 0x1e293b, type: 'sport' },
      { color: 0xf5b800, type: 'taxi' },
      { color: 0xe2e8f0, type: 'bus' },
      { color: 0x0ea5e9, type: 'supercar' },
      { color: 0x14532d, type: 'suv' },
      { color: 0x0369a1, type: 'sport' },
      { color: 0xf8fafc, type: 'police' },
      { color: 0xe5e7eb, type: 'suv' },
      { color: 0xf97316, type: 'supercar' },
    ];

    for (let i = 0; i < 40; i++) {
      const cfg = palette[i % palette.length];
      const v = createVehicle(this.tex, { color: cfg.color, type: cfg.type, isPlayer: false });
      const dir = i % 2 === 0 ? 1 : -1;
      const ns = i % 3 !== 0;
      const lane = ns ? NS_ROADS[(i * 7) % NS_ROADS.length] + dir * 4.4 : EW_ROADS[(i * 5) % EW_ROADS.length] - dir * 4.4;
      const coord = -4200 + ((i * 311) % 8400);
      const spec = VEHICLE_SPECS[cfg.type];
      const tc: TrafficCar = {
        mesh: v.group,
        axis: ns ? 'z' : 'x',
        dir,
        speed: cfg.type === 'bus' ? 9.5 : cfg.type === 'supercar' ? 18 : 12 + (i % 3) * 2.5,
        x: ns ? lane : coord,
        z: ns ? coord : lane,
        lane,
        baseRot: ns ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI / 2 : -Math.PI / 2,
        radius: spec.radius,
        vx: 0,
        vz: 0,
        stun: 0,
        yawVel: 0,
        yawOff: 0,
        color: cfg.color,
        type: cfg.type,
        plate: v.plate,
        parked: false,
        isPolice: cfg.type === 'police',
        sirenRed: v.sirenRed,
        sirenBlue: v.sirenBlue,
      };
      v.group.position.set(tc.x, getGroundHeight(tc.x, tc.z), tc.z);
      v.group.rotation.y = tc.baseRot;
      this.scene.add(v.group);
      this.trafficCars.push(tc);
    }

    // Park a gleaming Mafia SUV & Lamborghini right on El Poblado avenue near spawn
    const parkedShowcase: { x: number; z: number; angle: number; color: number; type: VehicleType; plate: string }[] = [
      { x: 184, z: 492, angle: -Math.PI / 2, color: 0xdc2626, type: 'supercar', plate: 'LAM 001' },
      { x: 196, z: 492, angle: -Math.PI / 2, color: 0x0f172a, type: 'suv', plate: 'MAF 777' },
    ];
    parkedShowcase.forEach((ps) => {
      const pv = createVehicle(this.tex, { color: ps.color, type: ps.type, isPlayer: false, plate: ps.plate });
      pv.group.position.set(ps.x, getGroundHeight(ps.x, ps.z), ps.z);
      pv.group.rotation.y = ps.angle;
      this.scene.add(pv.group);
      this.trafficCars.push({
        mesh: pv.group,
        axis: 'x',
        dir: 1,
        speed: 0,
        x: ps.x,
        z: ps.z,
        lane: ps.z,
        baseRot: ps.angle,
        radius: VEHICLE_SPECS[ps.type].radius,
        vx: 0,
        vz: 0,
        stun: 0,
        yawVel: 0,
        yawOff: 0,
        color: ps.color,
        type: ps.type,
        plate: ps.plate,
        parked: true,
      });
    });
  }

  private activeRef(): { x: number; y: number; z: number; angle: number; speed: number } {
    if (this.activeSpecial) return this.activeSpecial;
    return this.inVehicle ? this.carState : this.personState;
  }

  private respawnPed(p: Pedestrian) {
    const c = this.activeRef();
    const a = Math.random() * Math.PI * 2;
    const r = 28 + Math.random() * 130;
    let x = c.x + Math.cos(a) * r;
    let z = c.z + Math.sin(a) * r;
    p.axis = Math.random() < 0.5 ? 'z' : 'x';
    const s = Math.random() < 0.5 ? -11.6 : 11.6;
    if (p.axis === 'z') {
      x = nearestIn(NS_ROADS, x) + s;
    } else {
      z = nearestIn(EW_ROADS, z) + s;
      // Keep sidewalk pedestrians away from river/bridge edges (sidewalk ±11.6 is outside bridge width ±10.5)
      if (Math.abs(x) < RIVER_HALF_W + 14) {
        x = (x >= 0 ? 1 : -1) * (RIVER_HALF_W + 16 + Math.random() * 40);
      }
    }
    if (this.isInRiverWater(x, z, 3.2)) {
      x = (x >= 0 ? 1 : -1) * (RIVER_HALF_W + 5.5);
    }
    p.x = x;
    p.z = z;
    p.sign = Math.random() < 0.5 ? 1 : -1;
    p.fall = 0;
    p.flee = 0;
    p.hp = 100;
    p.hostile = false;
    p.punchCd = 0;
    p.pauseT = 0;
    p.turnCd = 1.5;
    p.isMafiaTarget = false;
    p.g.rotation.set(0, 0, 0);
    p.g.scale.set(1, 1, 1);
    p.g.visible = true;
  }

  private createPeds() {
    for (let i = 0; i < 28; i++) {
      const g = createHumanCharacter(false, { shadowTex: this.tex.radialShadow });
      g.rotation.order = 'YXZ';
      this.scene.add(g);
      const p: Pedestrian = {
        g,
        limbs: g.userData.limbs as HumanLimbs,
        sp: 1.45 + Math.random() * 1.0,
        cycle: Math.random() * 6,
        fall: 0,
        flee: 0,
        axis: 'z',
        sign: 1,
        x: 0,
        z: 0,
        hp: 100,
        hostile: false,
        punchCd: 0,
        pauseT: 0,
        turnCd: 1.5,
        isMafiaTarget: false,
      };
      this.peds.push(p);
      this.respawnPed(p);
    }
  }

  private initFx() {
    const geo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    for (let i = 0; i < 140; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true }));
      m.visible = false;
      this.scene.add(m);
      this.fx.push({ m, vx: 0, vy: 0, vz: 0, life: 0, smoke: false });
    }
  }

  private spawnFx(x: number, y: number, z: number, n: number, smoke: boolean, colorHex?: number) {
    for (let k = 0; k < n; k++) {
      const p = this.fx.find((f) => f.life <= 0);
      if (!p) return;
      p.life = smoke ? 1.4 : 0.55 + Math.random() * 0.35;
      p.smoke = smoke;
      p.vx = (Math.random() - 0.5) * (smoke ? 2 : 8);
      p.vz = (Math.random() - 0.5) * (smoke ? 2 : 8);
      p.vy = smoke ? 2 + Math.random() * 2 : 2 + Math.random() * 4.5;
      const mat = p.m.material as THREE.MeshBasicMaterial;
      mat.color.setHex(colorHex ?? (smoke ? 0x64748b : 0xffb020));
      mat.opacity = 1;
      p.m.scale.setScalar(smoke ? 1.4 : 1);
      p.m.position.set(x, y, z);
      p.m.visible = true;
    }
  }

  private spawnFire(x: number, y: number, z: number) {
    this.spawnFx(x, y, z, 1, true, Math.random() < 0.5 ? 0xff5a00 : 0xffb300);
  }

  // --- MISSION MANAGER ---
  public startMission(id: string) {
    const def = MISSIONS.find((m) => m.id === id);
    if (!def) return;
    this.activeMissionDef = def;
    this.missionProgress = 0;
    this.heistStage = 0;
    this.missionTimeLeft = def.timeLimit ?? null;
    this.policeCooldownActive = false;
    for (let i = 0; i < this.peds.length; i++) {
      this.peds[i].isMafiaTarget = false;
      this.peds[i].g.scale.set(1, 1, 1);
    }

    if (def.kind === 'escape') {
      this.addWanted(Math.max(0, 2 - this.wantedStars));
      this.policeCooldownActive = true;
      this.missionBeacon.visible = false;
      this.showToast('¡Pierde a la Policía!');
    } else if (def.kind === 'fight' || def.kind === 'mafia_hit') {
      this.missionBeacon.visible = false;
      const ref = this.activeRef();
      const spread = def.kind === 'mafia_hit' ? 28 : 11;
      for (let i = 0; i < 3; i++) {
        const p = this.peds[i];
        if (!p) continue;
        p.x = ref.x + Math.cos(i * 2.1 + 0.4) * spread;
        p.z = ref.z + Math.sin(i * 2.1 + 0.4) * spread;
        if (this.isInRiverWater(p.x, p.z, 3.2)) {
          p.x = (p.x >= 0 ? 1 : -1) * (RIVER_HALF_W + 6);
        }
        p.hp = def.kind === 'mafia_hit' ? 110 : 85;
        p.hostile = true;
        p.isMafiaTarget = def.kind === 'mafia_hit';
        p.fall = 0;
        p.g.rotation.set(0, 0, 0);
        p.g.scale.set(def.kind === 'mafia_hit' ? 1.12 : 1, def.kind === 'mafia_hit' ? 1.12 : 1, def.kind === 'mafia_hit' ? 1.12 : 1);
      }
      this.showToast(
        def.kind === 'mafia_hit'
          ? 'Mafia: elimina a los 3 jefes (puntos rojos)'
          : 'Misión: Derrota a 3 rivales'
      );
    } else if (def.kind === 'heist') {
      this.missionBeacon.position.set(def.targetX, getGroundHeight(def.targetX, def.targetZ), def.targetZ);
      this.missionBeacon.visible = true;
      this.showToast('Misión: Asalta el Banco Central');
    } else if (def.kind === 'steal') {
      this.missionBeacon.position.set(def.targetX, getGroundHeight(def.targetX, def.targetZ), def.targetZ);
      this.missionBeacon.visible = true;
      this.showToast('Lleva el Lamborghini a Laureles');
    } else {
      const wp = def.waypoints ? def.waypoints[0] : { x: def.targetX, z: def.targetZ, y: def.targetY ?? getGroundHeight(def.targetX, def.targetZ) };
      this.missionBeacon.position.set(wp.x, wp.y, wp.z);
      this.missionBeacon.visible = true;
      this.showToast(`Misión: ${def.title}`);
    }
    this.emitHud();
  }

  public cancelMission() {
    this.activeMissionDef = null;
    this.missionBeacon.visible = false;
    this.missionTimeLeft = null;
    this.heistStage = 0;
    for (let i = 0; i < this.peds.length; i++) {
      this.peds[i].isMafiaTarget = false;
      this.peds[i].g.scale.set(1, 1, 1);
    }
    this.showToast('Misión cancelada');
    this.emitHud();
  }

  private completeMission() {
    if (!this.activeMissionDef) return;
    const reward = this.activeMissionDef.reward;
    this.cash += reward;
    this.completedMissions.add(this.activeMissionDef.id);
    this.showToast(`¡MISIÓN COMPLETADA! +$${reward.toLocaleString('es-CO')}`);
    this.audio.playMissionComplete();
    this.activeMissionDef = null;
    this.missionBeacon.visible = false;
    this.missionTimeLeft = null;
    this.heistStage = 0;
    for (let i = 0; i < this.peds.length; i++) {
      this.peds[i].isMafiaTarget = false;
      this.peds[i].g.scale.set(1, 1, 1);
    }
    this.emitHud();
  }

  private updateMissions(dt: number) {
    if (!this.activeMissionDef) return;
    const m = this.activeMissionDef;
    const ref = this.activeRef();

    if (this.missionTimeLeft !== null) {
      this.missionTimeLeft -= dt;
      if (this.missionTimeLeft <= 0) {
        this.showToast('¡Tiempo agotado! Misión fallida');
        this.activeMissionDef = null;
        this.missionBeacon.visible = false;
        this.missionTimeLeft = null;
        return;
      }
    }

    if (m.kind === 'escape') {
      if (this.policeCooldownActive && this.wantedStars === 0) {
        this.completeMission();
      }
      return;
    }

    if (m.kind === 'heist') {
      if (this.heistStage === 0) {
        const dist = Math.hypot(ref.x - m.targetX, ref.z - m.targetZ);
        this.missionBeacon.position.set(m.targetX, getGroundHeight(m.targetX, m.targetZ), m.targetZ);
        this.missionBeacon.rotation.y += dt * 1.6;
        this.missionBeacon.visible = true;
        if (dist < 14) {
          this.heistStage = 1;
          this.missionBeacon.visible = false;
          this.addWanted(3);
          this.policeCooldownActive = true;
          this.audio.playPurchase();
          this.showToast('¡Botín listo! Escapa de la policía (3★)');
        }
      } else if (this.wantedStars === 0) {
        this.completeMission();
      }
      return;
    }

    if (m.kind === 'fight' || m.kind === 'mafia_hit') {
      const nextTarget = this.peds.find((p) => p.isMafiaTarget && p.fall <= 0);
      if (nextTarget && m.kind === 'mafia_hit') {
        this.missionBeacon.position.set(nextTarget.x, getGroundHeight(nextTarget.x, nextTarget.z), nextTarget.z);
        this.missionBeacon.rotation.y += dt * 2.2;
        this.missionBeacon.visible = true;
      } else {
        this.missionBeacon.visible = false;
      }
      if (this.missionProgress >= 3) this.completeMission();
      return;
    }

    if (m.waypoints) {
      const wp = m.waypoints[this.missionProgress];
      if (!wp) {
        this.completeMission();
        return;
      }
      this.missionBeacon.position.set(wp.x, wp.y, wp.z);
      this.missionBeacon.rotation.y += dt * 1.4;
      this.missionBeacon.visible = true;

      const dist = Math.hypot(ref.x - wp.x, ref.z - wp.z);
      const vDist = Math.abs(ref.y - wp.y);
      const hitRadius = m.kind === 'heli' ? 24 : 14;
      if (dist < hitRadius && (m.kind !== 'heli' || vDist < 22)) {
        this.missionProgress++;
        this.audio.playPurchase();
        if (this.missionProgress >= m.waypoints.length) {
          this.completeMission();
        } else {
          this.showToast(`Punto ${this.missionProgress}/${m.waypoints.length}`);
        }
      }
    } else {
      const dist = Math.hypot(ref.x - m.targetX, ref.z - m.targetZ);
      this.missionBeacon.position.set(m.targetX, getGroundHeight(m.targetX, m.targetZ), m.targetZ);
      this.missionBeacon.rotation.y += dt * 1.4;
      this.missionBeacon.visible = true;
      if (dist < 14) {
        this.completeMission();
      }
    }
  }

  // --- MELEE COMBAT (PELEAR / GOLPEAR) ---
  public punch() {
    if (!this.started || this.inVehicle) return;
    if (this.punchTimer > 0.08) return;
    this.punchTimer = 0.28;
    this.punchHand *= -1;
    this.audio.playPunch(false);

    const px = this.personState.x;
    const pz = this.personState.z;
    const fx = Math.sin(this.personState.angle);
    const fz = Math.cos(this.personState.angle);

    // Check Policía Nacional officers first (allows fighting back to break arrest!)
    for (let i = 0; i < this.policeOfficers.length; i++) {
      const po = this.policeOfficers[i];
      if (po.fall > 0) continue;
      const dx = po.x - px;
      const dz = po.z - pz;
      const d = Math.hypot(dx, dz);
      if (d < 3.4 && (dx * fx + dz * fz) / (d || 1) > -0.1) {
        const poPrevX = po.x;
        po.hp -= 38;
        po.x += (dx / (d || 1)) * 1.1;
        po.z += (dz / (d || 1)) * 1.1;
        this.keepOutOfRiver(poPrevX, po, 2.6);
        this.arrestProgress = 0;
        this.audio.playPunch(true);
        this.screenShake = 0.2;
        this.spawnFx(po.x, this.personState.y + 1.35, po.z, 7, false, 0xfef08a);
        if (po.hp <= 0) {
          po.fall = 5.5;
          this.addWanted(1);
          this.showToast('¡Oficial derribado! Escapa rápido');
        }
        return;
      }
    }

    for (let i = 0; i < this.peds.length; i++) {
      const p = this.peds[i];
      if (p.fall > 0) continue;
      const dx = p.x - px;
      const dz = p.z - pz;
      const d = Math.hypot(dx, dz);
      if (d < 3.5 && (dx * fx + dz * fz) / (d || 1) > -0.1) {
        const wasHostile = p.hostile;
        const pPrevX = p.x;
        p.hp -= 26;
        p.x += (dx / (d || 1)) * 0.85;
        p.z += (dz / (d || 1)) * 0.85;
        this.keepOutOfRiver(pPrevX, p, 2.8);
        p.hostile = true;
        p.punchCd = Math.max(p.punchCd, 0.35);
        p.limbs.torsoGroup.rotation.x = -0.35;
        this.audio.playPunch(true);
        this.screenShake = 0.16;
        this.spawnFx(p.x, this.personState.y + 1.35, p.z, 8, false, 0xfef08a);

        if (p.hp <= 0) {
          p.fall = 5.5;
          p.hostile = false;
          const wasTarget = p.isMafiaTarget;
          p.isMafiaTarget = false;
          p.g.scale.set(1, 1, 1);
          const cashBonus = wasTarget ? 35000 : 15000;
          this.cash += cashBonus;
          this.addWanted(1);
          if (
            this.activeMissionDef?.kind === 'fight' ||
            (this.activeMissionDef?.kind === 'mafia_hit' && wasTarget)
          ) {
            this.missionProgress++;
          }
          this.showToast(
            wasTarget
              ? `¡Jefe eliminado! +$${cashBonus.toLocaleString('es-CO')}`
              : `¡Rival derrotado! +$${cashBonus.toLocaleString('es-CO')}`
          );
        } else {
          if (!wasHostile) {
            this.showToast('¡Enfrentamiento! Te responde los golpes');
          }
          this.addWanted(this.wantedStars === 0 ? 1 : 0);
        }
        return;
      }
    }
  }

  // --- INTERACTIVE INTERIOR ACTION ---
  public interactInterior() {
    if (!this.curInterior || !this.curInterior.actionSpot) return;
    const t = this.curInterior.type;
    if (t === 0) {
      // Tienda: Comprar comida / chaleco
      if (this.cash < 5000) {
        this.showToast('Necesitas $5,000 COP');
        return;
      }
      this.cash -= 5000;
      this.health = 100;
      this.armor = Math.min(100, this.armor + 35);
      this.audio.playPurchase();
      this.showToast('¡Salud +100% y Blindaje +35%!');
    } else if (t === 1) {
      // Café Paisa: Tinto
      if (this.cash < 3000) {
        this.showToast('Necesitas $3,000 COP');
        return;
      }
      this.cash -= 3000;
      this.health = Math.min(100, this.health + 60);
      this.wantedStars = Math.max(0, this.wantedStars - 1);
      this.audio.playPurchase();
      this.showToast('¡Tinto paisa! +Salud y -1 ★');
    } else if (t === 2) {
      // Banco Central: Robar
      if (this.bankRobbedCd > 0) {
        this.showToast(`Banco cerrado (${Math.ceil(this.bankRobbedCd)}s)`);
        return;
      }
      this.cash += 150000;
      this.addWanted(3);
      this.bankRobbedCd = 90;
      this.audio.playMissionComplete();
      this.showToast('¡ROBO AL BANCO! +$150,000 · +3 ★');
    } else if (t === 3) {
      // Apartamento: Descansar
      this.health = 100;
      this.armor = 100;
      this.wantedStars = 0;
      this.audio.playPurchase();
      this.showToast('Descansaste: 100% Salud y 0 ★');
    }
    this.emitHud();
  }

  private addWanted(amount = 1) {
    this.wantedStars = Math.min(5, this.wantedStars + amount);
    this.wantedTimer = 26;
  }

  public showToast(msg: string) {
    this.toast = msg;
    this.toastTimer = 2.6;
    this.emitHud();
  }

  public startGame() {
    this.audio.unlock();
    this.started = true;
    this.showToast('¡Bienvenido a Medellín! Mira MISIONES');
    this.emitHud();
  }

  public toggleMute(): boolean {
    this.audio.setMuted(!this.audio.muted);
    this.emitHud();
    return this.audio.muted;
  }

  public toggleRadio(): string {
    const st = this.audio.toggleRadio();
    this.showToast(st === 'RADIO OFF' ? 'Radio apagada' : `📻 ${st}`);
    this.emitHud();
    return st;
  }

  public cycleCamera() {
    this.cameraMode = ((this.cameraMode + 1) % 3) as CameraMode;
    this.emitHud();
  }

  public playHorn() {
    this.audio.playHorn();
  }

  public fastTravel(x: number, z: number, angle: number, name: string) {
    this.curInterior = null;
    this.interiorLight.intensity = 0;
    this.activeSpecial = null;
    this.seatedPilotMesh.visible = false;
    const y = getGroundHeight(x, z);

    if (this.inVehicle) {
      this.carState.x = x;
      this.carState.z = z;
      this.carState.y = y;
      this.carState.vx = 0;
      this.carState.vz = 0;
      this.carState.speed = 0;
      this.carState.lastSpeed = 0;
      this.carState.angle = angle;
      this.playerCar.position.set(x, y, z);
      this.playerCar.rotation.set(0, angle, 0);
    } else {
      this.personState.x = x;
      this.personState.z = z;
      this.personState.y = y;
      this.personState.angle = angle;
      this.walkingPerson.position.set(x, y, z);
    }
    this.camYaw = angle;
    this.camOrbit = 0;
    this.updateChunks();
    this.showToast(`Viajaste a ${name}`);
    this.emitHud();
  }

  public resetCar() {
    if (!this.inVehicle || this.activeSpecial) return;
    this.carState.dead = false;
    this.carState.exploded = false;
    this.carState.damage = 0;
    this.carState.speed = 0;
    this.carState.vx = 0;
    this.carState.vz = 0;
    this.carState.y = getGroundHeight(this.carState.x, this.carState.z);
    if (this.carState.baseColor) this.playerBodyMat.color.copy(this.carState.baseColor);
    this.showToast('Vehículo reparado');
  }

  private nearestDoor(): DoorSpot | null {
    const px = this.personState.x;
    const pz = this.personState.z;
    for (let i = 0; i < this.doors.length; i++) {
      const d = this.doors[i];
      if (Math.abs(d.x - px) < 6 && Math.abs(d.z - pz) < 6 && Math.hypot(d.x - px, d.z - pz) < 5.5) {
        return d;
      }
    }
    return null;
  }

  private nearestSpecial(maxD: number): SpecialVehicle | null {
    let b: SpecialVehicle | null = null;
    let bd = maxD;
    for (let i = 0; i < this.specialVehicles.length; i++) {
      const sv = this.specialVehicles[i];
      const d = Math.hypot(sv.x - this.personState.x, sv.z - this.personState.z);
      if (d < bd) {
        bd = d;
        b = sv;
      }
    }
    return b;
  }

  private nearestTraffic(maxD: number): TrafficCar | null {
    let b: TrafficCar | null = null;
    let bd = maxD;
    for (let i = 0; i < this.trafficCars.length; i++) {
      const tc = this.trafficCars[i];
      const d = Math.hypot(tc.x - this.personState.x, tc.z - this.personState.z);
      if (d < bd) {
        bd = d;
        b = tc;
      }
    }
    return b;
  }

  private enterInterior(d: DoorSpot) {
    const I = this.interiors[d.type];
    if (!I) return;
    this.curInterior = I;
    this.lastDoor = d;
    this.personState.x = I.cx;
    this.personState.z = I.cz + I.hd - 3;
    this.personState.y = 0;
    this.personState.angle = Math.PI;
    this.personState.speed = 0;
    this.camYaw = Math.PI;
    this.camera.position.set(I.cx, 3, I.cz + I.hd - 1);
    if (I.lightPos && I.lightColor !== undefined) {
      this.interiorLight.position.set(...I.lightPos);
      this.interiorLight.color.setHex(I.lightColor);
      this.interiorLight.intensity = 1.65;
    } else {
      this.interiorLight.intensity = 0;
    }
    // Lower wanted heat inside interior
    if (this.wantedStars > 0 && I.type !== 2) {
      this.wantedTimer = Math.min(this.wantedTimer, 6);
    }
    this.audio.playDoor();
    this.showToast(`Entraste: ${I.name}`);
  }

  private leaveInterior() {
    if (!this.lastDoor) return;
    this.curInterior = null;
    this.interiorLight.intensity = 0;
    this.personState.x = this.lastDoor.x;
    this.personState.z = this.lastDoor.z + 3.5;
    this.personState.angle = 0;
    this.camYaw = 0;
    this.personState.y = getGroundHeight(this.personState.x, this.personState.z);
    this.camera.position.set(this.personState.x, 3, this.personState.z + 5);
    this.audio.playDoor();
    this.showToast('Saliste a la calle');
  }

  private enterCar() {
    if (this.carState.dead) {
      this.showToast('Ese auto está destruido');
      return;
    }
    this.camOrbit = 0;
    this.inVehicle = true;
    this.activeSpecial = null;
    this.walkingPerson.visible = false;
    this.seatedPilotMesh.visible = false; // Opaque glass car: NEVER poke out of roof!
    this.audio.playDoor();
  }

  private clearControls() {
    this.controls.left = false;
    this.controls.right = false;
    this.controls.gas = false;
    this.controls.brake = false;
    this.controls.hand = false;
    this.controls.altUp = false;
    this.controls.altDown = false;
    this.joy.x = 0;
    this.joy.y = 0;
    this.joy.active = false;
  }

  private swapPlayerCarMesh(type: VehicleType, color: number, plate: string) {
    this.scene.remove(this.playerCar);
    const v = createVehicle(this.tex, { color, type, isPlayer: type === 'sport' || type === 'supercar', plate });
    this.playerCar = v.group;
    this.playerBodyMat = v.bodyMat;
    this.playerFrontPivots = v.frontPivots;
    this.playerAllWheels = v.allWheels;
    this.playerBrakeLights = v.brakeLights;
    this.vehiclePlate = v.plate;
    this.vehicleType = type;
    const spec = VEHICLE_SPECS[type];
    this.vehicleKind = spec.label;
    this.carState.maxSpeed = spec.maxSpeed;
    this.carState.accel = spec.accel;
    this.carState.grip = spec.grip;
    this.carState.radius = spec.radius;
    this.playerCar.position.set(this.carState.x, this.carState.y, this.carState.z);
    this.playerCar.rotation.set(0, this.carState.angle, 0);
    this.scene.add(this.playerCar);
  }

  private enterSpecial(sv: SpecialVehicle) {
    this.clearControls();
    sv.speed = 0;
    sv.vy = 0;
    this.activeSpecial = sv;
    this.inVehicle = true;
    this.walkingPerson.visible = false;
    this.camOrbit = 0;
    this.vehiclePlate = sv.plate;
    this.vehicleKind = sv.name;
    if (sv.pilotSeat) {
      sv.pilotSeat.add(this.seatedPilotMesh);
      this.seatedPilotMesh.position.set(0, 0, 0);
      this.seatedPilotMesh.rotation.set(0, 0, 0);
      this.seatedPilotMesh.visible = true;
    }
    this.audio.playDoor();
    this.showToast(
      sv.category === 'heli'
        ? 'Helicóptero: usa SUBIR / BAJAR'
        : sv.category === 'plane'
        ? 'Avión: acelera y pulsa SUBIR'
        : 'Lancha lista: usa GAS, FRENO y flechas'
    );
    this.emitHud();
  }

  private stealCar(tc: TrafficCar) {
    const oldType = this.vehicleType;
    const oldV = createVehicle(this.tex, {
      color: this.playerBodyMat.color.getHex(),
      type: oldType,
      isPlayer: false,
      plate: this.vehiclePlate,
    });
    oldV.group.position.set(this.carState.x, this.carState.y, this.carState.z);
    oldV.group.rotation.y = this.carState.angle;
    this.scene.add(oldV.group);
    this.trafficCars.push({
      mesh: oldV.group,
      axis: 'z',
      dir: 1,
      speed: 0,
      x: this.carState.x,
      z: this.carState.z,
      lane: this.carState.x,
      baseRot: this.carState.angle,
      radius: VEHICLE_SPECS[oldType].radius,
      vx: 0,
      vz: 0,
      stun: 0,
      yawVel: 0,
      yawOff: 0,
      color: this.playerBodyMat.color.getHex(),
      type: oldType,
      plate: this.vehiclePlate,
      parked: true,
    });

    this.carState.x = tc.x;
    this.carState.z = tc.z;
    this.carState.y = tc.mesh.position.y;
    this.carState.angle = tc.baseRot + tc.yawOff;
    this.carState.speed = 0;
    this.carState.lastSpeed = 0;
    this.carState.vx = 0;
    this.carState.vz = 0;
    this.carState.damage = 0;
    this.carState.dead = false;
    this.carState.exploded = false;
    this.carState.deadT = 0;
    this.carState.baseColor = null;
    this.swapPlayerCarMesh(tc.type, tc.color || 0x94a3b8, tc.plate);

    this.scene.remove(tc.mesh);
    const idx = this.trafficCars.indexOf(tc);
    if (idx !== -1) this.trafficCars.splice(idx, 1);

    const p = this.peds[Math.floor(Math.random() * this.peds.length)];
    if (p && !p.isMafiaTarget) {
      p.x = tc.x + Math.cos(this.carState.angle) * 2.5;
      p.z = tc.z - Math.sin(this.carState.angle) * 2.5;
      p.fall = 0;
      p.flee = 10;
      p.g.rotation.set(0, 0, 0);
    }

    this.addWanted(tc.isPolice ? 2 : 1);
    this.enterCar();
    this.audio.playHorn();
    this.showToast(
      tc.isPolice
        ? '¡Robaste una patrulla! +2 ★'
        : `¡Subiste al ${this.vehicleKind} (${Math.round(this.carState.maxSpeed * 3.6)} km/h)!`
    );
  }

  public toggleEnterExit() {
    if (!this.started) return;
    this.audio.unlock();
    if (this.inVehicle) {
      this.clearControls();
      if (this.activeSpecial) {
        const sv = this.activeSpecial;
        sv.speed = 0;
        sv.vy = 0;
        this.activeSpecial = null;
        this.inVehicle = false;
        this.seatedPilotMesh.visible = false;
        if (sv.category === 'boat') {
          this.personState.x = 25;
          this.personState.z = sv.z;
          this.personState.y = 0.2;
        } else {
          this.personState.x = sv.x + Math.cos(sv.angle) * 2.6;
          this.personState.z = sv.z - Math.sin(sv.angle) * 2.6;
          this.personState.y = Math.max(0, sv.y);
        }
        this.personState.vy = 0;
        this.personState.fallPeakY = this.personState.y;
        this.personState.angle = sv.angle;
        this.camYaw = sv.angle;
        this.walkingPerson.position.set(this.personState.x, this.personState.y, this.personState.z);
        this.walkingPerson.visible = true;
        this.audio.playDoor();
        this.emitHud();
        return;
      }

      this.inVehicle = false;
      this.personState.x = this.carState.x + Math.cos(this.carState.angle) * 2.8;
      this.personState.z = this.carState.z - Math.sin(this.carState.angle) * 2.8;
      this.personState.y = Math.max(this.carState.y, getGroundHeight(this.personState.x, this.personState.z));
      this.personState.vy = 0;
      this.personState.angle = this.carState.angle;
      this.camYaw = this.carState.angle;
      this.walkingPerson.position.set(this.personState.x, this.personState.y, this.personState.z);
      this.walkingPerson.rotation.y = this.personState.angle;
      this.walkingPerson.visible = true;
      this.carState.speed *= 0.2;
      this.audio.playDoor();
      this.emitHud();
      return;
    }

    if (this.curInterior) {
      const I = this.curInterior;
      if (Math.hypot(this.personState.x - I.cx, this.personState.z - (I.cz + I.hd - 0.6)) < 5.5) {
        this.leaveInterior();
      } else {
        this.showToast('Acércate a la puerta verde');
      }
      return;
    }

    const d = this.nearestDoor();
    if (d) {
      this.enterInterior(d);
      return;
    }
    const sv = this.nearestSpecial(12);
    if (sv) {
      this.enterSpecial(sv);
      return;
    }
    if (!this.carState.dead && Math.hypot(this.personState.x - this.carState.x, this.personState.z - this.carState.z) < 7.5) {
      this.enterCar();
      return;
    }
    const tc = this.nearestTraffic(6.8);
    if (tc) {
      this.stealCar(tc);
      return;
    }
    this.showToast('Acércate a un vehículo o puerta');
  }

  private resolveStaticCollisions(stateObj: { x: number; y: number; z: number; speed: number }, radius: number, bounce: boolean) {
    const gx0 = Math.floor((stateObj.x - radius) / GRID);
    const gx1 = Math.floor((stateObj.x + radius) / GRID);
    const gz0 = Math.floor((stateObj.z - radius) / GRID);
    const gz1 = Math.floor((stateObj.z + radius) / GRID);

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const list = this.colGrid.get(gkey(gx, gz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const box = list[i];
          if (stateObj.y > box.maxHeight) continue;
          const closestX = Math.max(box.minX, Math.min(stateObj.x, box.maxX));
          const closestZ = Math.max(box.minZ, Math.min(stateObj.z, box.maxZ));
          const dx = stateObj.x - closestX;
          const dz = stateObj.z - closestZ;
          const distSq = dx * dx + dz * dz;
          if (distSq < radius * radius) {
            const dist = Math.sqrt(distSq) || 0.001;
            const overlap = radius - dist;
            stateObj.x += (dx / dist) * overlap;
            stateObj.z += (dz / dist) * overlap;
            if (bounce) {
              const impact = Math.abs(stateObj.speed) / this.carState.maxSpeed;
              if (impact > 0.12) {
                this.screenShake = Math.min(0.45, impact * 0.36);
                this.impactFlash = Math.min(1, impact * 0.85);
                this.audio.playCrash(impact);
                if (stateObj === this.carState) {
                  this.carState.damage = Math.min(1, this.carState.damage + impact * 0.18);
                  this.carState.roll = (Math.random() - 0.5) * impact * 0.25;
                  this.carState.pitch = -impact * 0.08;
                  this.spawnFx(closestX, this.carState.y + 0.8, closestZ, 8, false);
                }
              }
              stateObj.speed *= -0.24;
            }
          }
        }
      }
    }

    if (!this.curInterior) {
      const lim = WORLD_HALF - 10;
      stateObj.x = Math.max(-lim, Math.min(lim, stateObj.x));
      stateObj.z = Math.max(-lim, Math.min(lim, stateObj.z));
    }
  }

  private getRoofOrGroundHeight(x: number, z: number, curY: number): number {
    let best = getGroundHeight(x, z);
    const gx = Math.floor(x / GRID);
    const gz = Math.floor(z / GRID);
    const list = this.colGrid.get(gkey(gx, gz));
    if (list) {
      for (let i = 0; i < list.length; i++) {
        const box = list[i];
        if (box.maxHeight >= 900 || box.kind === 'river_wall') continue;
        if (x >= box.minX - 0.8 && x <= box.maxX + 0.8 && z >= box.minZ - 0.8 && z <= box.maxZ + 0.8) {
          // Only treat roof as solid landing deck if coming from above or already resting on it
          if (curY >= box.maxHeight - 2.6 && box.maxHeight > best) {
            best = box.maxHeight;
          }
        }
      }
    }
    return best;
  }

  private updateVerticalPhysics(
    stateObj: { x: number; y: number; z: number; vy: number; fallPeakY: number },
    dt: number
  ) {
    const gy = this.getRoofOrGroundHeight(stateObj.x, stateObj.z, stateObj.y);
    if (stateObj.y > gy + 0.15) {
      if (stateObj.y > stateObj.fallPeakY) stateObj.fallPeakY = stateObj.y;
      stateObj.vy -= GRAVITY * dt;
      stateObj.y += stateObj.vy * dt;
      if (stateObj.y <= gy) {
        const dropHeight = Math.max(0, stateObj.fallPeakY - gy);
        stateObj.y = gy;
        stateObj.vy = 0;
        stateObj.fallPeakY = gy;
        // Realistic fall damage when jumping from tall Medellín buildings!
        if (stateObj === this.personState && dropHeight > 5.0) {
          if (dropHeight >= 22) {
            this.screenShake = 0.55;
            this.impactFlash = 1.0;
            this.audio.playCrash(1.0);
            this.spawnFx(stateObj.x, gy + 0.4, stateObj.z, 12, true, 0xd6d3d1);
            this.showToast(`¡Caída mortal desde ${Math.round(dropHeight)}m!`);
            this.damagePlayer(120);
          } else if (dropHeight >= 11) {
            const dmg = Math.round(28 + (dropHeight - 11) * 4.5);
            this.screenShake = 0.35;
            this.impactFlash = 0.85;
            this.audio.playCrash(0.7);
            this.spawnFx(stateObj.x, gy + 0.3, stateObj.z, 8, true, 0xd6d3d1);
            this.showToast(`¡Caída fuerte! -${dmg} salud`);
            this.damagePlayer(dmg);
          } else {
            const dmg = Math.round((dropHeight - 5) * 3.5);
            this.screenShake = 0.18;
            this.audio.playCrash(0.32);
            this.damagePlayer(dmg);
          }
        }
      }
    } else {
      stateObj.y = gy;
      stateObj.vy = 0;
      stateObj.fallPeakY = gy;
    }
  }

  private updateSpecialVehicles(dt: number) {
    for (let i = 0; i < this.specialVehicles.length; i++) {
      const sv = this.specialVehicles[i];
      const isActive = this.activeSpecial === sv;

      if (sv.category === 'boat') {
        sv.mesh.position.y = 0.08 + Math.sin(this.elapsed * 2.2 + i) * 0.08;
        if (isActive) {
          const steer = (this.controls.left ? 1 : 0) - (this.controls.right ? 1 : 0);
          // Crisp, obedient helm steering (never turns or drives on its own!)
          const turnRate = Math.abs(sv.speed) > 0.5 ? 2.1 : 1.25;
          sv.angle += steer * turnRate * dt;
          if (this.controls.gas) sv.speed = Math.min(30, sv.speed + 18 * dt);
          else if (this.controls.brake) sv.speed = Math.max(-9, sv.speed - 16 * dt);
          else {
            sv.speed *= Math.exp(-3.6 * dt);
            if (Math.abs(sv.speed) < 0.25) sv.speed = 0;
          }

          sv.x += Math.sin(sv.angle) * sv.speed * dt;
          sv.z += Math.cos(sv.angle) * sv.speed * dt;
          // Keep boat inside Río Medellín channel without sliding stubbornly along walls
          const bankLimit = RIVER_HALF_W - 3.6;
          if (sv.x > bankLimit) {
            sv.x = bankLimit;
            sv.speed *= 0.65;
          } else if (sv.x < -bankLimit) {
            sv.x = -bankLimit;
            sv.speed *= 0.65;
          }
          sv.z = Math.max(-WORLD_HALF + 30, Math.min(WORLD_HALF - 30, sv.z));
          if (Math.abs(sv.speed) > 4 && Math.random() < 0.35) {
            this.spawnFx(sv.x - Math.sin(sv.angle) * 3.5, 0.25, sv.z - Math.cos(sv.angle) * 3.5, 1, true, 0xe0f2fe);
          }
          sv.mesh.position.set(sv.x, sv.mesh.position.y, sv.z);
          sv.mesh.rotation.set(sv.speed * -0.0035, sv.angle, -steer * 0.1);
        } else {
          // Idle boat stays gently moored where left
          sv.speed *= Math.exp(-5 * dt);
          sv.mesh.position.set(sv.x, sv.mesh.position.y, sv.z);
          sv.mesh.rotation.set(0, sv.angle, 0);
        }
      } else if (sv.category === 'heli') {
        const rotorSpeed = isActive ? 22 : sv.y > 1 ? 14 : 2;
        if (sv.mainRotor) sv.mainRotor.rotation.y += rotorSpeed * dt;
        if (sv.tailRotor) sv.tailRotor.rotation.x += rotorSpeed * 1.5 * dt;
        if (isActive) {
          const steer = (this.controls.left ? 1 : 0) - (this.controls.right ? 1 : 0);
          sv.angle += steer * 1.8 * dt;
          if (this.controls.altUp) sv.vy = Math.min(18, sv.vy + 24 * dt);
          else if (this.controls.altDown) sv.vy = Math.max(-16, sv.vy - 22 * dt);
          else sv.vy *= Math.exp(-4 * dt);

          if (this.controls.gas) sv.speed = Math.min(44, sv.speed + 24 * dt);
          else if (this.controls.brake) sv.speed = Math.max(-14, sv.speed - 22 * dt);
          else sv.speed *= Math.exp(-2.1 * dt);

          sv.x += Math.sin(sv.angle) * sv.speed * dt;
          sv.z += Math.cos(sv.angle) * sv.speed * dt;
          // Prevent clipping sideways into building walls (allows landing solidly on rooftops!)
          this.resolveStaticCollisions(sv, 2.6, false);
          const supportY = this.getRoofOrGroundHeight(sv.x, sv.z, sv.y) + 0.35;
          sv.y = Math.min(260, sv.y + sv.vy * dt);
          if (sv.y <= supportY) {
            sv.y = supportY;
            sv.vy = Math.max(0, sv.vy);
          }
          sv.pitch = THREE.MathUtils.damp(sv.pitch, sv.speed * 0.0055, 5, dt);
          sv.roll = THREE.MathUtils.damp(sv.roll, steer * 0.24, 5, dt);
          sv.mesh.position.set(sv.x, sv.y, sv.z);
          sv.mesh.rotation.set(sv.pitch, sv.angle, sv.roll, 'YXZ');
        }
      } else if (sv.category === 'plane') {
        if (sv.propeller) sv.propeller.rotation.z += (isActive ? 28 + Math.abs(sv.speed) : 0) * dt;
        if (isActive) {
          const steer = (this.controls.left ? 1 : 0) - (this.controls.right ? 1 : 0);
          sv.angle += steer * (sv.y > 2 ? 1.4 : 1.0) * dt;
          if (this.controls.gas) sv.speed = Math.min(72, sv.speed + 22 * dt);
          else if (this.controls.brake) sv.speed = Math.max(0, sv.speed - 24 * dt);
          else sv.speed *= Math.exp(-0.5 * dt);

          const supportY = this.getRoofOrGroundHeight(sv.x, sv.z, sv.y) + 0.1;
          const airborne = sv.y > supportY + 0.5;
          const canLift = sv.speed > 18;
          if (this.controls.altUp && canLift) sv.vy = Math.min(20, sv.vy + 22 * dt);
          else if (this.controls.altDown) sv.vy = Math.max(-18, sv.vy - 20 * dt);
          else if (airborne && sv.speed < 16) sv.vy = Math.max(-12, sv.vy - 10 * dt);
          else sv.vy *= Math.exp(-3 * dt);

          sv.x += Math.sin(sv.angle) * sv.speed * dt;
          sv.z += Math.cos(sv.angle) * sv.speed * dt;
          // Solid building sides + solid building rooftops for landing airplanes on skyscrapers!
          this.resolveStaticCollisions(sv, 3.2, true);
          const newSupportY = this.getRoofOrGroundHeight(sv.x, sv.z, sv.y) + 0.1;
          sv.y = Math.min(320, sv.y + sv.vy * dt);
          if (sv.y <= newSupportY) {
            sv.y = newSupportY;
            sv.vy = Math.max(0, sv.vy);
          }
          sv.pitch = THREE.MathUtils.damp(sv.pitch, -sv.vy * 0.02, 5, dt);
          sv.roll = THREE.MathUtils.damp(sv.roll, steer * (airborne ? 0.36 : 0.04), 5, dt);
          sv.mesh.position.set(sv.x, sv.y, sv.z);
          sv.mesh.rotation.set(sv.pitch, sv.angle, sv.roll, 'YXZ');
        }
      }
    }
  }

  private updateTraffic(dt: number) {
    const ref = this.activeRef();
    const policePulse = Math.floor(this.elapsed * 8) % 2 === 0;

    for (let i = 0; i < this.trafficCars.length; i++) {
      const tc = this.trafficCars[i];
      if (!tc.parked) {
        if (tc.stun > 0) {
          tc.stun -= dt;
          tc.yawOff += tc.yawVel * dt;
          tc.yawVel *= 0.96;
        } else if (tc.isPolice && this.wantedStars > 0 && !this.curInterior) {
          const prevCarX = tc.x;
          const dx = ref.x - tc.x;
          const dz = ref.z - tc.z;
          const dist = Math.hypot(dx, dz) || 1;
          tc.baseRot = Math.atan2(dx, dz);
          tc.yawOff *= 0.85;
          // Brake and pull up alongside the player, then deploy on-foot officers to arrest!
          if (dist > 17) {
            const chaseSpeed = 16 + this.wantedStars * 2.0;
            tc.x += (dx / dist) * chaseSpeed * dt;
            tc.z += (dz / dist) * chaseSpeed * dt;
            this.keepOutOfRiver(prevCarX, tc, 3.2);
          } else if (this.policeOfficers.length < Math.min(5, this.wantedStars + 1) && this.policeSpawnCd <= 0) {
            const perpX = -dz / dist;
            const perpZ = dx / dist;
            this.spawnPoliceOfficer(tc.x + perpX * 2.8, tc.z + perpZ * 2.8);
            this.policeSpawnCd = 2.6;
          }
        } else {
          if (tc.axis === 'z') {
            tc.z += tc.speed * tc.dir * dt;
            tc.x += (tc.lane - tc.x) * 0.8 * dt;
          } else {
            tc.x += tc.speed * tc.dir * dt;
            tc.z += (tc.lane - tc.z) * 0.8 * dt;
          }
          tc.yawOff *= 0.93;
        }

        if (tc.z > WORLD_HALF - 20) tc.z = -WORLD_HALF + 20;
        if (tc.z < -WORLD_HALF + 20) tc.z = WORLD_HALF - 20;
        if (tc.x > WORLD_HALF - 20) tc.x = -WORLD_HALF + 20;
        if (tc.x < -WORLD_HALF + 20) tc.x = WORLD_HALF - 20;

        const prevPushX = tc.x;
        tc.x += tc.vx * dt;
        tc.z += tc.vz * dt;
        this.keepOutOfRiver(prevPushX, tc, 3.2);
        tc.vx *= 0.9;
        tc.vz *= 0.9;

        if (!this.curInterior && Math.hypot(tc.x - ref.x, tc.z - ref.z) > 760) {
          const ox = (Math.random() - 0.5) * 900;
          const oz = (Math.random() - 0.5) * 900;
          if (tc.axis === 'z') {
            tc.lane = nearestIn(NS_ROADS, ref.x + ox) + tc.dir * 4.4;
            tc.x = tc.lane;
            tc.z = Math.max(-4900, Math.min(4900, ref.z + oz));
          } else {
            tc.lane = nearestIn(EW_ROADS, ref.z + oz) - tc.dir * 4.4;
            tc.z = tc.lane;
            tc.x = Math.max(-4900, Math.min(4900, ref.x + ox));
          }
          tc.stun = 0;
          tc.yawOff = 0;
        }
      }

      if (tc.isPolice && tc.sirenRed && tc.sirenBlue) {
        const active = this.wantedStars > 0;
        tc.sirenRed.emissiveIntensity = active ? (policePulse ? 4.0 : 0.2) : 0.5;
        tc.sirenBlue.emissiveIntensity = active ? (policePulse ? 0.2 : 4.0) : 0.5;
      }

      if (this.started && this.inVehicle && !this.activeSpecial && Math.abs(this.carState.y - getGroundHeight(tc.x, tc.z)) < 2.2) {
        const dx = this.carState.x - tc.x;
        const dz = this.carState.z - tc.z;
        const minDist = this.carState.radius + tc.radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          const overlap = minDist - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          const rel = Math.abs(this.carState.speed);
          const imp = Math.min(1, rel / this.carState.maxSpeed);

          this.carState.x += nx * overlap * 0.6;
          this.carState.z += nz * overlap * 0.6;
          tc.x -= nx * overlap * 0.4;
          tc.z -= nz * overlap * 0.4;

          const push = Math.max(4, rel * 0.9);
          tc.vx -= nx * push;
          tc.vz -= nz * push;
          tc.stun = 2.5 + imp * 2;
          const cross = Math.sin(this.carState.angle) * nz - Math.cos(this.carState.angle) * nx;
          tc.yawVel += (cross > 0 ? 1 : -1) * (0.8 + rel * 0.18);

          this.carState.damage = Math.min(1, this.carState.damage + imp * 0.2);
          this.carState.roll = (Math.random() - 0.5) * imp * 0.3;
          this.carState.pitch = -imp * 0.09;
          this.carState.angle += cross * imp * 0.14;
          this.screenShake = Math.min(0.5, imp * 0.45);
          this.impactFlash = Math.min(1, imp * 0.85);
          this.audio.playCrash(imp + 0.2);
          this.spawnFx(tc.x + nx * 1.2, this.carState.y + 0.8, tc.z + nz * 1.2, 12, false);
          if (imp > 0.25 && tc.isPolice) this.addWanted(1);
          this.carState.speed *= -0.2;
        }
      }

      tc.mesh.position.set(tc.x, getGroundHeight(tc.x, tc.z), tc.z);
      tc.mesh.rotation.y = tc.baseRot + tc.yawOff;
      tc.mesh.visible = Math.hypot(tc.x - ref.x, tc.z - ref.z) < 460;
    }

    // Car-to-car NPC collisions so traffic cars NEVER ghost through each other!
    for (let i = 0; i < this.trafficCars.length; i++) {
      const a = this.trafficCars[i];
      if (!a.mesh.visible) continue;
      for (let j = i + 1; j < this.trafficCars.length; j++) {
        const b = this.trafficCars[j];
        if (!b.mesh.visible) continue;
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        const minDist = a.radius + b.radius + 0.15;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          const overlap = minDist - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          // Push both cars apart physically
          a.x += nx * overlap * 0.5;
          a.z += nz * overlap * 0.5;
          b.x -= nx * overlap * 0.5;
          b.z -= nz * overlap * 0.5;
          // Bounce & brief stun so they visibly react to crashing into each other
          a.vx += nx * 3.5;
          a.vz += nz * 3.5;
          b.vx -= nx * 3.5;
          b.vz -= nz * 3.5;
          if (a.stun <= 0.1 && b.stun <= 0.1) {
            a.stun = 0.7;
            b.stun = 0.7;
            a.yawVel += (Math.random() - 0.5) * 0.8;
            b.yawVel += (Math.random() - 0.5) * 0.8;
          }
          a.mesh.position.set(a.x, getGroundHeight(a.x, a.z), a.z);
          b.mesh.position.set(b.x, getGroundHeight(b.x, b.z), b.z);
        }
      }
    }
  }

  private isInRiverWater(x: number, z: number, margin = 0): boolean {
    if (this.curInterior) return false;
    return Math.abs(x) < RIVER_HALF_W + margin && !isOnBridgeDeckOrRamp(x, z);
  }

  private keepOutOfRiver(prevX: number, entity: { x: number; z: number }, margin = 2.6): boolean {
    if (!this.isInRiverWater(entity.x, entity.z, margin)) return false;
    const bank = (prevX === 0 ? entity.x : prevX) >= 0 ? 1 : -1;
    entity.x = bank * (RIVER_HALF_W + margin);
    return true;
  }

  private updatePeds(dt: number) {
    const ref = this.activeRef();
    for (let i = 0; i < this.peds.length; i++) {
      const p = this.peds[i];
      p.g.visible = !this.curInterior;
      if (this.curInterior) continue;

      if (Math.hypot(p.x - ref.x, p.z - ref.z) > 220) {
        this.respawnPed(p);
        continue;
      }
      const prevX = p.x;
      if (p.fall > 0) {
        p.fall -= dt;
        p.g.rotation.x += (-1.5 - p.g.rotation.x) * 0.2;
        if (p.fall <= 0) this.respawnPed(p);
      } else if (p.hostile) {
        // Balanced, responsive rival fight AI (never glitches on top of player or hits too intensely)
        const targetX = this.inVehicle ? this.carState.x : this.personState.x;
        const targetZ = this.inVehicle ? this.carState.z : this.personState.z;
        const dx = targetX - p.x;
        const dz = targetZ - p.z;
        const d = Math.hypot(dx, dz) || 0.01;
        if (!p.isMafiaTarget && (d > 28 || this.inVehicle)) {
          p.hostile = false;
        } else {
          p.g.rotation.y = Math.atan2(dx, dz);
          p.limbs.torsoGroup.rotation.x *= 0.82;
          p.punchCd -= dt;
          if (d > 2.25) {
            const sp = p.isMafiaTarget ? 3.5 : 3.15;
            p.x += (dx / d) * sp * dt;
            p.z += (dz / d) * sp * dt;
            this.keepOutOfRiver(prevX, p, 2.8);
            p.cycle += dt * sp * 3.2;
            const sw = Math.sin(p.cycle) * 0.65;
            p.limbs.leftLeg.rotation.x = sw;
            p.limbs.rightLeg.rotation.x = -sw;
            p.limbs.leftArm.rotation.x = -sw * 0.78;
            p.limbs.rightArm.rotation.x = sw * 0.78;
            poseJoints(p.limbs);
          } else {
            // Stand firmly just outside arms reach so they don't clip into player
            if (d < 1.65) {
              p.x -= (dx / d) * (1.65 - d) * 0.5;
              p.z -= (dz / d) * (1.65 - d) * 0.5;
            }
            p.limbs.leftLeg.rotation.x *= 0.8;
            p.limbs.rightLeg.rotation.x *= 0.8;
            if (!this.inVehicle && p.punchCd <= 0) {
              p.punchCd = p.isMafiaTarget ? 1.25 : 1.5;
              p.limbs.rightArm.rotation.x = -1.75;
              p.limbs.leftArm.rotation.x = -0.5;
              p.limbs.torsoGroup.rotation.x = 0.2;
              poseJoints(p.limbs);
              this.damagePlayer(p.isMafiaTarget ? 7 : 5);
              this.audio.playPunch(true);
              this.spawnFx(this.personState.x, this.personState.y + 1.35, this.personState.z, 4, false, 0xfca5a5);
              this.screenShake = 0.1;
            } else {
              p.limbs.rightArm.rotation.x += (-0.6 - p.limbs.rightArm.rotation.x) * 0.15;
              p.limbs.leftArm.rotation.x += (-0.5 - p.limbs.leftArm.rotation.x) * 0.15;
              poseJoints(p.limbs);
            }
          }
        }
      } else {
        // Purposeful Medellín sidewalk AI: strolls block-to-block, pauses at corners, turns onto perpendicular streets
        p.flee -= dt;
        p.turnCd -= dt;
        if (p.pauseT > 0 && p.flee <= 0) {
          p.pauseT -= dt;
          p.limbs.leftLeg.rotation.x *= 0.82;
          p.limbs.rightLeg.rotation.x *= 0.82;
          p.limbs.leftArm.rotation.x *= 0.82;
          p.limbs.rightArm.rotation.x *= 0.82;
          poseJoints(p.limbs);
        } else {
          const sp = p.flee > 0 ? 5.6 : p.sp;
          if (p.axis === 'z') {
            p.z += p.sign * sp * dt;
            p.g.rotation.y = p.sign > 0 ? 0 : Math.PI;
          } else {
            p.x += p.sign * sp * dt;
            if (this.keepOutOfRiver(prevX, p, 2.8)) {
              p.sign = prevX >= 0 ? 1 : -1;
            }
            p.g.rotation.y = p.sign > 0 ? Math.PI / 2 : -Math.PI / 2;
          }

          // Natural corner decision when reaching an intersection sidewalk
          if (p.turnCd <= 0 && p.flee <= 0) {
            const nearNS = nearestIn(NS_ROADS, p.x);
            const nearEW = nearestIn(EW_ROADS, p.z);
            if (Math.abs(p.x - nearNS) < 13 && Math.abs(p.z - nearEW) < 13) {
              p.turnCd = 7 + Math.random() * 5;
              if (Math.random() < 0.35) {
                p.pauseT = 1.2 + Math.random() * 2.2;
              }
              if (Math.random() < 0.6) {
                p.axis = p.axis === 'z' ? 'x' : 'z';
                p.sign = Math.random() < 0.5 ? 1 : -1;
              } else if (Math.random() < 0.25) {
                p.sign *= -1;
              }
            }
          }

          p.cycle += dt * sp * 3.2;
          const sw = Math.sin(p.cycle) * Math.min(0.68, sp * 0.28);
          p.limbs.leftLeg.rotation.x = sw;
          p.limbs.rightLeg.rotation.x = -sw;
          p.limbs.leftArm.rotation.x = -sw * 0.78;
          p.limbs.rightArm.rotation.x = sw * 0.78;
          poseJoints(p.limbs);
        }

        if (
          this.started &&
          this.inVehicle &&
          !this.activeSpecial &&
          Math.abs(this.carState.speed) > 4.2 &&
          Math.hypot(p.x - this.carState.x, p.z - this.carState.z) < 2.6 &&
          Math.abs(this.carState.y - getGroundHeight(p.x, p.z)) < 2
        ) {
          p.fall = 5;
          this.screenShake = 0.16;
          this.impactFlash = 0.45;
          this.audio.playCrash(0.45);
          this.spawnFx(p.x, 1, p.z, 6, false);
          this.addWanted(1);
        }
      }
      // Final safety clamp so no pedestrian ever stands inside river water
      if (this.keepOutOfRiver(prevX, p, 2.8)) {
        p.sign = prevX >= 0 ? 1 : -1;
      }
      p.g.position.set(p.x, getGroundHeight(p.x, p.z) + 0.24, p.z);
    }
  }

  private damagePlayer(amount: number) {
    if (this.armor > 0) {
      const absorb = Math.min(this.armor, amount);
      this.armor -= absorb;
      amount -= absorb;
    }
    this.health = Math.max(0, this.health - amount);
    this.impactFlash = 0.5;
    if (this.health <= 0) {
      this.health = 100;
      this.armor = 50;
      this.wantedStars = 0;
      this.arrestProgress = 0;
      this.clearPoliceOfficers();
      this.cash = Math.max(0, this.cash - 25000);
      this.fastTravel(170, 500, -Math.PI / 2, 'Hospital El Poblado');
      this.showToast('Hospital: -$25,000 COP');
    }
  }

  // --- ON-FOOT POLICÍA NACIONAL & ARREST SYSTEM ---
  private spawnPoliceOfficer(x: number, z: number) {
    let sx = x;
    if (this.isInRiverWater(sx, z, 2.8)) {
      sx = (sx >= 0 ? 1 : -1) * (RIVER_HALF_W + 3.2);
    }
    const g = createPoliceOfficer(this.tex.radialShadow);
    g.rotation.order = 'YXZ';
    g.position.set(sx, getGroundHeight(sx, z), z);
    this.scene.add(g);
    this.policeOfficers.push({
      g,
      limbs: g.userData.limbs as HumanLimbs,
      x: sx,
      z,
      angle: 0,
      cycle: Math.random() * 6,
      fall: 0,
      hp: 90,
      hitCd: 0,
    });
    if (!this.policeAlerted) {
      this.policeAlerted = true;
      this.showToast('¡ALTO! POLICÍA NACIONAL');
    }
  }

  private clearPoliceOfficers() {
    for (let i = 0; i < this.policeOfficers.length; i++) {
      this.scene.remove(this.policeOfficers[i].g);
    }
    this.policeOfficers = [];
    this.arrestProgress = 0;
    this.policeAlerted = false;
  }

  private arrestPlayer() {
    this.clearPoliceOfficers();
    this.wantedStars = 0;
    this.health = 100;
    this.armor = 40;
    this.cash = Math.max(0, this.cash - 35000);
    this.inVehicle = false;
    this.activeSpecial = null;
    this.carState.speed = 0;
    this.fastTravel(170, 500, -Math.PI / 2, 'Estación de Policía');
    this.showToast('¡ARRESTADO! Multa -$35,000 COP');
    this.audio.playCrash(0.6);
  }

  private updatePoliceOfficers(dt: number) {
    if (this.policeSpawnCd > 0) this.policeSpawnCd -= dt;

    if (this.wantedStars <= 0 || this.curInterior || !this.started) {
      if (this.policeOfficers.length > 0 && this.wantedStars <= 0) {
        this.clearPoliceOfficers();
      }
      this.arrestProgress = 0;
      return;
    }

    const ref = this.activeRef();
    const targetCount = Math.min(5, this.wantedStars + 1);

    // Ensure officers always show up on foot when player is wanted (even if patrol cars are far away)
    if (
      !this.activeSpecial &&
      this.policeOfficers.length < targetCount &&
      this.policeSpawnCd <= 0 &&
      Math.abs(ref.y) < 3
    ) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 14;
      this.spawnPoliceOfficer(ref.x + Math.cos(ang) * dist, ref.z + Math.sin(ang) * dist);
      this.policeSpawnCd = 3.2;
    }

    const playerSpeed = Math.abs(ref.speed);

    for (let i = this.policeOfficers.length - 1; i >= 0; i--) {
      const po = this.policeOfficers[i];
      if (po.fall > 0) {
        po.fall -= dt;
        po.g.rotation.x += (-1.5 - po.g.rotation.x) * 0.2;
        if (po.fall <= 0) {
          this.scene.remove(po.g);
          this.policeOfficers.splice(i, 1);
        }
        continue;
      }

      const dx = ref.x - po.x;
      const dz = ref.z - po.z;
      const dist = Math.hypot(dx, dz) || 0.01;

      if (dist > 140) {
        this.scene.remove(po.g);
        this.policeOfficers.splice(i, 1);
        continue;
      }

      po.angle = Math.atan2(dx, dz);
      po.g.rotation.set(0, po.angle, 0);
      if (po.hitCd > 0) po.hitCd -= dt;

      const reachDist = this.inVehicle ? 4.8 : 2.9;
      if (dist > reachDist) {
        const prevPoX = po.x;
        const sp = 5.4 + this.wantedStars * 0.45;
        po.x += (dx / dist) * sp * dt;
        po.z += (dz / dist) * sp * dt;
        this.keepOutOfRiver(prevPoX, po, 2.6);
        po.cycle += dt * sp * 3.1;
        const sw = Math.sin(po.cycle) * 0.72;
        po.limbs.leftLeg.rotation.x = sw;
        po.limbs.rightLeg.rotation.x = -sw;
        po.limbs.leftArm.rotation.x = -sw * 0.85;
        po.limbs.rightArm.rotation.x = sw * 0.85;
        poseJoints(po.limbs);
      } else {
        // Officer has caught up: hold baton out & arrest immediately!
        po.limbs.leftLeg.rotation.x = 0;
        po.limbs.rightLeg.rotation.x = 0;
        po.limbs.rightArm.rotation.x = -1.35;
        po.limbs.leftArm.rotation.x = -0.5;
        poseJoints(po.limbs);

        if (!this.inVehicle || playerSpeed < 2.2) {
          this.arrestPlayer();
          return;
        }
      }

      po.g.position.set(po.x, getGroundHeight(po.x, po.z) + 0.08, po.z);
    }

    this.arrestProgress = 0;
  }

  private updateSoccerBall(dt: number) {
    if (!this.curInterior || this.curInterior.type !== 4) return;
    const S = this.curInterior;
    const bp = this.soccerBall.position;

    // Kick ball if player walks near it
    const dx = bp.x - this.personState.x;
    const dz = bp.z - this.personState.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.35) {
      const force = Math.max(8, this.personState.speed * 2.4);
      this.ballVel.set((dx / (d || 1)) * force, 0, (dz / (d || 1)) * force);
      this.audio.playPunch(true);
    }

    bp.x += this.ballVel.x * dt;
    bp.z += this.ballVel.z * dt;
    this.ballVel.multiplyScalar(Math.exp(-1.5 * dt));

    // Check goals at x = +/- 52.5, z within +/- 3.8
    if (Math.abs(bp.x - S.cx) > 52.2 && Math.abs(bp.z - (S.cz - 4)) < 4.2) {
      this.soccerGoals++;
      this.cash += 25000;
      this.audio.playMissionComplete();
      this.showToast(`¡GOOOOL! +$25,000 (${this.soccerGoals})`);
      bp.set(S.cx, 0.46, S.cz - 4);
      this.ballVel.set(0, 0, 0);
    } else if (Math.abs(bp.x - S.cx) > 52) {
      bp.x = S.cx + Math.sign(bp.x - S.cx) * 51.8;
      this.ballVel.x *= -0.7;
    }
    if (Math.abs(bp.z - (S.cz - 4)) > 33) {
      bp.z = S.cz - 4 + Math.sign(bp.z - (S.cz - 4)) * 32.8;
      this.ballVel.z *= -0.7;
    }
  }

  private updateWreck(dt: number) {
    const c = this.carState;
    if (!c.baseColor) c.baseColor = this.playerBodyMat.color.clone();
    if (c.damage >= 1 && !c.dead) {
      c.dead = true;
      c.deadT = 0;
      c.exploded = false;
      this.showToast('¡Motor dañado! Baja del auto');
    }
    if (!c.dead) {
      this.playerBodyMat.color.copy(c.baseColor).multiplyScalar(1 - 0.38 * c.damage);
      return;
    }
    c.deadT += dt;
    if (c.deadT < 20) {
      c.fireT -= dt;
      if (c.fireT <= 0) {
        c.fireT = c.exploded ? 0.1 : 0.05;
        this.spawnFire(c.x + Math.sin(c.angle) * 1.6 + (Math.random() - 0.5), c.y + 1.1, c.z + Math.cos(c.angle) * 1.6 + (Math.random() - 0.5));
      }
    }
    if (!c.exploded && c.deadT > 4.2) {
      c.exploded = true;
      this.playerBodyMat.color.setHex(0x101010);
      for (let k = 0; k < 5; k++) {
        this.spawnFx(c.x, c.y + 1.2, c.z, 10, false);
        this.spawnFx(c.x, c.y + 1.5, c.z, 4, true);
        this.spawnFire(c.x, c.y + 1.4, c.z);
      }
      this.screenShake = 0.85;
      this.impactFlash = 0.95;
      this.audio.playCrash(1.5);
      if (this.inVehicle && !this.activeSpecial) {
        this.toggleEnterExit();
        this.damagePlayer(25);
        this.personState.x = c.x + Math.cos(c.angle) * 5;
        this.personState.z = c.z - Math.sin(c.angle) * 5;
      }
      this.showToast('¡BOOM! Roba otro vehículo');
    }
  }

  private updateFx(dt: number) {
    for (let i = 0; i < this.fx.length; i++) {
      const p = this.fx[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.m.visible = false;
        continue;
      }
      p.vy -= (p.smoke ? -1 : 18) * dt;
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.position.z += p.vz * dt;
      if (p.smoke) {
        p.m.scale.multiplyScalar(1 + dt * 1.15);
        (p.m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, p.life) * 0.55;
      }
      if (p.m.position.y < 0.1 && !p.smoke) {
        p.m.position.y = 0.1;
        p.vy *= -0.3;
      }
    }
    if (this.inVehicle && !this.activeSpecial && this.carState.damage > 0.42) {
      this.smokeT -= dt;
      if (this.smokeT <= 0) {
        this.smokeT = 0.12;
        this.spawnFx(this.carState.x + Math.sin(this.carState.angle) * 1.8, this.carState.y + 1.2, this.carState.z + Math.cos(this.carState.angle) * 1.8, 1, true);
      }
    }
  }

  private updatePlayer(dt: number) {
    if (this.activeSpecial) return; // Handled in updateSpecialVehicles

    const steerInput = (this.controls.left ? 1 : 0) - (this.controls.right ? 1 : 0);

    if (this.inVehicle) {
      const c = this.carState;
      let sa = Math.sin(c.angle);
      let ca = Math.cos(c.angle);
      let fwd = c.vx * sa + c.vz * ca;
      let lat = c.vx * ca - c.vz * sa;

      if (c.speed !== c.lastSpeed) {
        fwd = c.speed;
        lat *= 0.3;
        c.vx = sa * fwd + ca * lat;
        c.vz = ca * fwd - sa * lat;
      }

      const av = Math.abs(fwd);
      const maxSteer = 0.62 / (1 + av / 9.5);
      const delta = steerInput * maxSteer;
      c.steerVisual += (delta - c.steerVisual) * Math.min(1, dt * 10);
      const yaw = (fwd / 2.7) * Math.tan(c.steerVisual) * (this.controls.hand ? 1.48 : 1);
      c.angle += yaw * dt;
      sa = Math.sin(c.angle);
      ca = Math.cos(c.angle);
      fwd = c.vx * sa + c.vz * ca;
      lat = c.vx * ca - c.vz * sa;

      let ax = 0;
      if (this.controls.gas && !c.dead) {
        ax = fwd >= -0.5 ? c.accel * Math.max(0, 1 - fwd / (c.maxSpeed * (1 - 0.45 * c.damage))) : c.accel * 1.1;
      } else if (this.controls.brake) {
        ax = fwd > 0.5 ? -16 : fwd > -10 ? -6.2 : 0;
      }
      if (this.controls.hand) ax -= Math.sign(fwd) * 4.5;
      ax -= Math.sign(fwd) * (0.28 + 0.00075 * fwd * fwd);

      const f0 = fwd;
      fwd += ax * dt;
      if (!this.controls.gas && !this.controls.brake && Math.sign(f0) !== Math.sign(fwd)) fwd = 0;

      let grip = Math.max(3, c.grip - Math.abs(steerInput) * av * 0.1);
      if (this.controls.hand) grip = 1.35;
      lat *= Math.exp(-grip * dt);

      c.vx = sa * fwd + ca * lat;
      c.vz = ca * fwd - sa * lat;
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      c.speed = fwd;

      this.playerFrontPivots.forEach((p) => (p.rotation.y = c.steerVisual));
      this.playerAllWheels.forEach((w) => (w.rotation.x += (fwd * dt) / 0.41));

      if (Math.abs(lat) > 3.6 && av > 6 && (this.skidT -= dt) <= 0) {
        this.skidT = 0.07;
        this.spawnFx(c.x - sa * 1.4, c.y + 0.3, c.z - ca * 1.4, 1, true);
      }

      const sb = c.speed;
      this.resolveStaticCollisions(c, c.radius, true);
      this.updateVerticalPhysics(c, dt);
      if (c.speed !== sb) {
        c.vx = sa * c.speed + ca * lat * 0.3;
        c.vz = ca * c.speed - sa * lat * 0.3;
      }
      c.lastSpeed = c.speed;

      c.pitchS += (-ax * 0.006 - c.pitchS) * Math.min(1, dt * 6);
      c.rollS += (Math.max(-0.12, Math.min(0.12, yaw * fwd * 0.008)) - c.rollS) * Math.min(1, dt * 6);
      c.roll *= 0.9;
      c.pitch *= 0.9;

      this.playerCar.position.set(c.x, c.y, c.z);
      this.playerCar.rotation.set(c.pitch + c.pitchS, c.angle, c.roll + c.rollS, 'YXZ');
      this.playerBrakeLights.forEach((m) => (m.emissiveIntensity = this.controls.brake || this.controls.hand ? 3.5 : 1.3));
    } else {
      const p = this.personState;
      const jx = this.joy.active ? this.joy.x : (this.controls.right ? 1 : 0) - (this.controls.left ? 1 : 0);
      const jy = this.joy.active ? this.joy.y : (this.controls.brake ? 1 : 0) - (this.controls.gas ? 1 : 0);
      const mag = Math.min(1, Math.hypot(jx, jy));
      const fx = Math.sin(this.camYaw);
      const fz = Math.cos(this.camYaw);
      const rx = -Math.cos(this.camYaw);
      const rz = Math.sin(this.camYaw);
      const mx = fx * -jy + rx * jx;
      const mz = fz * -jy + rz * jx;

      let target = 0;
      if (mag > 0.12) {
        let df = Math.atan2(mx, mz) - p.angle;
        df = Math.atan2(Math.sin(df), Math.cos(df));
        p.angle += df * Math.min(1, dt * 10);
        target = mag < 0.55 ? 1.7 + mag * 2.1 : 2.8 + (mag - 0.55) * 7.8 + (this.controls.sprint ? 2.4 : 0);
      }

      p.speed += (target - p.speed) * Math.min(1, dt * 7);
      p.x += Math.sin(p.angle) * p.speed * dt;
      p.z += Math.cos(p.angle) * p.speed * dt;

      this.resolveStaticCollisions(p, p.radius, false);
      if (!this.curInterior) {
        for (let i = 0; i < this.trafficCars.length; i++) {
          const tc = this.trafficCars[i];
          const dx = p.x - tc.x;
          const dz = p.z - tc.z;
          if (Math.abs(dx) < 3.5 && Math.abs(dz) < 3.5) {
            const d = Math.hypot(dx, dz) || 0.01;
            const r = tc.radius;
            if (d < r) {
              p.x += (dx / d) * (r - d);
              p.z += (dz / d) * (r - d);
            }
          }
        }
        const dx = p.x - this.carState.x;
        const dz = p.z - this.carState.z;
        const d = Math.hypot(dx, dz) || 0.01;
        if (d < 2.2) {
          p.x += (dx / d) * (2.2 - d);
          p.z += (dz / d) * (2.2 - d);
        }
      }

      const onG = p.y <= this.getRoofOrGroundHeight(p.x, p.z, p.y) + 0.16;
      if (this.controls.jump && onG) {
        p.vy = 7.2;
        p.y += 0.2;
      }
      this.updateVerticalPhysics(p, dt);

      this.walkingPerson.position.set(p.x, p.y, p.z);
      this.walkingPerson.rotation.y = p.angle;
      this.carState.vx *= 0.9;
      this.carState.vz *= 0.9;
      this.carState.speed *= 0.9;
      this.carState.lastSpeed = this.carState.speed;

      if (Math.abs(p.speed) > 0.15) {
        this.walkCycle += dt * (3 + Math.abs(p.speed) * 1.25);
        const swing = Math.sin(this.walkCycle) * Math.min(0.9, 0.3 + Math.abs(p.speed) * 0.09);
        this.personLimbs.leftLeg.rotation.x = swing;
        this.personLimbs.rightLeg.rotation.x = -swing;
        this.personLimbs.leftArm.rotation.x = -swing * 0.8;
        this.personLimbs.rightArm.rotation.x = swing * 0.8;
      } else {
        this.personLimbs.leftLeg.rotation.x *= 0.85;
        this.personLimbs.rightLeg.rotation.x *= 0.85;
        this.personLimbs.leftArm.rotation.x *= 0.85;
        this.personLimbs.rightArm.rotation.x *= 0.85;
      }

      // Punch animation override
      if (this.punchTimer > 0) {
        this.punchTimer = Math.max(0, this.punchTimer - dt);
        const ext = Math.sin((this.punchTimer / 0.28) * Math.PI);
        if (this.punchHand > 0) this.personLimbs.rightArm.rotation.x = -1.75 * ext;
        else this.personLimbs.leftArm.rotation.x = -1.75 * ext;
        this.personLimbs.torsoGroup.rotation.y = this.punchHand * 0.28 * ext;
      } else {
        this.personLimbs.torsoGroup.rotation.y *= 0.85;
      }
      poseJoints(this.personLimbs);
    }
  }

  private updateCamera(dt: number) {
    const isPortrait = this.container.clientWidth < this.container.clientHeight;
    const baseFov = isPortrait ? 66 : 56;
    const ref = this.activeRef();
    const speedFov = this.started && this.inVehicle ? Math.min(7, Math.abs(ref.speed) * 0.11) : 0;
    const targetFov = baseFov + speedFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
      this.camera.updateProjectionMatrix();
    }

    if (!this.started) {
      this.introAngle += dt * 0.18;
      const dist = isPortrait ? 15.5 : 13.0;
      _desiredPos.set(
        this.carState.x + Math.sin(this.introAngle + 0.6) * dist,
        this.carState.y + 4.4,
        this.carState.z + Math.cos(this.introAngle + 0.6) * dist
      );
      _lookAtPos.set(this.carState.x, this.carState.y + 1.5, this.carState.z);
      this.camera.position.lerp(_desiredPos, 0.08);
      this.camera.lookAt(_lookAtPos);
      return;
    }

    const camAng = this.inVehicle ? ref.angle + this.camOrbit : this.camYaw;
    const isAir = this.activeSpecial?.category === 'heli' || this.activeSpecial?.category === 'plane';
    let dist = isAir ? (isPortrait ? 20 : 16) : this.inVehicle ? (isPortrait ? 13.0 : 9.8) : isPortrait ? 6.4 : 4.9;
    let height = isAir ? 7.2 : this.inVehicle ? (isPortrait ? 5.6 : 3.9) : 2.95;
    let lookAhead = isAir ? 10 : this.inVehicle ? 8 : 3.2;

    if (this.cameraMode === 1) {
      dist = isPortrait ? 28 : 22;
      height = isPortrait ? 19 : 14;
      lookAhead = 3;
    }
    if (this.cameraMode === 2) {
      dist = this.inVehicle ? 3.8 : 3.1;
      height = this.inVehicle ? 2.1 : 2.05;
      lookAhead = 14;
    }

    _desiredPos.set(ref.x - Math.sin(camAng) * dist, ref.y + height, ref.z - Math.cos(camAng) * dist);
    _lookAtPos.set(ref.x + Math.sin(camAng) * lookAhead, ref.y + 1.4, ref.z + Math.cos(camAng) * lookAhead);

    if (!this.camDrag) this.camOrbit *= 0.96;
    this.camera.position.lerp(_desiredPos, 1 - Math.exp(-7.5 * dt));

    if (this.screenShake > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.screenShake;
      this.camera.position.y += (Math.random() - 0.5) * this.screenShake * 0.7;
      this.screenShake *= 0.84;
    }
    if (this.curInterior) {
      const I = this.curInterior;
      this.camera.position.x = Math.max(I.cx - I.hw + 0.7, Math.min(I.cx + I.hw - 0.7, this.camera.position.x));
      this.camera.position.z = Math.max(I.cz - I.hd + 0.7, Math.min(I.cz + I.hd - 0.7, this.camera.position.z));
      if (I.ceil) this.camera.position.y = Math.min(this.camera.position.y, I.ceil - 0.4);
    }
    this.camera.lookAt(_lookAtPos);
  }

  private updateChunks() {
    const a = this.activeRef();
    for (let i = 0; i < this.chunkMeshes.length; i++) {
      const c = this.chunkMeshes[i];
      c.im.visible = Math.hypot(c.x - a.x, c.z - a.z) < c.r;
    }
  }

  private getSectorAndAvenue(x: number, z: number): { sector: string; avenue: string } {
    if (this.curInterior) return { sector: this.curInterior.name, avenue: 'Interior' };
    if (this.activeSpecial?.category === 'heli' || this.activeSpecial?.category === 'plane') {
      return { sector: 'ESPACIO AÉREO MDE', avenue: `Altitud ${Math.round(this.activeSpecial.y)}m` };
    }
    if (this.activeSpecial?.category === 'boat') return { sector: 'RÍO MEDELLÍN', avenue: 'Navegando' };
    if (isOnBridgeDeckOrRamp(x, z)) return { sector: 'PUENTE ELEVADO', avenue: 'Río Medellín' };

    const gx = x < -1700 ? -1 : x > 1700 ? 1 : 0;
    const gz = z < -1700 ? -1 : z > 1700 ? 1 : 0;
    let sector = 'MEDELLÍN';
    if (gx === 0 && gz === 0) {
      if (x > 90 && z > 0) sector = 'EL POBLADO';
      else if (x > 90) sector = 'CENTRO · COLTEJER';
      else if (x < -90 && z <= 0) sector = 'ESTADIO ATANASIO';
      else if (x < -90) sector = 'LAURELES';
      else sector = 'AV. REGIONAL';
    } else {
      sector = REGIONS[`${gx},${gz}`] ?? 'VALLE DE ABURRÁ';
    }
    const ns = nearestIn(NS_ROADS, x);
    const ew = nearestIn(EW_ROADS, z);
    const avenue = Math.abs(x - ns) < Math.abs(z - ew) ? `Cra ${Math.round(Math.abs(ns) / 10)}` : `Calle ${Math.round(Math.abs(ew) / 10)}`;
    return { sector, avenue };
  }

  private emitHud() {
    const a = this.activeRef();
    const speedAbs = Math.abs(a.speed);
    const speedKmh = Math.round(speedAbs * 3.6);
    const { sector, avenue } = this.getSectorAndAvenue(a.x, a.z);
    const vCat: VehicleCategory = this.activeSpecial ? this.activeSpecial.category : 'car';

    let gear = 'N';
    let rpmRatio = 0.14;
    if (this.inVehicle && vCat === 'car') {
      if (a.speed < -0.5) {
        gear = 'R';
        rpmRatio = Math.min(1, 0.25 + speedAbs / 12);
      } else if (speedKmh < 2) {
        gear = 'N';
        rpmRatio = this.controls.gas ? 0.55 : 0.14;
      } else if (speedKmh < 28) {
        gear = '1';
        rpmRatio = (speedKmh - 2) / 26;
      } else if (speedKmh < 58) {
        gear = '2';
        rpmRatio = (speedKmh - 28) / 30;
      } else if (speedKmh < 94) {
        gear = '3';
        rpmRatio = (speedKmh - 58) / 36;
      } else if (speedKmh < 138) {
        gear = '4';
        rpmRatio = (speedKmh - 94) / 44;
      } else {
        gear = '5';
        rpmRatio = Math.min(1, (speedKmh - 138) / 60);
      }
    }

    let actionLabel: ActionLabel = 'BAJAR';
    let actionHighlight = false;
    if (!this.inVehicle) {
      if (this.curInterior) {
        const atExit = Math.hypot(this.personState.x - this.curInterior.cx, this.personState.z - (this.curInterior.cz + this.curInterior.hd - 0.6)) < 5.5;
        actionLabel = atExit ? 'SALIR' : 'ADENTRO';
        actionHighlight = atExit;
      } else if (this.nearestDoor()) {
        actionLabel = 'ENTRAR';
        actionHighlight = true;
      } else {
        const sv = this.nearestSpecial(12);
        if (sv) {
          actionLabel = sv.category === 'boat' ? 'NAVEGAR' : 'VOLAR';
          actionHighlight = true;
        } else if (!this.carState.dead && Math.hypot(this.personState.x - this.carState.x, this.personState.z - this.carState.z) < 7.5) {
          actionLabel = 'SUBIR';
          actionHighlight = true;
        } else if (this.nearestTraffic(6.8)) {
          actionLabel = 'ROBAR';
          actionHighlight = true;
        } else {
          actionLabel = 'SUBIR';
        }
      }
    }

    let interiorActionLabel: string | null = null;
    if (this.curInterior?.actionSpot) {
      const sp = this.curInterior.actionSpot;
      const dist = Math.hypot(this.personState.x - (this.curInterior.cx + sp.x), this.personState.z - (this.curInterior.cz + sp.z));
      if (dist < 4.5) interiorActionLabel = sp.label;
    }

    let activeMission: ActiveMissionState | null = null;
    if (this.activeMissionDef) {
      const m = this.activeMissionDef;
      const target = m.waypoints ? m.waypoints[this.missionProgress] ?? m.waypoints[0] : { x: m.targetX, z: m.targetZ };
      activeMission = {
        id: m.id,
        title: m.title,
        objective: m.kind === 'heist' && this.heistStage === 1 ? 'Escapa de la policía (3★)' : m.description,
        reward: m.reward,
        progress: this.missionProgress,
        total: m.waypoints ? m.waypoints.length : m.kind === 'fight' || m.kind === 'mafia_hit' ? 3 : 1,
        timeLeft: this.missionTimeLeft !== null ? Math.ceil(this.missionTimeLeft) : null,
        distanceM: Math.round(Math.hypot(a.x - target.x, a.z - target.z)),
      };
    }

    this.onHud({
      started: this.started,
      inVehicle: this.inVehicle,
      vehicleCategory: vCat,
      inInterior: Boolean(this.curInterior),
      interiorName: this.curInterior?.name ?? null,
      interiorActionLabel,
      speedKmh,
      altitudeM: Math.round(Math.max(0, a.y)),
      gear,
      rpmRatio,
      sector,
      avenue,
      actionLabel,
      actionHighlight,
      health: Math.round(this.health),
      armor: Math.round(this.armor),
      carHealth: Math.round((1 - this.carState.damage) * 100),
      carDead: this.carState.dead,
      cash: this.cash,
      wantedStars: this.wantedStars,
      wantedFlashing: this.wantedStars > 0 && Math.floor(this.elapsed * 4) % 2 === 0,
      cameraMode: this.cameraMode,
      timeOfDay: this.timeOfDay,
      radioOn: this.audio.radioOn,
      radioStation: this.audio.radioOn ? this.audio.stations[this.audio.stationIndex] : 'OFF',
      soundMuted: this.audio.muted,
      toast: this.toast,
      playerX: a.x,
      playerZ: a.z,
      playerAngle: a.angle,
      impactFlash: this.impactFlash,
      vehiclePlate: this.vehiclePlate,
      vehicleKind: this.vehicleKind,
      activeMission,
      completedMissions: Array.from(this.completedMissions),
      missionsAvailable: MISSIONS.map((m) => ({
        id: m.id,
        title: m.title,
        reward: m.reward,
        description: m.description,
      })),
      soccerGoals: this.soccerGoals,
      arrestProgress: Math.round(this.arrestProgress),
      policeNearbyCount: this.policeOfficers.filter((o) => o.fall <= 0).length,
    });
  }

  private drawMinimap() {
    if (!this.minimapCanvas || !this.minimapCtx) return;
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const a = this.activeRef();
    const R = 380;
    const sc = w / (2 * R);
    const tx = (wx: number) => (wx - a.x) * sc + w / 2;
    const ty = (wz: number) => (wz - a.z) * sc + h / 2;

    ctx.fillStyle = this.curInterior ? '#111827' : '#252a33';
    ctx.fillRect(0, 0, w, h);

    if (this.curInterior) {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, w - 36, h - 36);
    } else {
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(tx(-RIVER_HALF_W), 0, RIVER_HALF_W * 2 * sc, h);

      ctx.fillStyle = '#9ca3af';
      for (let i = 0; i < NS_ROADS.length; i++) {
        const rx = NS_ROADS[i];
        if (Math.abs(rx - a.x) < R + 20) ctx.fillRect(tx(rx) - ROAD_HALF * sc, 0, ROAD_WIDTH * sc, h);
      }
      for (let i = 0; i < EW_ROADS.length; i++) {
        const rz = EW_ROADS[i];
        if (Math.abs(rz - a.z) < R + 20) ctx.fillRect(0, ty(rz) - ROAD_HALF * sc, w, ROAD_WIDTH * sc);
      }

      // Doors (orange)
      ctx.fillStyle = '#f97316';
      for (let i = 0; i < this.doors.length; i++) {
        const d = this.doors[i];
        if (Math.abs(d.x - a.x) < R && Math.abs(d.z - a.z) < R) ctx.fillRect(tx(d.x) - 2, ty(d.z) - 2, 4, 4);
      }

      // Special Vehicles (cyan = boat, purple = heli/plane)
      for (let i = 0; i < this.specialVehicles.length; i++) {
        const sv = this.specialVehicles[i];
        ctx.fillStyle = sv.category === 'boat' ? '#22d3ee' : '#e879f9';
        ctx.beginPath();
        ctx.arc(Math.max(4, Math.min(w - 4, tx(sv.x))), Math.max(4, Math.min(h - 4, ty(sv.z))), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Police & Traffic
      const policeFlash = Math.floor(this.elapsed * 8) % 2 === 0;
      for (let i = 0; i < this.trafficCars.length; i++) {
        const tc = this.trafficCars[i];
        if (Math.abs(tc.x - a.x) < R && Math.abs(tc.z - a.z) < R) {
          if (tc.isPolice && this.wantedStars > 0) {
            ctx.fillStyle = policeFlash ? '#ef4444' : '#3b82f6';
            ctx.beginPath();
            ctx.arc(tx(tc.x), ty(tc.z), 3.8, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = tc.type === 'taxi' ? '#facc15' : '#cbd5e1';
            ctx.fillRect(tx(tc.x) - 1.5, ty(tc.z) - 1.5, 3, 3);
          }
        }
      }

      // On-foot Policía Nacional officers
      for (let i = 0; i < this.policeOfficers.length; i++) {
        const po = this.policeOfficers[i];
        if (po.fall > 0) continue;
        if (Math.abs(po.x - a.x) < R && Math.abs(po.z - a.z) < R) {
          ctx.fillStyle = policeFlash ? '#2563eb' : '#ef4444';
          ctx.beginPath();
          ctx.arc(tx(po.x), ty(po.z), 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Mafia targets on radar (bright crimson diamonds)
      for (let i = 0; i < this.peds.length; i++) {
        const ped = this.peds[i];
        if (!ped.isMafiaTarget || ped.fall > 0) continue;
        const px = Math.max(5, Math.min(w - 5, tx(ped.x)));
        const py = Math.max(5, Math.min(h - 5, ty(ped.z)));
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, py - 5);
        ctx.lineTo(px + 5, py);
        ctx.lineTo(px, py + 5);
        ctx.lineTo(px - 5, py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Active Mission Waypoint (bright yellow GPS line + circle)
      if (
        this.activeMissionDef &&
        this.activeMissionDef.kind !== 'escape' &&
        this.activeMissionDef.kind !== 'fight' &&
        this.activeMissionDef.kind !== 'mafia_hit' &&
        !(this.activeMissionDef.kind === 'heist' && this.heistStage === 1)
      ) {
        const m = this.activeMissionDef;
        const wp = m.waypoints ? m.waypoints[this.missionProgress] ?? m.waypoints[0] : { x: m.targetX, z: m.targetZ };
        const mx = Math.max(5, Math.min(w - 5, tx(wp.x)));
        const my = Math.max(5, Math.min(h - 5, ty(wp.z)));
        ctx.strokeStyle = 'rgba(250,204,21,0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(w / 2, h / 2);
        ctx.lineTo(mx, my);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player chevron
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-a.angle + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private bindEvents() {
    const onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!this.started && (k === 'enter' || k === ' ')) {
        this.startGame();
        return;
      }
      if (k === 'w' || k === 'arrowup') this.controls.gas = true;
      if (k === 's' || k === 'arrowdown') this.controls.brake = true;
      if (k === 'a' || k === 'arrowleft') this.controls.left = true;
      if (k === 'd' || k === 'arrowright') this.controls.right = true;
      if (k === 'f') this.toggleEnterExit();
      if (k === 'e' || k === 'j') {
        if (this.inVehicle && this.activeSpecial) this.controls.altUp = true;
        else if (this.curInterior?.actionSpot) this.interactInterior();
        else this.punch();
      }
      if (k === 'q') this.controls.altDown = true;
      if (k === 'c') this.cycleCamera();
      if (k === 'h') this.playHorn();
      if (k === 'r') this.resetCar();
      if (k === 't') this.cycleTimeOfDay();
      if (k === 'b') this.toggleRadio();
      if (k === ' ') {
        this.controls.hand = true;
        this.controls.jump = true;
        if (this.activeSpecial) this.controls.altUp = true;
      }
      if (k === 'shift') {
        this.controls.sprint = true;
        if (this.activeSpecial) this.controls.altDown = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') this.controls.gas = false;
      if (k === 's' || k === 'arrowdown') this.controls.brake = false;
      if (k === 'a' || k === 'arrowleft') this.controls.left = false;
      if (k === 'd' || k === 'arrowright') this.controls.right = false;
      if (k === 'e') this.controls.altUp = false;
      if (k === 'q') this.controls.altDown = false;
      if (k === ' ') {
        this.controls.hand = false;
        this.controls.jump = false;
        this.controls.altUp = false;
      }
      if (k === 'shift') {
        this.controls.sprint = false;
        this.controls.altDown = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const canvas = this.renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      this.camDrag = true;
      this.dragLastX = e.clientX;
      this.audio.unlock();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!this.camDrag) return;
      const d = (e.clientX - this.dragLastX) * 0.006;
      if (this.inVehicle) this.camOrbit -= d;
      else this.camYaw -= d;
      this.dragLastX = e.clientX;
    };
    const onPointerUp = () => (this.camDrag = false);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      window.cancelAnimationFrame(this.frameId);
      window.clearTimeout(this.frameId);
    };
    const onContextRestored = () => {
      if (!this.disposed) this.startLoop();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    this.cleanupListeners.push(() => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += dt;

      this.waterScroll += dt * 0.42;
      this.tex.water.offset.y = -this.waterScroll;

      if (this.metroTrain) {
        this.metroTrain.position.z += 24 * dt;
        if (this.metroTrain.position.z > WORLD_HALF - 40) this.metroTrain.position.z = -WORLD_HALF + 40;
      }

      if (this.frameN % 6 === 0) {
        for (let i = 0; i < this.trafficLights.length; i++) {
          const tl = this.trafficLights[i];
          const cyc = (this.elapsed + tl.phase) % 12;
          tl.greenMat.emissiveIntensity = cyc < 5.5 ? 2.4 : 0;
          tl.yellowMat.emissiveIntensity = cyc >= 5.5 && cyc < 7 ? 2.4 : 0;
          tl.redMat.emissiveIntensity = cyc >= 7 ? 2.4 : 0;
        }
      }

      if (this.wantedStars > 0) {
        this.wantedTimer -= dt;
        if (this.wantedTimer <= 0) {
          this.wantedStars = Math.max(0, this.wantedStars - 1);
          this.wantedTimer = 22;
        }
      }
      if (this.bankRobbedCd > 0) this.bankRobbedCd -= dt;
      if (this.impactFlash > 0) this.impactFlash = Math.max(0, this.impactFlash - dt * 2.8);
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) this.toast = null;
      }

      this.updateTraffic(dt);
      this.updateSpecialVehicles(dt);
      if (this.started) {
        this.updatePlayer(dt);
        this.updateMissions(dt);
        this.updateSoccerBall(dt);
      }
      this.updatePeds(dt);
      this.updatePoliceOfficers(dt);
      this.updateFx(dt);
      this.updateWreck(dt);
      this.updateCamera(dt);

      const rf = this.activeRef();
      this.skyDome.position.set(rf.x, 0, rf.z);
      this.sunLight.position.set(rf.x + 140, this.timeOfDay === 'sunset' ? 110 : 220, rf.z + 100);
      this.sunLight.target.position.set(rf.x, 0, rf.z);
      this.sunLight.target.updateMatrixWorld();

      const speedAbs = Math.abs(rf.speed);
      const vCat: VehicleCategory = this.activeSpecial ? this.activeSpecial.category : 'car';
      this.audio.updateEngine(this.started && this.inVehicle, vCat, speedAbs, Math.min(1, (speedAbs % 14) / 14), this.started && this.wantedStars > 0, this.elapsed);

      this.frameN++;
      if (this.frameN % 4 === 0) this.emitHud();
      if (this.frameN % 3 === 0) this.drawMinimap();
      if (this.frameN % 12 === 0) this.updateChunks();

      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.frameId = window.requestAnimationFrame(tick);
    };
    tick();
  }

  public dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.cleanupListeners.forEach((fn) => fn());
    this.audio.dispose();
    this.tex.dispose();
    Object.values(this.skyTexCache).forEach((t) => t.dispose());
    this.scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
