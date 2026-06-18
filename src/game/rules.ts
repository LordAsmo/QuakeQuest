import { clamp } from "../utils/clamp";
import { itemCatalog } from "./map";
import type { EducationCard, Intensity, ItemKey, ScoreBreakdown, ZoneFlags, RunEvent } from "./types";

export function getIntensity(t: number): Intensity {
  if (t < 8) return "calm";
  if (t < 18) return "mild";
  if (t < 38) return "moderate";
  if (t < 55) return "severe";
  return "post";
}

export function computeRiskDeltaPerSecond(
  intensity: Intensity,
  zones: ZoneFlags,
  takingCover: boolean,
  moving: boolean,
  trapped: boolean,
  isLowVisibility: boolean
): number {
  if (trapped) return 1.1;

  let delta =
    intensity === "mild" ? 0.18 :
    intensity === "moderate" ? 0.58 :
    intensity === "severe" ? 1.12 :
    intensity === "post" ? -0.14 :
    -0.06;

  if (zones.inWindow) delta += intensity === "severe" ? 1.25 : 0.6;
  if (zones.inFallingObject) delta += intensity === "severe" ? 1.8 : intensity === "moderate" ? 1.0 : 0.45;
  if (moving) delta += intensity === "mild" ? 0.12 : intensity === "moderate" ? 0.42 : intensity === "severe" ? 0.95 : 0.08;
  if (takingCover && zones.nearDesk) delta -= intensity === "severe" ? 1.5 : intensity === "moderate" ? 0.95 : 0.4;
  if (zones.inAssembly && (intensity === "post" || intensity === "calm")) delta -= 0.22;
  if (zones.nearMedical && intensity === "post") delta -= 0.08;
  if (isLowVisibility) delta += 0.12;
  return delta;
}

export function applyRisk(current: number, dt: number, intensity: Intensity, zones: ZoneFlags, takingCover: boolean, moving: boolean, trapped: boolean, isLowVisibility: boolean) {
  const perSec = computeRiskDeltaPerSecond(intensity, zones, takingCover, moving, trapped, isLowVisibility);
  return clamp(current + perSec * dt, 0, 100);
}

export function computePickupRisk(intensity: Intensity, zones: ZoneFlags, takingCover: boolean, item: ItemKey): number {
  let cost = intensity === "mild" ? 2 : intensity === "moderate" ? 5 : intensity === "severe" ? 9 : 0;
  if (zones.inFallingObject) cost += 4;
  if (zones.inWindow) cost += 2;
  if (takingCover) cost = Math.max(0, cost - 1);
  if (item === "firstAid") cost -= 1;
  return Math.max(0, cost);
}

// export function computeScore(outcome: "success" | "fail", finalRisk: number, inventory: ItemKey[], endedAt: number, rescuedCount: number): ScoreBreakdown {
//   const safety = Math.max(0, Math.round(38 - finalRisk * 0.28));
//   const items = inventory.reduce((sum, item) => sum + itemCatalog[item].points, 0);
//   const rescue = rescuedCount * 12;
//   const completion = outcome === "success" ? Math.max(20, Math.round(30 - Math.max(0, endedAt - 70) * 0.4)) : 0;
//   const bonus = outcome === "success" && inventory.length >= 3 ? 6 : 0;
//   const total = clamp(safety + items + rescue + completion + bonus, 0, 100);
//   const grade = total >= 95 ? "A+" : total >= 85 ? "A" : total >= 75 ? "B" : total >= 65 ? "C" : total >= 55 ? "D" : "F";
//   return { safety, items, rescue, completion, bonus, total, grade };
// }

