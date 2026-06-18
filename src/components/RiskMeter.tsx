import type { Intensity } from "../game/types";

export default function RiskMeter({ value, intensity }: { value: number; intensity: Intensity }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="risk">
      <div className="risk-header">
        <div><div className="risk-title">Injury / danger risk</div><div className="small">Lower is safer</div></div>
        <div className={`risk-tag intensity-${intensity}`}>{intensity}</div>
      </div>
      <div className="risk-bar" aria-label={`Risk ${pct.toFixed(0)} out of 100`}><div className="risk-fill" style={{ width: `${pct}%` }} /></div>
      <div className="small">{pct.toFixed(1)} / 100</div>
    </div>
  );
}
