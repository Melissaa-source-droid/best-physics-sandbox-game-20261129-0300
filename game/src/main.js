// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The title is the play screen itself: the
// sandbox is open from the first frame, the tower is the goal.
//
// ?seed=N fixes the random pattern. ?shot=build|collapse|toolbar|result
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createEngine } from './engine.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const engineApi = createEngine();
const world = createWorld(engineApi, random);
const drag = { active: false, startX: 0, startY: 0, x: 0, y: 0, grabbed: null };
const renderer = createRenderer(canvas, world, engineApi, drag);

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

function advance(seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    engineApi.step(STEP);
    world.update(STEP);
  }
}

function runShot(name) {
  createInput(canvas, world, engineApi, drag);
  drag.active = false;
  stageShot(name, world, random, advance);
  // Set after staging: stageShot resets the world (and the tool) first.
  // The toolbar shot shows a plank mid-drag: fake the drag state the
  // renderer draws as a preview.
  if (name === 'toolbar') {
    drag.active = true;
    drag.startX = 880;
    drag.startY = 520;
    drag.x = 1060;
    drag.y = 460;
    world.state.tool = 'plank';
  }
  world.state.best = Math.max(readBest(), world.state.score);
  let painted = 0;
  function paint() {
    renderer.draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(canvas, world, engineApi, drag);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (!world.state.paused) {
      while (accumulator >= STEP) {
        engineApi.step(STEP);
        world.update(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    world.state.best = best;
    renderer.draw();
  }

  announce('Skywright. Build a tower past the sky line. Press 1 to 0 to pick a tool.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