export function computeScore(
  outcome: "success" | "fail",
  finalRisk: number,
  inventory: ItemKey[],
  endedAt: number,
  rescuedCount: number,
  events: RunEvent[] = []
): ScoreBreakdown {
  // 35 pts max: safety performance
  const safety = clamp(Math.round(35 - finalRisk * 0.35), 0, 35);

  // Count collected OR used items, not only final inventory
  const collectedOrUsedItems = new Set<ItemKey>(inventory);

  events.forEach((event) => {
    if (
      (event.type === "ITEM_PICKED" || event.type === "ITEM_USED") &&
      "item" in event
    ) {
      collectedOrUsedItems.add(event.item);
    }
  });

  const collectedItemList = Array.from(collectedOrUsedItems);

  // 20 pts max: emergency supplies
  const itemRaw = collectedItemList.reduce(
    (sum, item) => sum + itemCatalog[item].points,
    0
  );

  const maxItemRaw =
    itemCatalog.firstAid.points +
    itemCatalog.goBag.points +
    itemCatalog.flashlight.points +
    itemCatalog.whistle.points;

  const items = clamp(Math.round((itemRaw / maxItemRaw) * 20), 0, 20);

  // 20 pts max: rescue operations
  const rescue = clamp(rescuedCount * 10, 0, 20);

  // 20 pts max: mission completion
  const completion = outcome === "success" ? 20 : 0;

  // 5 pts max: bonus
  const bonus =
    outcome === "success" &&
    finalRisk < 70 &&
    rescuedCount >= 2 &&
    collectedItemList.length >= 3
      ? 5
      : 0;

  const total = clamp(safety + items + rescue + completion + bonus, 0, 100);

  const grade =
    total >= 95 ? "A+" :
    total >= 85 ? "A" :
    total >= 75 ? "B" :
    total >= 65 ? "C" :
    total >= 55 ? "D" :
    "F";

  return { safety, items, rescue, completion, bonus, total, grade };
}

export function buildEducationCards(args: {
  outcome: "success" | "fail";
  finalRisk: number;
  rescuedCount: number;
  usedFirstAid: boolean;
  movedDuringSevere: boolean;
  tookCover: boolean;
  stayedNearWindows: boolean;
  ignoredNpcHelp: boolean;
}): EducationCard[] {
  const cards: EducationCard[] = [];

  cards.push(
    args.tookCover
      ? { title: "Drop, Cover, Hold On", body: "Good choice. Taking cover under sturdy furniture is the safest indoor response during strong shaking.", verdict: "good" }
      : { title: "Cover was missed", body: "You spent part of the quake exposed. In a real earthquake, drop to the ground, cover your head and neck, and hold on.", verdict: "bad" }
  );

  if (args.movedDuringSevere) {
    cards.push({ title: "Movement during severe shaking", body: "Running while the strongest waves hit raises the chance of falls and impact injuries. Move only when the shaking eases or you must avoid immediate danger.", verdict: "warn" });
  }

  cards.push(
    args.stayedNearWindows
      ? { title: "Glass hazard", body: "Windows are dangerous during earthquakes because glass can shatter. Back away from window lines early.", verdict: "bad" }
      : { title: "Window awareness", body: "You kept distance from windows for most of the run. That is safer during shaking.", verdict: "good" }
  );

  if (args.usedFirstAid) {
    cards.push({ title: "First aid matters", body: "Using first aid after the strongest shaking can stabilize injuries before evacuation or rescue support arrives.", verdict: "good" });
  }

  cards.push(
    args.rescuedCount > 0
      ? { title: "Helping others", body: `You evacuated ${args.rescuedCount} NPC${args.rescuedCount > 1 ? "s" : ""}. Assisting others after securing yourself reflects good disaster response priorities.`, verdict: "good" }
      : args.ignoredNpcHelp
      ? { title: "Rescue opportunity missed", body: "Some NPCs were left behind. In real incidents, help others only when it is safe and you have the right tools or support.", verdict: "warn" }
      : { title: "Evacuation priority", body: "You focused on self-evacuation. In real life, protect yourself first, then assist others if conditions allow.", verdict: "warn" }
  );

  if (args.outcome == "fail" || args.finalRisk >= 70) {
    cards.push({ title: "Risk remained high", body: "Your final risk was high. Better timing, earlier cover, and a calmer post-shake evacuation would improve survival odds.", verdict: "bad" });
  }


  return cards.slice(0, 6);
}