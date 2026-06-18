# User Stories + Acceptance Criteria

## Landing / Start
- As a user, I can start a run from the home screen.
  - AC: “Start Run” navigates to Play screen.
  - AC: Controls help is visible or accessible.

## Movement + Collision
- As a player, I can move with WASD/arrow keys.
  - AC: Player position updates each tick.
  - AC: Player cannot pass through walls/blocked tiles.

## Intensity Progression
- As a player, I experience mild→moderate→severe quake phases.
  - AC: Intensity changes on a timeline.
  - AC: Movement difficulty / hazard rate changes by intensity.

## Aftershocks
- As a player, aftershocks can occur after the main quake.
  - AC: Aftershock triggers with defined probability.
  - AC: HUD indicates aftershock event.

## Risk Meter
- As a player, risk meter updates based on my behavior.
  - AC: Standing in hazard zones increases risk.
  - AC: Taking cover reduces/halts risk gain.

## Prompts + Cooldown
- As a player, I receive context prompts with cooldown.
  - AC: Prompt appears when rule condition is true.
  - AC: Same prompt cannot spam within cooldown window.

## Pause / Restart
- As a player, I can pause and restart.
  - AC: Pause stops tick updates.
  - AC: Restart resets state.

## End Summary
- As a player, I see a results summary and tips.
  - AC: Shows final risk score + 3–5 tips from tracked events.

## Notes
- As a user, I can submit an optional note after playing.
  - AC: Max length enforced.
  - AC: Note appears in list after submit.

## Reduced Motion
- As a user, I can enable reduced motion.
  - AC: Screen shake disables when enabled.
