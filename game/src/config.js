// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Gobble Dash: a turkey runs right, the farmer chases from the
// left, and the kitchen waits at the end of the road.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Distance in metres the turkey must cover to reach the woods and escape. */
export const ESCAPE_DISTANCE = 1500;

/** Stage boundaries in metres: farmyard, then the barn, then the kitchen. */
export const STAGES = [
  { name: 'THE FARMYARD', until: 450 },
  { name: 'THE BARN', until: 1000 },
  { name: 'THE KITCHEN', until: Infinity },
];

export const TURKEY = {
  x: 240,
  width: 62,
  height: 56,
  slideHeight: 30,
  gravity: 2400,
  jumpVelocity: -820,
  doubleJumpVelocity: -720,
  slideTime: 0.55,
  invulnerable: 1.2,
};

export const HEARTS = 3;

/** The farmer starts this far behind the turkey (pixels of gap). Caught at 0. */
export const FARMER = {
  startGap: 300,
  maxGap: 520,
  hitSurge: 90,
  cornGain: 4,
  dodgeGain: 6,
  hideGain: 130,
  idleLag: 40,
};

export const RUN = {
  baseSpeed: 330,
  maxSpeed: 620,
  speedPerMetre: 0.22,
  metresPerPixel: 0.055,
};

export const SPAWN = {
  interval: 1.15,
  intervalScale: 0.94,
  minInterval: 0.5,
  cornInterval: 1.6,
  featherChance: 0.1,
  pieChance: 0.05,
};

/** How many obstacles and pickups can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  // Autumn farmyard day.
  farmSkyTop: '#f7b733',
  farmSkyBottom: '#fbe3a1',
  farmHills: '#c98a3d',
  farmGround: '#a06a2e',
  farmGrass: '#7d9b3f',
  barn: '#a63d2f',
  barnRoof: '#7c2d22',
  fence: '#8a5a2b',
  hay: '#e8c25a',
  tree: '#5d7a2e',
  // Barn dusk.
  barnSkyTop: '#e2703a',
  barnSkyBottom: '#f2c14e',
  barnHills: '#8a4a2b',
  barnGround: '#6e4520',
  barnGrass: '#5f7031',
  // Kitchen night.
  kitchenSkyTop: '#3a2b4d',
  kitchenSkyBottom: '#7a4a5e',
  kitchenHills: '#4a2f3d',
  kitchenGround: '#5a3a30',
  kitchenGrass: '#4a3a2a',
  oven: '#3d3d46',
  ovenHot: '#ff5a2a',
  ovenFire: ['#ffd23f', '#ff8c1a', '#ff4d00'],
  // Shared.
  turkeyBody: '#8a5230',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a1e', '#b45a20'],
  turkeyHead: '#d8dee9',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a93b',
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5fa3',
  farmerSkin: '#e8b98a',
  farmerHat: '#e8c25a',
  knife: '#d7dce3',
  knifeHandle: '#5a3a22',
  corn: '#f2c94c',
  feather: '#ffd23f',
  pie: '#d98a4b',
  panel: '#2b1d12',
  panelEdge: '#e8a33c',
  text: '#fff6e0',
  muted: '#d8c9a3',
  alert: '#ff4d2e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
