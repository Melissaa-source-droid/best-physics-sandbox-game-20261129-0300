// Skywright's physics: a small verlet engine written from scratch.
// A particle is a point with a radius and a previous position (its velocity is
// the difference); a constraint holds two particles at a rest distance. Boxes
// are eight particles with edge and diagonal constraints, planks two particles
// with one constraint, ropes chains of them. Collisions run on a uniform grid
// so a chaotic pile stays fast. No library, no vendored engine.
import { GROUND_Y, MAX_PARTICLES, STEP, TOOLBAR_H, VIEW } from './config.js';

const CELL = 40;

export function createEngine() {
  const particles = [];
  const constraints = [];
  const engine = {
    particles,
    constraints,
    gravity: 1500,
    gravityDir: 1,
    wind: 0,
    windGust: 0,
    shake: 0,
    time: 0,
    grabbed: null,
    grabX: 0,
    grabY: 0,
  };

  function addParticle(x, y, radius, invMass) {
    if (particles.length >= MAX_PARTICLES) return null;
    const p = { x, y, px: x, py: y, r: radius, invMass, pinned: false, anchored: false, bodyId: -1, kind: 'ball', dead: false };
    particles.push(p);
    return p;
  }

  function addConstraint(a, b, rest, stiff, type) {
    const c = { a, b, rest, stiff, type: type || 'rod' };
    constraints.push(c);
    return c;
  }

  function removeParticle(p) {
    p.dead = true;
  }

  function sweepDead() {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      if (particles[i].dead) particles.splice(i, 1);
    }
    for (let i = constraints.length - 1; i >= 0; i -= 1) {
      if (constraints[i].a.dead || constraints[i].b.dead) constraints.splice(i, 1);
    }
  }

  // One fixed step, in two half-steps: halving the step halves the distance
  // a part sinks into the one below it before the contact pushes back, which
  // is what keeps a short stack standing instead of flowing downward.
  function step(dt) {
    const half = dt / 2;
    stepHalf(half);
    stepHalf(half);
  }

  function stepHalf(dt) {
    engine.time += dt;
    const g = engine.gravity * engine.gravityDir;
    const w = engine.wind + engine.windGust;
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (p.pinned || p.dead) continue;
      const vx = (p.x - p.px) * 0.998;
      const vy = (p.y - p.py) * 0.998;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + w * dt * dt;
      p.y += vy + g * dt * dt;
    }
    if (engine.grabbed && !engine.grabbed.dead) {
      const p = engine.grabbed;
      // A stiff spring to the pointer: the part follows the hand, but keeps weight.
      p.x += (engine.grabX - p.x) * 0.45;
      p.y += (engine.grabY - p.y) * 0.45;
      p.px = p.x;
      p.py = p.y;
    }
    // Constraints and collisions are solved together, a few rounds each:
    // a collision that lifts a crate's bottom must lift its top too, and
    // only the constraints can do that.
    for (let pass = 0; pass < 4; pass += 1) {
      solveConstraints();
      collide();
    }
    sweepDead();
  }

  function solveConstraints() {
    for (let i = 0; i < constraints.length; i += 1) {
      const c = constraints[i];
      const a = c.a;
      const b = c.b;
      if (a.dead || b.dead) continue;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      dx /= dist;
      dy /= dist;
      // Position-based dynamics: move each end along the line by its share
      // of the full length error, not a fraction of it.
      const diff = dist - c.rest;
      const w1 = a.invMass;
      const w2 = b.invMass;
      const sum = w1 + w2;
      if (sum === 0) continue;
      const k = c.stiff;
      const f = diff * k;
      a.x += dx * f * (w1 / sum);
      a.y += dy * f * (w1 / sum);
      b.x -= dx * f * (w2 / sum);
      b.y -= dy * f * (w2 / sum);
    }
  }

  function collide() {
    // Uniform grid: each particle only tests the cells around its own.
    const grid = new Map();
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (p.dead) continue;
      const key = `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}`;
      let cell = grid.get(key);
      if (!cell) {
        cell = [];
        grid.set(key, cell);
      }
      cell.push(p);
    }
    for (let i = 0; i < particles.length; i += 1) {
      const a = particles[i];
      if (a.dead) continue;
      const cx = Math.floor(a.x / CELL);
      const cy = Math.floor(a.y / CELL);
      for (let gx = cx - 1; gx <= cx + 1; gx += 1) {
        for (let gy = cy - 1; gy <= cy + 1; gy += 1) {
          const cell = grid.get(`${gx},${gy}`);
          if (!cell) continue;
          for (let j = 0; j < cell.length; j += 1) {
            const b = cell[j];
            if (b === a || b.dead) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const min = a.r + b.r;
            const d2 = dx * dx + dy * dy;
            if (d2 >= min * min || d2 === 0) continue;
            const d = Math.sqrt(d2);
            const w1 = a.invMass;
            const w2 = b.invMass;
            const sum = w1 + w2;
            if (sum === 0) continue;
            const nx = dx / d;
            const ny = dy / d;
            // Relative velocity, split into a normal part (along the line of
            // centres) and a tangential part. Both are read before the push:
            // the push moves positions but not previous positions, so it
            // would read as extra velocity afterwards.
            const rvx = (b.x - b.px) - (a.x - a.px);
            const rvy = (b.y - b.py) - (a.y - a.py);
            const vn = rvx * nx + rvy * ny;
            const tvx = rvx - nx * vn;
            const tvy = rvy - ny * vn;
            // Positional: separate the overlap along the normal.
            const overlap = (min - d) / d;
            const push = overlap * 0.5;
            a.x -= dx * push * (w1 / sum);
            a.y -= dy * push * (w1 / sum);
            b.x += dx * push * (w2 / sum);
            b.y += dy * push * (w2 / sum);
            // Velocity: an approaching pair stops approaching (restitution
            // zero), sharing the correction by inverse mass. Without this
            // the push alone leaves the downward velocity in place, so a
            // crate keeps sinking into the one below it and bounces instead
            // of resting.
            if (vn < 0) {
              a.px -= nx * vn * (w1 / sum);
              a.py -= ny * vn * (w1 / sum);
              b.px += nx * vn * (w2 / sum);
              b.py += ny * vn * (w2 / sum);
            }
            // Contact friction: dampen the tangential part of the relative
            // velocity, so stacked crates grip instead of sliding off each
            // other. A resting contact locks outright (static friction):
            // without it a crate balanced on point contacts slides away on
            // the slightest tilt, because gravity gains a tangential
            // component the moment the contact normal tilts. A fast contact
            // (a rolling ball) only gets viscous damping, so it keeps moving.
            const tSpeed = Math.hypot(tvx, tvy);
            const mu = tSpeed < 0.6 ? 1.0 : 0.35;
            a.px -= tvx * mu * (w1 / sum);
            a.py -= tvy * mu * (w1 / sum);
            b.px += tvx * mu * (w2 / sum);
            b.py += tvy * mu * (w2 / sum);
          }
        }
      }
    }
    // World bounds: ground, ceiling just under the toolbar, and the side walls.
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (p.dead || p.pinned) continue;
      if (engine.gravityDir > 0) {
        if (p.y + p.r > GROUND_Y) {
          p.y = GROUND_Y - p.r;
          // Kill the vertical velocity on contact: no bounce, the part rests.
          p.py = p.y;
          // Ground friction: horizontal motion dies a little on contact.
          p.px = p.x - (p.x - p.px) * 0.55;
        }
      } else if (p.y - p.r < TOOLBAR_H + 4) {
        p.y = TOOLBAR_H + 4 + p.r;
        p.py = p.y;
        p.px = p.x - (p.x - p.px) * 0.55;
      }
      if (p.x - p.r < 0) {
        p.x = p.r;
        p.px = p.x;
      } else if (p.x + p.r > VIEW.width) {
        p.x = VIEW.width - p.r;
        p.px = p.x;
      }
      if (engine.gravityDir > 0 && p.y - p.r < TOOLBAR_H + 4) {
        p.y = TOOLBAR_H + 4 + p.r;
        p.py = p.y;
      }
      if (engine.gravityDir < 0 && p.y + p.r > GROUND_Y) {
        p.y = GROUND_Y - p.r;
        p.py = p.y;
      }
    }
  }

  // A radial blast: every particle near (x, y) is thrown away from the centre,
  // harder the closer it is. The impulse goes through the previous position,
  // which is how verlet stores velocity.
  function explode(x, y, radius, power) {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (p.dead || p.pinned) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d > radius) continue;
      const strength = power * (1 - d / radius) + 40;
      const nx = d === 0 ? 0 : dx / d;
      const ny = d === 0 ? -1 : dy / d;
      p.px -= nx * strength * STEP;
      p.py -= ny * strength * STEP;
    }
  }

  // Nearest live particle within `maxDist` of a point, for grabbing and erasing.
  function nearestParticle(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (p.dead) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  return { engine, addParticle, addConstraint, removeParticle, step, explode, nearestParticle };
}
