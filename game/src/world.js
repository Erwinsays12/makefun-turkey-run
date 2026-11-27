// The game's rules and state, with no drawing and no browser in it: the turkey,
// the farmer chasing from behind, the obstacles, the haystacks to hide in, the
// pickups, the three stages from farmyard to kitchen, and the escape at 1500 m.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react (and play sounds) without the world knowing about screens.
// Nothing here allocates after createWorld returns.

import {
  ESCAPE_DISTANCE, FARMER, FIELD, HEARTS, POOL_SIZE, RUN, SPAWN, STAGES, TURKEY,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_PUMPKIN = 1;
export const KIND_BRANCH = 2;
export const KIND_OVEN = 3;
export const KIND_KNIFE_FALL = 4;
export const KIND_KNIFE_FLY = 5;
export const KIND_HAYSTACK = 6;

export const PICK_CORN = 0;
export const PICK_FEATHER = 1;
export const PICK_PIE = 2;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_HIDE = 32;
export const EVENT_SPOTTED = 64;
export const EVENT_FEATHER = 128;
export const EVENT_PIE = 256;
export const EVENT_DODGE = 512;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function stageIndexFor(distance) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance < STAGES[i].until) return i;
  }
  return STAGES.length - 1;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x, width: TURKEY.width, height: TURKEY.height,
    jumpOffset: 0, vy: 0, jumps: 0, sliding: 0, hidden: 0, invulnerable: 0,
    runPhase: 0,
  };
  const obstacles = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, vy: 0, passed: false, stuck: 0 });
  }
  const pickups = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    pickups.push({ active: false, kind: PICK_CORN, x: 0, y: 0, taken: false });
  }
  const state = {
    turkey, obstacles, pickups,
    score: 0, hearts: HEARTS, distance: 0, stageIndex: 0, speed: RUN.baseSpeed,
    farmerGap: FARMER.startGap, elapsed: 0, dodges: 0, corn: 0, featherBonus: 0,
    banner: '', bannerTime: 0, alert: '', alertTime: 0, over: false, escaped: false,
    spawnTimer: 1.2, pickupTimer: 1.0, confettiSeed: Math.floor(random() * 4294967296),
  };

  function turkeyBox() {
    const height = turkey.sliding > 0 ? TURKEY.slideHeight : TURKEY.height;
    return {
      x: turkey.x, y: FIELD.groundY - turkey.jumpOffset - height,
      width: turkey.width, height,
    };
  }

  function reset() {
    turkey.jumpOffset = 0;
    turkey.vy = 0;
    turkey.jumps = 0;
    turkey.sliding = 0;
    turkey.hidden = 0;
    turkey.invulnerable = 0;
    turkey.runPhase = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    state.score = 0;
    state.hearts = HEARTS;
    state.distance = 0;
    state.stageIndex = 0;
    state.speed = RUN.baseSpeed;
    state.farmerGap = FARMER.startGap;
    state.elapsed = 0;
    state.dodges = 0;
    state.corn = 0;
    state.featherBonus = 0;
    state.banner = STAGES[0].name;
    state.bannerTime = 2.2;
    state.alert = '';
    state.alertTime = 0;
    state.over = false;
    state.escaped = false;
    state.spawnTimer = 1.2;
    state.pickupTimer = 1.0;
    state.confettiSeed = Math.floor(random() * 4294967296);
  }

  function freeObstacle() {
    for (let i = 0; i < obstacles.length; i += 1) if (!obstacles[i].active) return obstacles[i];
    return null;
  }

  function freePickup() {
    for (let i = 0; i < pickups.length; i += 1) if (!pickups[i].active) return pickups[i];
    return null;
  }

  function obstacleKinds() {
    if (state.stageIndex === 0) return [KIND_FENCE, KIND_FENCE, KIND_PUMPKIN, KIND_BRANCH, KIND_HAYSTACK, KIND_KNIFE_FALL];
    if (state.stageIndex === 1) return [KIND_FENCE, KIND_PUMPKIN, KIND_BRANCH, KIND_KNIFE_FLY, KIND_HAYSTACK, KIND_KNIFE_FALL, KIND_FENCE];
    return [KIND_OVEN, KIND_KNIFE_FALL, KIND_KNIFE_FLY, KIND_BRANCH, KIND_OVEN, KIND_PUMPKIN, KIND_HAYSTACK];
  }

  function spawnObstacle() {
    const kinds = obstacleKinds();
    const kind = kinds[Math.floor(random() * kinds.length)];
    const item = freeObstacle();
    if (!item) return;
    item.active = true;
    item.kind = kind;
    item.passed = false;
    item.stuck = 0;
    item.vy = 0;
    item.x = FIELD.width + 40;
    if (kind === KIND_FENCE) { item.width = 26; item.height = 64; item.y = FIELD.groundY - 64; }
    else if (kind === KIND_PUMPKIN) { item.width = 46; item.height = 40; item.y = FIELD.groundY - 40; }
    else if (kind === KIND_BRANCH) { item.width = 120; item.height = 64; item.y = FIELD.groundY - 110; }
    else if (kind === KIND_OVEN) { item.width = 150; item.height = 78; item.y = FIELD.groundY - 78; }
    else if (kind === KIND_KNIFE_FALL) { item.width = 20; item.height = 72; item.y = -80; item.vy = 620; }
    else if (kind === KIND_KNIFE_FLY) { item.width = 84; item.height = 26; item.y = FIELD.groundY - 52; item.vy = 0; }
    else { item.width = 110; item.height = 74; item.y = FIELD.groundY - 74; }
  }

  function spawnPickups() {
    const roll = random();
    const kind = roll < SPAWN.featherChance ? PICK_FEATHER : (roll < SPAWN.featherChance + SPAWN.pieChance ? PICK_PIE : PICK_CORN);
    if (kind === PICK_CORN) {
      const count = 3 + Math.floor(random() * 3);
      const high = random() < 0.45;
      for (let i = 0; i < count; i += 1) {
        const item = freePickup();
        if (!item) return;
        item.active = true;
        item.kind = PICK_CORN;
        item.taken = false;
        item.x = FIELD.width + 40 + i * 44;
        item.y = high ? FIELD.groundY - 150 : FIELD.groundY - 34;
      }
    } else {
      const item = freePickup();
      if (!item) return;
      item.active = true;
      item.kind = kind;
      item.taken = false;
      item.x = FIELD.width + 40;
      item.y = kind === PICK_FEATHER ? FIELD.groundY - 160 : FIELD.groundY - 34;
    }
  }

  function spawnInterval() {
    const level = Math.min(6, Math.floor(state.distance / 250));
    return Math.max(SPAWN.minInterval, SPAWN.interval * SPAWN.intervalScale ** level);
  }

  function hurt(events) {
    if (turkey.invulnerable > 0 || turkey.hidden > 0) return events;
    state.hearts -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER.hitSurge);
    state.alert = 'SPOTTED!';
    state.alertTime = 1.4;
    events |= EVENT_HIT | EVENT_SPOTTED;
    if (state.hearts <= 0 || state.farmerGap <= 0) {
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  /**
   * One fixed step. `jump` and `slide` are edge-triggered presses this step;
   * `slideHeld` keeps the slide going. With `demo` set (the title screen's
   * backdrop) the world scrolls but nothing can hurt the turkey and nothing scores.
   */
  function step(dt, jump, slide, slideHeld, demo) {
    let events = 0;
    if (state.over || state.escaped) return events;
    state.elapsed += dt;
    state.speed = Math.min(RUN.maxSpeed, RUN.baseSpeed + state.distance * RUN.speedPerMetre);
    const scroll = state.speed * dt;
    state.distance += scroll * RUN.metresPerPixel;
    turkey.runPhase += dt * state.speed * 0.045;

    if (state.bannerTime > 0) state.bannerTime -= dt;
    if (state.alertTime > 0) state.alertTime -= dt;

    // The farmer keeps pace and slowly gains: standing still is not an option.
    if (!demo) state.farmerGap = Math.max(0, state.farmerGap - dt * 5);

    // Jumping: one jump from the ground, one more in the air. jumpOffset is a
    // height above the ground (positive up), so the upward velocity is positive
    // here and gravity pulls it back down.
    if (jump && !demo) {
      if (turkey.jumpOffset === 0 && turkey.vy === 0) {
        turkey.vy = -TURKEY.jumpVelocity;
        turkey.jumps = 1;
        turkey.sliding = 0;
      } else if (turkey.jumps === 1) {
        turkey.vy = -TURKEY.doubleJumpVelocity;
        turkey.jumps = 2;
      }
    }
    if (turkey.vy !== 0 || turkey.jumpOffset > 0) {
      turkey.jumpOffset += turkey.vy * dt;
      turkey.vy -= TURKEY.gravity * dt;
      if (turkey.jumpOffset <= 0) {
        turkey.jumpOffset = 0;
        turkey.vy = 0;
        turkey.jumps = 0;
      }
    }

    // Sliding: a press starts it, holding the key keeps it going.
    if ((slide || slideHeld) && turkey.jumpOffset === 0 && !demo) turkey.sliding = TURKEY.slideTime;
    else if (turkey.sliding > 0) turkey.sliding = Math.max(0, turkey.sliding - dt);
    if (turkey.hidden > 0) turkey.hidden = Math.max(0, turkey.hidden - dt);
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

    // Hide in a haystack: press slide while overlapping one.
    if (slide && turkey.hidden === 0 && !demo) {
      const box = turkeyBox();
      for (const item of obstacles) {
        if (item.active && item.kind === KIND_HAYSTACK && overlaps(box, item)) {
          turkey.hidden = 1.4;
          turkey.sliding = 0;
          state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.hideGain);
          events |= EVENT_HIDE;
          break;
        }
      }
    }

    // Spawning.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      state.spawnTimer += spawnInterval() * (0.85 + random() * 0.3);
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickups();
      state.pickupTimer += SPAWN.cornInterval * (0.8 + random() * 0.5);
    }

    const box = turkeyBox();

    for (const item of obstacles) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE_FALL && item.stuck === 0) {
        item.y += item.vy * dt;
        if (item.y >= FIELD.groundY - item.height) {
          item.y = FIELD.groundY - item.height;
          item.stuck = 1.2;
        }
      } else if (item.kind === KIND_KNIFE_FLY) {
        item.x -= (state.speed * 1.2) * dt;
      } else {
        item.x -= scroll;
        if (item.kind === KIND_KNIFE_FALL && item.stuck > 0) item.stuck -= dt;
      }
      if (item.x + item.width < -60 || (item.kind === KIND_KNIFE_FALL && item.stuck < 0)) {
        item.active = false;
        continue;
      }
      if (demo || turkey.hidden > 0) continue;
      if (!item.passed && item.x + item.width < turkey.x) {
        item.passed = true;
        state.dodges += 1;
        state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.dodgeGain);
        events |= EVENT_DODGE;
      }
      if (item.kind === KIND_HAYSTACK) continue;
      // A falling knife only hurts once it has stuck in the ground: while it
      // falls its shadow is the warning, and jumping over the stuck blade
      // clears it, so a knife that lands on the turkey is always dodgeable.
      if (item.kind === KIND_KNIFE_FALL && item.stuck === 0) continue;
      if (overlaps(box, item)) {
        if (item.kind === KIND_KNIFE_FALL && turkey.jumpOffset > 10) continue;
        events = hurt(events);
        if (item.kind === KIND_KNIFE_FALL || item.kind === KIND_KNIFE_FLY) item.active = false;
        if (state.over) break;
      }
    }

    for (const item of pickups) {
      if (!item.active) continue;
      item.x -= scroll;
      if (item.x < -40) {
        item.active = false;
        continue;
      }
      if (demo || turkey.hidden > 0) continue;
      if (overlaps(box, { x: item.x - 16, y: item.y - 16, width: 32, height: 32 })) {
        item.active = false;
        if (item.kind === PICK_CORN) {
          state.corn += 1;
          state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.cornGain);
          events |= EVENT_CORN;
        } else if (item.kind === PICK_FEATHER) {
          state.featherBonus += 50;
          events |= EVENT_FEATHER;
        } else {
          state.hearts = Math.min(HEARTS, state.hearts + 1);
          events |= EVENT_PIE;
        }
      }
    }

    // Stage changes and the escape.
    const nextStage = stageIndexFor(state.distance);
    if (nextStage !== state.stageIndex) {
      state.stageIndex = nextStage;
      state.banner = STAGES[nextStage].name;
      state.bannerTime = 2.4;
      events |= EVENT_STAGE;
    }
    state.score = Math.floor(state.distance) + state.corn * 10 + state.dodges * 5 + state.featherBonus;
    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      events |= EVENT_ESCAPED;
    }
    if (state.farmerGap <= 0 && !state.over) {
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, turkeyBox };
}
