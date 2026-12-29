export const IS_POKI = import.meta.env.VITE_PLATFORM === 'poki'
export const IS_IOS = import.meta.env.VITE_PLATFORM === 'ios'
// Fill the whole screen instead of letterboxing a fixed 480x800 frame.
export const FULL_VIEWPORT = IS_POKI || IS_IOS
// Canvas pixels per CSS pixel. Phones have 2-3 real pixels per CSS pixel, so
// drawing at 1 leaves sprites blocky. Browsers on Poki are capped lower
// because they include much weaker devices.
export const RENDER_SCALE = FULL_VIEWPORT
  ? Math.max(1, Math.min(window.devicePixelRatio || 1, IS_IOS ? 3 : 2))
  : 1
// Poki and iOS ship fully offline: no Firebase, nicknames or online scores.
export const HAS_ONLINE_LEADERBOARD = !IS_POKI && !IS_IOS
