import { useLocation, useNavigate } from "react-router-dom";
import NotesPanel from "../components/NotesPanel";
import StatsTracker from "../components/StatsTracker";
import { itemCatalog } from "../game/map";
import type { Difficulty, MapId, RunResult } from "../game/types";
import { lsGet } from "../utils/storage";

type ResultsLocationState = {
  result?: RunResult;
  playTime?: number;
  mapId?: MapId;
  difficulty?: Difficulty;
};

export default function ResultsPage() {
  const nav = useNavigate();
  const loc = useLocation();
  const locationState = loc.state as ResultsLocationState | null;
  const result: RunResult | null = locationState?.result ?? null;
  const playTime: number = locationState?.playTime ?? result?.endedAt ?? 0;
  const mapId: MapId = locationState?.mapId ?? (lsGet("map") as MapId | null) ?? "classroom";
  const difficulty: Difficulty = locationState?.difficulty ?? (lsGet("difficulty") as Difficulty | null) ?? "normal";

  if (!result) {
    return (
      <div className="page" style={{ textAlign: "center", paddingTop: 60 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
        <h2 style={{ color: "#f1f5f9", marginBottom: 8 }}>No run data found</h2>
        <p style={{ color: "rgba(226,232,240,0.7)", marginBottom: 24 }}>Start a new scenario to see your results here.</p>
        <button onClick={() => nav("/")} className="hero3d-btn-primary">🏠 Go Home</button>
      </div>
    );
  }

  const gradeEmoji = result.score.grade === "A+" ? "🌟" : result.score.grade === "A" ? "⭐" : result.score.grade === "B" ? "👍" : result.score.grade === "C" ? "👌" : result.score.grade === "D" ? "📈" : "💪";
  const outcomeColor = result.outcome === "success" ? "#4ade80" : "#f87171";
  const mapLabel = mapId === "outdoor" ? "🌳 Outdoor Park" : "🏫 School Classroom";
  const diffLabel = difficulty === "easy" ? "🟢 Easy" : difficulty === "hard" ? "🔴 Hard" : "🟡 Normal";

  return (
    <div className="page results-page" style={{ display: "grid", gap: 18 }}>

      {/* ── Hero card ── */}
      <section className="hud3d-card" style={{ padding: "32px 36px" }}>
        <div className="hud3d-card-shine" />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 24, flexWrap: "wrap" }}>
          <div>
            <div className="eyebrow">🏆 Scenario Report</div>
            <h1 style={{ margin: "10px 0 6px", fontSize: "clamp(32px,5vw,56px)", fontWeight: 900, letterSpacing: "-0.04em", color: outcomeColor }}>
              Mission {result.outcome === "success" ? "Complete" : "Failed"}
            </h1>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              <span className="iso-badge iso-badge-neutral">{mapLabel}</span>
              <span className="iso-badge iso-badge-neutral">{diffLabel}</span>
              <span className={`iso-badge ${result.outcome === "success" ? "iso-badge-calm" : "iso-badge-severe"}`}>
                {result.outcome === "success" ? "✅ Evacuated" : "❌ Incomplete"}
              </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: "6px 24px", fontSize: 14, color: "rgba(226,232,240,0.85)" }}>
              <span>⚠ Final risk</span><span style={{ fontWeight: 700, color: "#f8fafc" }}>{result.finalRisk.toFixed(1)} / 100</span><span />
              <span>👥 Rescued</span><span style={{ fontWeight: 700, color: "#f8fafc" }}>{result.rescuedCount} survivors</span><span />
              <span>⏱ Time</span><span style={{ fontWeight: 700, color: "#f8fafc" }}>{Math.floor(playTime / 60)}m {Math.floor(playTime % 60)}s</span><span />
            </div>
          </div>

          {/* Score badge */}
          <div style={{
            minWidth: 140, padding: "24px 28px", borderRadius: 24, textAlign: "center",
            background: "linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.12))",
            border: "1px solid rgba(96,165,250,0.3)",
            boxShadow: "0 16px 40px rgba(0,0,0,0.35)",
          }}>
            <div style={{ fontSize: "clamp(48px,7vw,72px)", fontWeight: 900, lineHeight: 1, color: "#f8fafc" }}>{result.score.total}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#93c5fd", marginTop: 4 }}>Grade {result.score.grade}</div>
            <div style={{ fontSize: 18, marginTop: 6 }}>{gradeEmoji}</div>
          </div>
        </div>
      </section>

      {/* ── Score + Inventory ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px,1fr))", gap: 18 }}>

        <section className="hud3d-card">
          <div className="hud3d-card-shine" />
          <div className="hud3d-section-title">📊 Score Breakdown</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
            {[
              { label: "Safety Performance", val: result.score.safety, max: 35 },
              { label: "Emergency Supplies", val: result.score.items, max: 20 },
              { label: "Rescue Operations",  val: result.score.rescue, max: 20 },
              { label: "Mission Completion", val: result.score.completion, max: 20 },
              { label: "Bonus",              val: result.score.bonus, max: 5, bonus: true },
            ].map(row => (
              <div key={row.label} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "9px 14px", borderRadius: 12,
                background: row.bonus ? "rgba(34,197,94,0.08)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${row.bonus ? "rgba(34,197,94,0.25)" : "rgba(148,163,184,0.1)"}`,
                fontSize: 13, color: row.bonus ? "#bbf7d0" : "rgba(226,232,240,0.85)",
              }}>
                <span>{row.label}</span>
                <strong style={{ color: "#f8fafc" }}>{row.bonus ? "+" : ""}{row.val} pts</strong>
              </div>
            ))}
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "11px 14px", borderRadius: 12, marginTop: 4,
              background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.3)",
              fontSize: 15, fontWeight: 800, color: "#93c5fd",
            }}>
              <span>Total</span>
              <span>{result.score.total} / 100</span>
            </div>
          </div>
        </section>

        <section className="hud3d-card">
          <div className="hud3d-card-shine" />
          <div className="hud3d-section-title">🎒 Emergency Kit Collected</div>
          {result.inventory.length === 0 ? (
            <div style={{ textAlign: "center", padding: "28px 0", color: "rgba(226,232,240,0.55)" }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>😬</div>
              <div style={{ fontSize: 14 }}>No supplies collected</div>
              <div style={{ fontSize: 12, marginTop: 4, opacity: 0.7 }}>Gather items when it's safe to do so</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
              {result.inventory.map((key, idx) => (
                <div key={`${key}-${idx}`} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "11px 14px",
                  borderRadius: 14, background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(148,163,184,0.1)",
                }}>
                  <span style={{ fontSize: 22 }}>{itemCatalog[key].emoji}</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: "#f1f5f9" }}>{itemCatalog[key].label}</div>
                    <div style={{ fontSize: 11, color: "rgba(226,232,240,0.6)", marginTop: 2 }}>{itemCatalog[key].description}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* ── Education cards ── */}
      <section className="hud3d-card">
        <div className="hud3d-card-shine" />
        <div className="hud3d-section-title">📚 Lessons Learned</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px,1fr))", gap: 12, marginTop: 12 }}>
          {result.education.map((card, idx) => {
            const borderCol = card.verdict === "good" ? "rgba(34,197,94,0.3)" : card.verdict === "warn" ? "rgba(250,204,21,0.3)" : "rgba(239,68,68,0.3)";
            const iconCol   = card.verdict === "good" ? "#4ade80" : card.verdict === "warn" ? "#facc15" : "#f87171";
            const icon      = card.verdict === "good" ? "✅" : card.verdict === "warn" ? "⚠️" : "❌";
            return (
              <div key={`${card.title}-${idx}`} style={{
                padding: "14px 16px", borderRadius: 16,
                background: "rgba(255,255,255,0.03)",
                border: `1px solid ${borderCol}`,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 16 }}>{icon}</span>
                  <strong style={{ fontSize: 13, color: iconCol }}>{card.title}</strong>
                </div>
                <p style={{ margin: 0, fontSize: 12, color: "rgba(226,232,240,0.78)", lineHeight: 1.55 }}>{card.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Tips ── */}
      <section className="hud3d-card">
        <div className="hud3d-card-shine" />
        <div className="hud3d-section-title">💡 Safety Tips</div>
        <ul style={{ margin: "10px 0 0", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>
          {result.tips.map((t, i) => (
            <li key={i} style={{ fontSize: 13, color: "rgba(226,232,240,0.82)", lineHeight: 1.55 }}>{t}</li>
          ))}
        </ul>
      </section>

      {/* ── Actions ── */}
      <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
        <button onClick={() => nav("/play")} className="hero3d-btn-primary">🔄 Try Again</button>
        <button onClick={() => nav("/")}     className="hero3d-btn-secondary">🏠 Home</button>
      </div>

      <StatsTracker result={result} playTime={playTime} />
      <hr style={{ margin: "8px 0", opacity: 0.15 }} />
      <NotesPanel />
    </div>
  );
}
