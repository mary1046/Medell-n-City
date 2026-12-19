export type TimeOfDay = 'day' | 'sunset' | 'night';

export type VehicleCategory = 'car' | 'boat' | 'heli' | 'plane';

export type ActionLabel =
  | 'BAJAR'
  | 'SUBIR'
  | 'ROBAR'
  | 'ENTRAR'
  | 'SALIR'
  | 'VOLAR'
  | 'NAVEGAR'
  | 'ADENTRO';

export type CameraMode = 0 | 1 | 2;

export interface ControlsState {
  left: boolean;
  right: boolean;
  gas: boolean;
  brake: boolean;
  hand: boolean;
  jump: boolean;
  sprint: boolean;
  altUp: boolean;
  altDown: boolean;
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  reward: number;
  kind: 'drive' | 'escape' | 'boat' | 'heli' | 'fight' | 'mafia_hit' | 'heist' | 'steal';
  targetX: number;
  targetZ: number;
  targetY?: number;
  waypoints?: { x: number; z: number; y: number }[];
  timeLimit?: number;
}

export interface ActiveMissionState {
  id: string;
  title: string;
  objective: string;
  reward: number;
  progress: number;
  total: number;
  timeLeft: number | null;
  distanceM: number;
}

export interface HudSnapshot {
  started: boolean;
  inVehicle: boolean;
  vehicleCategory: VehicleCategory;
  inInterior: boolean;
  interiorName: string | null;
  interiorActionLabel: string | null;
  speedKmh: number;
  altitudeM: number;
  gear: string;
  rpmRatio: number; // 0..1
  sector: string;
  avenue: string;
  actionLabel: ActionLabel;
  actionHighlight: boolean;
  health: number; // 0..100
  armor: number; // 0..100
  carHealth: number; // 0..100
  carDead: boolean;
  cash: number;
  wantedStars: number; // 0..5
  wantedFlashing: boolean;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  radioOn: boolean;
  radioStation: string;
  soundMuted: boolean;
  toast: string | null;
  playerX: number;
  playerZ: number;
  playerAngle: number;
  impactFlash: number; // 0..1
  vehiclePlate: string;
  vehicleKind: string;
  activeMission: ActiveMissionState | null;
  completedMissions: string[];
  missionsAvailable: { id: string; title: string; reward: number; description: string }[];
  soccerGoals: number;
  arrestProgress: number; // 0..100
  policeNearbyCount: number;
}

export interface FastTravelSpot {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  angle: number;
}

export const FAST_TRAVEL_SPOTS: FastTravelSpot[] = [
  { id: 'poblado', name: 'El Poblado', subtitle: 'Inicio · Av. El Poblado', x: 170, z: 500, angle: -Math.PI / 2 },
  { id: 'muelle', name: 'Muelle Río Medellín', subtitle: 'Lanchas y Barcos', x: 32, z: 455, angle: -Math.PI / 2 },
  { id: 'helipuerto', name: 'Helipuerto', subtitle: 'Helicóptero · Centro Sur', x: 145, z: 365, angle: Math.PI },
  { id: 'aeropuerto', name: 'Aeropuerto Olaya', subtitle: 'Aviones · Pista Sur', x: -165, z: 660, angle: 0 },
  { id: 'centro', name: 'Centro · Coltejer', subtitle: 'Torre Coltejer · Bancos', x: 255, z: -20, angle: Math.PI },
  { id: 'estadio', name: 'Estadio Atanasio', subtitle: 'Fútbol · Cancha Abierta', x: -255, z: -20, angle: Math.PI },
  { id: 'laureles', name: 'Laureles', subtitle: 'Zona Cafetera · Cra 70', x: -500, z: 500, angle: 0 },
  { id: 'bello', name: 'Bello', subtitle: 'Norte Metro', x: 2000, z: -2000, angle: Math.PI / 2 },
];
