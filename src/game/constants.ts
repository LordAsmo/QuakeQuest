export const GRID_W = 20;
export const GRID_H = 12;

export const RUN_TOTAL_S = 90;
export const PROMPT_COOLDOWN_S = 6;
export const NOTE_MAX_CHARS = 300;

export const AFTERSHOCK_CHECK_EVERY_S = 6;
export const AFTERSHOCK_PROB = 0.38;
export const AFTERSHOCK_DURATION_S = 2.8;
export const MAX_AFTERSHOCKS = 3;

export const PICKUP_COOLDOWN_S = 0.75;
export const TRAP_DURATION_S = 4.2;
export const TRAP_DURATION_WITH_WHISTLE_S = 2.4;

export const DEBRIS_SPAWN_CHECK_S = 2.25;
export const DEBRIS_SPAWN_PROB_MODERATE = 0.34;
export const DEBRIS_SPAWN_PROB_SEVERE = 0.58;

// Difficulty multipliers
export const DIFFICULTY_DEBRIS_MULT: Record<string, number> = { easy: 0.45, normal: 1.0, hard: 1.8 };
export const DIFFICULTY_DEBRIS_MAX: Record<string, number> = { easy: 3, normal: 6, hard: 10 };
export const DEBRIS_MIN_DURATION_S = 10;
export const DEBRIS_MAX_DURATION_S = 18;
