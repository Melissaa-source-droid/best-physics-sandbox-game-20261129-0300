// The world: bodies built from the engine's particles, the spawn tools, and
// the score. A body is one part the player placed (a ball, a crate, a plank,
// a rope, a spring); the score reads the tower the parts make: how high the
// tallest part stands, and how long it stays above the sky line.
import { COLORS, GROUND_Y, PX_PER_M, SKY_LINE_Y, VIEW } from './config.js';

let nextBodyId = 1;

export function createWorld(engineApi, random) {
  const { engine, addParticle, addConstraint, removeParticle, explode } = engineApi;
  const bodies = [];
  const flashes = [];
  const state = {
    tool: 'ball',
    windOn: false,
    paused: false,
    flipped: false,
    heightM: 0,
    bestHeightM: 0,
    held: 0,
    score: 0,
    best: 0,
    parts: 0,
    message: 'Build a tower past the SKY LINE, then keep it standing.',
    messageUntil: 0,
  };

  function addBody(kind, particles, constraints, extra) {
    const body = { id: nextBodyId, kind, particles, constraints, ...extra };
    nextBodyId += 1;
    for (const p of particles) {
      p.bodyId = body.id;
      p.kind = kind;
    }
    bodies.push(body);
    state.parts = bodies.length;
    return body;
  }

  function spawnBall(x, y, radius) {
    const r = radius || 16 + random.next() * 10;
    const p = addParticle(x, y, r, 1);
    if (!p) return null;
    p.color = random.pick([COLORS.ball, COLORS.ballAlt]);
    return addBody('ball', [p], [], { radius: r, color: p.color });
  }

  function spawnBox(x, y, size, angle) {
    const s = (size || 46) / 2;
    const a = angle || 0;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    // Eight particles: four corners and four edge midpoints. The midpoints
    // matter: a crate's edge then rests on three points, not two, so the
    // contact resists the rotation that makes a two-point rest slide away.
    const offsets = [
      [-s, -s],
      [s, -s],
      [s, s],
      [-s, s],
      [0, -s],
      [s, 0],
      [0, s],
      [-s, 0],
    ];
    const ps = [];
    for (const [ox, oy] of offsets) {
      const p = addParticle(x + ox * c - oy * sn, y + ox * sn + oy * c, 6, 1);
      if (!p) return null;
      p.color = COLORS.box;
      ps.push(p);
    }
    const cs = [];
    const link = (i, j, stiff) => cs.push(addConstraint(ps[i], ps[j], Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y), stiff, 'rod'));
    link(0, 4, 1);
    link(4, 1, 1);
    link(1, 5, 1);
    link(5, 2, 1);
    link(2, 6, 1);
    link(6, 3, 1);
    link(3, 7, 1);
    link(7, 0, 1);
    link(0, 2, 1);
    link(1, 3, 1);
    link(4, 6, 1);
    link(5, 7, 1);
    return addBody('box', ps, cs, { size: size || 46 });
  }

  function spawnPlank(x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 24) return null;
    const a = addParticle(x1, y1, 9, 1);
    const b = addParticle(x2, y2, 9, 1);
    if (!a || !b) return null;
    a.color = COLORS.plank;
    b.color = COLORS.plank;
    const c = addConstraint(a, b, len, 1, 'rod');
    return addBody('plank', [a, b], [c], { length: len });
  }

  function spawnRope(x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const segments = Math.max(3, Math.min(12, Math.round(len / 22)));
    const ps = [];
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const p = addParticle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 6, 1);
      if (!p) return null;
      p.color = COLORS.rope;
      ps.push(p);
    }
    // The first link is pinned to the sky: a rope hangs from where it started.
    ps[0].pinned = true;
    ps[0].anchored = true;
    const cs = [];
    for (let i = 0; i < segments; i += 1) {
      cs.push(addConstraint(ps[i], ps[i + 1], len / segments, 1, 'rod'));
    }
    return addBody('rope', ps, cs, { length: len });
  }

  function spawnSpring(x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 30) return null;
    const a = addParticle(x1, y1, 10, 1);
    const b = addParticle(x2, y2, 10, 1);
    if (!a || !b) return null;
    a.color = COLORS.spring;
    b.color = COLORS.spring;
    // A loose constraint: it stretches under load and snaps back.
    const c = addConstraint(a, b, len, 0.12, 'spring');
    return addBody('spring', [a, b], [c], { length: len });
  }

  function removeBody(body) {
    for (const p of body.particles) {
      p.pinned = false;
      removeParticle(p);
    }
    const index = bodies.indexOf(body);
    if (index !== -1) bodies.splice(index, 1);
    state.parts = bodies.length;
  }

  function bodyAt(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const body of bodies) {
      for (const p of body.particles) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) {
          bestD = d;
          best = body;
        }
      }
    }
    return best;
  }

  function bombAt(x, y) {
    // Wake the tower first: a sleeping body's particles are pinned, and a
    // pinned particle takes no blast.
    for (const body of bodies) {
      for (const p of body.particles) {
        const dx = p.x - x;
        const dy = p.y - y;
        if (dx * dx + dy * dy < 300 * 300) {
          wakeBody(body);
          break;
        }
      }
    }
    explode(x, y, 190, 1500);
    flashes.push({ x, y, r: 24, life: 1 });
  }

  function clearAll() {
    for (let i = bodies.length - 1; i >= 0; i -= 1) removeBody(bodies[i]);
    state.held = 0;
    state.score = 0;
    state.bestHeightM = 0;
    state.heightM = 0;
  }

  // A body that has sat almost still for a while falls asleep: its
  // particles are pinned, so a settled tower stops ratcheting apart on its
  // point contacts. Anything that disturbs it — a fast neighbour, a bomb,
  // a quake, a gravity flip, a grab — wakes it again. Stillness is judged
  // on the body's centre velocity, not its fastest particle: a resting
  // crate's corners jitter while the crate itself goes nowhere.
  const SLEEP_SPEED = 0.2;
  const SLEEP_TIME = 0.3;
  const WAKE_SPEED = 1.5;
  const WAKE_DIST = 60;

  function sleepBody(body) {
    body.asleep = true;
    for (const p of body.particles) p.pinned = true;
  }

  function wakeBody(body) {
    if (!body.asleep) return;
    body.asleep = false;
    body.sleepTimer = 0;
    // A rope's anchor stays pinned: it is anchored to the sky, not asleep.
    for (const p of body.particles) {
      if (!p.anchored) p.pinned = false;
    }
  }

  function wakeAll() {
    for (const body of bodies) wakeBody(body);
  }

  function updateSleep(dt) {
    for (const body of bodies) {
      if (body.asleep) {
        // A fast particle nearby wakes a sleeping body.
        let wake = false;
        for (const p of engine.particles) {
          if (p.dead || p.pinned || p.bodyId === body.id) continue;
          const vx = p.x - p.px;
          const vy = p.y - p.py;
          if (vx * vx + vy * vy < WAKE_SPEED * WAKE_SPEED) continue;
          for (const q of body.particles) {
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            if (dx * dx + dy * dy < WAKE_DIST * WAKE_DIST) {
              wake = true;
              break;
            }
          }
          if (wake) break;
        }
        if (wake) wakeBody(body);
        continue;
      }
      let sumVx = 0;
      let sumVy = 0;
      let count = 0;
      for (const p of body.particles) {
        if (p.pinned) continue;
        sumVx += p.x - p.px;
        sumVy += p.y - p.py;
        count += 1;
      }
      const centreSpeed = count === 0 ? 0 : Math.hypot(sumVx / count, sumVy / count);
      if (centreSpeed < SLEEP_SPEED) {
        body.sleepTimer = (body.sleepTimer || 0) + dt;
        if (body.sleepTimer > SLEEP_TIME) sleepBody(body);
      } else {
        body.sleepTimer = 0;
      }
    }
  }
  function topY() {
    let top = GROUND_Y;
    for (const p of engine.particles) {
      // Ropes hang from the sky and are not part of the tower. Pinned
      // particles DO count: a crate that has fallen asleep (or a staged
      // foundation crate) is still the tower's top.
      if (p.dead || p.kind === 'rope') continue;
      if (p.y < top) top = p.y;
    }
    return top;
  }

  function updateScore(dt) {
    const top = topY();
    state.heightM = Math.max(0, (GROUND_Y - top) / PX_PER_M);
    if (state.heightM > state.bestHeightM) state.bestHeightM = state.heightM;
    if (top < SKY_LINE_Y) {
      state.held += dt;
      if (state.held > 0.5 && state.messageUntil < engine.time) {
        state.message = 'Above the SKY LINE! Hold it there — every second counts.';
        state.messageUntil = engine.time + 4;
      }
    } else {
      state.held = Math.max(0, state.held - dt * 2);
    }
    state.score = Math.round(state.bestHeightM * 10 + state.held * 5);
    if (state.score > state.best) state.best = state.score;
  }

  function quake() {
    wakeAll();
    engine.shake = 0.6;
    for (const p of engine.particles) {
      if (p.dead || p.pinned) continue;
      p.px -= (random.next() - 0.5) * 26;
    }
  }

  function update(dt) {
    if (engine.shake > 0) engine.shake = Math.max(0, engine.shake - dt);
    // Wind gusts come and go in slow waves so a tower sways instead of leaning.
    engine.windGust = state.windOn ? Math.sin(engine.time * 0.7) * 260 + Math.sin(engine.time * 1.9) * 120 : 0;
    for (let i = flashes.length - 1; i >= 0; i -= 1) {
      flashes[i].life -= dt * 2.2;
      flashes[i].r += dt * 260;
      if (flashes[i].life <= 0) flashes.splice(i, 1);
    }
    updateSleep(dt);
    updateScore(dt);
  }

  function reset() {
    clearAll();
    engine.gravityDir = 1;
    engine.wind = 0;
    engine.windGust = 0;
    state.windOn = false;
    state.flipped = false;
    state.paused = false;
    state.tool = 'ball';
    state.message = 'Build a tower past the SKY LINE, then keep it standing.';
    state.messageUntil = 0;
  }

  return {
    bodies,
    flashes,
    state,
    spawnBall,
    spawnBox,
    spawnPlank,
    spawnRope,
    spawnSpring,
    removeBody,
    bodyAt,
    bombAt,
    clearAll,
    quake,
    update,
    reset,
    topY,
    wakeAll,
    wakeBody,
  };
}
