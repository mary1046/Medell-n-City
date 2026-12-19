import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Footprints,
  Hand,
  Map as MapIcon,
  Moon,
  Plane,
  Radio,
  RotateCcw,
  Star,
  Sun,
  Sunset,
  Target,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { EW_ROADS, NS_ROADS, RIVER_HALF_W, WORLD_HALF } from '../game/engine';
import { FAST_TRAVEL_SPOTS, HudSnapshot } from '../game/types';

export type ControlKey =
  | 'left'
  | 'right'
  | 'gas'
  | 'brake'
  | 'hand'
  | 'jump'
  | 'sprint'
  | 'altUp'
  | 'altDown';

interface GtaHudProps {
  hud: HudSnapshot;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  onStart: () => void;
  onControl: (key: ControlKey, pressed: boolean) => void;
  onJoy: (x: number, y: number, active: boolean) => void;
  onEnterExit: () => void;
  onPunch: () => void;
  onInteriorInteract: () => void;
  onStartMission: (id: string) => void;
  onCancelMission: () => void;
  onHorn: () => void;
  onCamera: () => void;
  onTimeCycle: () => void;
  onRadioToggle: () => void;
  onMuteToggle: () => void;
  onResetCar: () => void;
  onFastTravel: (x: number, z: number, angle: number, name: string) => void;
}

