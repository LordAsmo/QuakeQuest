import { GRID_H, GRID_W } from "../game/constants";
import type { GameState } from "../game/engine";
import { deskPositions, getZones, getActiveMapGrid, medicalStations, outdoorBenches, outdoorTrees, outdoorMedical } from "../game/map";
import type { Facing, ItemKey, NpcState } from "../game/types";
import { npcColor } from "../utils/npcUtils";

// Isometric tile dimensions
const TW = 48;
const TH = 24;
const WALL_H = 28;

// Convert grid (x,y) → isometric screen (sx, sy) — top of tile top face
function isoXY(gx: number, gy: number) {
  const sx = (gx - gy) * (TW / 2);
  const sy = (gx + gy) * (TH / 2);
  return { sx, sy };
}

// Total canvas size needed
const ISO_W = (GRID_W + GRID_H) * (TW / 2);
const ISO_H = (GRID_W + GRID_H) * (TH / 2) + WALL_H + 60;

// Painter's order: render from back-left to front-right
function paintOrder(x: number, y: number) {
  return x + y;
}

function npcLabel(state: NpcState): string {
  switch (state) {
    case "panicked":  return "!";
    case "injured":   return "+";
    case "trapped":   return "#";
    case "following": return "F";
    case "evacuated": return "✓";
  }
}

function itemEmoji(key: ItemKey): string {
  switch (key) {
    case "firstAid":   return "➕";
    case "flashlight": return "🔦";
    case "goBag":      return "🎒";
    case "whistle":    return "📯";
  }
}

function zoneTopColor(zones: ReturnType<typeof getZones>, isWall: boolean, isDesk: boolean, isMedical: boolean, isBlocked: boolean, mapId: string, isTree: boolean): string {
  if (isWall)    return mapId === "outdoor" ? "#1a2e1a" : "#0d1424";
  if (isBlocked) return "#374151";
  if (isTree)    return "#14401a";
  if (isDesk)    return mapId === "outdoor" ? "#1a2e10" : "#1e3a1e";
  if (isMedical) return "#3b0a14";
  if (zones.inAssembly)      return mapId === "outdoor" ? "#0e2e10" : "#1e1040";
  if (zones.inWindow)        return mapId === "outdoor" ? "#1a1a0a" : "#0c1e38";
  if (zones.inFallingObject) return "#2a1500";
  return mapId === "outdoor" ? "#1a2e14" : "#111827";
}

function zoneSideColor(zones: ReturnType<typeof getZones>, isWall: boolean, isDesk: boolean, isMedical: boolean, isBlocked: boolean, mapId: string): string {
  if (isWall)    return mapId === "outdoor" ? "#0e1e0e" : "#060c18";
  if (isBlocked) return "#1f2937";
  if (isDesk)    return "#14281a";
  if (isMedical) return "#280610";
  if (zones.inAssembly)      return mapId === "outdoor" ? "#071a07" : "#130a2e";
  if (zones.inWindow)        return mapId === "outdoor" ? "#0e0e06" : "#071428";
  if (zones.inFallingObject) return "#1a0d00";
  return mapId === "outdoor" ? "#0e1a0a" : "#0a0f1a";
}

function zoneAccent(zones: ReturnType<typeof getZones>, isDesk: boolean, isMedical: boolean, isBlocked: boolean, mapId: string, isTree: boolean): string {
  if (isBlocked) return "rgba(100,116,139,0.5)";
  if (isTree)    return "rgba(34,197,94,0.55)";
  if (isDesk)    return mapId === "outdoor" ? "rgba(134,239,172,0.3)" : "rgba(74,222,128,0.35)";
  if (isMedical) return "rgba(248,113,113,0.45)";
  if (zones.inAssembly)      return mapId === "outdoor" ? "rgba(74,222,128,0.4)" : "rgba(168,85,247,0.45)";
  if (zones.inWindow)        return mapId === "outdoor" ? "rgba(234,179,8,0.35)" : "rgba(59,130,246,0.4)";
  if (zones.inFallingObject) return "rgba(251,146,60,0.4)";
  return "transparent";
}

interface IsoTileProps {
  gx: number; gy: number;
  isWall: boolean; isDesk: boolean; isMedical: boolean; isBlocked: boolean;
  isTree?: boolean;
  zones: ReturnType<typeof getZones>;
  offsetX: number; offsetY: number;
  isShatteredGlass?: boolean;
  mapId: string;
}

