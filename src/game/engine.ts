import {
  AFTERSHOCK_CHECK_EVERY_S,
  AFTERSHOCK_DURATION_S,
  AFTERSHOCK_PROB,
  DEBRIS_MAX_DURATION_S,
  DEBRIS_MIN_DURATION_S,
  DEBRIS_SPAWN_CHECK_S,
  DEBRIS_SPAWN_PROB_MODERATE,
  DEBRIS_SPAWN_PROB_SEVERE,
  DIFFICULTY_DEBRIS_MAX,
  DIFFICULTY_DEBRIS_MULT,
  GRID_H,
  GRID_W,
  MAX_AFTERSHOCKS,
  PICKUP_COOLDOWN_S,
  PROMPT_COOLDOWN_S,
  RUN_TOTAL_S,
  TRAP_DURATION_S,
  TRAP_DURATION_WITH_WHISTLE_S,
} from "./constants";
import type {
  Difficulty,
  DynamicBlock,
  EducationCard,
  Facing,
  GameSettings,
  Intensity,
  ItemInstance,
  ItemKey,
  MapId,
  NpcInstance,
  NpcState,
  PromptKey,
  RunEvent,
  RunResult,
  UsableItemKey,
  Vec2,
} from "./types";
import {
  createInitialItems,
  createInitialNpcs,
  getDebrisCandidates,
  getZones,
  isBlocked,
} from "./map";
import {
  applyRisk,
  buildEducationCards,
  computePickupRisk,
  computeScore,
  getIntensity,
} from "./rules";
import { getPromptByKey, pickPrompt } from "./prompts";

export type GamePhase = "home" | "playing" | "paused" | "ended";

export type GameState = {
  phase: GamePhase;
  t: number;
  pos: Vec2;
  facing: Facing;
  risk: number;
  hp: number;
  maxHp: number;
  intensity: Intensity;
  takingCover: boolean;
  isAftershockPhase: boolean;
  aftershockEndsAt: number | null;
  lastAftershockCheckAt: number;
  aftershockCount: number;
  dynamicBlocks: DynamicBlock[];
  shatteredGlassTiles: Vec2[];
  lastDebrisCheckAt: number;
  lastPromptAt: Partial<Record<PromptKey, number>>;
  prompt: { key: PromptKey; text: string } | null;
  events: RunEvent[];
  items: ItemInstance[];
  inventory: ItemKey[];
  npcs: NpcInstance[];
  rescuedCount: number;
  lastPickupAt: number;
  lightsOut: boolean;
  flashlightOn: boolean;
  goBagUsedAt: number | null;
  trappedUntil: number | null;
  utilityMenuOpen: boolean;
  settings: GameSettings;
  result: RunResult | null;
};

export type InputState = {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  cover: boolean;
  pickup: boolean;
  interact: boolean;
  useFirstAid: boolean;
  utilityMenu: boolean;
  quickUseSlot: 1 | 2 | 3 | 4 | null;
  useSelectedItem: UsableItemKey | null;
};

export function createInitialState(settings?: Partial<GameSettings>): GameState {
  const mapId: MapId = settings?.mapId ?? "classroom";
  const difficulty: Difficulty = settings?.difficulty ?? "normal";
  const startPos: Vec2 = mapId === "outdoor" ? { x: 2, y: 7 } : { x: 2, y: 2 };
  return {
    phase: "home",
    t: 0,
    pos: startPos,
    facing: "right",
    risk: 4,
    hp: 100,
    maxHp: 100,
    intensity: "calm",
    takingCover: false,
    isAftershockPhase: false,
    aftershockEndsAt: null,
    lastAftershockCheckAt: 0,
    aftershockCount: 0,
    dynamicBlocks: [],
    shatteredGlassTiles: [],
    lastDebrisCheckAt: 0,
    lastPromptAt: {},
    prompt: null,
    events: [],
    items: createInitialItems(mapId, difficulty),
    inventory: [],
    npcs: createInitialNpcs(mapId),
    rescuedCount: 0,
    lastPickupAt: -999,
    lightsOut: false,
    flashlightOn: false,
    goBagUsedAt: null,
    trappedUntil: null,
    utilityMenuOpen: false,
    settings: { reducedMotion: false, mapId, difficulty, ...settings },
    result: null,
  };
}

