// Staging for screenshots: builds a fixed scene for each named shot, so a
// screenshot is a real render of the game's own code in a browser, never edited.
// start: the title screen over the farmyard. play: a mid-run farmyard scene
// with the farmer closing in. kitchen: the kitchen stage, oven and knives, the
// farmer almost on the turkey. end: the escaped end screen with confetti.

import { FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';

function runSteps(world, count, demo) {
  for (let i = 0; i < count; i += 1) world.step(STEP, false, false, false, demo);
}

function forceObstacle(world, kind, x, y, width, height) {
  const item = world.state.obstacles.find((o) => !o.active);
  if (!item) return;
  item.active = true;
  item.kind = kind;
  item.x = x;
  item.y = y;
  item.width = width;
  item.height = height;
  item.vy = 0;
  item.passed = false;
  item.stuck = 0;
}

function forcePickup(world, kind, x, y) {
  const item = world.state.pickups.find((p) => !p.active);
  if (!item) return;
  item.active = true;
  item.kind = kind;
  item.x = x;
  item.y = y;
  item.taken = false;
}

/** Build the scene for `name` and return { world, screen, best }. */
export function stageShot(name, seed) {
  const world = createWorld(createRandom(seed));
  const state = world.state;
  if (name === 'start') {
    runSteps(world, 240, true);
    state.banner = '';
    state.bannerTime = 0;
    return { world, screen: 'title', best: 1234 };
  }
  if (name === 'play') {
    // A lively mid-run: 260 m in, corn ahead, a fence to jump, farmer mid-gap.
    runSteps(world, 60, false);
    state.distance = 260;
    state.score = 312;
    state.corn = 6;
    state.dodges = 8;
    state.farmerGap = 130;
    state.banner = '';
    state.bannerTime = 0;
    forceObstacle(world, 0, 700, FIELD.groundY - 64, 26, 64);
    forceObstacle(world, 1, 900, FIELD.groundY - 40, 46, 40);
    forcePickup(world, 0, 560, FIELD.groundY - 34);
    forcePickup(world, 0, 604, FIELD.groundY - 34);
    forcePickup(world, 0, 648, FIELD.groundY - 34);
    forcePickup(world, 0, 820, FIELD.groundY - 150);
    return { world, screen: 'play', best: 1234 };
  }
  if (name === 'kitchen') {
    // The kitchen at 1180 m: oven ahead, a knife falling, the farmer on the
    // turkey's tail and the SPOTTED! alert up.
    runSteps(world, 60, false);
    state.distance = 1180;
    state.stageIndex = 2;
    state.score = 1487;
    state.corn = 24;
    state.dodges = 41;
    state.farmerGap = 96;
    state.banner = 'THE KITCHEN';
    state.bannerTime = 2.0;
    state.alert = 'SPOTTED!';
    state.alertTime = 1.2;
    forceObstacle(world, 3, 760, FIELD.groundY - 78, 150, 78);
    forceObstacle(world, 4, 480, 180, 20, 72);
    forceObstacle(world, 5, 1050, FIELD.groundY - 52, 84, 26);
    forcePickup(world, 1, 620, FIELD.groundY - 160);
    forcePickup(world, 0, 980, FIELD.groundY - 34);
    return { world, screen: 'play', best: 1234 };
  }
  if (name === 'end') {
    state.distance = 1500;
    state.stageIndex = 2;
    state.score = 1876;
    state.escaped = true;
    state.banner = '';
    state.bannerTime = 0;
    return { world, screen: 'over', best: 1876 };
  }
  return { world, screen: 'title', best: 0 };
}
