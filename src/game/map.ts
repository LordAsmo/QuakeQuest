import { GRID_H, GRID_W } from "./constants";
import type { DynamicBlock, ItemInstance, NpcInstance, Vec2, ZoneFlags, MapId, Difficulty } from "./types";

// Classroom Map Grid 
export const mapGrid: number[][] = Array.from({ length: GRID_H }, (_, y) =>
  Array.from({ length: GRID_W }, (_, x) => {
    if (x === 0 || y === 0 || x === GRID_W - 1 || y === GRID_H - 1) return 1;
    return 0;
  })
);

// Outdoor Map Grid 
export const outdoorMapGrid: number[][] = Array.from({ length: GRID_H }, (_, y) =>
  Array.from({ length: GRID_W }, (_, x) => {
    if (x === 0 || y === 0 || x === GRID_W - 1 || y === GRID_H - 1) return 1;

    // Building top-left. Keep the door check before the wall block so it stays walkable.
    if (x === 4 && y === 5) return 0; // door
    if (x >= 2 && x <= 6 && y >= 1 && y <= 5) return 1;

    // Shelter top-right. Leave the front row open so medical tiles and items are reachable.
    if (x >= 14 && x <= 18 && y >= 1 && y <= 3) return 1;
    if (x === 14 && y >= 1 && y <= 4) return 1;
    if (x === 18 && y >= 1 && y <= 4) return 1;

    return 0;
  })
);

// Classroom Props 
export const deskPositions: Vec2[] = [
  // Row 1
  { x: 3, y: 3 }, { x: 6, y: 3 }, { x: 9, y: 3 }, { x: 12, y: 3 }, { x: 15, y: 3 },
  // Row 2
  { x: 3, y: 5 }, { x: 6, y: 5 }, { x: 9, y: 5 }, { x: 12, y: 5 }, { x: 15, y: 5 },
  // Row 3
  { x: 3, y: 7 }, { x: 6, y: 7 }, { x: 9, y: 7 }, { x: 12, y: 7 }, { x: 15, y: 7 },
];

export const medicalStations: Vec2[] = [
  { x: 15, y: 9 }, { x: 16, y: 9 },
  { x: 15, y: 10 }, { x: 16, y: 10 },
  { x: 2, y: 2 },
];

// Outdoor Props 
export const outdoorBenches: Vec2[] = [
  { x: 8, y: 4 }, { x: 8, y: 7 }, { x: 11, y: 4 }, { x: 11, y: 7 }, { x: 14, y: 6 },
];

export const outdoorTrees: Vec2[] = [
  { x: 7, y: 2 }, { x: 10, y: 2 }, { x: 7, y: 9 }, { x: 10, y: 9 },
  { x: 13, y: 9 }, { x: 16, y: 4 },
];

// Outdoor Aid Zones 
export const outdoorMedical: Vec2[] = [
  // Near shelter - all tiles are intentionally walkable.
  { x: 16, y: 4 }, { x: 17, y: 4 },
  { x: 16, y: 5 }, { x: 17, y: 5 },
  
  // Near building / assembly support area.
  { x: 3, y: 8 }, { x: 4, y: 8 },
  { x: 3, y: 9 }, { x: 4, y: 9 },
];

// Debris Candidates 
export const debrisSpawnCandidates: Array<{ pos: Vec2; kind: DynamicBlock["kind"] }> = [
  { pos: { x: 5, y: 2 }, kind: "glass" },
  { pos: { x: 8, y: 4 }, kind: "ceiling" },
  { pos: { x: 10, y: 4 }, kind: "cabinet" },
  { pos: { x: 13, y: 6 }, kind: "ceiling" },
  { pos: { x: 4, y: 6 }, kind: "glass" },
  { pos: { x: 9, y: 8 }, kind: "cabinet" },
  { pos: { x: 14, y: 8 }, kind: "glass" },
  { pos: { x: 11, y: 10 }, kind: "ceiling" },
  { pos: { x: 4, y: 6 }, kind: "ceiling" },
  { pos: { x: 7, y: 8 }, kind: "glass" },
  { pos: { x: 12, y: 4 }, kind: "cabinet" },
];

export const outdoorDebrisCandidates: Array<{ pos: Vec2; kind: DynamicBlock["kind"] }> = [
  { pos: { x: 7, y: 3 }, kind: "ceiling" },
  { pos: { x: 9, y: 5 }, kind: "glass" },
  { pos: { x: 12, y: 6 }, kind: "cabinet" },
  { pos: { x: 13, y: 7 }, kind: "ceiling" },
  { pos: { x: 7, y: 7 }, kind: "glass" },
  { pos: { x: 8, y: 9 }, kind: "ceiling" },
  { pos: { x: 13, y: 5 }, kind: "cabinet" },
  { pos: { x: 13, y: 8 }, kind: "glass" },
];

// Items & NPCs 
export const itemCatalog: Record<string, { label: string; emoji: string; points: number; description: string }> = {
  firstAid: { label: "First Aid Kit", emoji: "🩹", points: 15, description: "Can stabilize an injured person or reduce your own risk after the strongest shaking." },
  goBag: { label: "Go Bag", emoji: "🎒", points: 20, description: "Adds emergency-readiness score for evacuation." },
  flashlight: { label: "Flashlight", emoji: "🔦", points: 10, description: "Improves visibility once power is lost in the post-shake phase." },
  whistle: { label: "Whistle", emoji: "📯", points: 12, description: "Helps call rescuers and shortens trapped time." },
};