function buildTips(events: RunEvent[], rescuedCount: number): string[] {
  const tips: string[] = [];

  if (events.some((e) => e.type === "PROMPT_SHOWN" && e.key === "AWAY_FROM_WINDOWS")) {
    tips.push("Stay away from windows during shaking because glass can shatter.");
  }
  if (events.some((e) => e.type === "TOOK_COVER")) {
    tips.push("Drop, cover, and hold on under sturdy furniture instead of running mid-shake.");
  }
  if (events.some((e) => e.type === "AFTERSHOCK")) {
    tips.push("Aftershocks can follow the main quake, so stay ready to cover again.");
  }
  if (events.some((e) => e.type === "TRAPPED")) {
    tips.push("If debris traps you, protect your airway, stay still, and signal for help with a whistle if you have one.");
  }
  if (events.some((e) => e.type === "DEBRIS_FALL")) {
    tips.push("Falling debris can block routes during strong shaking, so evacuation paths may change.");
  }
  if (events.some((e) => e.type === "ITEM_GRAB_DURING_SHAKING")) {
    tips.push("Avoid grabbing belongings during strong shaking unless an item is immediately at hand and safe to take.");
  }
  if (events.some((e) => e.type === "FIRST_AID_USED")) {
    tips.push("First aid is most useful after the strongest shaking when you can safely assess injuries.");
  }
  if (events.some((e) => e.type === "ITEM_USED" && e.item === "flashlight")) {
    tips.push("A flashlight is useful after a blackout because it restores visibility and helps you navigate safely.");
  }
  if (events.some((e) => e.type === "ITEM_USED" && e.item === "goBag")) {
    tips.push("A go bag helps you stay prepared for evacuation once the main shaking eases.");
  }
  if (events.some((e) => e.type === "ITEM_USED" && e.item === "whistle")) {
    tips.push("A whistle can help calm a panicked survivor or signal while trapped.");
  }
  if (rescuedCount > 0) {
    tips.push("Rescue others only after securing yourself and when the path to the assembly area is safe.");
  }

  tips.push("Once shaking stops, move carefully to the assembly area and watch for hazards.");
  return tips.slice(0, 8);
}

function manhattan(a: Vec2, b: Vec2): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function getPickupCandidate(items: ItemInstance[], pos: Vec2): ItemInstance | null {
  return (
    items
      .filter((item) => item.pickedAt === undefined)
      .sort((a, b) => {
        const da = manhattan(a.pos, pos);
        const db = manhattan(b.pos, pos);
        if (da !== db) return da - db;
        if (a.key === "firstAid" && b.key !== "firstAid") return -1;
        if (b.key === "firstAid" && a.key !== "firstAid") return 1;
        return 0;
      })
      .find((item) => manhattan(item.pos, pos) <= 2) ?? null
  );
}

function npcPriority(state: NpcState): number {
  switch (state) {
    case "trapped":
      return 0;
    case "injured":
      return 1;
    case "panicked":
      return 2;
    case "following":
      return 3;
    case "evacuated":
      return 4;
    default:
      return 5;
  }
}

function getInteractableNpc(npcs: NpcInstance[], pos: Vec2): NpcInstance | null {
  const candidates = npcs
    .filter((npc) => npc.state !== "evacuated" && manhattan(npc.pos, pos) <= 2)
    .sort((a, b) => {
      const da = manhattan(a.pos, pos);
      const db = manhattan(b.pos, pos);
      if (da !== db) return da - db;
      return npcPriority(a.state) - npcPriority(b.state);
    });

  return candidates[0] ?? null;
}

function getNearNpcState(
  npc: NpcInstance | null
): "none" | "panicked" | "injured" | "trapped" | "following" {
  if (!npc) return "none";
  if (npc.state === "panicked") return "panicked";
  if (npc.state === "injured") return "injured";
  if (npc.state === "trapped") return "trapped";
  if (npc.state === "following") return "following";
  return "none";
}

