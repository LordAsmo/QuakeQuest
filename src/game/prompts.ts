import type { Intensity, ItemKey, PromptKey, PromptMessage, ZoneFlags } from "./types";

const prompts: Record<PromptKey, PromptMessage> = {
  DROP_COVER_HOLD: { key: "DROP_COVER_HOLD", text: "Drop, Cover, and Hold On under a sturdy desk." },
  AWAY_FROM_WINDOWS: { key: "AWAY_FROM_WINDOWS", text: "Back away from windows and glass immediately." },
  WATCH_AFTERSHOCKS: { key: "WATCH_AFTERSHOCKS", text: "Aftershock—cover again and protect your head and neck." },
  MOVE_TO_ASSEMBLY: { key: "MOVE_TO_ASSEMBLY", text: "Main shaking has eased. Evacuate calmly to the assembly zone." },
  DONT_GRAB_ITEMS: { key: "DONT_GRAB_ITEMS", text: "Do not waste time grabbing supplies during strong shaking." },
  PICK_UP_WHEN_SAFE: { key: "PICK_UP_WHEN_SAFE", text: "Area is calmer—pick up emergency supplies only if it is safe." },
  ITEM_COLLECTED: { key: "ITEM_COLLECTED", text: "Supply collected. Keep moving with care." },
  TRAPPED_STAY_CALM: { key: "TRAPPED_STAY_CALM", text: "Debris trapped you—stay calm and signal for help." },
  USE_FIRST_AID: { key: "USE_FIRST_AID", text: "You are next to an injured survivor. Use first aid before moving them." },
  HELP_NPC: { key: "HELP_NPC", text: "A nearby student needs help. Interact when the area is safe." },
  ESCORT_NPC: { key: "ESCORT_NPC", text: "This survivor can follow you now. Lead them to the assembly area." },
  FLASHLIGHT_HINT: { key: "FLASHLIGHT_HINT", text: "Power is out. Press R to switch on your flashlight." },
  FLASHLIGHT_ON: { key: "FLASHLIGHT_ON", text: "Flashlight on. Your view opens up in the dark." },
  FLASHLIGHT_OFF: { key: "FLASHLIGHT_OFF", text: "Flashlight off. Visibility is restricted again." },
  WHISTLE_USED: { key: "WHISTLE_USED", text: "Whistle used. Keep still and wait for help or guide nearby survivors." },
  GOBAG_USED: { key: "GOBAG_USED", text: "Go bag secured. You are better prepared for post-quake evacuation." },
};

export const getPromptByKey = (key: PromptKey) => prompts[key];

export function pickPrompt(args: {
  t: number;
  intensity: Intensity;
  zones: ZoneFlags;
  takingCover: boolean;
  isAftershockPhase: boolean;
  isTrapped: boolean;
  lightsOut: boolean;
  flashlightOn: boolean;
  hasFlashlight: boolean;
  itemUnderPlayer: ItemKey | null;
  nearNpcState: "none" | "panicked" | "injured" | "trapped" | "following";
  lastShownAt: Partial<Record<PromptKey, number>>;
  cooldownS: number;
}): PromptMessage | null {
  const { t, intensity, zones, takingCover, isAftershockPhase, isTrapped, lightsOut, flashlightOn, hasFlashlight, itemUnderPlayer, nearNpcState, lastShownAt, cooldownS } = args;
  const canShow = (key: PromptKey) => lastShownAt[key] === undefined || t - (lastShownAt[key] ?? 0) >= cooldownS;

  if (lightsOut && hasFlashlight && !flashlightOn && canShow("FLASHLIGHT_HINT")) return prompts.FLASHLIGHT_HINT;
  if (isTrapped && canShow("TRAPPED_STAY_CALM")) return prompts.TRAPPED_STAY_CALM;
  if ((intensity === "mild" || intensity === "moderate" || intensity === "severe") && zones.inWindow && canShow("AWAY_FROM_WINDOWS")) return prompts.AWAY_FROM_WINDOWS;
  if (nearNpcState === "injured" && canShow("USE_FIRST_AID")) return prompts.USE_FIRST_AID;
  if ((nearNpcState === "panicked" || nearNpcState === "trapped") && canShow("HELP_NPC")) return prompts.HELP_NPC;
  if (nearNpcState === "following" && canShow("ESCORT_NPC")) return prompts.ESCORT_NPC;
  if ((intensity === "moderate" || intensity === "severe") && itemUnderPlayer && canShow("DONT_GRAB_ITEMS")) return prompts.DONT_GRAB_ITEMS;
  if ((intensity === "mild" || intensity === "moderate" || intensity === "severe") && !takingCover && zones.nearDesk && canShow("DROP_COVER_HOLD")) return prompts.DROP_COVER_HOLD;
  if ((intensity === "post" || intensity === "calm") && itemUnderPlayer && canShow("PICK_UP_WHEN_SAFE")) return prompts.PICK_UP_WHEN_SAFE;
  if (intensity === "post" && !isAftershockPhase && canShow("MOVE_TO_ASSEMBLY")) return prompts.MOVE_TO_ASSEMBLY;
  if (isAftershockPhase && canShow("WATCH_AFTERSHOCKS")) return prompts.WATCH_AFTERSHOCKS;
  return null;
}
