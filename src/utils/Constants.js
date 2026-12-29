export const GAME_STATES = Object.freeze({
  LAUNCH: 'LAUNCH',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
});

export const COLORS = Object.freeze({
  BG_DEEP: '#090b12',
  BG_MID: '#101528',
  BG_HORIZON: '#19142b',
  GRID_LINE: 'rgba(255, 255, 255, 0.045)',
  ACCENT_PRIMARY: '#ff5e3a',
  ACCENT_SECONDARY: '#ffb830',
  ACCENT_CYAN: '#38bdf8',
  PARTICLE_SOFT: 'rgba(255, 184, 48, 0.35)',
  TEXT_MUTED: '#9aa4bf',
  PLATFORM_BODY: '#181e34',
  PLATFORM_DARK: '#0f1324',
  BOUNDARY_STEEL: '#1c2238',
});

export const LOOP_CONFIG = Object.freeze({
  MAX_DELTA_SECONDS: 0.05,
  GRID_SIZE: 48,
});

export const ARENA_CONFIG = Object.freeze({
  WIDTH: 1280,
  HEIGHT: 720,
  WALL_THICKNESS: 28,
  CEILING_THICKNESS: 24,
  FLOOR_HEIGHT: 64,
});
