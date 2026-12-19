import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlKey, GtaHud } from './components/GtaHud';
import { MedellinGameEngine } from './game/engine';
import { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  started: false,
  inVehicle: true,
  vehicleCategory: 'car',
  inInterior: false,
  interiorName: null,
  interiorActionLabel: null,
  speedKmh: 0,
  altitudeM: 0,
  gear: 'N',
  rpmRatio: 0.14,
  sector: 'EL POBLADO',
  avenue: 'Calle 50',
  actionLabel: 'BAJAR',
  actionHighlight: false,
  health: 100,
  armor: 65,
  carHealth: 100,
  carDead: false,
  cash: 150000,
  wantedStars: 0,
  wantedFlashing: false,
  cameraMode: 0,
  timeOfDay: 'day',
  radioOn: false,
  radioStation: 'OFF',
  soundMuted: false,
  toast: null,
  playerX: 170,
  playerZ: 500,
  playerAngle: -Math.PI / 2,
  impactFlash: 0,
  vehiclePlate: 'MDE 428',
  vehicleKind: 'Deportivo',
  activeMission: null,
  completedMissions: [],
  missionsAvailable: [],
  soccerGoals: 0,
  arrestProgress: 0,
  policeNearbyCount: 0,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MedellinGameEngine | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new MedellinGameEngine(mountRef.current, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    if (minimapRef.current) {
      engine.setMinimapCanvas(minimapRef.current);
    }
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (engineRef.current && minimapRef.current) {
      engineRef.current.setMinimapCanvas(minimapRef.current);
    }
  }, [hud.started]);

  const handleStart = useCallback(() => engineRef.current?.startGame(), []);
  const handleControl = useCallback((key: ControlKey, pressed: boolean) => {
    if (engineRef.current) engineRef.current.controls[key] = pressed;
  }, []);
  const handleJoy = useCallback((x: number, y: number, active: boolean) => {
    if (engineRef.current) {
      engineRef.current.joy.x = x;
      engineRef.current.joy.y = y;
      engineRef.current.joy.active = active;
    }
  }, []);
  const handleEnterExit = useCallback(() => engineRef.current?.toggleEnterExit(), []);
  const handlePunch = useCallback(() => engineRef.current?.punch(), []);
  const handleInteriorInteract = useCallback(() => engineRef.current?.interactInterior(), []);
  const handleStartMission = useCallback((id: string) => engineRef.current?.startMission(id), []);
  const handleCancelMission = useCallback(() => engineRef.current?.cancelMission(), []);
  const handleHorn = useCallback(() => engineRef.current?.playHorn(), []);
  const handleCamera = useCallback(() => engineRef.current?.cycleCamera(), []);
  const handleTimeCycle = useCallback(() => engineRef.current?.cycleTimeOfDay(), []);
  const handleRadioToggle = useCallback(() => engineRef.current?.toggleRadio(), []);
  const handleMuteToggle = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleResetCar = useCallback(() => engineRef.current?.resetCar(), []);
  const handleFastTravel = useCallback(
    (x: number, z: number, angle: number, name: string) =>
      engineRef.current?.fastTravel(x, z, angle, name),
    []
  );

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0b0e14]">
      {/* Isolated WebGL canvas mount so React HUD updates never tear down the 3D scene */}
      <div ref={mountRef} className="fixed inset-0 z-0 h-full w-full touch-none" />

      <GtaHud
        hud={hud}
        minimapRef={minimapRef}
        onStart={handleStart}
        onControl={handleControl}
        onJoy={handleJoy}
        onEnterExit={handleEnterExit}
        onPunch={handlePunch}
        onInteriorInteract={handleInteriorInteract}
        onStartMission={handleStartMission}
        onCancelMission={handleCancelMission}
        onHorn={handleHorn}
        onCamera={handleCamera}
        onTimeCycle={handleTimeCycle}
        onRadioToggle={handleRadioToggle}
        onMuteToggle={handleMuteToggle}
        onResetCar={handleResetCar}
        onFastTravel={handleFastTravel}
      />
    </main>
  );
}