function IsoTile({ gx, gy, isWall, isDesk, isMedical, isBlocked, isTree, zones, offsetX, offsetY, isShatteredGlass, mapId }: IsoTileProps) {
  const { sx, sy } = isoXY(gx, gy);
  const x = sx + offsetX;
  const y = sy + offsetY;
  const hw = TW / 2;
  const hh = TH / 2;
  const top    = zoneTopColor(zones, isWall, isDesk, isMedical, isBlocked, mapId, isTree ?? false);
  const side   = zoneSideColor(zones, isWall, isDesk, isMedical, isBlocked, mapId);
  const accent = zoneAccent(zones, isDesk, isMedical, isBlocked, mapId, isTree ?? false);
  const wallH  = isWall ? WALL_H : isBlocked ? 14 : 0;

  const topFace   = `${x},${y - hh} ${x + hw},${y} ${x},${y + hh} ${x - hw},${y}`;
  const leftFace  = `${x - hw},${y} ${x},${y + hh} ${x},${y + hh + wallH} ${x - hw},${y + wallH}`;
  const rightFace = `${x},${y + hh} ${x + hw},${y} ${x + hw},${y + wallH} ${x},${y + hh + wallH}`;

  return (
    <g>
      {wallH > 0 && (
        <>
          <polygon points={leftFace}  fill={side} stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />
          <polygon points={rightFace} fill={`color-mix(in srgb, ${side} 80%, white 20%)`} stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />
          {/* Brick lines on wall face */}
          {isWall && [
            [0.3, 0.6],
          ].map(([t], bi) => (
            <line key={bi}
              x1={x - hw} y1={y + wallH * t}
              x2={x}      y2={y + hh + wallH * t}
              stroke="rgba(255,255,255,0.06)" strokeWidth="0.5"
            />
          ))}
        </>
      )}
      <polygon points={topFace} fill={top} stroke="rgba(255,255,255,0.07)" strokeWidth="0.5" />
      {accent !== "transparent" && <polygon points={topFace} fill={accent} />}
      {/* Window pane lines */}
      {zones.inWindow && !isWall && mapId === "classroom" && (
        <>
          <line x1={x - hw * 0.5} y1={y - hh * 0.5} x2={x - hw * 0.5} y2={y + hh * 0.5} stroke="rgba(147,197,253,0.35)" strokeWidth="0.8" />
          <line x1={x + hw * 0.5} y1={y - hh * 0.5} x2={x + hw * 0.5} y2={y + hh * 0.5} stroke="rgba(147,197,253,0.35)" strokeWidth="0.8" />
        </>
      )}
      {/* Assembly chevron stripes */}
      {zones.inAssembly && !isWall && (
        <>
          <line x1={x - hw * 0.6} y1={y} x2={x} y2={y - hh * 0.6} stroke={mapId === "outdoor" ? "rgba(74,222,128,0.5)" : "rgba(250,204,21,0.45)"} strokeWidth="1.2" />
          <line x1={x} y1={y + hh * 0.6} x2={x + hw * 0.6} y2={y} stroke={mapId === "outdoor" ? "rgba(74,222,128,0.5)" : "rgba(250,204,21,0.45)"} strokeWidth="1.2" />
        </>
      )}
      {/* Medical cross floor decal */}
      {isMedical && (
        <>
          <line x1={x} y1={y - hh * 0.55} x2={x} y2={y + hh * 0.55} stroke="rgba(248,113,113,0.7)" strokeWidth="1.5" />
          <line x1={x - hw * 0.45} y1={y} x2={x + hw * 0.45} y2={y} stroke="rgba(248,113,113,0.7)" strokeWidth="1.5" />
        </>
      )}
      {/* Falling-object crack lines */}
      {zones.inFallingObject && !isWall && !isDesk && (
        <line x1={x - hw * 0.3} y1={y - hh * 0.4} x2={x + hw * 0.2} y2={y + hh * 0.3} stroke="rgba(251,146,60,0.3)" strokeWidth="0.8" />
      )}
      {/* Shattered glass overlay */}
      {isShatteredGlass && (
        <>
          <polygon points={`${x - 8},${y - 2} ${x - 1},${y - 8} ${x + 4},${y - 1} ${x - 2},${y + 3}`} fill="rgba(200,230,255,0.22)" />
          <polyline points={`${x - 6},${y - 1} ${x - 2},${y - 5} ${x + 2},${y - 2} ${x + 6},${y - 6}`} fill="none" stroke="rgba(220,240,255,0.45)" strokeWidth="1" />
        </>
      )}
      {/* Top-face highlight */}
      <polygon
        points={`${x},${y - hh} ${x + hw * 0.5},${y - hh * 0.5} ${x},${y} ${x - hw * 0.5},${y - hh * 0.5}`}
        fill="rgba(255,255,255,0.04)"
      />
    </g>
  );
}

interface IsoActorProps {
  gx: number; gy: number;
  color: string; headColor?: string;
  label?: string; labelColor?: string;
  isCover?: boolean;
  offsetX: number; offsetY: number;
  facing?: Facing;
  pulse?: boolean;
}

