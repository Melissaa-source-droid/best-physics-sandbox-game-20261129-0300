// Input: the mouse and the keyboard. Clicking a toolbar button picks a tool;
// on the canvas, click tools spawn at once and drag tools (plank, rope,
// spring) span from press to release; Grab drags a part by its nearest
// particle, Bomb blasts, Erase removes. Keys 1-0 pick tools, G flips gravity,
// Space pauses, C clears.
import { TOOLS, TOOLBAR_H, VIEW } from './config.js';

export function toolbarButtons(canvasWidth, offsetX) {
  const buttons = [];
  const gap = 6;
  const off = offsetX || 0;
  const width = Math.floor((canvasWidth - gap * (TOOLS.length + 1)) / TOOLS.length);
  for (let i = 0; i < TOOLS.length; i += 1) {
    buttons.push({
      tool: TOOLS[i],
      x: off + gap + i * (width + gap),
      y: 10,
      w: width,
      h: 44,
    });
  }
  return buttons;
}

export function createInput(canvas, world, engineApi, drag) {
  const { engine, nearestParticle } = engineApi;
  const state = world.state;
  const actions = { pressed: new Set() };

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  function buttonAt(x, y) {
    // The title takes the left 180 px; the buttons live right of it.
    for (const b of toolbarButtons(VIEW.width - 180, 180)) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.tool;
    }
    return null;
  }

  function applyToolAction(tool) {
    if (tool.id === 'wind') {
      state.windOn = !state.windOn;
      if (state.windOn) world.wakeAll();
      state.message = state.windOn ? 'Wind is up — hold on to your tower!' : 'Wind died down.';
      state.messageUntil = engine.time + 3;
    } else if (tool.id === 'quake') {
      world.quake();
      state.message = 'Earthquake! How much of your tower survives?';
      state.messageUntil = engine.time + 3;
    } else if (tool.id === 'flip') {
      state.flipped = !state.flipped;
      engine.gravityDir = state.flipped ? -1 : 1;
      world.wakeAll();
      state.message = state.flipped ? 'Gravity flipped — everything falls UP!' : 'Gravity back to normal.';
      state.messageUntil = engine.time + 3;
    } else if (tool.id === 'pause') {
      state.paused = !state.paused;
    } else if (tool.id === 'clear') {
      world.clearAll();
      state.message = 'Cleared. Build something taller this time.';
      state.messageUntil = engine.time + 3;
    } else {
      state.tool = tool.id;
    }
  }

  function spawnAt(toolId, x, y) {
    if (toolId === 'ball') world.spawnBall(x, y);
    else if (toolId === 'box') world.spawnBox(x, y, 46, (Math.random() - 0.5) * 0.3);
    else if (toolId === 'bomb') world.bombAt(x, y);
    else if (toolId === 'erase') {
      const body = world.bodyAt(x, y, 42);
      if (body) world.removeBody(body);
    }
  }

  function onPointerDown(event) {
    const { x, y } = toWorld(event);
    const button = buttonAt(x, y);
    if (button) {
      applyToolAction(button);
      return;
    }
    if (y < TOOLBAR_H) return;
    const tool = state.tool;
    if (tool === 'grab') {
      const p = nearestParticle(x, y, 60);
      if (p) {
        // A sleeping body wakes when the player picks it up.
        const body = world.bodies.find((b) => b.id === p.bodyId);
        if (body) world.wakeBody(body);
        drag.grabbed = p;
        engine.grabbed = p;
        engine.grabX = x;
        engine.grabY = y;
      }
      drag.active = true;
      drag.startX = x;
      drag.startY = y;
      drag.x = x;
      drag.y = y;
      return;
    }
    if (tool === 'plank' || tool === 'rope' || tool === 'spring') {
      drag.active = true;
      drag.startX = x;
      drag.startY = y;
      drag.x = x;
      drag.y = y;
      return;
    }
    spawnAt(tool, x, y);
  }

  function onPointerMove(event) {
    const { x, y } = toWorld(event);
    drag.x = x;
    drag.y = y;
    if (drag.grabbed) {
      engine.grabX = x;
      engine.grabY = y;
    }
  }

  function onPointerUp(event) {
    const { x, y } = toWorld(event);
    if (drag.grabbed) {
      engine.grabbed = null;
      drag.grabbed = null;
      drag.active = false;
      return;
    }
    if (drag.active) {
      const tool = state.tool;
      if (tool === 'plank') world.spawnPlank(drag.startX, drag.startY, x, y);
      else if (tool === 'rope') world.spawnRope(drag.startX, drag.startY, x, y);
      else if (tool === 'spring') world.spawnSpring(drag.startX, drag.startY, x, y);
    }
    drag.active = false;
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    const byKey = TOOLS.find((t) => t.key.toLowerCase() === key);
    if (byKey) {
      applyToolAction(byKey);
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      applyToolAction(TOOLS.find((t) => t.id === 'pause'));
      event.preventDefault();
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);

  return { drag, actions };
}
