import { useEffect, useMemo, useRef, useState } from "react";
import type { InputState } from "./engine";
import type { Difficulty, MapId } from "./types";
import { createInitialState, stepGame, type GameState } from "./engine";

function emptyInput(): InputState {
  return { up: false, down: false, left: false, right: false, cover: false, pickup: false, interact: false, useFirstAid: false, utilityMenu: false, quickUseSlot: null, useSelectedItem: null };
}

export function useGameLoop() {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const inputRef = useRef<InputState>(emptyInput());
  const prevInputRef = useRef<InputState>(emptyInput());
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const lastMoveAtRef = useRef<number>(0);
  const firstRepeatDelayRef = useRef<number>(0);
  const lastDirectionRef = useRef<"up" | "down" | "left" | "right" | null>(null);

  const actions = useMemo(() => ({
    start: () => setState((s) => ({ ...createInitialState(s.settings), phase: "playing" })),
    pause: () => setState((s) => (s.phase === "playing" ? { ...s, phase: "paused" } : s)),
    resume: () => setState((s) => (s.phase === "paused" ? { ...s, phase: "playing" } : s)),
    restart: () => setState((s) => ({ ...createInitialState(s.settings), phase: "playing" })),
    setReducedMotion: (v: boolean) => setState((s) => ({ ...s, settings: { ...s.settings, reducedMotion: v } })),
    setMapConfig: (mapId: MapId, difficulty: Difficulty) => setState((s) => ({
      ...createInitialState({ ...s.settings, mapId, difficulty }),
    })),
    setInput: (patch: Partial<InputState>) => { inputRef.current = { ...inputRef.current, ...patch }; },
    clearInput: () => { inputRef.current = emptyInput(); },
  }), []);

  useEffect(() => {
    function tick(now: number) {
      if (lastTimeRef.current === null) lastTimeRef.current = now;
      const dt = Math.min(0.1, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      const prev = prevInputRef.current;
      const curr = inputRef.current;

      const currentDirection = curr.up
        ? "up"
        : curr.down
          ? "down"
          : curr.left
            ? "left"
            : curr.right
              ? "right"
              : null;

      let moveUp = false;
      let moveDown = false;
      let moveLeft = false;
      let moveRight = false;

      if (currentDirection) {
        const isNewDirection = lastDirectionRef.current !== currentDirection;
        const initialDelayPassed = now - firstRepeatDelayRef.current >= 135;
        const repeatPassed = now - lastMoveAtRef.current >= 90;

        if (isNewDirection) {
          moveUp = currentDirection === "up";
          moveDown = currentDirection === "down";
          moveLeft = currentDirection === "left";
          moveRight = currentDirection === "right";
          lastMoveAtRef.current = now;
          firstRepeatDelayRef.current = now;
          lastDirectionRef.current = currentDirection;
        } else if (initialDelayPassed && repeatPassed) {
          moveUp = currentDirection === "up";
          moveDown = currentDirection === "down";
          moveLeft = currentDirection === "left";
          moveRight = currentDirection === "right";
          lastMoveAtRef.current = now;
        }
      } else {
        lastDirectionRef.current = null;
      }

      const frameInput: InputState = {
        up: moveUp,
        down: moveDown,
        left: moveLeft,
        right: moveRight,
        cover: !!curr.cover,
        pickup: !!(curr.pickup && !prev.pickup),
        interact: !!(curr.interact && !prev.interact),
        useFirstAid: !!(curr.useFirstAid && !prev.useFirstAid),
        utilityMenu: !!curr.utilityMenu,
        quickUseSlot: curr.quickUseSlot && curr.quickUseSlot !== prev.quickUseSlot ? curr.quickUseSlot : null,
        useSelectedItem: curr.useSelectedItem && curr.useSelectedItem !== prev.useSelectedItem ? curr.useSelectedItem : null,
      };
      setState((s) => {
        if (s.phase === "ended") return s;
        return stepGame(s, frameInput, dt);
      });
      prevInputRef.current = { ...curr, quickUseSlot: null, useSelectedItem: null };
      if (curr.useSelectedItem || curr.quickUseSlot) inputRef.current = { ...curr, quickUseSlot: null, useSelectedItem: null };
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  return { state, actions };
}
