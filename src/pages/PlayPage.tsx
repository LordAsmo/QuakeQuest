import { useEffect, useRef, useState } from "react";
import type { ItemKey } from "../game/types";
import { useNavigate } from "react-router-dom";
import { useGameLoop } from "../game/useGameLoop";
import GameHUD from "../components/GameHUD";
import GameBoard from "../components/GameBoard";
import SoundManager from "../components/SoundManager";
import DamageIndicatorSystem from "../components/DamageIndicatorSystem";
import { lsGet, lsSet } from "../utils/storage";

export default function PlayPage() {
  const nav = useNavigate();
  const { state, actions } = useGameLoop();
  const [soundEnabled, setSoundEnabled] = useState(
    lsGet("soundEnabled") !== 'false'
  );
  const [startTime] = useState(Date.now());
  const utilityKeyHeldRef = useRef(false);

  useEffect(() => {
    if (state.phase === "home") {
      const mapId = (lsGet("map") ?? "classroom") as "classroom" | "outdoor";
      const difficulty = (lsGet("difficulty") ?? "normal") as "easy" | "normal" | "hard";
      actions.setMapConfig(mapId, difficulty);
      actions.start();
    }
  }, [state.phase, actions]);

  useEffect(() => {
    lsSet('soundEnabled', soundEnabled.toString());
  }, [soundEnabled]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const key = e.key.toLowerCase();

      const gameKeys = [
        " ",
        "spacebar",
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright",
        "w",
        "a",
        "s",
        "d",
        "e",
        "f",
        "q",
        "r",
        "1",
        "2",
        "3",
        "4",
        "escape",
      ];

      if (gameKeys.includes(key) || e.code === "Space") {
        e.preventDefault();
      }

      if (e.key === "Escape") {
        if (state.phase === "playing") actions.pause();
        else if (state.phase === "paused") actions.resume();
      }

      if (e.key === " " || e.code === "Space") actions.setInput({ cover: true });
      if (key === "e") actions.setInput({ pickup: true });
      if (key === "f") actions.setInput({ interact: true });
      if (key === "q") actions.setInput({ useFirstAid: true });
      if (key === "r") {
        utilityKeyHeldRef.current = true;
        actions.setInput({ utilityMenu: true });
      }
      if ((state.utilityMenuOpen || utilityKeyHeldRef.current) && ["1", "2", "3", "4"].includes(e.key)) {
        actions.setInput({ quickUseSlot: Number(e.key) as 1 | 2 | 3 | 4 });
      }
      if (e.key === "ArrowUp" || key === "w") actions.setInput({ up: true });
      if (e.key === "ArrowDown" || key === "s") actions.setInput({ down: true });
      if (e.key === "ArrowLeft" || key === "a") actions.setInput({ left: true });
      if (e.key === "ArrowRight" || key === "d") actions.setInput({ right: true });
    }
    function onKeyUp(e: KeyboardEvent) {
      const key = e.key.toLowerCase();
      if (e.key === " " || e.code === "Space") actions.setInput({ cover: false });
      if (key === "e") actions.setInput({ pickup: false });
      if (key === "f") actions.setInput({ interact: false });
      if (key === "q") actions.setInput({ useFirstAid: false });
      if (key === "r") {
        utilityKeyHeldRef.current = false;
        actions.setInput({ utilityMenu: false });
      }
      if (["1", "2", "3", "4"].includes(e.key)) actions.setInput({ quickUseSlot: null });
      if (e.key === "ArrowUp" || key === "w") actions.setInput({ up: false });
      if (e.key === "ArrowDown" || key === "s") actions.setInput({ down: false });
      if (e.key === "ArrowLeft" || key === "a") actions.setInput({ left: false });
      if (e.key === "ArrowRight" || key === "d") actions.setInput({ right: false });
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); };
  }, [actions, state.phase, state.utilityMenuOpen]);

  useEffect(() => {
    if (state.phase === "ended" && state.result) {
      nav("/results", { state: {
        result: state.result,
        playTime: (Date.now() - startTime) / 1000,
        mapId: state.settings.mapId,
        difficulty: state.settings.difficulty,
      }});
    }
  }, [state.phase, state.result, nav, startTime]);

  const chooseItem = (item: ItemKey) => actions.setInput({ useSelectedItem: item });

  return (
  <div className="page play-page">
    <div className="play-layout">
      <div className="play-board-column">
        <div style={{ position: 'relative' }}>
          <GameBoard state={state} />
          <DamageIndicatorSystem state={state} />
        </div>
      </div>

      <div className="play-hud-column">
        <GameHUD 
          state={state} 
          actions={{ ...actions, chooseItem, setSoundEnabled }} 
          soundEnabled={soundEnabled}
        />
      </div>
    </div>
    
    <SoundManager state={state} enabled={soundEnabled} />
  </div>
);
}
