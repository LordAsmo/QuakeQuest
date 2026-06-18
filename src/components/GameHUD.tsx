import type { GameState } from "../game/engine";
import type { ItemKey } from "../game/types";
import { itemCatalog } from "../game/map";
import RiskMeter from "./RiskMeter";
import PromptToast from "./PromptToast";
import { hpColor, NPC_STATE_COLORS } from "../utils/npcUtils";

function getUtilityStatus(state: GameState) {
  if (state.lightsOut && state.inventory.includes("flashlight")) return state.flashlightOn ? "🔦 Flashlight on" : "🔦 Flashlight ready";
  if (state.trappedUntil !== null && state.trappedUntil > state.t && state.inventory.includes("whistle")) return "📯 Whistle ready";
  if (state.goBagUsedAt !== null) return "🎒 Go bag secured";
  if (state.inventory.includes("goBag")) return "🎒 Go bag ready";
  if (state.inventory.includes("whistle")) return "📯 Whistle ready";
  return "— No utility active";
}

const inventoryOrder: ItemKey[] = ["firstAid", "flashlight", "whistle", "goBag"];

function riskGlow(risk: number) {
  if (risk >= 80) return "0 0 18px rgba(239,68,68,0.55)";
  if (risk >= 50) return "0 0 14px rgba(249,115,22,0.4)";
  return "none";
}

