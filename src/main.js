import { CanvasManager } from './core/Canvas.js';
import { Game } from './core/Game.js';
import { LaunchScreen } from './scenes/LaunchScreen.js';
import { PlayScene } from './scenes/PlayScene.js';
import { GAME_STATES } from './utils/Constants.js';

function bootstrap() {
  const canvasEl = document.getElementById('game-canvas');
  const launchOverlay = document.getElementById('launch-screen');
  const startButton = document.getElementById('start-btn');
  const hudOverlay = document.getElementById('hud-overlay');
  const backToTitleButton = document.getElementById('back-to-title-btn');

  const canvasManager = new CanvasManager(canvasEl);

  let game = null;

  const launchScene = new LaunchScreen({
    overlayElement: launchOverlay,
    startButton,
    onStart: () => game.setState(GAME_STATES.PLAYING),
  });

  const playScene = new PlayScene({
    hudElement: hudOverlay,
    backButton: backToTitleButton,
    onExitToTitle: () => game.setState(GAME_STATES.LAUNCH),
  });

  game = new Game(canvasManager, {
    [GAME_STATES.LAUNCH]: launchScene,
    [GAME_STATES.PLAYING]: playScene,
  });

  game.start();
}

window.addEventListener('DOMContentLoaded', bootstrap);
