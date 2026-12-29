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

export const PLAYER_CONFIG = Object.freeze({
  WIDTH: 34,
  HEIGHT: 52,
  MOVE_SPEED: 390,
  GROUND_ACCEL: 3100,
  AIR_ACCEL: 2100,
  TURN_BOOST: 1.85,
  GROUND_FRICTION: 2600,
  GRAVITY: 1750,
  APEX_GRAVITY_SCALE: 0.72,
  APEX_VELOCITY_THRESHOLD: 95,
  FAST_FALL_MULTIPLIER: 1.65,
  MAX_FALL_SPEED: 960,
  JUMP_VELOCITY: -670,
  DOUBLE_JUMP_VELOCITY: -610,
  JUMP_CUT_MULTIPLIER: 0.48,
  MAX_AIR_JUMPS: 1,
  COYOTE_TIME: 0.11,
  JUMP_BUFFER: 0.13,
  DROP_THROUGH_TIME: 0.2,
  DASH_SPEED: 790,
  DASH_DURATION: 0.15,
  DASH_COOLDOWN: 0.55,
  DASH_BUFFER: 0.1,
  STRIKE_DURATION: 0.18,
  STRIKE_COOLDOWN: 0.24,
  STRIKE_BUFFER: 0.1,
});

export const COMBO_CONFIG = Object.freeze({
  DECAY_DURATION: 2.8,
  CHAIN_TIME_BONUS: 0.25,
  MAX_HISTORY: 4,
  MULTIPLIER_STEP: 5,
  MAX_MULTIPLIER: 8,
  BREAK_MIN_COMBO: 3,
  BREAK_DANGER_PENALTY: 6,
  REWARD_PER_TIER: 150,
  TIER_NAMES: Object.freeze({
    1: 'READY',
    2: 'HOT',
    3: 'BLAZING',
    4: 'HYPER',
    5: 'OVERDRIVE',
  }),
  POINTS: Object.freeze({
    JUMP: 40,
    DOUBLE_JUMP: 80,
    DASH: 75,
    STRIKE: 100,
  }),
});

export const SURVIVAL_CONFIG = Object.freeze({
  MAX_DANGER: 100,
  BASE_BUILD_RATE: 14,       // per second when combo is inactive
  ESCALATION_PER_MIN: 8,     // extra buildup per minute survived
  PRESSURE_INTERVAL: 20,     // seconds per pressure level
  DRAIN_BASE_RATE: 8,        // per second when combo is active
  DRAIN_PER_MULTIPLIER: 3.5, // bonus drain per multiplier level
  ACTION_PURGE: 2.4,         // instant danger reduction per action
  CHAIN_PURGE_BONUS: 1.6,    // extra reduction when chaining different actions
  WARNING_THRESHOLD: 40,
  CRITICAL_THRESHOLD: 75,
  SAFE_ZONE_RADIUS: 118,
  SAFE_ZONE_DURATION: 9,
  SAFE_ZONE_MIN_DURATION: 5,
  SAFE_ZONE_BUILD_FACTOR: 0.45,
  SAFE_ZONE_DRAIN_FACTOR: 1.5,
});

export const TARGET_CONFIG = Object.freeze({
  MAX_ACTIVE: 5,
  INITIAL_COUNT: 3,
  SPAWN_INTERVAL: 1.8,
  MIN_SPAWN_INTERVAL: 0.75,
  RADIUS_MIN: 16,
  RADIUS_MAX: 21,
  POINTS: Object.freeze({
    orb: 150,
    drifter: 200,
    pulse: 275,
    bonus: 500,
  }),
});

export const LEVEL_CONFIG = Object.freeze({
  TRAINING: Object.freeze({
    id: 'training',
    label: 'LEVEL 1: COMBO TRAINING',
    stationaryOnly: true,
    noPressure: true,
    blockersEnabled: false,
    targetLifetime: 0,
    goalCombo: 10,
  }),
  BLOCKER_SURVIVAL: Object.freeze({
    id: 'blocker',
    label: 'LEVEL 2: BLOCKER SURVIVAL',
    stationaryOnly: false,
    noPressure: false,
    blockersEnabled: true,
    blockerCount: 3,
    targetLifetime: 6.5,
    targetSpeedMultiplier: 1,
    scoreMultiplier: 1,
  }),
  COMBO_RUSH: Object.freeze({
    id: 'rush',
    label: 'LEVEL 3: COMBO RUSH',
    stationaryOnly: false,
    noPressure: false,
    blockersEnabled: true,
    blockerCount: 5,
    rotatingBlockers: false,
    shrinkingSafeZone: false,
    dangerBuildMultiplier: 1,
    targetLifetime: 4.8,
    targetSpeedMultiplier: 1.55,
    scoreMultiplier: 2,
  }),
  ARENA_PRESSURE: Object.freeze({
    id: 'pressure',
    label: 'LEVEL 4: ARENA PRESSURE',
    stationaryOnly: false,
    noPressure: false,
    blockersEnabled: true,
    blockerCount: 3,
    rotatingBlockers: true,
    shrinkingSafeZone: true,
    dangerBuildMultiplier: 1.55,
    targetLifetime: 4.5,
    targetSpeedMultiplier: 1.35,
    scoreMultiplier: 2.5,
  }),
  SURVIVAL: Object.freeze({
    id: 'survival',
    label: 'SURVIVAL MODE',
    stationaryOnly: false,
    noPressure: false,
    blockersEnabled: false,
    rotatingBlockers: false,
    shrinkingSafeZone: false,
    dangerBuildMultiplier: 1,
    targetLifetime: 0,
    targetSpeedMultiplier: 1,
    scoreMultiplier: 1,
  }),
  CHALLENGE: Object.freeze({
    id: 'challenge',
    label: 'ARENA CHALLENGE: OVERDRIVE',
    stationaryOnly: false,
    noPressure: false,
    blockersEnabled: true,
    blockerCount: 4,
    rotatingBlockers: true,
    shrinkingSafeZone: true,
    dangerBuildMultiplier: 1.4,
    targetLifetime: 4.2,
    targetSpeedMultiplier: 1.75,
    scoreMultiplier: 3,
    goalCombo: 20,
  }),
});

export const LEVEL_ORDER = Object.freeze([
  LEVEL_CONFIG.TRAINING,
  LEVEL_CONFIG.BLOCKER_SURVIVAL,
  LEVEL_CONFIG.COMBO_RUSH,
  LEVEL_CONFIG.ARENA_PRESSURE,
  LEVEL_CONFIG.CHALLENGE,
  LEVEL_CONFIG.SURVIVAL,
]);