export default function GameHUD({ state, actions, soundEnabled }: {
  state: GameState;
  actions: {
    pause: () => void; resume: () => void; restart: () => void;
    setReducedMotion: (v: boolean) => void;
    chooseItem: (item: ItemKey) => void;
    setSoundEnabled: (enabled: boolean) => void;
  };
  soundEnabled: boolean;
}) {
  const trapped    = state.trappedUntil !== null && state.trappedUntil > state.t;
  const paused     = state.phase === "paused";
  const activeNpc  = state.npcs.filter(npc => npc.state !== "evacuated");
  const menuItems  = inventoryOrder.filter(key => state.inventory.includes(key));
  const highRisk   = state.risk >= 70;
  const hpPct      = (state.hp / state.maxHp) * 100;
  const conditionLabel = trapped ? "🔒 Trapped" : state.takingCover ? "🛡 Cover" : "🏃 Mobile";

  return (
    <div className="hud3d-shell">

      {/* ── Main status card ── */}
      <div className="hud3d-card hud3d-main">
        <div className="hud3d-card-shine" />
        <div className="hud3d-topline">
          <div>
            <div className="eyebrow">⚡ Emergency Operations Panel</div>
            <h2 className="hud3d-title">School Quake Response Console</h2>
          </div>
          <div className={`hud3d-chip hud3d-chip-${state.intensity}`}>
            {state.isAftershockPhase ? "⚡ Aftershock" : state.intensity}
          </div>
        </div>

        <RiskMeter value={state.risk} intensity={state.intensity} />

        {/* Metric boxes */}
        <div className="hud3d-metrics">
          {/* Time */}
          <div className="hud3d-metric">
            <div className="hud3d-metric-icon">⏱</div>
            <div className="hud3d-metric-val">{state.t.toFixed(1)}s</div>
            <div className="hud3d-metric-lbl">Elapsed</div>
          </div>

          {/* Health */}
          <div className={`hud3d-metric ${state.hp <= 35 ? "hud3d-metric-alert" : ""}`}
               style={{ boxShadow: state.hp <= 35 ? "0 0 16px rgba(239,68,68,0.5)" : undefined }}>
            <div className="hud3d-metric-icon">❤️</div>
            <div className="hud3d-metric-val" style={{ color: hpColor(state.hp, state.maxHp) }}>
              {Math.max(0, Math.round(state.hp))}
            </div>
            <div className="hud3d-metric-lbl">HP / {state.maxHp}</div>
            <div className="hud3d-hp-track">
              <div className="hud3d-hp-fill" style={{ width: `${hpPct}%`, background: hpColor(state.hp, state.maxHp) }} />
            </div>
          </div>

          {/* Risk */}
          <div className={`hud3d-metric ${highRisk ? "hud3d-metric-alert" : ""}`}
               style={{ boxShadow: riskGlow(state.risk) }}>
            <div className="hud3d-metric-icon">⚠️</div>
            <div className="hud3d-metric-val" style={{ color: highRisk ? "#f87171" : "#f8fafc" }}>
              {Math.round(state.risk)}
            </div>
            <div className="hud3d-metric-lbl">Risk / 100</div>
          </div>

          {/* Condition */}
          <div className="hud3d-metric">
            <div className="hud3d-metric-icon">🧍</div>
            <div className="hud3d-metric-val" style={{ fontSize: 13 }}>{conditionLabel}</div>
            <div className="hud3d-metric-lbl">Condition</div>
          </div>
        </div>

        {/* Mission strip */}
        <div className="hud3d-mission">
          <div className="hud3d-mission-row">
            <span className="hud3d-mission-lbl">🎯 Primary</span>
            <span className="hud3d-mission-val">Survive, then evacuate</span>
          </div>
          <div className="hud3d-mission-row">
            <span className="hud3d-mission-lbl">🤝 Rescue</span>
            <span className="hud3d-mission-val">{state.rescuedCount} NPCs saved</span>
          </div>
          <div className="hud3d-mission-row">
            <span className="hud3d-mission-lbl">🔧 Utility</span>
            <span className="hud3d-mission-val">{getUtilityStatus(state)}</span>
          </div>
          <div className="hud3d-mission-row">
            <span className="hud3d-mission-lbl">🗺 Routes</span>
            <span className="hud3d-mission-val">
              {state.dynamicBlocks.length > 0 ? `${state.dynamicBlocks.length} blocked tiles` : "All routes open"}
            </span>
          </div>
        </div>
      </div>

      {/* ── Side card ── */}
      <div className="hud3d-card hud3d-side">
        <div className="hud3d-card-shine" />

        {/* Inventory */}
        <div className="hud3d-section">
          <div className="hud3d-section-title">🎒 Inventory</div>
          <div className="hud3d-inv-grid">
            {inventoryOrder.map(key => {
              const owned = state.inventory.includes(key);
              return (
                <div key={key} className={`hud3d-inv-slot ${owned ? "hud3d-inv-owned" : "hud3d-inv-empty"}`}>
                  <span className="hud3d-inv-emoji">{itemCatalog[key].emoji}</span>
                  <span className="hud3d-inv-name">{itemCatalog[key].label}</span>
                  {owned && <span className="hud3d-inv-dot" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* People */}
        <div className="hud3d-section">
          <div className="hud3d-section-title">👥 Survivor Status</div>
          {activeNpc.length === 0 ? (
            <div className="hud3d-empty">✅ All survivors evacuated</div>
          ) : (
            <div className="hud3d-npc-list">
              {activeNpc.map(npc => {
                const hpP = (npc.hp / npc.maxHp) * 100;
                const stateColors = NPC_STATE_COLORS;
                return (
                  <div key={npc.id} className="hud3d-npc">
                    <div className="hud3d-npc-avatar" style={{ background: stateColors[npc.state] || "#60a5fa" }}>
                      {npc.label.charAt(0)}
                    </div>
                    <div className="hud3d-npc-info">
                      <div className="hud3d-npc-name">{npc.label}</div>
                      <div className="hud3d-npc-role">{npc.role} · <em style={{ color: stateColors[npc.state] }}>{npc.state}</em></div>
                      <div className="hud3d-hp-track" style={{ marginTop: 4 }}>
                        <div className="hud3d-hp-fill" style={{ width: `${hpP}%`, background: hpColor(npc.hp, npc.maxHp) }} />
                      </div>
                    </div>
                    <div className="hud3d-npc-hp">{Math.round(npc.hp)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="hud3d-section hud3d-controls">
          <div className="hud3d-section-title">⌨️ Controls</div>
          <div className="hud3d-ctrl-grid">
            {[
              ["WASD / ↑↓←→", "Move"],
              ["Space",        "Take cover"],
              ["E",            "Pick up item"],
              ["F",            "Help NPC"],
              ["Q",            "First aid"],
              ["R",            "Item wheel"],
              ["Esc",          "Pause"],
            ].map(([key, action]) => (
              <div key={key} className="hud3d-ctrl-row">
                <kbd className="hud3d-kbd">{key}</kbd>
                <span>{action}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick wheel */}
        {state.utilityMenuOpen && (
          <div className="hud3d-section hud3d-wheel">
            <div className="hud3d-section-title">🎡 Quick Wheel</div>
            <div className="hud3d-wheel-grid">
              {inventoryOrder.map((key, idx) => {
                const owned = state.inventory.includes(key);
                return (
                  <button
                    key={key}
                    className={`hud3d-wheel-btn ${owned ? "" : "hud3d-wheel-disabled"}`}
                    onClick={() => owned && actions.chooseItem(key)}
                    disabled={!owned}
                  >
                    <span className="hud3d-wheel-num">{idx + 1}</span>
                    <span className="hud3d-wheel-emoji">{itemCatalog[key].emoji}</span>
                    <span className="hud3d-wheel-label">{itemCatalog[key].label}</span>
                  </button>
                );
              })}
            </div>
            {menuItems.length === 0 && <div className="hud3d-empty">No items available</div>}
          </div>
        )}

        {/* Action row */}
        <div className="hud3d-actions">
          <label className="hud3d-toggle">
            <input type="checkbox" checked={state.settings.reducedMotion} onChange={e => actions.setReducedMotion(e.target.checked)} />
            <span>Reduced motion</span>
          </label>
          <label className="hud3d-toggle">
            <input type="checkbox" checked={soundEnabled} onChange={e => actions.setSoundEnabled(e.target.checked)} />
            <span>🔊 Sound</span>
          </label>
          <div className="hud3d-btn-row">
            {!paused
              ? <button className="hud3d-btn hud3d-btn-pause" onClick={actions.pause}>⏸ Pause</button>
              : <button className="hud3d-btn hud3d-btn-resume" onClick={actions.resume}>▶ Resume</button>
            }
            <button className="hud3d-btn hud3d-btn-restart" onClick={actions.restart}>🔄 Restart</button>
          </div>
        </div>
      </div>

      <PromptToast prompt={state.prompt} />
    </div>
  );
}
