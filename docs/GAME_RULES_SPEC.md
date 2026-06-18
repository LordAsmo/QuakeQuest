# Game Rules Spec (React-implementable)

## Coordinate System
- Grid-based world: width=20, height=12
- Player position: {x, y} in integer grid cells
- Movement: 1 cell per keypress tick OR continuous with velocity (MVP uses grid step)

## Collision Boundaries
- Walls are blocked tiles; player cannot enter.
- Collision check: if next cell is blocked → ignore move.

## Zones
- Hazard zones:
  - Window tiles: risk increases during shaking
  - Falling object tiles: risk increases (higher in severe)
- Safe zones:
  - Desk tiles: if player is on/adjacent and chooses “Take Cover” → reduces risk gain
  - Assembly zone: end target after shaking ends

## Intensity Timeline
- Total run = 90s (example)
  - 0–15s: calm/tutorial
  - 15–45s: mild
  - 45–70s: moderate
  - 70–85s: severe
  - 85–90s: post-shake exit window

## Aftershock Probability
- After main quake ends, every 5 seconds roll:
  - P(aftershock)=0.25 (example)
- Aftershock lasts 3 seconds at “mild” intensity.

## Risk Meter Formula (0–100)
- Base per-second risk gain depends on intensity:
  - mild: +0.4/s, moderate: +0.8/s, severe: +1.4/s
- Multipliers:
  - in window zone during shaking: +1.0/s
  - in falling-object zone: +1.2/s (severe +2.0/s)
  - taking cover under desk: -0.8/s (min 0 gain)
- Clamp 0–100
- If risk >= 100 → fail/end immediately

## Pseudocode — Main Tick
- tick(dt):
  - if paused return
  - time += dt
  - intensity = getIntensity(time)
  - handleInput() -> propose nextPos
  - if not blocked(nextPos): pos=nextPos
  - hazardFlags = detectZones(pos)
  - risk += computeRiskDelta(dt, intensity, hazardFlags, coverState)
  - risk = clamp(0,100)
  - prompt = computePrompt(intensity, hazardFlags, coverState, cooldowns)
  - if prompt: showPrompt(prompt)
  - if end conditions met: finalize result

## Pseudocode — Prompt Logic
- if intensity>0 and not cover and nearDesk: prompt("Drop, Cover, Hold On")
- if intensity>0 and inWindow: prompt("Stay away from windows")
- if intensity==0 and aftershockPossible: prompt("Aftershocks can happen—stay alert")
- apply cooldown: same prompt key not allowed within X seconds
