# QuakeQuest Fixes Made

This version focuses on source-code cleanup and gameplay reliability while leaving `src/components/Settings.tsx` untouched, as requested.

## Engine fixes
- Replaced hardcoded glass bounds (`25 x 25`) with `GRID_W` and `GRID_H`.
- Replaced invalid glass source tile `x: 21` with a valid classroom tile.
- Added map-specific glass source tiles for classroom and outdoor maps.
- Passed `mapId` into the glass `isBlocked()` check so outdoor map logic does not accidentally use classroom blocking.
- Removed duplicate `TOOK_COVER` event generation from glass-hit protection logic.
- Avoided repeated nearby-debris checks by storing `nearDynamicBlock` once and reusing it for risk and HP calculations.
- Prevented multiple item-use paths firing in the same frame by changing quick-use / selected-use / first-aid-use into a priority `if / else if` chain.
- Refreshed the nearby NPC target after item use because whistle/first-aid can change NPC state before interaction.
- Removed the unnecessary `advanceNpcState()` helper and directly changed freed trapped NPCs to `following`.

## Map fixes
- Fixed the outdoor building door logic by checking the door before the building wall block.
- Moved the outdoor first aid kit from a blocked wall tile to a walkable medical tile.
- Moved the outdoor trapped NPC from a blocked wall tile to a reachable walkable tile.
- Cleaned the outdoor medical zone so all aid tiles are walkable.
- Moved debris candidate points so declared debris positions match actual falling-object zones.

## Achievement fixes
- Fixed `AchievementSystem` so it can receive `state.result` from `PlayPage`.
- Removed unused `lsGet` and unused `stats` variable.
- Added a result signature guard so the same finished run is not counted repeatedly.
- Fixed `First Steps` so completing any run unlocks it, matching its description.
- Changed impossible achievement rules:
  - `Quick Evacuator` became `Calm Evacuator`, unlocked by a successful run with final risk below 40.
  - `Risk Taker` now uses final risk above 60 instead of above 90, because success requires risk below 70.
- Capped progress achievements so progress does not exceed max values.

## Tutorial / Home page fixes
- Connected tutorial preview mode properly.
- The home-page Tutorial button now opens preview mode and closes back to Home instead of forcing the game to start.
- First-time training tutorial still starts the game after completion/skip.
- Removed unused tutorial highlight fields because no highlight system was implemented.
- Removed unused commented settings wiring from HomePage while leaving `Settings.tsx` itself untouched.

## UI / feedback fixes
- Fixed the quick item concept so `R + 1/2/3/4` can register even if the UI wheel state has not updated yet.
- Changed HP display to `Math.max(0, Math.round(state.hp))` to prevent `-0` display.
- Removed unused `hpColor` import from `GameBoard`.
- Replaced `any` in `IsoGlassShards` with a typed props interface.
- Moved active map grid calculation outside the tile render loop.
- Removed `usedAt` from `ItemInstance` because item usage is already tracked by `RunEvent`.
- Removed duplicate `notes` key from shared storage constants because notes use their own storage module.

## Sound / particle / indicator fixes
- Made pickup sound actually play once when inventory length increases.
- Improved `SoundManager` typing for prefixed Web Audio API access.
- Reworked `ParticleSystem` so the animation loop does not restart every frame.
- Replaced exact floating-point debris timing check with new-block-id tracking.
- Prevented damage/heal indicators from displaying `0`, `+0`, or `-0`.

## Validation
- `npx tsc --noEmit` passes.
- `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` passes.
- Full Vite build/test could not run inside this container because the uploaded `node_modules` is missing Rollup's Linux optional package (`@rollup/rollup-linux-x64-gnu`). This is a dependency packaging issue, not a source-code error. Run `npm install` on your own machine before `npm run dev`, `npm run build`, or `npm test`.