function IsoActor({ gx, gy, color, headColor = "#f7d0b1", label, labelColor = "#fff", isCover, offsetX, offsetY, facing, pulse }: IsoActorProps) {
  const { sx, sy } = isoXY(gx, gy);
  const cx = sx + offsetX;
  const cy = sy + offsetY - (isCover ? 4 : 14);

  const bodyH = isCover ? 6 : 14;
  const bodyW = isCover ? 18 : 12;
  const headR  = isCover ? 3 : 5;

  // Arrow direction offset
  const arrowOffsets: Record<Facing, [number, number]> = {
    up:    [0, -10],
    down:  [0,  10],
    left:  [-10, 0],
    right: [ 10, 0],
  };
  const [ax, ay] = facing ? arrowOffsets[facing] : [0, 0];

  return (
    <g style={pulse ? { animation: "isoPulse 1s ease-in-out infinite" } : {}}>
      {/* Shadow ellipse */}
      <ellipse cx={cx} cy={cy + bodyH + 2} rx={bodyW * 0.7} ry={4} fill="rgba(0,0,0,0.35)" />
      {/* Body */}
      <rect
        x={cx - bodyW / 2} y={cy}
        width={bodyW} height={bodyH}
        rx={isCover ? 5 : 4}
        fill={color}
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1"
      />
      {/* 3D top highlight on body */}
      <rect
        x={cx - bodyW / 2 + 1} y={cy + 1}
        width={bodyW - 2} height={3}
        rx={3}
        fill="rgba(255,255,255,0.18)"
      />
      {/* Head */}
      {!isCover && (
        <>
          <circle cx={cx} cy={cy - headR - 1} r={headR} fill={headColor} stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
          <circle cx={cx - 1.5} cy={cy - headR - 2} r={1} fill="rgba(0,0,0,0.3)" />
          <circle cx={cx + 1.5} cy={cy - headR - 2} r={1} fill="rgba(0,0,0,0.3)" />
        </>
      )}
      {/* Facing arrow */}
      {facing && !isCover && (
        <polygon
          points={`${cx + ax},${cy - headR * 2 + ay} ${cx + ax - 3},${cy - headR * 2 - 5 + ay} ${cx + ax + 3},${cy - headR * 2 - 5 + ay}`}
          fill="rgba(191,219,254,0.9)"
          transform={`rotate(${facing === "up" ? 0 : facing === "right" ? 90 : facing === "down" ? 180 : 270}, ${cx + ax}, ${cy - headR * 2 + ay})`}
        />
      )}
      {/* State badge */}
      {label && (
        <>
          <circle cx={cx + 8} cy={cy - 10} r={7} fill="rgba(10,15,30,0.92)" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
          <text x={cx + 8} y={cy - 7} textAnchor="middle" fontSize="8" fontWeight="bold" fill={labelColor}>{label}</text>
        </>
      )}
      {/* Cover badge */}
      {isCover && (
        <text x={cx} y={cy - 6} textAnchor="middle" fontSize="7" fontWeight="800" fill="#86efac" letterSpacing="0.05em">LOW</text>
      )}
    </g>
  );
}

interface IsoItemProps {
  gx: number; gy: number;
  emoji: string;
  offsetX: number; offsetY: number;
}

function IsoItem({ gx, gy, emoji, offsetX, offsetY }: IsoItemProps) {
  const { sx, sy } = isoXY(gx, gy);
  const cx = sx + offsetX;
  const cy = sy + offsetY - 18;
  return (
    <g style={{ animation: "isoFloat 2.4s ease-in-out infinite" }}>
      <ellipse cx={cx} cy={cy + 14} rx={8} ry={3} fill="rgba(0,0,0,0.3)" />
      <circle cx={cx} cy={cy} r={10} fill="rgba(15,23,42,0.85)" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11">{emoji}</text>
    </g>
  );
}

interface IsoDeskProps {
  gx: number; gy: number;
  offsetX: number; offsetY: number;
}

