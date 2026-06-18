# Removals and Cleanup Made

## Removed components/files
- Removed `src/components/ParticleSystem.tsx`.
- Removed `src/components/AchievementSystem.tsx`.
- Removed `src/components/Settings.tsx`.

## Cleaned references
- Removed `ParticleSystem` import and JSX from `src/pages/PlayPage.tsx`.
- Removed `AchievementSystem` import and JSX from `src/pages/PlayPage.tsx`.
- Removed unused `achievements` storage key from `src/utils/storage.ts`.

## Notes
- The `Expert` text is not from `AchievementSystem.tsx`; it comes from `StatsTracker.tsx` as a performance-level label based on success rate.
- `StatsTracker.tsx` was kept because it is the performance meter/history system, not the achievement popup system.

## Validation
- `tsc --noEmit` passed.
- `tsc --noEmit --noUnusedLocals --noUnusedParameters` passed.
