// Hero click rules. Pure: decides what a click does, the caller performs it.
// s: {onName, reducedMotion, gameActive}
// Clicking the name starts the game; under reduced motion there is no game.
export function clickAction(s) {
  if (s.gameActive || s.reducedMotion) return 'none';
  return s.onName ? 'startGame' : 'none';
}