function buildEducation(result: {
  outcome: "success" | "fail";
  finalRisk: number;
  rescuedCount: number;
  events: RunEvent[];
}): EducationCard[] {
  const movedDuringSevere =
    result.events.some((e) => e.type === "ITEM_GRAB_DURING_SHAKING") ||
    result.finalRisk >= 75;

  return buildEducationCards({
    outcome: result.outcome,
    finalRisk: result.finalRisk,
    rescuedCount: result.rescuedCount,
    usedFirstAid: result.events.some((e) => e.type === "FIRST_AID_USED"),
    movedDuringSevere,
    tookCover: result.events.some((e) => e.type === "TOOK_COVER"),
    stayedNearWindows: result.events.some(
      (e) => e.type === "PROMPT_SHOWN" && e.key === "AWAY_FROM_WINDOWS"
    ),
    ignoredNpcHelp:
      result.rescuedCount === 0 &&
      result.events.some(
        (e) =>
          e.type === "PROMPT_SHOWN" &&
          (e.key === "HELP_NPC" || e.key === "USE_FIRST_AID")
      ),
  });
}

// Glass system (window break points). Keep sources map-specific and within the grid.
const CLASSROOM_GLASS_SOURCE_TILES: Vec2[] = [
  { x: 7, y: 1 },
  { x: 8, y: 1 },
  { x: 14, y: 2 },
  { x: 15, y: 2 },
  { x: 18, y: 9 },
];

const OUTDOOR_GLASS_SOURCE_TILES: Vec2[] = [
  { x: 4, y: 5 },
  { x: 14, y: 4 },
  { x: 18, y: 4 },
];

function getGlassSourceTiles(mapId: MapId): Vec2[] {
  return mapId === "outdoor" ? OUTDOOR_GLASS_SOURCE_TILES : CLASSROOM_GLASS_SOURCE_TILES;
}

function randomBlockDuration() {
  return (
    DEBRIS_MIN_DURATION_S +
    Math.random() * (DEBRIS_MAX_DURATION_S - DEBRIS_MIN_DURATION_S)
  );
}

function trySpawnDebris(
  state: GameState,
  t: number,
  intensity: Intensity
): DynamicBlock | null {
  const diff = state.settings.difficulty ?? "normal";
  const mult = DIFFICULTY_DEBRIS_MULT[diff] ?? 1;
  const baseChance =
    intensity === "severe"
      ? DEBRIS_SPAWN_PROB_SEVERE
      : intensity === "moderate"
        ? DEBRIS_SPAWN_PROB_MODERATE
        : 0;
  const chance = baseChance * mult;

  if (chance === 0 || Math.random() >= chance) return null;

  const mapId = state.settings.mapId ?? "classroom";
  const blockedPositions = new Set(
    state.dynamicBlocks.map((b) => `${b.pos.x},${b.pos.y}`)
  );
  blockedPositions.add(`${state.pos.x},${state.pos.y}`);
  state.npcs.forEach((npc) => blockedPositions.add(`${npc.pos.x},${npc.pos.y}`));
  state.items
    .filter((item) => item.pickedAt === undefined)
    .forEach((item) => blockedPositions.add(`${item.pos.x},${item.pos.y}`));

  const candidates = getDebrisCandidates(mapId).filter(({ pos }) => {
    const key = `${pos.x},${pos.y}`;
    if (blockedPositions.has(key)) return false;
    const zones = getZones(pos, mapId);
    // Without this check, older candidate points could spawn debris on normal black floor tiles.
    if (!zones.inFallingObject) return false;
    if (zones.inAssembly || zones.nearMedical) return false;
    return !isBlocked(pos, state.dynamicBlocks, mapId);
  });

  if (candidates.length === 0) return null;

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  return {
    id: `debris_${Math.round(t * 10)}_${chosen.pos.x}_${chosen.pos.y}`,
    pos: { ...chosen.pos },
    createdAt: t,
    clearsAt: t + randomBlockDuration(),
    kind: chosen.kind,
  };
}