function IsoDesk({ gx, gy, offsetX, offsetY }: IsoDeskProps) {
  const { sx, sy } = isoXY(gx, gy);
  const cx = sx + offsetX;
  const cy = sy + offsetY;
  const dw = 28; const dh = 10; const dz = 8;
  const top   = `${cx},${cy - dh / 2 - dz} ${cx + dw / 2},${cy - dz} ${cx},${cy + dh / 2 - dz} ${cx - dw / 2},${cy - dz}`;
  const left  = `${cx - dw / 2},${cy - dz} ${cx},${cy + dh / 2 - dz} ${cx},${cy + dh / 2} ${cx - dw / 2},${cy}`;
  const right = `${cx},${cy + dh / 2 - dz} ${cx + dw / 2},${cy - dz} ${cx + dw / 2},${cy} ${cx},${cy + dh / 2}`;
  return (
    <g>
      {/* Chair shadow behind desk */}
      <ellipse cx={cx} cy={cy + 10} rx={8} ry={3} fill="rgba(0,0,0,0.22)" />
      {/* Chair seat */}
      <rect x={cx - 7} y={cy + 4} width={14} height={8} rx={3} fill="#3d2a10" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
      {/* Desk body */}
      <polygon points={left}  fill="#5a3a1a" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
      <polygon points={right} fill="#7a5427" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
      <polygon points={top}   fill="#b78a4a" stroke="rgba(255,255,255,0.1)"  strokeWidth="0.5" />
      {/* Book/paper on desk */}
      <rect x={cx - 8} y={cy - dz - 3} width={10} height={7} rx={1} fill="rgba(226,232,240,0.55)" transform={`rotate(-8,${cx},${cy - dz})`} />
      <polygon points={top} fill="rgba(255,255,255,0.06)" />
    </g>
  );
}

function IsoBench({ gx, gy, offsetX, offsetY }: IsoDeskProps) {
  const { sx, sy } = isoXY(gx, gy);
  const cx = sx + offsetX;
  const cy = sy + offsetY;
  const bw = 30; const bh = 6; const bz = 5;
  const top   = `${cx},${cy - bh / 2 - bz} ${cx + bw / 2},${cy - bz} ${cx},${cy + bh / 2 - bz} ${cx - bw / 2},${cy - bz}`;
  const left  = `${cx - bw / 2},${cy - bz} ${cx},${cy + bh / 2 - bz} ${cx},${cy + bh / 2} ${cx - bw / 2},${cy}`;
  const right = `${cx},${cy + bh / 2 - bz} ${cx + bw / 2},${cy - bz} ${cx + bw / 2},${cy} ${cx},${cy + bh / 2}`;
  return (
    <g>
      <polygon points={left}  fill="#4a3010" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
      <polygon points={right} fill="#6b4820" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
      <polygon points={top}   fill="#8b6030" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      {/* Bench slat lines */}
      <line x1={cx - bw * 0.2} y1={cy - bz - 1} x2={cx + bw * 0.1} y2={cy - bz + bh * 0.3} stroke="rgba(0,0,0,0.2)" strokeWidth="0.6" />
    </g>
  );
}

function IsoTree({ gx, gy, offsetX, offsetY }: IsoDeskProps) {
  const { sx, sy } = isoXY(gx, gy);
  const cx = sx + offsetX;
  const cy = sy + offsetY - 8;
  return (
    <g>
      {/* Trunk */}
      <rect x={cx - 3} y={cy + 2} width={6} height={10} rx={2} fill="#5c3d1a" />
      {/* Canopy shadow */}
      <ellipse cx={cx} cy={cy + 6} rx={14} ry={5} fill="rgba(0,0,0,0.25)" />
      {/* Canopy layers */}
      <circle cx={cx} cy={cy - 2} r={13} fill="#166534" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
      <circle cx={cx} cy={cy - 5} r={9}  fill="#15803d" />
      <circle cx={cx} cy={cy - 8} r={5}  fill="#16a34a" />
    </g>
  );
}

interface IsoDebrisProps {
  gx: number; gy: number;
  kind: string;
  offsetX: number; offsetY: number;
}

function IsoDebris({ gx, gy, kind, offsetX, offsetY }: IsoDebrisProps) {
  const { sx, sy } = isoXY(gx, gy);
  const cx = sx + offsetX;
  const cy = sy + offsetY - 6;
  const col = kind === "glass" ? "#7dd3fc" : kind === "cabinet" ? "#94a3b8" : "#64748b";
  return (
    <g>
      <ellipse cx={cx} cy={cy + 8} rx={14} ry={5} fill="rgba(0,0,0,0.3)" />
      <rect x={cx - 12} y={cy - 4} width={24} height={12} rx={4} fill={col} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" transform={`rotate(-15,${cx},${cy})`} />
      <rect x={cx - 6}  y={cy - 8} width={14} height={8}  rx={3} fill={col} stroke="rgba(255,255,255,0.1)"  strokeWidth="0.8" transform={`rotate(10,${cx},${cy})`} />
    </g>
  );
}

interface IsoGlassShardsProps {
  gx: number;
  gy: number;
  offsetX: number;
  offsetY: number;
}

