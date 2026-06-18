import type { NpcState } from "../game/types";

export const NPC_STATE_COLORS: Record<NpcState, string> = {
  panicked:  "#f43f5e",
  injured:   "#fb923c",
  trapped:   "#a78bfa",
  following: "#4ade80",
  evacuated: "#60a5fa",
};

export function npcColor(state: NpcState): string {
  return NPC_STATE_COLORS[state];
}

export function hpColor(hp: number, max: number): string {
  const pct = hp / max;
  if (pct > 0.6) return "#22c55e";
  if (pct > 0.3) return "#f59e0b";
  return "#ef4444";
}
