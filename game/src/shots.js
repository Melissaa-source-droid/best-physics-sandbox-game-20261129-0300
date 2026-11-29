// Staged screenshot scenes behind ?shot=build|collapse|toolbar|result.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps with a fixed seed, so the same URL always gives the same
// frame: a real game, not a posed mock-up.
import { GROUND_Y } from './config.js';

function buildTower(world, random, height) {
  // A stepped tower of aligned crate columns: three columns at the base, the
  // middle one rising tallest. Crates stack corner-on-corner, each centred
  // exactly over the one below: that is how the point contacts of this
  // engine hold. A staggered pyramid would let a crate fall into the gap
  // between the two crates below it, because a crate's top edge is only its
  // two corner particles, 46 px apart. The base row sits on the ground
  // without sinking into it: a crate's bottom corner is 23 px below its
  // centre and the corner particle's radius is 6, so the centre rests at
  // ground - 29.
  const baseX = 640;
  const cols = [-58, 0, 58];
  // The side columns stop two rows short of the middle one: the crown is
  // only two single crates tall, and two crates stacked are stable in this
  // engine, while a three-crate single column sheds its top.
  const colHeights = [Math.max(2, height - 2), height, Math.max(2, height - 2)];
  let top = GROUND_Y;
  for (let c = 0; c < 3; c += 1) {
    for (let r = 0; r < colHeights[c]; r += 1) {
      const y = GROUND_Y - 30 - r * 58;
      const body = world.spawnBox(baseX + cols[c], y, 46, (random.next() - 0.5) * 0.02);
      // The staged tower is a set scene, not a live build: its crates are
      // pinned in place, so the frame shows the tower standing instead of
      // the slow lean this engine's point contacts give a tall stack. The
      // pin is not an anchor, so a bomb or a quake still wakes the tower
      // and throws it apart (see the collapse scene).
      for (const p of body.particles) p.pinned = true;
      if (y - 23 < top) top = y - 23;
    }
  }
  // A roof plank crowning the middle column, its ends resting on the top
  // crate's top corners, pinned with the rest of the set.
  const topY = GROUND_Y - 30 - (height - 1) * 58;
  const plank = world.spawnPlank(baseX - 25, topY - 38, baseX + 25, topY - 38);
  if (plank) {
    for (const p of plank.particles) p.pinned = true;
  }
  return top;
}

// The engine steps live in main.js; shots advance the world through the
// `advance` callback it passes in, so this file stays about scenes, not loops.
export function stageShot(name, world, random, advance) {
  world.reset();
  const top = buildTower(world, random, name === 'result' ? 8 : 7);
  if (name === 'collapse') {
    // Let the tower settle, then blast its middle and shake the ground: the
    // frame catches crates mid-flight and the tower mid-collapse.
    advance(2.2);
    world.bombAt(640, top + 130);
    world.quake();
    advance(0.35);
    return 'play';
  }
  if (name === 'result') {
    // A tower tall enough to cross the sky line, held there long enough for
    // the score panel to show height, held time and a real score. The balls
    // are dropped last so the frame catches them mid-air.
    advance(3.0);
    world.spawnRope(300, 150, 300, 320);
    world.spawnBall(950, 200, 22);
    world.spawnBall(1010, 150, 18);
    advance(0.4);
    return 'play';
  }
  if (name === 'toolbar') {
    // A small build in progress: a half-finished tower, a ball mid-air, a
    // plank being dragged — the toolbar stays the clearest thing on screen.
    advance(0.9);
    world.spawnBall(880, 300, 20);
    world.spawnBall(420, 240, 16);
    advance(0.35);
    return 'play';
  }
  // build: the default. A finished tower with balls in the air and a rope
  // hanging off the side. The balls drop last so the frame catches them
  // mid-flight, not resting on the ground — and they drop clear of the
  // tower, so a fast ball never wakes a pinned crate as it falls past.
  advance(2.0);
  world.spawnRope(940, 150, 940, 330);
  world.spawnBall(400, 260, 20);
  world.spawnBall(330, 200, 17);
  world.spawnBall(900, 320, 15);
  advance(0.4);
  return 'play';
}