const classroomItemsFull: ItemInstance[] = [
  { key: "firstAid", label: itemCatalog.firstAid.label, emoji: itemCatalog.firstAid.emoji, pos: { x: 2, y: 3 } },
  { key: "goBag", label: itemCatalog.goBag.label, emoji: itemCatalog.goBag.emoji, pos: { x: 10, y: 2 } },
  { key: "flashlight", label: itemCatalog.flashlight.label, emoji: itemCatalog.flashlight.emoji, pos: { x: 15, y: 3 } },
  { key: "whistle", label: itemCatalog.whistle.label, emoji: itemCatalog.whistle.emoji, pos: { x: 17, y: 9 } },
];

const outdoorItemsFull: ItemInstance[] = [
  { key: "firstAid", label: itemCatalog.firstAid.label, emoji: itemCatalog.firstAid.emoji, pos: { x: 16, y: 4 } },
  { key: "goBag", label: itemCatalog.goBag.label, emoji: itemCatalog.goBag.emoji, pos: { x: 9, y: 6 } },
  { key: "flashlight", label: itemCatalog.flashlight.label, emoji: itemCatalog.flashlight.emoji, pos: { x: 3, y: 8 } },
  { key: "whistle", label: itemCatalog.whistle.label, emoji: itemCatalog.whistle.emoji, pos: { x: 17, y: 8 } },
];

export function createInitialItems(mapId: MapId = "classroom", difficulty: Difficulty = "normal"): ItemInstance[] {
  const base = mapId === "outdoor" ? outdoorItemsFull : classroomItemsFull;
  if (difficulty === "hard") return base.slice(0, 2);
  return [...base];
}

export function createInitialNpcs(mapId: MapId = "classroom"): NpcInstance[] {
  if (mapId === "outdoor") {
    return [
      { id: "npc_panicked_1", label: "Bystander A", role: "Panicked bystander", pos: { x: 9, y: 4 }, state: "panicked", hp: 80, maxHp: 100 },
      { id: "npc_injured_1", label: "Bystander B", role: "Injured bystander", pos: { x: 13, y: 7 }, state: "injured", hp: 38, maxHp: 100 },
      { id: "npc_trapped_1", label: "Bystander C", role: "Trapped bystander", pos: { x: 7, y: 5 }, state: "trapped", hp: 55, maxHp: 100 },
    ];
  }
  return [
    { id: "npc_panicked_1", label: "Student A", role: "Panicked student", pos: { x: 8, y: 3 }, state: "panicked", hp: 80, maxHp: 100 },
    { id: "npc_injured_1", label: "Student B", role: "Injured student", pos: { x: 11, y: 6 }, state: "injured", hp: 38, maxHp: 100 },
    { id: "npc_trapped_1", label: "Student C", role: "Trapped student", pos: { x: 14, y: 4 }, state: "trapped", hp: 55, maxHp: 100 },
  ];
}

// Zone Logic 
export function getZones(pos: Vec2, mapId: MapId = "classroom"): ZoneFlags {
  if (mapId === "outdoor") {
    const inWindow = (pos.x >= 2 && pos.x <= 6 && pos.y >= 1 && pos.y <= 5) ||
                     (pos.x >= 14 && pos.x <= 18 && pos.y >= 1 && pos.y <= 4);

    const inFallingObject =
      outdoorTrees.some(t => Math.abs(t.x - pos.x) + Math.abs(t.y - pos.y) <= 2) ||
      (pos.y >= 4 && pos.y <= 8 && pos.x >= 7 && pos.x <= 13);

    const nearDesk = outdoorBenches.some(d => Math.abs(d.x - pos.x) + Math.abs(d.y - pos.y) <= 1);

    const inAssembly = pos.x >= 13 && pos.y >= 8;

    const nearMedical = outdoorMedical.some(d =>
      Math.abs(d.x - pos.x) + Math.abs(d.y - pos.y) <= 2
    );

    return { inWindow, inFallingObject, nearDesk, inAssembly, nearMedical };
  }

  // Classroom
  const inWindow =
    (pos.y === 1 && pos.x >= 2 && pos.x <= 17) ||
    (pos.x === 18 && pos.y >= 3 && pos.y <= 12);

  const inFallingObject =
    (pos.y === 2 && pos.x >= 3 && pos.x <= 16) ||
    (pos.y === 4 && pos.x >= 3 && pos.x <= 16) ||
    (pos.y === 6 && pos.x >= 3 && pos.x <= 16) ||
    (pos.y >= 8 && pos.y <= 10 && pos.x >= 7 && pos.x <= 14);

  const nearDesk = deskPositions.some(d => Math.abs(d.x - pos.x) + Math.abs(d.y - pos.y) <= 1);

  const inAssembly = pos.x >= 14 && pos.y >= 10;

  const nearMedical = medicalStations.some(d =>
    Math.abs(d.x - pos.x) + Math.abs(d.y - pos.y) <= 2
  );

  return { inWindow, inFallingObject, nearDesk, inAssembly, nearMedical };
}

// Helpers
export function getDebrisCandidates(mapId: MapId = "classroom") {
  return mapId === "outdoor" ? outdoorDebrisCandidates : debrisSpawnCandidates;
}

export function getActiveMapGrid(mapId: MapId = "classroom") {
  return mapId === "outdoor" ? outdoorMapGrid : mapGrid;
}

export function isBlocked(pos: Vec2, dynamicBlocks: DynamicBlock[] = [], mapId: MapId = "classroom"): boolean {
  if (pos.x < 0 || pos.y < 0 || pos.x >= GRID_W || pos.y >= GRID_H) return true;
  const grid = getActiveMapGrid(mapId);
  if (grid[pos.y][pos.x] === 1) return true;
  return dynamicBlocks.some(block => block.pos.x === pos.x && block.pos.y === pos.y);
}