export const GtaHud: React.FC<GtaHudProps> = ({
  hud,
  minimapRef,
  onStart,
  onControl,
  onJoy,
  onEnterExit,
  onPunch,
  onInteriorInteract,
  onStartMission,
  onCancelMission,
  onHorn,
  onCamera,
  onTimeCycle,
  onRadioToggle,
  onMuteToggle,
  onResetCar,
  onFastTravel,
}) => {
  const [mapOpen, setMapOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [pressedMap, setPressedMap] = useState<Record<string, boolean>>({});
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyIdRef = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'm' && hud.started) {
        setMissionsOpen(false);
        setMapOpen((prev) => !prev);
      } else if (k === 'n' && hud.started) {
        setMapOpen(false);
        setMissionsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setMapOpen(false);
        setMissionsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.started]);

  const bindHold = (key: ControlKey) => {
    const set = (v: boolean) => {
      onControl(key, v);
      setPressedMap((p) => (p[key] === v ? p : { ...p, [key]: v }));
    };
    return {
      onPointerDown: (e: React.PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        set(true);
      },
      onPointerUp: (e: React.PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        set(false);
      },
      onPointerCancel: () => set(false),
      onPointerLeave: () => set(false),
    };
  };

  const handleJoyMove = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    const knob = joyKnobRef.current;
    if (!base || !knob) return;
    const r = base.getBoundingClientRect();
    let dx = clientX - (r.left + r.width / 2);
    let dy = clientY - (r.top + r.height / 2);
    const maxR = r.width * 0.34;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    onJoy(dx / maxR, dy / maxR, true);
  };

  const TimeIcon = hud.timeOfDay === 'day' ? Sun : hud.timeOfDay === 'sunset' ? Sunset : Moon;
  const isAir = hud.inVehicle && (hud.vehicleCategory === 'heli' || hud.vehicleCategory === 'plane');
  const isBoat = hud.inVehicle && hud.vehicleCategory === 'boat';
  const isCar = hud.inVehicle && hud.vehicleCategory === 'car';

  const renderPrimaryActionIcon = () => {
    if (hud.inVehicle || hud.inInterior || hud.actionLabel === 'SALIR' || hud.actionLabel === 'BAJAR') {
      return <DoorOpen className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.4]" />;
    }
    if (hud.actionLabel === 'VOLAR') {
      return <Plane className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.4]" />;
    }
    if (hud.actionLabel === 'NAVEGAR') {
      return <Anchor className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.4]" />;
    }
    return <Car className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.4]" />;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none">
      {/* Subtle Impact Vignette */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-100"
        style={{
          opacity: hud.impactFlash * 0.75,
          background: 'radial-gradient(circle, transparent 48%, rgba(220,38,38,0.68) 100%)',
        }}
      />

      {/* Cinematic Colombian GTA Start Overlay */}
      {!hud.started && (
        <div className="pointer-events-auto fixed inset-0 flex flex-col items-center justify-between bg-gradient-to-b from-black/50 via-transparent to-black/78 px-6 py-12">
          <div className="flex flex-col items-center text-center mt-8 sm:mt-12">
            <h1 className="font-gta-display italic font-extrabold tracking-tight text-white uppercase leading-[0.86] text-[clamp(3.3rem,14vw,7.4rem)] gta-title-stroke">
              MEDELLÍN
            </h1>
            <div className="flex items-center gap-3 -mt-1">
              <span className="font-gta-display italic font-extrabold text-amber-400 tracking-wider text-[clamp(1.85rem,7vw,3.6rem)] gta-title-stroke">
                LIBRE 3D
              </span>
            </div>
            <div className="mt-2.5 flex h-1.5 w-48 sm:w-64 overflow-hidden shadow-lg border border-black/80">
              <div className="w-1/2 bg-[#facc15]" />
              <div className="w-1/4 bg-[#1d4ed8]" />
              <div className="w-1/4 bg-[#dc2626]" />
            </div>
          </div>

          <div className="flex flex-col items-center gap-4 mb-6">
            <button
              onClick={onStart}
              className="gta-btn gta-btn-amber gta-clip-slant px-14 py-3.5 font-gta-display italic font-extrabold text-3xl tracking-[0.14em] uppercase"
            >
              JUGAR
            </button>
            <div className="hidden sm:flex flex-wrap justify-center items-center gap-x-3 gap-y-1 text-xs font-semibold tracking-wider text-white/90 uppercase gta-text-shadow">
              <span>WASD Mover</span>
              <span>·</span>
              <span>F Subir / Bajar</span>
              <span>·</span>
              <span>E / J Golpear</span>
              <span>·</span>
              <span>Q / E Volar</span>
              <span>·</span>
              <span>M Mapa</span>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE VERTICAL-FIRST GTA COLOMBIANO HUD */}
      {hud.started && (
        <>
          {/* TOP BAR: Left = Compact GTA Radar & Bars | Right = Cash, Stars & Utility Icons */}
          <div className="fixed top-2.5 left-2.5 right-2.5 sm:top-3.5 sm:left-3.5 sm:right-3.5 flex items-start justify-between gap-2">
            {/* TOP-LEFT: Compact Radar + Flush Health/Armor/Motor Bars */}
            <div className="flex flex-col shrink-0">
              <button
                onClick={() => {
                  setMissionsOpen(false);
                  setMapOpen(true);
                }}
                title="Abrir mapa completo (M)"
                className="pointer-events-auto relative h-[86px] w-[116px] sm:h-[116px] sm:w-[156px] overflow-hidden border-2 border-[#090b10] bg-[#1e232c] shadow-[0_6px_18px_rgba(0,0,0,0.75)] ring-1 ring-white/25 cursor-pointer"
              >
                <canvas
                  ref={minimapRef}
                  width={176}
                  height={132}
                  className="block h-full w-full"
                />
                <span className="absolute top-0.5 left-1/2 -translate-x-1/2 bg-[#090b10]/90 px-1 text-[8px] sm:text-[9px] font-gta-hud font-bold text-white border border-white/25">
                  N
                </span>
                <div className="absolute bottom-0 inset-x-0 flex h-[3px]">
                  <div className="w-1/2 bg-[#facc15]" />
                  <div className="w-1/4 bg-[#1d4ed8]" />
                  <div className="w-1/4 bg-[#dc2626]" />
                </div>
              </button>

              {/* Flush Health / Armor / Vehicle Damage Bars */}
              <div className="mt-1 flex w-[116px] sm:w-[156px] gap-1 bg-[#090b10]/90 p-[2px] border border-black">
                <div className="h-[6px] sm:h-[7px] flex-1 bg-white/15 overflow-hidden" title="Salud">
                  <div
                    className="h-full bg-[#22c55e] transition-all duration-150"
                    style={{ width: `${Math.max(0, Math.min(100, hud.health))}%` }}
                  />
                </div>
                <div className="h-[6px] sm:h-[7px] flex-1 bg-white/15 overflow-hidden" title="Blindaje">
                  <div
                    className="h-full bg-[#38bdf8] transition-all duration-150"
                    style={{ width: `${Math.max(0, Math.min(100, hud.armor))}%` }}
                  />
                </div>
                {hud.inVehicle && (
                  <div className="h-[6px] sm:h-[7px] flex-1 bg-white/15 overflow-hidden" title="Vehículo">
                    <div
                      className={`h-full transition-all duration-150 ${
                        hud.carHealth < 35 ? 'bg-red-500' : hud.carHealth < 65 ? 'bg-amber-400' : 'bg-yellow-300'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, hud.carHealth))}%` }}
                    />
                  </div>
                )}
              </div>

              {/* Crisp Unboxed Sector & Avenue Text */}
              <div className="mt-0.5 flex flex-col leading-none">
                <span className="font-gta-display italic font-extrabold text-sm sm:text-base tracking-wide text-white uppercase gta-text-shadow truncate max-w-[140px] sm:max-w-[190px]">
                  {hud.inInterior && hud.interiorName ? hud.interiorName : hud.sector}
                </span>
                <span className="font-gta-hud text-[9px] sm:text-[10px] font-bold tracking-widest text-amber-300 uppercase gta-text-shadow truncate max-w-[140px] sm:max-w-[190px]">
                  {hud.inInterior && hud.interiorName === 'ESTADIO ATANASIO'
                    ? `GOLES: ${hud.soccerGoals}`
                    : hud.avenue}
                </span>
              </div>
            </div>

            {/* TOP-RIGHT: Cash, Wanted Stars & Compact Tactical Buttons */}
            <div className="flex flex-col items-end gap-1.5 min-w-0">
              <div className="font-gta-display italic font-extrabold text-2xl sm:text-3xl tracking-wide text-[#4ade80] gta-text-shadow leading-none">
                ${hud.cash.toLocaleString('es-CO')}
              </div>

              <div className="flex items-center gap-0.5 sm:gap-1">
                {[1, 2, 3, 4, 5].map((n) => {
                  const active = n <= hud.wantedStars;
                  return (
                    <Star
                      key={n}
                      className={`h-4 w-4 sm:h-5 sm:w-5 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)] ${
                        active
                          ? hud.wantedFlashing
                            ? 'fill-red-500 text-red-950'
                            : 'fill-amber-400 text-amber-950'
                          : 'fill-black/50 text-white/25'
                      }`}
                      strokeWidth={2}
                    />
                  );
                })}
              </div>

              {/* Compact Utility Icons */}
              <div className="pointer-events-auto flex flex-wrap justify-end items-center gap-1 mt-0.5">
                <button
                  onClick={() => {
                    setMapOpen(false);
                    setMissionsOpen(true);
                  }}
                  title="Misiones (N)"
                  className={`gta-btn flex h-8 sm:h-9 items-center gap-1 px-2 rounded-sm font-gta-hud text-[10px] font-bold tracking-wider uppercase ${
                    hud.activeMission
                      ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                      : 'text-amber-200'
                  }`}
                >
                  <Target className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>MISIONES</span>
                </button>
                <button
                  onClick={onTimeCycle}
                  title="Cambiar hora (T)"
                  className="gta-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-sm text-amber-300"
                >
                  <TimeIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
                <button
                  onClick={onRadioToggle}
                  title="Radio colombiana (B)"
                  className={`gta-btn flex h-8 sm:h-9 items-center gap-1 px-2 rounded-sm text-[10px] font-gta-hud font-bold tracking-wider ${
                    hud.radioOn ? 'border-amber-400 text-amber-300' : 'text-white/80'
                  }`}
                >
                  <Radio className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">{hud.radioOn ? hud.radioStation : 'RADIO'}</span>
                </button>
                <button
                  onClick={onMuteToggle}
                  title="Sonido"
                  className="gta-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-sm text-white/90"
                >
                  {hud.soundMuted ? (
                    <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-red-400" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  )}
                </button>
                {hud.inVehicle && (
                  <button
                    onClick={onResetCar}
                    title="Reparar / Enderezar (R)"
                    className="gta-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-sm text-white/90"
                  >
                    <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </button>
                )}
                <button
                  onClick={() => {
                    setMissionsOpen(false);
                    setMapOpen(true);
                  }}
                  title="Mapa Valle de Aburrá (M)"
                  className="gta-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-sm text-sky-300"
                >
                  <MapIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Active Mission Strip (right below top bar, compact & unobstructed) */}
          {hud.activeMission && (
            <div className="pointer-events-auto fixed top-[128px] sm:top-[156px] left-2.5 right-2.5 sm:left-3.5 sm:right-auto sm:w-[320px] flex items-center justify-between gap-2 bg-[#0b0f17]/92 border-l-4 border-amber-400 px-2.5 py-1.5 shadow-lg">
              <div className="flex flex-col min-w-0">
                <span className="font-gta-display italic font-bold text-sm sm:text-base leading-none text-amber-300 uppercase truncate">
                  {hud.activeMission.title}
                </span>
                <span className="font-gta-hud text-[10px] font-semibold text-white/90 truncate mt-0.5">
                  {hud.activeMission.objective}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex flex-col items-end leading-none font-gta-hud text-[10px] font-bold">
                  {hud.activeMission.distanceM > 0 && (
                    <span className="text-sky-300">{Math.round(hud.activeMission.distanceM)}m</span>
                  )}
                  {hud.activeMission.total > 1 && (
                    <span className="text-emerald-300">
                      {hud.activeMission.progress}/{hud.activeMission.total}
                    </span>
                  )}
                  {hud.activeMission.timeLeft !== null && (
                    <span
                      className={hud.activeMission.timeLeft < 15 ? 'text-red-400' : 'text-amber-200'}
                    >
                      {Math.ceil(hud.activeMission.timeLeft)}s
                    </span>
                  )}
                </div>
                <button
                  onClick={onCancelMission}
                  title="Cancelar misión"
                  className="gta-btn flex h-6 w-6 items-center justify-center rounded-sm text-white/80 hover:text-red-300"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Center-Top Toast Notification */}
          {hud.toast && (
            <div className="pointer-events-none fixed top-[178px] sm:top-16 left-1/2 -translate-x-1/2 max-w-[92vw] bg-[#0d1118]/94 border-y-2 border-amber-400 px-4 py-1.5 font-gta-display italic font-bold text-base sm:text-lg tracking-wider text-white uppercase shadow-xl text-center">
              {hud.toast}
            </div>
          )}

          {/* Interactive Interior Action Prompt (Tienda, Café, Banco, Apartamento) */}
          {hud.interiorActionLabel && (
            <div className="pointer-events-auto fixed bottom-[210px] sm:bottom-[190px] left-1/2 -translate-x-1/2 z-30">
              <button
                onClick={onInteriorInteract}
                className="gta-btn gta-btn-amber gta-clip-slant px-6 py-2.5 font-gta-display italic font-extrabold text-lg sm:text-xl tracking-wider uppercase shadow-2xl whitespace-nowrap"
              >
                {hud.interiorActionLabel}
              </button>
            </div>
          )}

          {/* BOTTOM-LEFT: Steering Arrows (Vehicles) OR Tactical Joystick (On Foot) */}
          <div className="fixed bottom-3 left-2.5 sm:bottom-4 sm:left-4 z-20">
            {hud.inVehicle ? (
              <div className="pointer-events-auto flex items-end gap-2 pb-1">
                <button
                  aria-label="Izquierda"
                  className={`gta-btn gta-clip-slant flex h-[58px] w-[58px] sm:h-[64px] sm:w-[66px] items-center justify-center text-white ${
                    pressedMap.left ? 'is-pressed border-amber-400 text-amber-300' : ''
                  }`}
                  {...bindHold('left')}
                >
                  <ArrowLeft className="h-7 w-7 stroke-[2.6]" />
                </button>
                <button
                  aria-label="Derecha"
                  className={`gta-btn gta-clip-slant flex h-[58px] w-[58px] sm:h-[64px] sm:w-[66px] items-center justify-center text-white ${
                    pressedMap.right ? 'is-pressed border-amber-400 text-amber-300' : ''
                  }`}
                  {...bindHold('right')}
                >
                  <ArrowRight className="h-7 w-7 stroke-[2.6]" />
                </button>
              </div>
            ) : (
              <div
                ref={joyBaseRef}
                className="pointer-events-auto relative h-[98px] w-[98px] sm:h-[114px] sm:w-[114px] rounded-full bg-[#0d1118]/72 border-2 border-white/30 shadow-[0_6px_16px_rgba(0,0,0,0.65)] touch-none"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  joyIdRef.current = e.pointerId;
                  (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                  handleJoyMove(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (joyIdRef.current === e.pointerId) handleJoyMove(e.clientX, e.clientY);
                }}
                onPointerUp={(e) => {
                  if (joyIdRef.current !== e.pointerId) return;
                  joyIdRef.current = null;
                  if (joyKnobRef.current) joyKnobRef.current.style.transform = 'translate(0px, 0px)';
                  onJoy(0, 0, false);
                }}
                onPointerCancel={() => {
                  joyIdRef.current = null;
                  if (joyKnobRef.current) joyKnobRef.current.style.transform = 'translate(0px, 0px)';
                  onJoy(0, 0, false);
                }}
              >
                <div className="absolute inset-5 rounded-full border border-dashed border-white/25" />
                <div className="absolute top-1.5 left-1/2 -translate-x-1/2 h-2 w-0.5 bg-white/40" />
                <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 h-2 w-0.5 bg-white/40" />
                <div className="absolute left-1.5 top-1/2 -translate-y-1/2 w-2 h-0.5 bg-white/40" />
                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 w-2 h-0.5 bg-white/40" />
                <div
                  ref={joyKnobRef}
                  className="pointer-events-none absolute left-1/2 top-1/2 -ml-6 -mt-6 h-12 w-12 rounded-full border-2 border-amber-300/80 bg-gradient-to-b from-slate-200 to-slate-500 shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
                />
              </div>
            )}
          </div>

          {/* BOTTOM-RIGHT: Compact Telemetry + Vehicle/Combat Controls */}
          <div className="fixed bottom-3 right-2.5 sm:bottom-4 sm:right-4 z-20 flex flex-col items-end gap-2">
            {/* Compact Speedometer / Altimeter */}
            {hud.inVehicle && (
              <div className="flex flex-col items-end pointer-events-none">
                <div className="flex items-end gap-1.5 sm:gap-2">
                  {isCar && (
                    <div className="mb-1 bg-[#facc15] text-[#090b10] px-1.5 py-0.5 border border-[#090b10] font-gta-display font-extrabold text-[10px] sm:text-[11px] leading-none tracking-wide shadow">
                      {hud.vehiclePlate}
                    </div>
                  )}
                  {isAir && (
                    <div className="mb-1 bg-[#0c4a6e]/95 border border-sky-300/60 px-1.5 py-0.5 font-gta-hud font-bold text-[11px] text-sky-200 leading-none">
                      ALT {Math.max(0, Math.round(hud.altitudeM))}m
                    </div>
                  )}
                  {isBoat && (
                    <div className="mb-1 bg-[#0c4a6e]/95 border border-sky-300/60 px-1.5 py-0.5 font-gta-hud font-bold text-[10px] text-sky-200 leading-none uppercase">
                      LANCHA
                    </div>
                  )}
                  {isCar && (
                    <div className="mb-1 bg-[#090b10]/90 border border-white/30 px-1.5 py-0.5 font-gta-hud font-bold text-xs text-amber-400 leading-none">
                      {hud.gear}
                    </div>
                  )}
                  <div className="flex items-baseline gap-1">
                    <span className="font-gta-display italic font-extrabold text-4xl sm:text-5xl leading-[0.84] text-white gta-text-shadow">
                      {Math.round(hud.speedKmh)}
                    </span>
                    <span className="font-gta-hud text-[9px] sm:text-[10px] font-bold tracking-widest text-white/85 gta-text-shadow">
                      KM/H
                    </span>
                  </div>
                </div>
                {isCar && (
                  <div className="mt-1 flex gap-[2px] w-32 sm:w-40">
                    {Array.from({ length: 12 }).map((_, idx) => {
                      const thresh = (idx + 1) / 12;
                      const lit = hud.rpmRatio >= thresh * 0.92;
                      const color =
                        idx >= 9 ? 'bg-red-500' : idx >= 6 ? 'bg-amber-400' : 'bg-emerald-400';
                      return (
                        <div
                          key={idx}
                          className={`h-1.5 flex-1 skew-x-[-18deg] ${
                            lit ? color : 'bg-black/55 border border-white/15'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Utility Action Row (Horn, Handbrake, Camera, Enter/Exit/Fly/Boat) */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              {(!hud.inVehicle || isCar || isBoat) && (
                <button
                  onClick={onHorn}
                  title="Bocina (H)"
                  aria-label="Bocina"
                  className="gta-btn flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-sm text-white/90"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 sm:h-5 sm:w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <path d="M4 10v4h4l6 4V6L8 10H4z" />
                    <path d="M17.5 9.5a3.5 3.5 0 010 5M20 7a7 7 0 010 10" strokeLinecap="round" />
                  </svg>
                </button>
              )}

              {isCar && (
                <button
                  title="Freno de mano / Derrape (Espacio)"
                  aria-label="Freno de mano"
                  className={`gta-btn flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-sm font-gta-hud font-bold text-xs sm:text-sm text-red-400 ${
                    pressedMap.hand ? 'is-pressed border-red-400 bg-red-900/70 text-white' : ''
                  }`}
                  {...bindHold('hand')}
                >
                  (P)
                </button>
              )}

              <button
                onClick={onCamera}
                title="Cambiar cámara (C)"
                aria-label="Cámara"
                className="gta-btn flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-sm text-sky-300"
              >
                <Camera className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>

              <button
                onClick={onEnterExit}
                title="Entrar / Salir / Robar (F)"
                className={`gta-btn gta-clip-slant flex h-10 sm:h-11 items-center gap-1.5 px-3 sm:px-4 font-gta-display italic font-extrabold text-sm sm:text-base tracking-wider uppercase ${
                  hud.actionHighlight ? 'gta-btn-amber' : 'text-amber-300 border-amber-400/70'
                }`}
              >
                {renderPrimaryActionIcon()}
                <span>{hud.actionLabel}</span>
              </button>
            </div>

            {/* Bottom Controls Cluster: Air / Land-Water / On-Foot */}
            {hud.inVehicle ? (
              <div className="pointer-events-auto flex items-end gap-2">
                {isAir && (
                  <div className="flex flex-col gap-1.5 mr-0.5">
                    <button
                      aria-label="Subir altitud"
                      className={`gta-btn flex h-[40px] w-[58px] sm:h-[44px] sm:w-[66px] items-center justify-center gap-0.5 rounded-sm text-sky-300 ${
                        pressedMap.altUp ? 'is-pressed border-sky-400 bg-sky-900/70 text-white' : ''
                      }`}
                      {...bindHold('altUp')}
                    >
                      <ChevronUp className="h-4 w-4 stroke-[2.8]" />
                      <span className="font-gta-hud text-[9px] font-bold tracking-wider uppercase">
                        SUBIR
                      </span>
                    </button>
                    <button
                      aria-label="Bajar altitud"
                      className={`gta-btn flex h-[40px] w-[58px] sm:h-[44px] sm:w-[66px] items-center justify-center gap-0.5 rounded-sm text-amber-300 ${
                        pressedMap.altDown ? 'is-pressed border-amber-400 bg-amber-900/70 text-white' : ''
                      }`}
                      {...bindHold('altDown')}
                    >
                      <ChevronDown className="h-4 w-4 stroke-[2.8]" />
                      <span className="font-gta-hud text-[9px] font-bold tracking-wider uppercase">
                        BAJAR
                      </span>
                    </button>
                  </div>
                )}

                <button
                  aria-label="Freno o Reversa"
                  className={`gta-btn gta-btn-brake gta-clip-pedal flex h-[62px] w-[58px] sm:h-[72px] sm:w-[68px] flex-col items-center justify-center gap-1 text-red-300 ${
                    pressedMap.brake ? 'is-pressed text-white' : ''
                  }`}
                  {...bindHold('brake')}
                >
                  <ArrowDown className="h-6 w-6 stroke-[2.6]" />
                  <span className="font-gta-hud text-[9px] sm:text-[10px] font-bold tracking-widest uppercase">
                    FRENO
                  </span>
                </button>

                <button
                  aria-label="Acelerar"
                  className={`gta-btn gta-btn-gas gta-clip-pedal flex h-[80px] w-[66px] sm:h-[90px] sm:w-[80px] flex-col items-center justify-center gap-1 text-emerald-300 ${
                    pressedMap.gas ? 'is-pressed text-white' : ''
                  }`}
                  {...bindHold('gas')}
                >
                  <ArrowUp className="h-7 w-7 stroke-[2.8]" />
                  <span className="font-gta-hud text-[10px] sm:text-[11px] font-bold tracking-widest uppercase">
                    GAS
                  </span>
                </button>
              </div>
            ) : (
              <div className="pointer-events-auto flex items-end gap-2">
                <button
                  aria-label="Golpear"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onPunch();
                  }}
                  className="gta-btn gta-clip-slant flex h-[68px] w-[72px] sm:h-[74px] sm:w-[80px] flex-col items-center justify-center gap-1 border-red-400/80 bg-[#7f1d1d]/85 text-red-200 active:bg-red-600 active:text-white"
                >
                  <Hand className="h-6 w-6 stroke-[2.4]" />
                  <span className="font-gta-hud text-[9px] sm:text-[10px] font-bold tracking-wider uppercase">
                    GOLPEAR
                  </span>
                </button>
                <button
                  aria-label="Correr"
                  className={`gta-btn gta-clip-slant flex h-[58px] w-[60px] sm:h-[64px] sm:w-[68px] flex-col items-center justify-center gap-1 text-amber-300 ${
                    pressedMap.sprint ? 'is-pressed border-amber-400 text-white' : ''
                  }`}
                  {...bindHold('sprint')}
                >
                  <Footprints className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.2]" />
                  <span className="font-gta-hud text-[9px] sm:text-[10px] font-bold tracking-wider uppercase">
                    CORRER
                  </span>
                </button>
                <button
                  aria-label="Saltar"
                  className={`gta-btn gta-clip-slant flex h-[64px] w-[64px] sm:h-[68px] sm:w-[74px] flex-col items-center justify-center gap-1 text-white ${
                    pressedMap.jump ? 'is-pressed border-sky-400 text-sky-200' : ''
                  }`}
                  {...bindHold('jump')}
                >
                  <ArrowUp className="h-6 w-6 sm:h-7 sm:w-7 stroke-[2.6]" />
                  <span className="font-gta-hud text-[9px] sm:text-[10px] font-bold tracking-wider uppercase">
                    SALTAR
                  </span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* GTA MISSIONS DRAWER / MODAL */}
      {missionsOpen && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-4">
          <div className="flex w-full max-w-lg max-h-[86dvh] flex-col overflow-hidden border-2 border-amber-400/80 bg-[#12161f] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/15 bg-[#0b0e14] px-4 py-3">
              <div>
                <h2 className="font-gta-display italic font-extrabold text-2xl tracking-wider text-amber-400 uppercase leading-none">
                  MISIONES · MEDELLÍN
                </h2>
                <p className="font-gta-hud text-[10px] text-white/80 tracking-wider uppercase mt-0.5">
                  Completadas: {hud.completedMissions.length}/{hud.missionsAvailable.length}
                </p>
              </div>
              <button
                onClick={() => setMissionsOpen(false)}
                className="gta-btn flex h-9 w-9 items-center justify-center rounded-sm text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2 overflow-y-auto p-3">
              {hud.missionsAvailable.map((m) => {
                const isActive = hud.activeMission?.id === m.id;
                const isDone = hud.completedMissions.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col gap-2 border p-3 ${
                      isActive
                        ? 'border-amber-400 bg-amber-500/12'
                        : isDone
                          ? 'border-emerald-500/45 bg-emerald-950/25'
                          : 'border-white/15 bg-[#0b0e14]/85'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-gta-display italic font-bold text-lg text-white uppercase leading-tight">
                            {m.title}
                          </span>
                          {isDone && <Check className="h-4 w-4 text-emerald-400 shrink-0" />}
                        </div>
                        <p className="font-gta-hud text-[11px] text-white/75 leading-snug mt-0.5">
                          {m.description}
                        </p>
                      </div>
                      <span className="font-gta-display italic font-extrabold text-lg text-[#4ade80] shrink-0">
                        +${m.reward.toLocaleString('es-CO')}
                      </span>
                    </div>
                    <div className="flex justify-end gap-2">
                      {isActive ? (
                        <button
                          onClick={() => {
                            onCancelMission();
                            setMissionsOpen(false);
                          }}
                          className="gta-btn px-4 py-1.5 font-gta-hud text-[11px] font-bold tracking-wider uppercase text-red-300 border-red-400/70"
                        >
                          CANCELAR
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            onStartMission(m.id);
                            setMissionsOpen(false);
                          }}
                          className="gta-btn gta-btn-amber gta-clip-slant px-5 py-1.5 font-gta-display italic font-extrabold text-base tracking-wider uppercase"
                        >
                          {isDone ? 'REPETIR' : 'INICIAR'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen GTA Valle de Aburrá Map & Fast Travel */}
      {mapOpen && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-4">
          <div className="flex w-full max-w-4xl max-h-[90dvh] flex-col overflow-hidden border-2 border-amber-400/70 bg-[#12161f] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/15 bg-[#0b0e14] px-4 py-3">
              <div>
                <h2 className="font-gta-display italic font-extrabold text-xl sm:text-2xl tracking-wider text-white uppercase leading-none">
                  VALLE DE ABURRÁ · MEDELLÍN
                </h2>
                <p className="font-gta-hud text-[10px] sm:text-[11px] text-amber-300 tracking-wider uppercase mt-0.5">
                  Toca un punto para viajar rápido
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setMapOpen(false);
                    setMissionsOpen(true);
                  }}
                  className="gta-btn px-3 py-1.5 font-gta-hud text-[10px] font-bold tracking-wider uppercase text-amber-300 border-amber-400/60"
                >
                  MISIONES
                </button>
                <button
                  onClick={() => setMapOpen(false)}
                  className="gta-btn flex h-9 w-9 items-center justify-center rounded-sm text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_250px] overflow-hidden">
              {/* Tactical Vector Map */}
              <div className="relative h-[260px] sm:h-[340px] md:h-[430px] bg-[#1a222d] overflow-hidden">
                <svg viewBox="-2600 -2600 5200 5200" className="h-full w-full">
                  <rect x="-5200" y="-5200" width="10400" height="10400" fill="#1b2620" />
                  <rect x="-5000" y="-5000" width="10000" height="10000" fill="#232a35" />
                  <rect
                    x={-RIVER_HALF_W * 3}
                    y={-WORLD_HALF}
                    width={RIVER_HALF_W * 6}
                    height={WORLD_HALF * 2}
                    fill="#0c4a6e"
                  />
                  {NS_ROADS.map((rx) => (
                    <rect
                      key={`ns-${rx}`}
                      x={rx - 18}
                      y={-WORLD_HALF}
                      width={36}
                      height={WORLD_HALF * 2}
                      fill="#64748b"
                    />
                  ))}
                  {EW_ROADS.map((rz) => (
                    <rect
                      key={`ew-${rz}`}
                      x={-WORLD_HALF}
                      y={rz - 18}
                      width={WORLD_HALF * 2}
                      height={36}
                      fill="#64748b"
                    />
                  ))}
                  {FAST_TRAVEL_SPOTS.map((sp) => {
                    const color =
                      sp.id === 'muelle'
                        ? '#38bdf8'
                        : sp.id === 'helipuerto' || sp.id === 'aeropuerto'
                          ? '#4ade80'
                          : '#f59e0b';
                    return (
                      <g
                        key={sp.id}
                        className="cursor-pointer"
                        onClick={() => {
                          onFastTravel(sp.x, sp.z, sp.angle, sp.name);
                          setMapOpen(false);
                        }}
                      >
                        <circle cx={sp.x} cy={sp.z} r={95} fill={color} stroke="#090b10" strokeWidth={28} />
                        <text
                          x={sp.x}
                          y={sp.z - 140}
                          textAnchor="middle"
                          fill="#fef08a"
                          fontSize="155"
                          fontWeight="800"
                          fontFamily="Barlow Condensed, sans-serif"
                        >
                          {sp.name.toUpperCase()}
                        </text>
                      </g>
                    );
                  })}
                  <circle
                    cx={hud.playerX}
                    cy={hud.playerZ}
                    r={90}
                    fill="#ffffff"
                    stroke="#0ea5e9"
                    strokeWidth={35}
                  />
                </svg>
              </div>

              {/* Barrio & Special Vehicle List */}
              <div className="flex flex-col gap-1.5 border-t md:border-t-0 md:border-l border-white/15 bg-[#0d1118] p-3 overflow-y-auto max-h-[240px] md:max-h-[430px]">
                {FAST_TRAVEL_SPOTS.map((sp) => (
                  <button
                    key={sp.id}
                    onClick={() => {
                      onFastTravel(sp.x, sp.z, sp.angle, sp.name);
                      setMapOpen(false);
                    }}
                    className="gta-btn flex flex-col items-start px-3 py-2 text-left rounded-sm hover:border-amber-400"
                  >
                    <span className="font-gta-display italic font-bold text-lg text-white leading-tight uppercase">
                      {sp.name}
                    </span>
                    <span className="font-gta-hud text-[10px] text-amber-300/90 uppercase tracking-wider">
                      {sp.subtitle}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