function IsoGlassShards({ gx, gy, offsetX, offsetY }: IsoGlassShardsProps) {
  const { sx, sy } = isoXY(gx, gy);
  const cx = sx + offsetX;
  const cy = sy + offsetY;

  return (
    <g opacity="0.9">
      <polygon
        points={`${cx - 10},${cy - 2} ${cx - 2},${cy - 6} ${cx - 5},${cy + 2}`}
        fill="rgba(210,235,255,0.85)"
      />
      <polygon
        points={`${cx + 2},${cy - 4} ${cx + 10},${cy - 1} ${cx + 4},${cy + 4}`}
        fill="rgba(125,211,252,0.72)"
      />
      <ellipse
        cx={cx}
        cy={cy + 4}
        rx={10}
        ry={4}
        fill="rgba(125,211,252,0.1)"
      />
    </g>
  );
}

export default function GameBoard({ state }: { state: GameState }) {
  const mapId = (state.settings.mapId ?? "classroom") as "classroom" | "outdoor";
  const shatteredGlassTiles = state.shatteredGlassTiles ?? [];
  const activeGrid = getActiveMapGrid(mapId);

  const shakeClass = state.settings.reducedMotion ? "" :
    state.intensity === "severe"   ? "iso-shake-severe"   :
    state.intensity === "moderate" ? "iso-shake-moderate" :
    state.intensity === "mild"     ? "iso-shake-mild"     : "";

  const blackout = state.lightsOut;

  const statusText = state.isAftershockPhase
    ? "⚡ Aftershock pulse"
    : blackout
      ? (state.flashlightOn ? "🔦 Blackout · flashlight active" : "🌑 Blackout · emergency ambient")
      : `🌍 Seismic intensity · ${state.intensity}`;

  // Offset so the grid is centred in the SVG
  const offsetX = ISO_W / 2 - 20;
  const offsetY = GRID_H * (TH / 2) - 20 ;

  // Build sorted tile list for painter's order
  const tiles: { gx: number; gy: number; order: number }[] = [];
  for (let gy = 0; gy < GRID_H; gy++) {
    for (let gx = 0; gx < GRID_W; gx++) {
      tiles.push({ gx, gy, order: paintOrder(gx, gy) });
    }
  }
  tiles.sort((a, b) => a.order - b.order);

  // Flashlight: player screen position for radial gradient
  const { sx: plSx, sy: plSy } = isoXY(state.pos.x, state.pos.y);
  const facingLightOffset: Record<Facing, { x: number; y: number }> = {
    up: { x: 0, y: -26 },
    down: { x: 0, y: 18 },
    left: { x: -24, y: -2 },
    right: { x: 24, y: -2 },
  };
  const lightOffset = state.flashlightOn ? facingLightOffset[state.facing] : { x: 0, y: 0 };
  const plCx = plSx + offsetX + lightOffset.x;
  const plCy = plSy + offsetY - 14 + lightOffset.y;

  return (
    <section className={`iso-board-scene ${shakeClass}`}>
      {/* Header */}
      <div className="iso-header">
        <div>
          <div className="eyebrow">{mapId === "outdoor" ? "🌳 Outdoor park simulation · enhanced 2.5D" : "🏫 School classroom simulation · enhanced 2.5D"}</div>
          <h3 className="iso-title">{mapId === "outdoor" ? "Outdoor Evacuation" : "Evacuation Floor"}</h3>
          <div className="iso-status-note">{statusText}</div>
        </div>
        <div className="iso-badges">
          <span className={`iso-badge iso-badge-${state.intensity}`}>{state.isAftershockPhase ? "aftershock" : state.intensity}</span>
          <span className="iso-badge iso-badge-neutral">🧱 blocked: {state.dynamicBlocks.length}</span>
          <span className={`iso-badge ${state.risk >= 70 ? "iso-badge-danger" : "iso-badge-neutral"}`}>⚠ risk {Math.round(state.risk)}</span>
        </div>
      </div>

      {/* SVG isometric board */}
      <div className="iso-board-wrap">
        <svg
          viewBox={`0 0 ${ISO_W} ${ISO_H}`}
          className="iso-svg"
          preserveAspectRatio="xMidYMid meet"
          style={{ display: "block", width: "100%", height: "auto" }}
        >
          <defs>
            {/* Flashlight radial gradient in user space so it tracks the actor exactly */}
            <radialGradient id="flashlightGrad" gradientUnits="userSpaceOnUse" cx={plCx} cy={plCy} r="220">
              <stop offset="0%"   stopColor="#fff6d6" stopOpacity="0.35" />
              <stop offset="15%"  stopColor="#fff2c2" stopOpacity="0.25" />
              <stop offset="35%"  stopColor="#ffe8a3" stopOpacity="0.15" />
              <stop offset="60%"  stopColor="#000000" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.95" />
            </radialGradient>
            {/* Vignette */}
            <radialGradient id="vignetteGrad" cx="50%" cy="50%" r="70%">
              <stop offset="0%"   stopColor="rgba(0,0,0,0)" />
              <stop offset="100%" stopColor="rgba(2,6,23,0.55)" />
            </radialGradient>
            <linearGradient id="glassShardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(210,235,255,0.92)" />
              <stop offset="55%" stopColor="rgba(125,211,252,0.42)" />
              <stop offset="100%" stopColor="rgba(125,211,252,0.08)" />
            </linearGradient>
            <radialGradient id="floorGlow" cx="16%" cy="16%" r="45%">
              <stop offset="0%" stopColor="rgba(255,224,170,0.16)" />
              <stop offset="100%" stopColor="rgba(255,224,170,0)" />
            </radialGradient>
            <style>{`
              @keyframes isoFloat {
                0%,100% { transform: translateY(0px); }
                50%      { transform: translateY(-5px); }
              }
              @keyframes isoPulse {
                0%,100% { opacity:1; }
                50%      { opacity:0.6; }
              }
              @keyframes iso-shake-mild {
                0%   { transform: translate(0,0); }
                25%  { transform: translate(1px,-1px); }
                50%  { transform: translate(-1px,1px); }
                75%  { transform: translate(1px,1px); }
                100% { transform: translate(0,0); }
              }
              @keyframes iso-shake-moderate {
                0%   { transform: translate(0,0) rotate(0deg); }
                25%  { transform: translate(2px,-1px) rotate(-0.2deg); }
                50%  { transform: translate(-2px,2px) rotate(0.2deg); }
                75%  { transform: translate(2px,-2px) rotate(-0.15deg); }
                100% { transform: translate(0,0) rotate(0deg); }
              }
              @keyframes iso-shake-severe {
                0%   { transform: translate(0,0) rotate(0deg); }
                20%  { transform: translate(-3px,2px) rotate(-0.4deg); }
                40%  { transform: translate(3px,-3px) rotate(0.4deg); }
                60%  { transform: translate(-2px,3px) rotate(-0.3deg); }
                80%  { transform: translate(3px,-2px) rotate(0.35deg); }
                100% { transform: translate(0,0) rotate(0deg); }
              }
              @keyframes glassFlicker {
                0%, 100% { opacity: 0.72; transform: translateY(0); }
                50% { opacity: 1; transform: translateY(1px); }
              }
            `}</style>
          </defs>

          {!blackout && (
            <>
              <ellipse cx={ISO_W * 0.18} cy={ISO_H * 0.24} rx={ISO_W * 0.18} ry={ISO_H * 0.18} fill="url(#floorGlow)" />
              {/* <polygon
                points={`
                  ${ISO_W * 0.035},${ISO_H * 0.18}
                  ${ISO_W * 0.12},${ISO_H * 0.205}
                  ${ISO_W * 0.28},${ISO_H * 0.58}
                  ${ISO_W * 0.20},${ISO_H * 0.58}
                `}
                fill="url(#beamGrad)"
                opacity="0.4"
              /> */}
            </>
          )}

          {/* ── Tiles (painter's order) ── */}
          {tiles.map(({ gx, gy }) => {
            const isWall    = activeGrid[gy][gx] === 1;
            const zones     = getZones({ x: gx, y: gy }, mapId);
            const isDesk    = (mapId === "outdoor" ? outdoorBenches : deskPositions).some(d => d.x === gx && d.y === gy);
            const isMedical = (mapId === "outdoor" ? outdoorMedical : medicalStations).some(m => m.x === gx && m.y === gy);
            const isTree    = mapId === "outdoor" && outdoorTrees.some(t => t.x === gx && t.y === gy);
            const isBlocked = state.dynamicBlocks.some(b => b.pos.x === gx && b.pos.y === gy);
            const isShatteredGlass = shatteredGlassTiles.some(t => t.x === gx && t.y === gy);
            return (
              <IsoTile
                key={`t-${gx}-${gy}`}
                gx={gx} gy={gy}
                isWall={isWall} isDesk={isDesk} isMedical={isMedical} isBlocked={isBlocked} isTree={isTree}
                zones={zones}
                offsetX={offsetX} offsetY={offsetY}
                isShatteredGlass={isShatteredGlass}
                mapId={mapId}
              />
            );
          })}

          {/* ── Props (desks/benches, trees, medical, debris) sorted by painter order ── */}
          {[
            ...(mapId === "outdoor" ? outdoorBenches : deskPositions).map(d => ({ type: "desk" as const, gx: d.x, gy: d.y, order: paintOrder(d.x, d.y) })),
            ...(mapId === "outdoor" ? outdoorTrees : []).map(t => ({ type: "tree" as const, gx: t.x, gy: t.y, order: paintOrder(t.x, t.y) })),
            ...(mapId === "outdoor" ? outdoorMedical : medicalStations).map(m => ({ type: "medical" as const, gx: m.x, gy: m.y, order: paintOrder(m.x, m.y) })),
            ...state.dynamicBlocks.map(b => ({ type: "debris" as const, gx: b.pos.x, gy: b.pos.y, kind: b.kind, order: paintOrder(b.pos.x, b.pos.y) })),
          ].sort((a, b) => a.order - b.order).map((p, i) => {
            if (p.type === "desk") return mapId === "outdoor"
              ? <IsoBench key={`bench-${i}`} gx={p.gx} gy={p.gy} offsetX={offsetX} offsetY={offsetY} />
              : <IsoDesk  key={`desk-${i}`}  gx={p.gx} gy={p.gy} offsetX={offsetX} offsetY={offsetY} />;
            if (p.type === "tree") return <IsoTree key={`tree-${i}`} gx={p.gx} gy={p.gy} offsetX={offsetX} offsetY={offsetY} />;
            if (p.type === "medical") {
              const { sx, sy } = isoXY(p.gx, p.gy);
              return (
                <g key={`med-${i}`}>
                  <circle cx={sx + offsetX} cy={sy + offsetY - 10} r={10} fill="#be123c" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                  <text x={sx + offsetX} y={sy + offsetY - 6} textAnchor="middle" fontSize="12" fill="white">✚</text>
                </g>
              );
            }
            return <IsoDebris key={`deb-${i}`} gx={p.gx} gy={p.gy} kind={p.kind} offsetX={offsetX} offsetY={offsetY} />;
          })}

          {shatteredGlassTiles.map((tile, i) => (
            <IsoGlassShards
              key={`glass-${i}`}
              gx={tile.x}
              gy={tile.y}
              offsetX={offsetX}
              offsetY={offsetY}
            />
          ))}

          {/* ── Items ── */}
          {state.items.filter(it => it.pickedAt === undefined).map(item => (
            <IsoItem
              key={`item-${item.key}-${item.pos.x}-${item.pos.y}`}
              gx={item.pos.x} gy={item.pos.y}
              emoji={itemEmoji(item.key)}
              offsetX={offsetX} offsetY={offsetY}
            />
          ))}

          {/* ── NPCs ── */}
          {state.npcs.filter(npc => npc.state !== "evacuated")
            .sort((a, b) => paintOrder(a.pos.x, a.pos.y) - paintOrder(b.pos.x, b.pos.y))
            .map(npc => (
              <IsoActor
                key={npc.id}
                gx={npc.pos.x} gy={npc.pos.y}
                color={npcColor(npc.state)}
                label={npcLabel(npc.state)}
                labelColor="#fff"
                offsetX={offsetX} offsetY={offsetY}
                pulse={npc.state === "panicked"}
              />
            ))}

          {/* ── Player ── */}
          <IsoActor
            gx={state.pos.x} gy={state.pos.y}
            color="#2563eb"
            headColor="#f7d0b1"
            isCover={state.takingCover}
            facing={state.facing}
            offsetX={offsetX} offsetY={offsetY}
          />

          {!blackout && (() => {
            // Assembly label — anchored to assembly zone anchor tile
            const asmAnchor = mapId === "outdoor" ? { x: 16, y: 9 } : { x: 16, y: 10 };
            const { sx: asx, sy: asy } = isoXY(asmAnchor.x, asmAnchor.y);
            // Aid zone label — anchored to first medical station
            const aidAnchor = mapId === "outdoor" ? { x: 16, y: 3 } : { x: 2, y: 2 };
            const { sx: adx, sy: ady } = isoXY(aidAnchor.x, aidAnchor.y);
            // Window label — classroom only
            const winAnchor = { x: 9, y: 1 };
            const { sx: wx, sy: wy } = isoXY(winAnchor.x, winAnchor.y);
            return (
              <>
                <g opacity="0.92">
                  <text x={asx + offsetX} y={asy + offsetY - 28} textAnchor="middle" fontSize="13" fontWeight="800" fill={mapId === "outdoor" ? "rgba(74,222,128,0.95)" : "rgba(250,204,21,0.95)"}>{mapId === "outdoor" ? "MUSTER" : "ASSEMBLY"}</text>
                  <text x={asx + offsetX} y={asy + offsetY - 14} textAnchor="middle" fontSize="11" fontWeight="700" fill={mapId === "outdoor" ? "rgba(74,222,128,0.82)" : "rgba(250,204,21,0.82)"}>{mapId === "outdoor" ? "POINT" : "AREA"}</text>
                </g>
                <g opacity="0.92">
                  <text x={adx + offsetX} y={ady + offsetY - 24} textAnchor="middle" fontSize="11" fontWeight="800" fill="rgba(248,113,113,0.96)">{mapId === "outdoor" ? "FIRST" : "AID"}</text>
                  <text x={adx + offsetX} y={ady + offsetY - 12} textAnchor="middle" fontSize="11" fontWeight="800" fill="rgba(248,113,113,0.96)">{mapId === "outdoor" ? "AID" : "ZONE"}</text>
                </g>
                {mapId === "classroom" && (
                  <g opacity="0.75">
                    <text x={wx + offsetX} y={wy + offsetY - 18} textAnchor="middle" fontSize="10" fontWeight="700" fill="rgba(147,197,253,0.9)">WINDOWS</text>
                    <text x={wx + offsetX} y={wy + offsetY - 6}  textAnchor="middle" fontSize="9"  fontWeight="600" fill="rgba(147,197,253,0.7)">stay back</text>
                  </g>
                )}
                {mapId === "outdoor" && (
                  <g opacity="0.75">
                    {(() => { const { sx: bx, sy: by } = isoXY(3, 4); return <text x={bx + offsetX} y={by + offsetY - 18} textAnchor="middle" fontSize="10" fontWeight="700" fill="rgba(234,179,8,0.9)">BUILDING</text>; })()}
                  </g>
                )}
              </>
            );
          })()}

          {state.intensity === "severe" && (
            <rect
              x={0}
              y={0}
              width={ISO_W}
              height={ISO_H}
              fill="rgba(180,220,255,0.05)"
              pointerEvents="none"
            />
          )}

          {/* ── Blackout overlay ── */}
          {blackout && (
            <rect x={0} y={0} width={ISO_W} height={ISO_H} fill="rgba(0,0,0,0.82)" />
          )}

          {/* ── Flashlight cone ── */}
          {blackout && state.flashlightOn && (
            <>
              <rect x={0} y={0} width={ISO_W} height={ISO_H} fill="url(#flashlightGrad)" />
              <circle cx={plCx} cy={plCy} r={12} fill="rgba(255,248,210,0.22)" />
              <circle cx={plCx} cy={plCy} r={34} fill="rgba(255,248,210,0.06)" />
            </>
          )}

          {/* ── Vignette ── */}
          <rect x={0} y={0} width={ISO_W} height={ISO_H} fill="url(#vignetteGrad)" pointerEvents="none" />
        </svg>
      </div>

      {/* Legend */}
      <div className="iso-legend-title">Map guide</div>
      <div className="iso-legend-grid">
        {(mapId === "outdoor" ? [
          { color: "rgba(234,179,8,0.55)",   label: "Yellow zone",    desc: "Near building walls — falling glass hazard" },
          { color: "rgba(251,146,60,0.55)",  label: "Orange zone",   desc: "Falling debris — trees and open areas" },
          { color: "rgba(134,239,172,0.45)", label: "Green bench",   desc: "Park bench — duck under for cover" },
          { color: "rgba(248,113,113,0.55)", label: "Red cross",     desc: "First aid tent — treatment point" },
          { color: "rgba(74,222,128,0.55)",  label: "Muster point",  desc: "Assembly area — evacuate here" },
          { color: "rgba(100,116,139,0.55)", label: "Fence / wall",  desc: "Solid obstacle — cannot walk through" },
          { color: "#2563eb",                label: "Blue token",    desc: "Your position on the map" },
          { color: "#f43f5e",                label: "NPC tokens",    desc: "Survivors to rescue" },
        ] : [
          { color: "rgba(59,130,246,0.55)",  label: "Window row",    desc: "Glass hazard — stay back during shaking" },
          { color: "rgba(251,146,60,0.55)",  label: "Orange zone",   desc: "Falling-object danger — ceiling debris" },
          { color: "rgba(74,222,128,0.45)",  label: "Desk tiles",    desc: "School desk — drop and take cover here" },
          { color: "rgba(248,113,113,0.55)", label: "Red cross",     desc: "Aid station — treat injuries here" },
          { color: "rgba(168,85,247,0.55)",  label: "Assembly area", desc: "Evacuation goal — reach here to win" },
          { color: "rgba(100,116,139,0.55)", label: "Wall / blocked", desc: "Solid obstacle — cannot walk through" },
          { color: "#2563eb",                label: "Blue token",    desc: "Your position on the map" },
          { color: "#f43f5e",                label: "NPC tokens",    desc: "Students to rescue" },
        ]).map(({ color, label, desc }) => (
          <div key={label} className="iso-legend-card">
            <span className="iso-swatch" style={{ background: color }} />
            <div><strong>{label}</strong><em>{desc}</em></div>
          </div>
        ))}
      </div>
    </section>
  );
}
