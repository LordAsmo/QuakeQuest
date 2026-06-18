# Quake Quest — PRD (MVP)

## Summary
A React web app with an interactive earthquake-awareness mini-game set in a school. Short replayable runs teach students (12–17) survival behaviors via risk meter feedback and context prompts (e.g., “Drop, Cover, Hold On”). Optional reflection notes can be submitted below results.

## Problem
Static materials (posters/pamphlets) don’t replicate time pressure and chaotic decision-making during earthquakes.

## Goals
- Teach real-time earthquake safety behaviors through interactive play.
- Provide immediate feedback (risk meter + prompts).
- Encourage replay with short runs (1–3 min).
- Optional notes (reflection) after play.

## Non-goals
- 3D realism, advanced physics
- Multi-level campaign, multiplayer
- Live seismic feeds / official alerts
- Complex NPC AI (MVP minimal)

## Personas
- Secondary students (12–17)
- Teachers/facilitators
- General learners

## User Journeys
1) Landing → Start Run
2) Play loop: quake intensity + hazards + prompts + risk meter
3) Results summary + tips
4) Optional note submit + list

## Functional Requirements
### Pages
- Home: start + how to play
- Play: game board, HUD, pause/restart
- Results: score breakdown + tips + notes

### Game Loop
- Keyboard movement + collision
- Intensity levels (mild/moderate/severe)
- Aftershocks
- Risk meter updates
- Context prompts w/ cooldown
- End conditions + summary

### Notes
- Text input + submit
- Stored in localStorage (MVP), optional API later

## Non-functional Requirements
- Responsive, keyboard accessible
- Reduced motion toggle (disable screen shake)
- Fast load, stable 60fps-ish
- No personal data required

## Data Model
- RunResult: score, events, tips
- Note: id, text, createdAt
- Settings: reducedMotion, sound

## Analytics (optional)
- run_started, run_completed
- avg_risk_score
- replay_rate
- note_submitted

## Risks
- Scope creep
- Too many prompts interrupt play
- Motion sickness from shake

## Milestones
- Movement + collisions
- Intensity + aftershock timing
- Risk meter + prompts
- Results + notes
- Polish + accessibility

## Out of Scope
(List explicitly)
