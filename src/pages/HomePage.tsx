import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Tutorial from "../components/Tutorial";
import StatsTracker from "../components/StatsTracker";
import { lsGet, lsSet } from "../utils/storage";
type TutorialMode = "training" | "preview";

export default function HomePage() {
  const nav = useNavigate();
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialMode, setTutorialMode] = useState<TutorialMode>("training");
  const [selectedMap, setSelectedMap] = useState<"classroom" | "outdoor">("classroom");
  const [selectedDiff, setSelectedDiff] = useState<"easy" | "normal" | "hard">("normal");
  const [tutorialCompleted, setTutorialCompleted] = useState(
    lsGet("tutorialCompleted") === "true"
  );

  const openTrainingTutorial = () => {
    setTutorialMode("training");
    setShowTutorial(true);
  };

  const openPreviewTutorial = () => {
    setTutorialMode("preview");
    setShowTutorial(true);
  };

  const startGame = () => {
    lsSet("map", selectedMap);
    lsSet("difficulty", selectedDiff);
    if (!tutorialCompleted) { openTrainingTutorial(); }
    else { nav("/play"); }
  };

  const closeTutorial = () => {
    setShowTutorial(false);
  };

  const finishTrainingTutorial = () => {
    setTutorialCompleted(true);
    closeTutorial();
    nav("/play");
  };

  const handleTutorialComplete = () => {
    if (tutorialMode === "preview") { closeTutorial(); return; }
    finishTrainingTutorial();
  };

  const handleTutorialSkip = () => {
    if (tutorialMode === "preview") { closeTutorial(); return; }
    finishTrainingTutorial();
  };

  const maps = [
    { id: "classroom" as const, icon: "🏫", title: "School Classroom", desc: "Desks, windows, aid zone and assembly area" },
    { id: "outdoor"   as const, icon: "🌳", title: "Outdoor Park",     desc: "Trees, benches, building walls and muster point" },
  ];

  const diffs = [
    { id: "easy"   as const, label: "Easy",   desc: "Fewer debris, all 4 items" },
    { id: "normal" as const, label: "Normal", desc: "Balanced challenge" },
    { id: "hard"   as const, label: "Hard",   desc: "Heavy debris, only 2 items" },
  ];

  return (
    <div className="page home-page">

      {/* ── 3D Hero ── */}
      <section className="hero3d-card">
        <div className="hero3d-grid-bg" aria-hidden="true" />
        <div className="hero3d-orb hero3d-orb-1" aria-hidden="true" />
        <div className="hero3d-orb hero3d-orb-2" aria-hidden="true" />
        <div className="hero3d-orb hero3d-orb-3" aria-hidden="true" />

        <div className="hero3d-content">
          <div className="eyebrow">🌍 Interactive Earthquake Safety Simulation</div>
          <h1 className="hero3d-title">
            <span className="hero3d-title-quake">Quake</span>
            <span className="hero3d-title-quest"> Quest</span>
          </h1>
          <p className="hero3d-desc">
            Master earthquake safety through a fully immersive 2.5D simulation.
            Navigate hazards, rescue survivors, and evacuate safely — every decision matters.
          </p>

          {/* Map selector */}
          <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
            {maps.map(m => (
              <button
                key={m.id}
                onClick={() => setSelectedMap(m.id)}
                style={{
                  flex: "1 1 180px",
                  padding: "12px 16px",
                  borderRadius: 16,
                  border: selectedMap === m.id ? "2px solid rgba(96,165,250,0.7)" : "1px solid rgba(148,163,184,0.2)",
                  background: selectedMap === m.id ? "rgba(59,130,246,0.15)" : "rgba(255,255,255,0.04)",
                  textAlign: "left",
                  cursor: "pointer",
                  color: "#f1f5f9",
                }}
              >
                <div style={{ fontSize: 22, marginBottom: 4 }}>{m.icon}</div>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{m.title}</div>
                <div style={{ fontSize: 12, opacity: 0.7, marginTop: 2 }}>{m.desc}</div>
              </button>
            ))}
          </div>

          {/* Difficulty selector */}
          <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
            {diffs.map(d => (
              <button
                key={d.id}
                onClick={() => setSelectedDiff(d.id)}
                style={{
                  flex: "1 1 100px",
                  padding: "9px 14px",
                  borderRadius: 12,
                  border: selectedDiff === d.id ? "2px solid rgba(251,146,60,0.7)" : "1px solid rgba(148,163,184,0.2)",
                  background: selectedDiff === d.id ? "rgba(251,146,60,0.14)" : "rgba(255,255,255,0.04)",
                  cursor: "pointer",
                  color: "#f1f5f9",
                  textAlign: "center",
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 13 }}>{d.label}</div>
                <div style={{ fontSize: 11, opacity: 0.65, marginTop: 2 }}>{d.desc}</div>
              </button>
            ))}
          </div>

          <div className="hero3d-actions">
            <button onClick={startGame} className="hero3d-btn-primary">
              {tutorialCompleted ? "🎮 Start Scenario" : "🎓 Begin Training"}
            </button>
            {tutorialCompleted && (
              <button onClick={openPreviewTutorial} className="hero3d-btn-secondary">
                📚 Tutorial
              </button>
            )}
          </div>
        </div>

        <div className="hero3d-badge" aria-hidden="true">
          <div className="hero3d-badge-inner">
            <span className="hero3d-badge-icon">🌍</span>
            <span className="hero3d-badge-text">2.5D</span>
          </div>
        </div>
      </section>

      {/* ── 3D Info cards ── */}
      <section className="info-grid">
        {[
          {
            icon: "🎯", title: "Mission Objective",
            body: "Survive the earthquake, navigate hazards, treat injuries, rescue survivors, and evacuate to the assembly area.",
            highlight: "Primary goal: Save lives including your own",
            accent: "#3b82f6",
          },
          {
            icon: "⚡", title: "Realistic Physics",
            body: "Experience authentic earthquake mechanics. Movement becomes dangerous during intense shaking. Desks provide crucial protection.",
            highlight: "Drop · Cover · Hold On!",
            accent: "#f59e0b",
          },
          {
            icon: "🎒", title: "Emergency Supplies",
            body: "Collect first aid kits, flashlights, whistles, and go-bags strategically. Never chase items during active shaking.",
            highlight: "Safety first, supplies second",
            accent: "#22c55e",
          },
        ].map(({ icon, title, body, highlight, accent }) => (
          <article key={title} className="info3d-card" style={{ "--accent": accent } as React.CSSProperties}>
            <div className="info3d-card-shine" />
            <div className="info3d-icon">{icon}</div>
            <h2 className="info3d-title">{title}</h2>
            <p className="info3d-body">{body}</p>
            <div className="info3d-highlight" style={{ borderColor: accent, color: accent }}>{highlight}</div>
          </article>
        ))}
      </section>

      {/* ── Controls card ── */}
      <section className="controls3d-card">
        <div className="hud3d-card-shine" />
        <h2 className="controls3d-heading">🎮 Controls</h2>
        <div className="controls3d-grid">
          {[
            { group: "Movement",  items: [["WASD / Arrows", "Move"], ["Space", "Take cover near desk"]] },
            { group: "Actions",   items: [["E", "Pick up item"], ["F", "Help / escort NPC"], ["Q", "Use first aid"]] },
            { group: "System",    items: [["R", "Quick item wheel"], ["Esc", "Pause / resume"]] },
          ].map(({ group, items }) => (
            <div key={group} className="controls3d-group">
              <div className="controls3d-group-title">{group}</div>
              {items.map(([key, action]) => (
                <div key={key} className="controls3d-row">
                  <kbd className="hud3d-kbd">{key}</kbd>
                  <span>{action}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <StatsTracker />

      {showTutorial && (
        <Tutorial
          mode={tutorialMode}
          onComplete={handleTutorialComplete}
          onSkip={handleTutorialSkip}
        />
      )}
    </div>
  );
}
