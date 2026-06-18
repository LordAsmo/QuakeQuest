# Technical Architecture (Vercel-ready)

## Stack
- React + TypeScript (Vite)
- React Router
- LocalStorage for notes (MVP)
- Optional later: Vercel Functions + DB

## State Management
- Game state via custom hook useGameLoop()
- Derived UI state: prompts, risk, intensity, result

## Keyboard Input
- keydown/keyup listeners in PlayPage or useGameLoop
- map keys to actions (move, cover, pause)

## Deployment
- Vercel: import Git repo
- Build command: npm run build
- Output dir: dist

## Notes Storage Options
### MVP: localStorage
- notes stored under key "quakequest_notes"

### Later: API route
- POST /api/notes
- GET /api/notes
- DB: Postgres (Neon/Supabase) or KV