export function endRun(state: GameState, outcome: "success" | "fail"): GameState {
  const resultBase = {
    outcome,
    finalRisk: state.risk,
    rescuedCount: state.rescuedCount,
    events: state.events,
  };

  const result: RunResult = {
    endedAt: state.t,
    finalRisk: state.risk,
    events: state.events,
    tips: buildTips(state.events, state.rescuedCount),
    outcome,
    inventory: state.inventory,
    rescuedCount: state.rescuedCount,
    score: computeScore(
      outcome,
      state.risk,
      state.inventory,
      state.t,
      state.rescuedCount,
      state.events
    ),
    education: buildEducation(resultBase),
  };

  return { ...state, phase: "ended", result, prompt: null };
}

function sameTile(a: Vec2, b: Vec2) {
  return a.x === b.x && a.y === b.y;
}

function hasTile(list: Vec2[], pos: Vec2) {
  return list.some(t => sameTile(t, pos));
}

function uniqueTiles(list: Vec2[]) {
  const seen = new Set<string>();
  return list.filter(t => {
    const key = `${t.x},${t.y}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function stepGame(state: GameState, input: InputState, dt: number): GameState {
  if (state.phase !== "playing") return state;

  const t = state.t + dt;

  let intensity = getIntensity(t);
  let isAftershockPhase = state.isAftershockPhase;
  let aftershockEndsAt = state.aftershockEndsAt ?? null;
  let lastAftershockCheckAt = state.lastAftershockCheckAt;
  let aftershockCount = state.aftershockCount;

  const lightsOut = state.lightsOut || t >= 60;
  let flashlightOn = state.flashlightOn && lightsOut;
  let goBagUsedAt = state.goBagUsedAt;
  let utilityMenuOpen = state.utilityMenuOpen;
  let dynamicBlocks = state.dynamicBlocks.map((block) => ({ ...block }));
  let shatteredGlassTiles = [...state.shatteredGlassTiles];
  let lastDebrisCheckAt = state.lastDebrisCheckAt;
  let events: RunEvent[] = [...state.events];

  if (intensity === "post" && aftershockCount < MAX_AFTERSHOCKS) {
    if (t - lastAftershockCheckAt >= AFTERSHOCK_CHECK_EVERY_S) {
      lastAftershockCheckAt = t;
      if (!isAftershockPhase && Math.random() < AFTERSHOCK_PROB) {
        isAftershockPhase = true;
        aftershockEndsAt = t + AFTERSHOCK_DURATION_S;
        aftershockCount += 1;
      }
    }
  }

  if (isAftershockPhase && aftershockEndsAt !== null && t >= aftershockEndsAt) {
    isAftershockPhase = false;
    aftershockEndsAt = null;
  }

  if (isAftershockPhase) intensity = "mild";

  const stillActive: DynamicBlock[] = [];
  for (const block of dynamicBlocks) {
    if (t < block.clearsAt) {
      stillActive.push(block);
    } else {
      events.push({ type: "DEBRIS_CLEARED", blockId: block.id, at: block.pos, t });
    }
  }
  dynamicBlocks = stillActive;

  const debrisMax = DIFFICULTY_DEBRIS_MAX[state.settings.difficulty ?? "normal"] ?? 6;
  if (
    (intensity === "moderate" || intensity === "severe") &&
    dynamicBlocks.length < debrisMax
  ) {
    if (t - lastDebrisCheckAt >= DEBRIS_SPAWN_CHECK_S) {
      lastDebrisCheckAt = t;
      const spawned = trySpawnDebris({ ...state, dynamicBlocks, events }, t, intensity);
      if (spawned) {
        dynamicBlocks.push(spawned);
        events.push({ type: "DEBRIS_FALL", blockId: spawned.id, at: spawned.pos, t });
      }
    }
  }

  const trappedBefore = state.trappedUntil !== null && state.trappedUntil > state.t;
  let trappedUntil = trappedBefore ? state.trappedUntil : null;

  const next = { ...state.pos };
  let facing: Facing = state.facing;

  if (!trappedBefore) {
    if (input.up) {
      next.y -= 1;
      facing = "up";
    } else if (input.down) {
      next.y += 1;
      facing = "down";
    } else if (input.left) {
      next.x -= 1;
      facing = "left";
    } else if (input.right) {
      next.x += 1;
      facing = "right";
    }
  }

  const mapId = state.settings.mapId ?? "classroom";
  const isGlassBlocked = hasTile(shatteredGlassTiles, next);
  const pos =
    isBlocked(next, dynamicBlocks, mapId) || isGlassBlocked
      ? state.pos
      : next;
  const zones = getZones(pos, mapId);
  const moving = pos.x !== state.pos.x || pos.y !== state.pos.y;
  const takingCover = Boolean(input.cover && zones.nearDesk && !trappedBefore);

  if (takingCover && !state.takingCover) events.push({ type: "TOOK_COVER", t });
  if (isAftershockPhase && !state.isAftershockPhase) events.push({ type: "AFTERSHOCK", t });

  if (
    state.trappedUntil !== null &&
    state.trappedUntil > state.t &&
    !(trappedUntil !== null && trappedUntil > t)
  ) {
    events.push({ type: "FREED", t });
  }

  if (
    !trappedBefore &&
    (intensity === "moderate" || intensity === "severe") &&
    zones.inFallingObject &&
    !takingCover
  ) {
    let trapChance = intensity === "severe" ? 0.018 : 0.006;

    if (goBagUsedAt !== null) {
      trapChance *= 0.5;
    }

    if (Math.random() < trapChance) {
      trappedUntil =
        t + (state.inventory.includes("whistle") ? TRAP_DURATION_WITH_WHISTLE_S : TRAP_DURATION_S);
      events.push({ type: "TRAPPED", t });
    }
  }

  let items = state.items.map((item) => ({ ...item }));
  let inventory = [...state.inventory];
  let npcs = state.npcs.map((npc) => ({ ...npc }));
  let rescuedCount = state.rescuedCount;

  const trappedNow = trappedUntil !== null && trappedUntil > t;
  const isLowVisibility = lightsOut && !flashlightOn && !zones.inAssembly;

  let hp = state.hp;
  const maxHp = state.maxHp;

  let risk = applyRisk(
    state.risk,
    dt,
    intensity,
    zones,
    takingCover,
    moving,
    trappedNow,
    isLowVisibility
  );

  const nearDynamicBlock = dynamicBlocks.some((block) => manhattan(block.pos, pos) <= 1);
  if (nearDynamicBlock && intensity !== "calm") {
    risk = Math.min(100, risk + dt * (intensity === "severe" ? 0.45 : 0.22));
  }

  if (goBagUsedAt !== null && (intensity === "post" || intensity === "calm")) {
    risk = Math.max(0, risk - dt * 0.4);
    if (moving) {
      risk = Math.max(0, risk - dt * 0.25);
    }
  }

  if (intensity === "severe") {
    if (Math.random() < 0.03) {
      const glassSources = getGlassSourceTiles(mapId);
      const source = glassSources[Math.floor(Math.random() * glassSources.length)];

      const spread: Vec2[] = [
        source,
        { x: source.x + 1, y: source.y },
        { x: source.x - 1, y: source.y },
        { x: source.x, y: source.y + 1 },
        { x: source.x, y: source.y - 1 },
      ].filter(
        (p) =>
          p.x >= 0 &&
          p.y >= 0 &&
          p.x < GRID_W &&
          p.y < GRID_H &&
          !isBlocked(p, dynamicBlocks, mapId)
      );

      const isProtected = takingCover && zones.nearDesk;

      for (const tile of spread) {
        // DIRECT HIT
        if (tile.x === pos.x && tile.y === pos.y) {
          if (!isProtected) {
            risk = Math.min(100, risk + 35);
            events.push({ type: "GLASS_HIT", t });
          }
        }

        // NEAR HIT (Manhattan distance = 1)
        if (Math.abs(tile.x - pos.x) + Math.abs(tile.y - pos.y) === 1) {
          if (!isProtected) {
            risk = Math.min(100, risk + 10);
          }
        }
      }

      shatteredGlassTiles = uniqueTiles([...shatteredGlassTiles, ...spread]);
    }
  }

  // Player HP
  if (!takingCover) {
    if (intensity === "mild" && moving) hp -= dt * 1.2;
    if (intensity === "moderate") hp -= dt * (moving ? 3.8 : 2.0);
    if (intensity === "severe") hp -= dt * (moving ? 6.8 : 4.2);
  } else {
    if (intensity === "moderate") hp -= dt * 0.5;
    if (intensity === "severe") hp -= dt * 1.1;
  }

  if (nearDynamicBlock && intensity !== "calm") {
    hp -= dt * (intensity === "severe" ? 2.4 : 1.1);
  }

  if (zones.nearMedical && (intensity === "calm" || intensity === "post")) {
    hp += dt * 7.5;
  } else if (zones.nearMedical && takingCover) {
    hp += dt * 3.5;
  }

  hp = Math.max(0, Math.min(maxHp, hp));

  // NPC HP
  npcs = npcs.map((npc) => {
    if (npc.state === "evacuated") return npc;

    let nextHp = npc.hp;

    if (npc.state === "injured") {
      nextHp -= dt * 2.2;
    } else if (npc.state === "trapped") {
      nextHp -= dt * 1.2;
    }

    if (npc.state === "following" && zones.inAssembly) {
      nextHp = Math.min(npc.maxHp, nextHp + dt * 4);
    }

    nextHp = Math.max(0, Math.min(npc.maxHp, nextHp));
    return { ...npc, hp: nextHp };
  });

  let lastPickupAt = state.lastPickupAt;
  let forcedPrompt: { key: PromptKey; text: string } | null = null;

  const pickupCandidate = getPickupCandidate(items, pos);
  if (input.pickup && pickupCandidate && t - lastPickupAt >= PICKUP_COOLDOWN_S) {
    lastPickupAt = t;
    inventory.push(pickupCandidate.key);

    items = items.map((item) =>
      item.pos.x === pickupCandidate.pos.x &&
      item.pos.y === pickupCandidate.pos.y &&
      item.pickedAt === undefined
        ? { ...item, pickedAt: t }
        : item
    );

    events.push({ type: "ITEM_PICKED", item: pickupCandidate.key, t });

    if (intensity === "mild" || intensity === "moderate" || intensity === "severe") {
      risk = Math.min(
        100,
        risk + computePickupRisk(intensity, zones, takingCover, pickupCandidate.key)
      );
      events.push({ type: "ITEM_GRAB_DURING_SHAKING", item: pickupCandidate.key, t });
    } else if (pickupCandidate.key === "firstAid") {
      risk = Math.max(0, risk - 8);
    }

    forcedPrompt = getPromptByKey("ITEM_COLLECTED");
  }

  let nearbyNpc = getInteractableNpc(npcs, pos);
  utilityMenuOpen = input.utilityMenu && inventory.length > 0;

  const consumeInventoryItem = (key: ItemKey) => {
    const idx = inventory.indexOf(key);
    if (idx >= 0) {
      inventory = inventory.filter((_, i) => i !== idx);
    }
  };

  const useChosenItem = (selectedItem: UsableItemKey | null) => {
    if (!selectedItem || !inventory.includes(selectedItem)) return;

    if (selectedItem === "flashlight") {
      if (!lightsOut) {
        forcedPrompt = {
          key: "FLASHLIGHT_HINT",
          text: "The flashlight is more useful after a blackout.",
        };
        return;
      }

      flashlightOn = !flashlightOn;
      events.push({ type: "ITEM_USED", item: "flashlight", target: "self", t });
      forcedPrompt = getPromptByKey(flashlightOn ? "FLASHLIGHT_ON" : "FLASHLIGHT_OFF");
      utilityMenuOpen = false;
      return;
    }

    if (selectedItem === "whistle") {
      if (trappedNow) {
        trappedUntil = Math.min(trappedUntil ?? t, t + 0.8);
        risk = Math.max(0, risk - 3);
        events.push({ type: "ITEM_USED", item: "whistle", target: "self", t });
        forcedPrompt = {
          key: "WHISTLE_USED",
          text: "Whistle blown. Stay calm and wait for help."
        };
        utilityMenuOpen = false;
        return;
      }

      const panickedNpc = nearbyNpc?.state === "panicked" ? nearbyNpc : null;
      if (panickedNpc && intensity !== "severe") {
        npcs = npcs.map((npc) =>
          npc.id === panickedNpc.id
            ? { ...npc, state: "following", rescuedAt: t }
            : npc
        );

        events.push({ type: "ITEM_USED", item: "whistle", target: panickedNpc.id, t });
        events.push({
          type: "NPC_ASSISTED",
          npcId: panickedNpc.id,
          from: "panicked",
          to: "following",
          t,
        });

        forcedPrompt = {
          key: "ESCORT_NPC",
          text: "The whistle calmed the survivor. Lead them to the assembly area."
        };
        utilityMenuOpen = false;
        return;
      }

      forcedPrompt = {
        key: "WHISTLE_USED",
        text: "Use the whistle when trapped or to calm a nearby panicked survivor.",
      };
      return;
    }

    if (selectedItem === "goBag") {
      if ((intensity === "post" || intensity === "calm") && goBagUsedAt === null) {
        goBagUsedAt = t;
        risk = Math.max(0, risk - 6);
        events.push({ type: "ITEM_USED", item: "goBag", target: "self", t });
        forcedPrompt = {
          key: "GOBAG_USED",
          text: "Go bag secured. Evacuation is safer now."
        };
        utilityMenuOpen = false;
        return;
      }

      forcedPrompt = {
        key: "GOBAG_USED",
        text: "Use the go bag after the strongest shaking to help with evacuation.",
      };
      return;
    }

    if (selectedItem === "firstAid") {
      const injuredNpcNearby = npcs.find(
        (npc) => npc.state === "injured" && manhattan(npc.pos, pos) <= 2
      );

      if (injuredNpcNearby) {
        if (intensity === "severe" || trappedNow) {
          forcedPrompt = {
            key: "USE_FIRST_AID",
            text: "Too dangerous to treat this injured survivor right now. Cover first or wait for shaking to ease.",
          };
          return;
        }

        npcs = npcs.map((npc) =>
          npc.id === injuredNpcNearby.id
            ? {
                ...npc,
                state: "following",
                treatedAt: t,
                hp: Math.min(npc.maxHp, npc.hp + 35),
              }
            : npc
        );

        events.push({ type: "ITEM_USED", item: "firstAid", target: injuredNpcNearby.id, t });
        events.push({ type: "FIRST_AID_USED", target: injuredNpcNearby.id, t });
        events.push({
          type: "NPC_ASSISTED",
          npcId: injuredNpcNearby.id,
          from: "injured",
          to: "following",
          t,
        });

        consumeInventoryItem("firstAid");
        forcedPrompt = getPromptByKey("ESCORT_NPC");
        utilityMenuOpen = false;
        return;
      }

      const selfHealHp =
        intensity === "calm" || intensity === "post"
          ? 28
          : intensity === "mild"
            ? 20
            : intensity === "moderate"
              ? takingCover || zones.nearMedical
                ? 14
                : 8
              : takingCover
                ? 10
                : 0;

      const selfHealRisk =
        intensity === "calm" || intensity === "post"
          ? 14
          : intensity === "mild"
            ? 10
            : intensity === "moderate"
              ? takingCover || zones.nearMedical
                ? 7
                : 4
              : takingCover
                ? 5
                : 0;

      if ((risk > 0 || hp < maxHp) && selfHealHp > 0) {
        hp = Math.min(maxHp, hp + selfHealHp);
        risk = Math.max(0, risk - selfHealRisk);
        events.push({ type: "ITEM_USED", item: "firstAid", target: "self", t });
        events.push({ type: "FIRST_AID_USED", target: "self", t });
        consumeInventoryItem("firstAid");
        forcedPrompt = {
          key: "ITEM_COLLECTED",
          text:
            selfHealHp >= 20
              ? "First aid applied. Health and stability improved."
              : "Quick first aid used. Stay covered until it is safer.",
        };
        utilityMenuOpen = false;
        return;
      }

      forcedPrompt = {
        key: "USE_FIRST_AID",
        text: "No injured survivor nearby. Use first aid on yourself only when needed.",
      };
      return;
    }
  };

  const quickSlotToItem: Record<1 | 2 | 3 | 4, ItemKey> = {
    1: "firstAid",
    2: "flashlight",
    3: "whistle",
    4: "goBag",
  };

  if (input.quickUseSlot) {
    useChosenItem(quickSlotToItem[input.quickUseSlot]);
  } else if (input.useSelectedItem) {
    useChosenItem(input.useSelectedItem);
  } else if (input.useFirstAid && inventory.includes("firstAid")) {
    useChosenItem("firstAid");
  }

  // Item use can change NPC state, so refresh the interact target before processing F.
  nearbyNpc = getInteractableNpc(npcs, pos);

  if (input.interact && nearbyNpc) {
    if (nearbyNpc.state === "panicked") {
      forcedPrompt = {
        key: "HELP_NPC",
        text: "This survivor is panicking. Use the whistle nearby to calm them."
      };
    } else if (nearbyNpc.state === "trapped" && intensity !== "severe") {
      npcs = npcs.map((npc) =>
        npc.id === nearbyNpc.id
          ? { ...npc, state: "following", rescuedAt: t }
          : npc
      );

      events.push({
        type: "NPC_ASSISTED",
        npcId: nearbyNpc.id,
        from: "trapped",
        to: "following",
        t,
      });

      forcedPrompt = getPromptByKey("ESCORT_NPC");
    } else if (nearbyNpc.state === "trapped" && intensity === "severe") {
      forcedPrompt = {
        key: "HELP_NPC",
        text: "Too dangerous to free this trapped survivor during severe shaking."
      };
    } else if (nearbyNpc.state === "injured") {
      forcedPrompt = {
        key: "USE_FIRST_AID",
        text: "This survivor is injured. Use first aid nearby to stabilize them.",
      };
    }
  }

  const previousPlayerPos = state.pos;
  npcs = npcs.map((npc) => {
    if (npc.state === "following") {
      const dist = manhattan(npc.pos, previousPlayerPos);
      if (dist <= 3) {
        return { ...npc, pos: { ...previousPlayerPos } };
      }
    }
    return npc;
  });

  if (zones.inAssembly) {
    npcs = npcs.map((npc) => {
      if (npc.state === "following") {
        rescuedCount += 1;
        events.push({ type: "NPC_EVACUATED", npcId: npc.id, t });
        return { ...npc, state: "evacuated", pos: { ...pos } };
      }
      return npc;
    });
  }

  const prompt =
    forcedPrompt ??
    pickPrompt({
      t,
      intensity,
      zones,
      takingCover,
      isAftershockPhase,
      isTrapped: trappedNow,
      lightsOut,
      flashlightOn,
      hasFlashlight: inventory.includes("flashlight"),
      itemUnderPlayer: getPickupCandidate(items, pos)?.key ?? null,
      nearNpcState: getNearNpcState(getInteractableNpc(npcs, pos)),
      lastShownAt: state.lastPromptAt,
      cooldownS: PROMPT_COOLDOWN_S,
    });

  const lastPromptAt = { ...state.lastPromptAt };
  if (prompt) {
    lastPromptAt[prompt.key] = t;
    events.push({ type: "PROMPT_SHOWN", key: prompt.key, t });
  }

  const nextState: GameState = {
    ...state,
    t,
    pos,
    facing,
    risk,
    hp,
    maxHp,
    intensity,
    takingCover,
    isAftershockPhase,
    aftershockEndsAt,
    lastAftershockCheckAt,
    aftershockCount,
    dynamicBlocks,
    shatteredGlassTiles,
    lastDebrisCheckAt,
    lastPromptAt,
    prompt: prompt ?? null,
    events,
    items,
    inventory,
    npcs,
    rescuedCount,
    lastPickupAt,
    lightsOut,
    flashlightOn,
    goBagUsedAt,
    trappedUntil,
    utilityMenuOpen,
    settings: state.settings,
    result: state.result,
    phase: state.phase,
  };

  if (risk >= 100) {
    return endRun(
      {
        ...nextState,
        events: [...events, { type: "HIT_RISK_100", t }],
        prompt: null,
      },
      "fail"
    );
  }

  if (hp <= 0) {
    return endRun({ ...nextState, prompt: null }, "fail");
  }

  if (t >= RUN_TOTAL_S) {
    const outcome = zones.inAssembly && risk < 70 ? "success" : "fail";
    return endRun({ ...nextState, prompt: null }, outcome);
  }

  return nextState;
}