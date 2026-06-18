import { describe, it, expect } from "vitest";
import { computeRiskDeltaPerSecond, computeScore, getIntensity } from "./rules";

describe("intensity timeline", () => {
  it("returns calm early", () => {
    expect(getIntensity(0)).toBe("calm");
    expect(getIntensity(7.9)).toBe("calm");
  });
  it("returns mild/moderate/severe/post", () => {
    expect(getIntensity(14)).toBe("mild");
    expect(getIntensity(30)).toBe("moderate");
    expect(getIntensity(55)).toBe("post");
    expect(getIntensity(80)).toBe("post");
  });
});

describe("risk delta", () => {
  const baseZones = { inWindow: false, inFallingObject: false, nearDesk: false, inAssembly: false, nearMedical: false };

  it("rises sharply in falling object zone during severe shaking", () => {
    const zones = { ...baseZones, inFallingObject: true };
    expect(computeRiskDeltaPerSecond("severe", zones, false, true, false, false)).toBeGreaterThan(2);
  });
  it("drops after the quake in assembly", () => {
    const zones = { ...baseZones, inAssembly: true };
    expect(computeRiskDeltaPerSecond("post", zones, false, false, false, false)).toBeLessThan(0);
  });
  it("scores a successful safe run well", () => {
    expect(computeScore("success", 18, ["goBag", "whistle"], 75, 2).total).toBeGreaterThanOrEqual(70);
  });
});
