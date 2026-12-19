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
  Maximize2,
  Minimize2,
  Moon,
  Plane,
  Radio,
  RotateCcw,
  Smartphone,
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [rotateDismissed, setRotateDismissed] = useState(false);
  const [pressedMap, setPressedMap] = useState<Record<string, boolean>>({});
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyIdRef = useRef<number | null>(null);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const enterLandscapeFullscreen = () => {
    try {
      const el = document.documentElement;
      const req = el.requestFullscreen?.();
      const lock = () => {
        const ori = screen.orientation as ScreenOrientation & {
          lock?: (mode: string) => Promise<void>;
        };
        ori?.lock?.('landscape').catch(() => {});
      };
      if (req && typeof req.then === 'function') {
        req.then(lock).catch(lock);
      } else {
        lock();
      }
    } catch {
      // Ignore on browsers that disallow orientation lock
    }
  };

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        enterLandscapeFullscreen();
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore if unsupported
    }
  };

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
      return <DoorOpen className="h-4 w-4 stroke-[2.4]" />;
    }
    if (hud.actionLabel === 'VOLAR') {
      return <Plane className="h-4 w-4 stroke-[2.4]" />;
    }
    if (hud.actionLabel === 'NAVEGAR') {
      return <Anchor className="h-4 w-4 stroke-[2.4]" />;
    }
    return <Car className="h-4 w-4 stroke-[2.4]" />;
  };

  const speedBlock = hud.inVehicle && (
    <div className="hud-speedo-wrap pointer-events-none shrink-0 mb-0.5">
      <div className="flex items-end gap-1.5">
        {isCar && (
          <div className="mb-1 flex items-center gap-1">
            <span className="bg-[#090b10]/85 border border-white/25 px-1.5 py-0.5 font-gta-hud font-bold text-[9px] text-white/90 leading-none uppercase tracking-wider">
              {hud.vehicleKind}
            </span>
            <span className="bg-[#facc15] text-[#090b10] px-1.5 py-0.5 border border-[#090b10] font-gta-display font-extrabold text-[10px] leading-none tracking-wide shadow">
              {hud.vehiclePlate}
            </span>
          </div>
        )}
        {isAir && (
          <div className="mb-1 bg-[#0c4a6e]/95 border border-sky-300/60 px-1.5 py-0.5 font-gta-hud font-bold text-[10px] text-sky-200 leading-none">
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
        <div className="flex items-baseline gap-0.5">
          <span className="hud-speedo-num font-gta-display italic font-extrabold leading-[0.82] text-white gta-text-shadow">
            {Math.round(hud.speedKmh)}
          </span>
          <span className="font-gta-hud text-[9px] font-bold tracking-wider text-white/85 gta-text-shadow">
            KM/H
          </span>
        </div>
      </div>
      {isCar && (
        <div className="mt-1 flex gap-[2px] w-28 sm:w-36">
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
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none">
      {/* Subtle Impact Vignette */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-100"
        style={{
          opacity: hud.impactFlash * 0.78,
          background: 'radial-gradient(circle, transparent 48%, rgba(220,38,38,0.72) 100%)',
        }}
      />

      {/* Landscape Rotate Prompt (only on narrow portrait mobile phones) */}
      {!rotateDismissed && (
        <div className="portrait-rotate-gate pointer-events-auto fixed inset-0 z-50 flex-col items-center justify-center gap-4 bg-[#0b0e14]/96 px-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-400/70 bg-amber-500/10 text-amber-300">
            <Smartphone className="h-9 w-9 rotate-90" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="font-gta-display italic font-extrabold text-2xl tracking-wider text-white uppercase">
              Gira tu celular en horizontal
            </h2>
            <p className="font-gta-hud text-xs text-white/75 max-w-[260px]">
              Este juego es horizontal. Voltea tu celular para jugar.
            </p>
          </div>
          <div className="flex flex-col gap-2 w-full max-w-[240px]">
            <button
              onClick={() => {
                enterLandscapeFullscreen();
                setRotateDismissed(true);
              }}
              className="gta-btn gta-btn-amber gta-clip-slant py-2.5 px-4 font-gta-display italic font-extrabold text-lg tracking-wider uppercase"
            >
              Activar horizontal
            </button>
            <button
              onClick={() => setRotateDismissed(true)}
              className="font-gta-hud text-[11px] font-semibold tracking-wider text-white/60 uppercase py-1"
            >
              Continuar así
            </button>
          </div>
        </div>
      )}

      {/* Cinematic Colombian GTA Start Overlay */}
      {!hud.started && (
        <div className="pointer-events-auto fixed inset-0 flex flex-col items-center justify-between bg-gradient-to-b from-black/50 via-transparent to-black/78 px-6 py-8">
          <div className="flex flex-col items-center text-center mt-4 sm:mt-10">
            <h1 className="font-gta-display italic font-extrabold tracking-tight text-white uppercase leading-[0.86] text-[clamp(2.8rem,11vw,7rem)] gta-title-stroke">
              MEDELLÍN
            </h1>
            <div className="flex items-center gap-3 -mt-1">
              <span className="font-gta-display italic font-extrabold text-amber-400 tracking-wider text-[clamp(1.6rem,6vw,3.4rem)] gta-title-stroke">
                LIBRE 3D
              </span>
            </div>
            <div className="mt-2 flex h-1.5 w-44 sm:w-64 overflow-hidden shadow-lg border border-black/80">
              <div className="w-1/2 bg-[#facc15]" />
              <div className="w-1/4 bg-[#1d4ed8]" />
              <div className="w-1/4 bg-[#dc2626]" />
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 mb-2">
            <button
              onClick={() => {
                enterLandscapeFullscreen();
                onStart();
              }}
              className="gta-btn gta-btn-amber gta-clip-slant px-12 py-3 font-gta-display italic font-extrabold text-2xl sm:text-3xl tracking-[0.14em] uppercase"
            >
              JUGAR
            </button>
            <div className="hidden md:flex flex-wrap justify-center items-center gap-x-3 gap-y-1 text-xs font-semibold tracking-wider text-white/90 uppercase gta-text-shadow">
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

      {/* ACTIVE RESPONSIVE GTA MOBILE HUD (Zero Overlap on Portrait OR Landscape Phones!) */}
      {hud.started && (
        <>
          {/* TOP-LEFT: Compact Radar + Flush Bars + Unboxed Sector Label */}
          <div className="hud-safe-tl fixed flex flex-col shrink-0 z-20">
            <button
              onClick={() => {
                setMissionsOpen(false);
                setMapOpen(true);
              }}
              title="Abrir mapa completo (M)"
              className="hud-radar pointer-events-auto relative overflow-hidden border-2 border-[#090b10] bg-[#1e232c] shadow-[0_6px_18px_rgba(0,0,0,0.75)] ring-1 ring-white/25 cursor-pointer"
            >
              <canvas
                ref={minimapRef}
                width={176}
                height={132}
                className="block h-full w-full"
              />
              <span className="absolute top-0.5 left-1/2 -translate-x-1/2 bg-[#090b10]/90 px-1 text-[8px] font-gta-hud font-bold text-white border border-white/25">
                N
              </span>
              <div className="absolute bottom-0 inset-x-0 flex h-[3px]">
                <div className="w-1/2 bg-[#facc15]" />
                <div className="w-1/4 bg-[#1d4ed8]" />
                <div className="w-1/4 bg-[#dc2626]" />
              </div>
            </button>

            <div className="hud-bars mt-1 flex gap-1 bg-[#090b10]/90 p-[2px] border border-black">
              <div className="h-[6px] flex-1 bg-white/15 overflow-hidden" title="Salud">
                <div
                  className="h-full bg-[#22c55e] transition-all duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, hud.health))}%` }}
                />
              </div>
              <div className="h-[6px] flex-1 bg-white/15 overflow-hidden" title="Blindaje">
                <div
                  className="h-full bg-[#38bdf8] transition-all duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, hud.armor))}%` }}
                />
              </div>
              {hud.inVehicle && (
                <div className="h-[6px] flex-1 bg-white/15 overflow-hidden" title="Vehículo">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hud.carHealth < 35 ? 'bg-red-500' : hud.carHealth < 65 ? 'bg-amber-400' : 'bg-yellow-300'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, hud.carHealth))}%` }}
                  />
                </div>
              )}
            </div>

            <div className="mt-0.5 flex flex-col leading-none">
              <span className="hud-sector-text font-gta-display italic font-extrabold tracking-wide text-white uppercase gta-text-shadow truncate max-w-[140px]">
                {hud.inInterior && hud.interiorName ? hud.interiorName : hud.sector}
              </span>
              <span className="hud-ave-text font-gta-hud font-bold tracking-widest text-amber-300 uppercase gta-text-shadow truncate max-w-[140px]">
                {hud.inInterior && hud.interiorName === 'ESTADIO ATANASIO'
                  ? `GOLES: ${hud.soccerGoals}`
                  : hud.avenue}
              </span>
            </div>
          </div>

          {/* TOP-RIGHT: Cash, Wanted Stars & Clean Single Utility Row */}
          <div className="hud-safe-tr fixed flex flex-col items-end gap-1 z-20">
            <div className="hud-top-stats">
              <div className="hud-cash-text font-gta-display italic font-extrabold tracking-wide text-[#4ade80] gta-text-shadow leading-none">
                ${hud.cash.toLocaleString('es-CO')}
              </div>

              <div className="flex items-center gap-0.5">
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
            </div>

            <div className="pointer-events-auto flex items-center gap-1">
              <button
                onClick={() => {
                  setMapOpen(false);
                  setMissionsOpen(true);
                }}
                title="Misiones (N)"
                className={`hud-util-btn gta-btn flex items-center gap-1 px-2 rounded-sm font-gta-hud text-[10px] font-bold tracking-wider uppercase ${
                  hud.activeMission
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                    : 'text-amber-200'
                }`}
              >
                <Target className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">MISIONES</span>
              </button>
              <button
                onClick={onTimeCycle}
                title="Cambiar hora (T)"
                className="hud-util-btn gta-btn flex items-center justify-center rounded-sm text-amber-300"
              >
                <TimeIcon className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onRadioToggle}
                title="Radio colombiana (B)"
                className={`hud-util-btn gta-btn flex items-center gap-1 px-1.5 rounded-sm text-[10px] font-gta-hud font-bold tracking-wider ${
                  hud.radioOn ? 'border-amber-400 text-amber-300' : 'text-white/80'
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{hud.radioOn ? hud.radioStation : 'RADIO'}</span>
              </button>
              <button
                onClick={onMuteToggle}
                title="Sonido"
                className="hud-util-btn gta-btn flex items-center justify-center rounded-sm text-white/90"
              >
                {hud.soundMuted ? (
                  <VolumeX className="h-3.5 w-3.5 text-red-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
              {hud.inVehicle && (
                <button
                  onClick={onResetCar}
                  title="Reparar / Enderezar (R)"
                  className="hud-util-btn gta-btn flex items-center justify-center rounded-sm text-white/90"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                onClick={() => {
                  setMissionsOpen(false);
                  setMapOpen(true);
                }}
                title="Mapa Valle de Aburrá (M)"
                className="hud-util-btn gta-btn flex items-center justify-center rounded-sm text-sky-300"
              >
                <MapIcon className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={toggleFullscreen}
                title="Pantalla completa"
                className="hud-util-btn gta-btn flex items-center justify-center rounded-sm text-emerald-300"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Active Mission Strip */}
          {hud.activeMission && (
            <div className="hud-mission-strip pointer-events-auto fixed flex items-center justify-between gap-2 bg-[#0b0f17]/92 border-l-4 border-amber-400 px-2.5 py-1 shadow-lg z-20">
              <div className="flex flex-col min-w-0">
                <span className="font-gta-display italic font-bold text-sm leading-none text-amber-300 uppercase truncate">
                  {hud.activeMission.title}
                </span>
                <span className="font-gta-hud text-[9px] font-semibold text-white/90 truncate mt-0.5">
                  {hud.activeMission.objective}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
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
            <div className="pointer-events-none fixed top-14 sm:top-16 left-1/2 -translate-x-1/2 max-w-[85vw] bg-[#0d1118]/94 border-y-2 border-amber-400 px-4 py-1 font-gta-display italic font-bold text-base sm:text-lg tracking-wider text-white uppercase shadow-xl text-center z-30">
              {hud.toast}
            </div>
          )}

          {/* Interactive Interior Action Prompt */}
          {hud.interiorActionLabel && (
            <div className="pointer-events-auto fixed bottom-[100px] sm:bottom-[175px] left-1/2 -translate-x-1/2 z-30">
              <button
                onClick={onInteriorInteract}
                className="gta-btn gta-btn-amber gta-clip-slant px-5 py-2 font-gta-display italic font-extrabold text-base sm:text-lg tracking-wider uppercase shadow-2xl whitespace-nowrap"
              >
                {hud.interiorActionLabel}
              </button>
            </div>
          )}

          {/* BOTTOM-LEFT: Steering Arrows (Vehicles) OR Tactical Joystick (On Foot) */}
          <div className="hud-safe-bl fixed z-20">
            {hud.inVehicle ? (
              <div className="pointer-events-auto flex items-end gap-2">
                <button
                  aria-label="Izquierda"
                  className={`hud-steer-btn gta-btn gta-clip-slant flex items-center justify-center text-white ${
                    pressedMap.left ? 'is-pressed border-amber-400 text-amber-300' : ''
                  }`}
                  {...bindHold('left')}
                >
                  <ArrowLeft className="h-7 w-7 stroke-[2.6]" />
                </button>
                <button
                  aria-label="Derecha"
                  className={`hud-steer-btn gta-btn gta-clip-slant flex items-center justify-center text-white ${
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
                className="hud-joy pointer-events-auto relative rounded-full bg-[#0d1118]/72 border-2 border-white/30 shadow-[0_6px_16px_rgba(0,0,0,0.65)] touch-none"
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
                <div className="absolute inset-4 rounded-full border border-dashed border-white/25" />
                <div
                  ref={joyKnobRef}
                  className="pointer-events-none absolute left-1/2 top-1/2 -ml-5 -mt-5 h-10 w-10 rounded-full border-2 border-amber-300/80 bg-gradient-to-b from-slate-200 to-slate-500 shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
                />
              </div>
            )}
          </div>

          {/* BOTTOM-RIGHT: Action Row (in vehicle) OR Circular Thumb Arc (on foot) */}
          <div className="hud-safe-br hud-right-dock fixed z-20">
            {hud.inVehicle ? (
              <>
                <div className="pointer-events-auto flex items-center gap-1.5">
                  {(isCar || isBoat) && (
                    <button
                      onClick={onHorn}
                      title="Bocina (H)"
                      aria-label="Bocina"
                      className="hud-action-btn gta-btn flex w-10 items-center justify-center rounded-sm text-white/90"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-4 w-4"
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
                      className={`hud-action-btn gta-btn flex w-10 items-center justify-center rounded-sm font-gta-hud font-bold text-xs text-red-400 ${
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
                    className="hud-action-btn gta-btn flex w-10 items-center justify-center rounded-sm text-sky-300"
                  >
                    <Camera className="h-4 w-4" />
                  </button>

                  <button
                    onClick={onEnterExit}
                    title="Bajar / Salir (F)"
                    className={`hud-action-btn gta-btn gta-clip-slant flex items-center gap-1.5 px-3 font-gta-display italic font-extrabold text-sm sm:text-base tracking-wider uppercase ${
                      hud.actionHighlight ? 'gta-btn-amber' : 'text-amber-300 border-amber-400/70'
                    }`}
                  >
                    {renderPrimaryActionIcon()}
                    <span>{hud.actionLabel}</span>
                  </button>
                </div>

                <div className="hud-drive-row">
                  {speedBlock}
                  <div className="pointer-events-auto flex items-end gap-2">
                    {isAir && (
                      <div className="flex flex-col gap-1">
                        <button
                          aria-label="Subir altitud"
                          className={`gta-btn flex h-[32px] w-[58px] items-center justify-center gap-0.5 rounded-sm text-sky-300 ${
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
                          className={`gta-btn flex h-[32px] w-[58px] items-center justify-center gap-0.5 rounded-sm text-amber-300 ${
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
                      className={`hud-pedal-brake gta-btn gta-btn-brake gta-clip-pedal flex flex-col items-center justify-center gap-0.5 text-red-300 ${
                        pressedMap.brake ? 'is-pressed text-white' : ''
                      }`}
                      {...bindHold('brake')}
                    >
                      <ArrowDown className="h-5 w-5 stroke-[2.6]" />
                      <span className="font-gta-hud text-[9px] font-bold tracking-widest uppercase">
                        FRENO
                      </span>
                    </button>

                    <button
                      aria-label="Acelerar"
                      className={`hud-pedal-gas gta-btn gta-btn-gas gta-clip-pedal flex flex-col items-center justify-center gap-0.5 text-emerald-300 ${
                        pressedMap.gas ? 'is-pressed text-white' : ''
                      }`}
                      {...bindHold('gas')}
                    >
                      <ArrowUp className="h-6 w-6 stroke-[2.8]" />
                      <span className="font-gta-hud text-[10px] font-bold tracking-widest uppercase">
                        GAS
                      </span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* Ergonomic circular thumb arc */
              <div className="pointer-events-auto relative h-[156px] w-[198px] sm:h-[176px] sm:w-[224px]">
                {/* Camera quick button (top-left of thumb zone) */}
                <button
                  onClick={onCamera}
                  title="Cambiar cámara (C)"
                  aria-label="Cámara"
                  className="ff-circle-btn absolute top-0 right-[120px] sm:right-[138px] h-10 w-10 text-sky-300"
                >
                  <Camera className="h-4 w-4" />
                </button>

                {/* Jump (top-right of arc) */}
                <button
                  aria-label="Saltar"
                  className={`ff-circle-btn absolute top-1 right-1 h-[54px] w-[54px] sm:h-[60px] sm:w-[60px] text-white ${
                    pressedMap.jump ? 'is-pressed border-sky-400 text-sky-200' : ''
                  }`}
                  {...bindHold('jump')}
                >
                  <ArrowUp className="h-5 w-5 stroke-[2.6]" />
                  <span className="font-gta-hud text-[8px] font-bold tracking-wider uppercase leading-none">
                    SALTAR
                  </span>
                </button>

                {/* Sprint (upper-left of arc) */}
                <button
                  aria-label="Correr"
                  className={`ff-circle-btn absolute top-[26px] right-[72px] sm:right-[84px] h-[52px] w-[52px] sm:h-[58px] sm:w-[58px] text-amber-300 ${
                    pressedMap.sprint ? 'is-pressed border-amber-400 text-white' : ''
                  }`}
                  {...bindHold('sprint')}
                >
                  <Footprints className="h-4 w-4 stroke-[2.3]" />
                  <span className="font-gta-hud text-[8px] font-bold tracking-wider uppercase leading-none mt-0.5">
                    CORRER
                  </span>
                </button>

                {/* Primary Interact / Enter Vehicle (lower-left of arc) */}
                <button
                  onClick={onEnterExit}
                  title="Entrar / Subir / Robar (F)"
                  className={`ff-circle-btn absolute bottom-2 right-[96px] sm:right-[112px] h-[58px] w-[58px] sm:h-[64px] sm:w-[64px] gap-0.5 ${
                    hud.actionHighlight
                      ? 'border-amber-300 bg-gradient-to-b from-amber-500 to-amber-700 text-[#090b10]'
                      : 'border-amber-400/75 text-amber-300'
                  }`}
                >
                  {renderPrimaryActionIcon()}
                  <span className="font-gta-hud text-[8px] font-extrabold tracking-wider uppercase leading-none">
                    {hud.actionLabel}
                  </span>
                </button>

                {/* Main Big Attack / Punch Button */}
                <button
                  aria-label="Golpear"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onPunch();
                  }}
                  className="ff-circle-btn ff-circle-punch absolute bottom-1 right-1 h-[76px] w-[76px] sm:h-[86px] sm:w-[86px] text-white"
                >
                  <Hand className="h-7 w-7 sm:h-8 sm:w-8 stroke-[2.4]" />
                  <span className="font-gta-hud text-[9px] font-extrabold tracking-wider uppercase leading-none mt-0.5">
                    GOLPEAR
                  </span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* GTA MISSIONS MODAL */}
      {missionsOpen && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3">
          <div className="flex w-full max-w-lg max-h-[88dvh] flex-col overflow-hidden border-2 border-amber-400/80 bg-[#12161f] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/15 bg-[#0b0e14] px-4 py-2.5">
              <div>
                <h2 className="font-gta-display italic font-extrabold text-xl tracking-wider text-amber-400 uppercase leading-none">
                  MISIONES · MEDELLÍN
                </h2>
                <p className="font-gta-hud text-[10px] text-white/80 tracking-wider uppercase mt-0.5">
                  Completadas: {hud.completedMissions.length}/{hud.missionsAvailable.length}
                </p>
              </div>
              <button
                onClick={() => setMissionsOpen(false)}
                className="gta-btn flex h-8 w-8 items-center justify-center rounded-sm text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2 overflow-y-auto p-3">
              {hud.missionsAvailable.map((m) => {
                const isActive = hud.activeMission?.id === m.id;
                const isDone = hud.completedMissions.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col gap-1.5 border p-2.5 ${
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
                          <span className="font-gta-display italic font-bold text-base text-white uppercase leading-tight">
                            {m.title}
                          </span>
                          {isDone && <Check className="h-4 w-4 text-emerald-400 shrink-0" />}
                        </div>
                        <p className="font-gta-hud text-[10px] text-white/75 leading-snug mt-0.5">
                          {m.description}
                        </p>
                      </div>
                      <span className="font-gta-display italic font-extrabold text-base text-[#4ade80] shrink-0">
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
                          className="gta-btn px-4 py-1 font-gta-hud text-[10px] font-bold tracking-wider uppercase text-red-300 border-red-400/70"
                        >
                          CANCELAR
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            onStartMission(m.id);
                            setMissionsOpen(false);
                          }}
                          className="gta-btn gta-btn-amber gta-clip-slant px-4 py-1 font-gta-display italic font-extrabold text-sm tracking-wider uppercase"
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
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3">
          <div className="flex w-full max-w-4xl max-h-[90dvh] flex-col overflow-hidden border-2 border-amber-400/70 bg-[#12161f] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/15 bg-[#0b0e14] px-4 py-2.5">
              <div>
                <h2 className="font-gta-display italic font-extrabold text-lg sm:text-2xl tracking-wider text-white uppercase leading-none">
                  VALLE DE ABURRÁ · MEDELLÍN
                </h2>
                <p className="font-gta-hud text-[10px] text-amber-300 tracking-wider uppercase mt-0.5">
                  Toca un punto para viajar rápido
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setMapOpen(false);
                    setMissionsOpen(true);
                  }}
                  className="gta-btn px-2.5 py-1 font-gta-hud text-[10px] font-bold tracking-wider uppercase text-amber-300 border-amber-400/60"
                >
                  MISIONES
                </button>
                <button
                  onClick={() => setMapOpen(false)}
                  className="gta-btn flex h-8 w-8 items-center justify-center rounded-sm text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_250px] overflow-hidden">
              <div className="relative h-[240px] sm:h-[320px] md:h-[430px] bg-[#1a222d] overflow-hidden">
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

              <div className="flex flex-col gap-1.5 border-t md:border-t-0 md:border-l border-white/15 bg-[#0d1118] p-2.5 overflow-y-auto max-h-[220px] md:max-h-[430px]">
                {FAST_TRAVEL_SPOTS.map((sp) => (
                  <button
                    key={sp.id}
                    onClick={() => {
                      onFastTravel(sp.x, sp.z, sp.angle, sp.name);
                      setMapOpen(false);
                    }}
                    className="gta-btn flex flex-col items-start px-3 py-1.5 text-left rounded-sm hover:border-amber-400"
                  >
                    <span className="font-gta-display italic font-bold text-base text-white leading-tight uppercase">
                      {sp.name}
                    </span>
                    <span className="font-gta-hud text-[9px] text-amber-300/90 uppercase tracking-wider">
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
