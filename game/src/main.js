// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, paused and game over.
//
// ?seed=N fixes the pattern. ?shot=start|play|wave|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
// ?sim=SECONDS runs the autopilot headless for that long and prints the balance
// result into the page, for tuning without a human player.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGame, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_TREE_HIT, EVENT_WAVE } from './game.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilot, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const simParam = Number.parseInt(params.get('sim') ?? '', 10);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Headless balance run: the autopilot plays, and the result lands in the DOM. */
function runSim(seconds) {
  const total = Math.floor(seconds / STEP);
  let maxWave = 0;
  for (let i = 0; i < total; i += 1) {
    game.step(STEP, autopilot(game.state), false);
    maxWave = Math.max(maxWave, game.state.wave);
    if (game.state.over) break;
  }
  const state = game.state;
  const result = {
    seed,
    seconds: Math.round(state.time),
    score: state.score,
    wave: state.wave,
    maxWave,
    kills: state.kills,
    lives: state.lives,
    treeHp: state.treeHp,
    over: state.over,
    overReason: state.overReason,
  };
  document.title = `SIM ${JSON.stringify(result)}`;
  const pre = document.createElement('pre');
  pre.id = 'simresult';
  pre.textContent = JSON.stringify(result);
  document.body.appendChild(pre);
  window.__simDone = true;
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.ensure();
    audio.startPad();
    game.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Defend the Last Tree.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.gameOver();
    if (game.state.score > best) {
      best = game.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${game.state.score}. Best ${best}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_WAVE) audio.waveHorn();
    if (events & EVENT_HIT) audio.hurt();
    if (events & EVENT_TREE_HIT) audio.treeHit();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_OVER) endGame();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.ensure();
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      game.step(STEP, { move: { x: 0, y: 0 }, aim: { x: 640, y: 200 }, firing: false }, true);
      return;
    }
    const control = { move: input.direction(), aim: input.aim(), firing: input.firing() };
    const events = game.step(STEP, control, false);
    handleEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting blight eat unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('NOVA ORCHARD. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (Number.isInteger(simParam) && simParam > 0) runSim(simParam);
else if (shot) runShot(shot);
else runGame();
