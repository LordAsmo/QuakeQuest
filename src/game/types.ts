export type Intensity = "calm" | "mild" | "moderate" | "severe" | "post";
export type MapId = "classroom" | "outdoor";
export type Difficulty = "easy" | "normal" | "hard";

export type Vec2 = { x: number; y: number };
export type Facing = "up" | "down" | "left" | "right";

export type ZoneFlags = {
  inWindow: boolean;
  inFallingObject: boolean;
  nearDesk: boolean;
  inAssembly: boolean;
  nearMedical: boolean;
};

export type ItemKey = "firstAid" | "goBag" | "flashlight" | "whistle";

export type ItemInstance = {
  key: ItemKey;
  label: string;
  emoji: string;
  pos: Vec2;
  pickedAt?: number;
};

export type NpcState = "panicked" | "injured" | "trapped" | "following" | "evacuated";

export type NpcInstance = {
  id: string;
  label: string;
  role: string;
  pos: Vec2;
  state: NpcState;
  hp: number;
  maxHp: number;
  rescuedAt?: number;
  treatedAt?: number;
};

export type DynamicBlock = {
  id: string;
  pos: Vec2;
  createdAt: number;
  clearsAt: number;
  kind: "ceiling" | "glass" | "cabinet";
};

export type UsableItemKey = ItemKey;

export type PromptKey =
  | "DROP_COVER_HOLD"
  | "AWAY_FROM_WINDOWS"
  | "WATCH_AFTERSHOCKS"
  | "MOVE_TO_ASSEMBLY"
  | "DONT_GRAB_ITEMS"
  | "PICK_UP_WHEN_SAFE"
  | "ITEM_COLLECTED"
  | "TRAPPED_STAY_CALM"
  | "USE_FIRST_AID"
  | "HELP_NPC"
  | "ESCORT_NPC"
  | "FLASHLIGHT_HINT"
  | "FLASHLIGHT_ON"
  | "FLASHLIGHT_OFF"
  | "WHISTLE_USED"
  | "GOBAG_USED";

export type PromptMessage = {
  key: PromptKey;
  text: string;
};

export type GameSettings = {
  reducedMotion: boolean;
  mapId: MapId;
  difficulty: Difficulty;
};

export type ScoreBreakdown = {
  safety: number;
  items: number;
  rescue: number;
  completion: number;
  bonus: number;
  total: number;
  grade: string;
};

export type EducationCard = {
  title: string;
  body: string;
  verdict: "good" | "warn" | "bad";
};

export type RunEvent =
  | { type: "PROMPT_SHOWN"; key: PromptKey; t: number }
  | { type: "TOOK_COVER"; t: number }
  | { type: "AFTERSHOCK"; t: number }
  | { type: "HIT_RISK_100"; t: number }
  | { type: "ITEM_PICKED"; item: ItemKey; t: number }
  | { type: "ITEM_GRAB_DURING_SHAKING"; item: ItemKey; t: number }
  | { type: "ITEM_USED"; item: ItemKey; t: number; target?: "self" | string }
  | { type: "TRAPPED"; t: number }
  | { type: "FREED"; t: number }
  | { type: "FIRST_AID_USED"; target: "self" | string; t: number }
  | { type: "NPC_ASSISTED"; npcId: string; from: NpcState; to: NpcState; t: number }
  | { type: "NPC_EVACUATED"; npcId: string; t: number }
  | { type: "DEBRIS_FALL"; blockId: string; at: Vec2; t: number }
  | { type: "DEBRIS_CLEARED"; blockId: string; at: Vec2; t: number }
  | { type: "GLASS_HIT"; t: number };

export type RunResult = {
  endedAt: number;
  finalRisk: number;
  events: RunEvent[];
  tips: string[];
  outcome: "success" | "fail";
  inventory: ItemKey[];
  score: ScoreBreakdown;
  rescuedCount: number;
  education: EducationCard[];
};
