import { CanvasManager } from './core/Canvas.js';
import { Game } from './core/Game.js';
import { LaunchScreen } from './scenes/LaunchScreen.js';
import { PlayScene } from './scenes/PlayScene.js';
import { GAME_STATES, LEVEL_CONFIG } from './utils/Constants.js';

function bootstrap() {
  const canvasEl = document.getElementById('game-canvas');
  const launchOverlay = document.getElementById('launch-screen');
  const trainingButton = document.getElementById('training-btn');
  const blockerButton = document.getElementById('blocker-btn');
  const rushButton = document.getElementById('rush-btn');
  const pressureButton = document.getElementById('pressure-btn');
  const challengeButton = document.getElementById('challenge-btn');
  const startButton = document.getElementById('start-btn');
  const backToTitleButton = document.getElementById('back-to-title-btn');

  const canvasManager = new CanvasManager(canvasEl);

  let game = null;

  const playScene = new PlayScene({
    backButton: backToTitleButton,
    onExitToTitle: () => game.setState(GAME_STATES.LAUNCH),
  });

  const startLevel = (level) => {
    playScene.setLevel(level);
    game.setState(GAME_STATES.PLAYING);
  };

  trainingButton?.addEventListener('click', () => startLevel(LEVEL_CONFIG.TRAINING));
  blockerButton?.addEventListener('click', () => startLevel(LEVEL_CONFIG.BLOCKER_SURVIVAL));
  rushButton?.addEventListener('click', () => startLevel(LEVEL_CONFIG.COMBO_RUSH));
  pressureButton?.addEventListener('click', () => startLevel(LEVEL_CONFIG.ARENA_PRESSURE));
  challengeButton?.addEventListener('click', () => startLevel(LEVEL_CONFIG.CHALLENGE));

  const launchScene = new LaunchScreen({
    overlayElement: launchOverlay,
    startButton,
    onStart: () => startLevel(LEVEL_CONFIG.SURVIVAL),
  });

  game = new Game(canvasManager, {
    [GAME_STATES.LAUNCH]: launchScene,
    [GAME_STATES.PLAYING]: playScene,
  });

  game.start();
}

window.addEventListener('DOMContentLoaded', bootstrap);
