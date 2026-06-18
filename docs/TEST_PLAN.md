# Test Plan

## Unit Tests
- risk calculation: intensity + zones + cover
- clamp logic
- intensity timeline function
- prompt cooldown logic

## Integration Tests
- tick progression triggers intensity changes at right time
- aftershock triggers according to probability stub
- pause stops updates, restart resets

## Manual QA Checklist
Gameplay
- movement blocked by walls
- cover works
- prompts not spamming
- results summary shows meaningful tips
UI/Accessibility
- keyboard navigation
- reduced motion disables shake
- responsive layout
Notes
- max length enforced
- persists after refresh (localStorage)
