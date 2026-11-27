// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. Everything is
// drawn with canvas shapes in an autumn palette: the farmyard at golden hour,
// the barn at dusk, the kitchen at night, a turkey with a fanned tail, and a
// farmer with a straw hat and a pitchfork who never quite catches up.

import { FIELD, FONT, HEARTS, PALETTE, STAGES } from './config.js';
import { KIND_BRANCH, KIND_FENCE, KIND_HAYSTACK, KIND_KNIFE_FALL, KIND_KNIFE_FLY, KIND_OVEN, KIND_PUMPKIN, PICK_CORN, PICK_FEATHER, PICK_PIE } from './world.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };
const HEART_SIZE = 22;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distanceLabel = cachedLabel('');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function skyColors(stageIndex) {
    if (stageIndex === 0) return [PALETTE.farmSkyTop, PALETTE.farmSkyBottom, PALETTE.farmHills, PALETTE.farmGround, PALETTE.farmGrass];
    if (stageIndex === 1) return [PALETTE.barnSkyTop, PALETTE.barnSkyBottom, PALETTE.barnHills, PALETTE.barnGround, PALETTE.barnGrass];
    return [PALETTE.kitchenSkyTop, PALETTE.kitchenSkyBottom, PALETTE.kitchenHills, PALETTE.kitchenGround, PALETTE.kitchenGrass];
  }

  function drawBackground(state, time) {
    const [top, bottom, hills, ground, grass] = skyColors(state.stageIndex);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);

    // Sun in the farmyard, a low moon over the barn, a kitchen window moon.
    context.fillStyle = state.stageIndex === 2 ? '#f2e3b3' : '#fff3c4';
    context.beginPath();
    context.arc(state.stageIndex === 0 ? 1080 : (state.stageIndex === 1 ? 180 : 1080), state.stageIndex === 2 ? 110 : 120, state.stageIndex === 2 ? 34 : 52, 0, Math.PI * 2);
    context.fill();

    // Drifting clouds.
    context.fillStyle = 'rgba(255, 246, 224, 0.75)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 + time * 12) % (FIELD.width + 320)) - 160;
      const cy = 70 + i * 46;
      context.beginPath();
      context.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44, cy + 6, 52, 16, 0, 0, Math.PI * 2);
      context.fill();
    }

    // Rolling hills, two layers, parallax by distance.
    context.fillStyle = hills;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 70 - Math.sin((x + state.distance * 9) * 0.004) * 26);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();

    // Ground and a grass strip.
    context.fillStyle = ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = grass;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);

    if (state.stageIndex === 0) {
      // The barn, a fence line and a tree, scrolling slower than the ground.
      const barnX = 980 - ((state.distance * 18) % 1500);
      context.fillStyle = PALETTE.barn;
      context.fillRect(barnX, 420, 220, 200);
      context.fillStyle = PALETTE.barnRoof;
      context.beginPath();
      context.moveTo(barnX - 16, 424);
      context.lineTo(barnX + 110, 340);
      context.lineTo(barnX + 236, 424);
      context.closePath();
      context.fill();
      context.fillStyle = '#f7e3b0';
      context.fillRect(barnX + 88, 520, 44, 100);
      drawFence(300 - ((state.distance * 18) % 260), 560);
      drawTree(180 - ((state.distance * 18) % 1400), 560);
    } else if (state.stageIndex === 1) {
      // Inside the barn: wooden beams and hanging lanterns.
      context.fillStyle = 'rgba(60, 32, 16, 0.55)';
      for (let i = 0; i < 4; i += 1) {
        const bx = ((i * 340 - state.distance * 18) % (FIELD.width + 340) + FIELD.width + 340) % (FIELD.width + 340) - 170;
        context.fillRect(bx, 0, 26, FIELD.groundY);
      }
      context.fillStyle = '#ffd23f';
      for (let i = 0; i < 3; i += 1) {
        const lx = ((i * 480 + 200 - state.distance * 18) % (FIELD.width + 200) + FIELD.width + 200) % (FIELD.width + 200) - 100;
        context.beginPath();
        context.arc(lx, 150, 16 + Math.sin(time * 3 + i) * 2, 0, Math.PI * 2);
        context.fill();
      }
    } else {
      // The kitchen: tiled wall, a window, hanging pots.
      context.fillStyle = 'rgba(255, 255, 255, 0.07)';
      for (let y = 40; y < FIELD.groundY; y += 64) {
        for (let x = (y % 128 === 0 ? 0 : 32); x < FIELD.width; x += 64) {
          context.fillRect(x, y, 60, 60);
        }
      }
      context.fillStyle = '#2b1d2e';
      context.fillRect(80, 90, 180, 150);
      context.fillStyle = '#f2e3b3';
      context.beginPath();
      context.arc(170, 165, 30, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#8a8a96';
      for (let i = 0; i < 3; i += 1) {
        const px = 700 + i * 130;
        context.beginPath();
        context.arc(px, 200, 34, 0, Math.PI);
        context.fill();
        context.fillRect(px - 4, 162, 8, 12);
      }
    }
  }

  function drawFence(x, y) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(x, y, 200, 8);
    context.fillRect(x, y + 34, 200, 8);
    for (let i = 0; i < 4; i += 1) context.fillRect(x + i * 60, y - 6, 12, 62);
  }

  function drawTree(x, y) {
    context.fillStyle = '#6e4520';
    context.fillRect(x - 8, y - 90, 16, 90);
    context.fillStyle = PALETTE.tree;
    context.beginPath();
    context.arc(x, y - 120, 58, 0, Math.PI * 2);
    context.arc(x - 42, y - 88, 40, 0, Math.PI * 2);
    context.arc(x + 42, y - 88, 40, 0, Math.PI * 2);
    context.fill();
  }

  function drawKnifeBlade(x, y, width, height, angle) {
    context.save();
    context.translate(x + width / 2, y + height / 2);
    context.rotate(angle);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-width * 0.32, -height / 2, width * 0.18, height * 0.34);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-width / 2, -height * 0.16);
    context.lineTo(width / 2, -height * 0.16);
    context.lineTo(0, height / 2);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawObstacle(item, time) {
    if (item.kind === KIND_FENCE) {
      context.fillStyle = PALETTE.fence;
      context.fillRect(item.x, item.y + 8, item.width, 6);
      context.fillRect(item.x, item.y + 36, item.width, 6);
      context.fillRect(item.x - 4, item.y, 8, item.height);
      context.fillRect(item.x + item.width - 4, item.y, 8, item.height);
      context.fillStyle = '#a06a2e';
      context.fillRect(item.x - 6, item.y - 4, item.width + 12, 8);
    } else if (item.kind === KIND_PUMPKIN) {
      context.fillStyle = '#e2701d';
      context.beginPath();
      context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#c85a10';
      context.beginPath();
      context.ellipse(item.x + item.width / 2 - 8, item.y + item.height / 2, 6, item.height / 2 - 4, 0, 0, Math.PI * 2);
      context.ellipse(item.x + item.width / 2 + 8, item.y + item.height / 2, 6, item.height / 2 - 4, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#5d7a2e';
      context.fillRect(item.x + item.width / 2 - 3, item.y - 8, 6, 12);
    } else if (item.kind === KIND_BRANCH) {
      context.fillStyle = '#6e4520';
      context.fillRect(item.x, item.y, item.width, 12);
      context.fillStyle = PALETTE.tree;
      for (let i = 0; i < 5; i += 1) {
        context.beginPath();
        context.arc(item.x + 14 + i * 24, item.y + 26 + Math.sin(time * 2 + i) * 3, 20, 0, Math.PI * 2);
        context.fill();
      }
      // A carving knife hangs from the branch by a string: slide under it.
      drawKnifeBlade(item.x + item.width / 2 - 12, item.y + 40, 24, 30, 0.1);
    } else if (item.kind === KIND_OVEN) {
      context.fillStyle = PALETTE.oven;
      context.fillRect(item.x, item.y, item.width, item.height);
      context.fillStyle = PALETTE.ovenHot;
      context.fillRect(item.x + 18, item.y + 18, item.width - 36, item.height - 30);
      // Flames licking out of the oven door.
      for (let i = 0; i < 4; i += 1) {
        const flame = PALETTE.ovenFire[i % 3];
        const fx = item.x + 30 + i * 26 + Math.sin(time * 9 + i * 2) * 4;
        const fh = 26 + Math.sin(time * 11 + i * 3) * 8;
        context.fillStyle = flame;
        context.beginPath();
        context.moveTo(fx - 9, item.y + item.height - 12);
        context.quadraticCurveTo(fx, item.y + item.height - 12 - fh, fx + 9, item.y + item.height - 12);
        context.closePath();
        context.fill();
      }
      context.fillStyle = '#c9ced6';
      context.fillRect(item.x + 10, item.y - 12, item.width - 20, 10);
      text('HOT!', item.x + item.width / 2, item.y - 20, 20, PALETTE.alert, 'center');
    } else if (item.kind === KIND_KNIFE_FALL) {
      if (item.stuck === 0) {
        // Telegraph: a growing shadow where the knife will land.
        const progress = Math.min(1, (FIELD.groundY - item.y) / FIELD.groundY);
        context.fillStyle = `rgba(0, 0, 0, ${0.15 + progress * 0.35})`;
        context.beginPath();
        context.ellipse(item.x + item.width / 2, FIELD.groundY + 4, 14 + progress * 14, 5, 0, 0, Math.PI * 2);
        context.fill();
        drawKnifeBlade(item.x, item.y, item.width, item.height, 0);
      } else {
        drawKnifeBlade(item.x, item.y, item.width, item.height, 0);
      }
    } else if (item.kind === KIND_KNIFE_FLY) {
      drawKnifeBlade(item.x, item.y, item.width, item.height, time * 9);
    }
  }

  function drawHaystack(item) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.moveTo(item.x, item.y + item.height);
    context.quadraticCurveTo(item.x + item.width / 2, item.y - 26, item.x + item.width, item.y + item.height);
    context.closePath();
    context.fill();
    context.fillStyle = '#c99b3a';
    context.beginPath();
    context.moveTo(item.x + 14, item.y + item.height);
    context.quadraticCurveTo(item.x + item.width / 2, item.y + 6, item.x + item.width - 14, item.y + item.height);
    context.closePath();
    context.fill();
    text('HIDE!', item.x + item.width / 2, item.y - 14, 18, PALETTE.text, 'center');
  }

  function drawPickup(item, time) {
    const bob = Math.sin(time * 4 + item.x * 0.01) * 3;
    if (item.kind === PICK_CORN) {
      context.fillStyle = PALETTE.corn;
      context.beginPath();
      context.ellipse(item.x, item.y + bob, 10, 15, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#d8a92e';
      context.fillRect(item.x - 1, item.y + bob - 8, 2, 16);
      context.fillStyle = '#5d7a2e';
      context.fillRect(item.x - 2, item.y + bob + 14, 4, 6);
    } else if (item.kind === PICK_FEATHER) {
      context.fillStyle = PALETTE.feather;
      context.beginPath();
      context.ellipse(item.x, item.y + bob, 8, 18, 0.3, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fff6e0';
      context.fillRect(item.x - 1, item.y + bob - 18, 2, 34);
    } else if (item.kind === PICK_PIE) {
      context.fillStyle = PALETTE.pie;
      context.beginPath();
      context.moveTo(item.x - 16, item.y + bob + 8);
      context.lineTo(item.x + 16, item.y + bob + 8);
      context.lineTo(item.x, item.y + bob - 14);
      context.closePath();
      context.fill();
      context.fillStyle = '#8a5230';
      context.fillRect(item.x - 16, item.y + bob + 8, 32, 5);
    }
  }

  function drawTurkey(state, time) {
    const turkey = state.turkey;
    const cx = turkey.x + turkey.width / 2;
    const feet = FIELD.groundY - turkey.jumpOffset;
    const sliding = turkey.sliding > 0;
    const jumping = turkey.jumpOffset > 0;
    const phase = turkey.runPhase;
    const legSwing = jumping ? 0 : Math.sin(phase) * 10;

    if (turkey.hidden > 0) {
      // Only two nervous eyes peek out above the haystack.
      const hay = state.obstacles.find((o) => o.active && o.kind === KIND_HAYSTACK && o.x < cx && o.x + o.width > cx);
      const eyeY = hay ? hay.y + 6 : feet - 52;
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(cx - 8, eyeY, 6, 0, Math.PI * 2);
      context.arc(cx + 8, eyeY, 6, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#111111';
      context.beginPath();
      context.arc(cx - 7, eyeY, 2.5, 0, Math.PI * 2);
      context.arc(cx + 9, eyeY, 2.5, 0, Math.PI * 2);
      context.fill();
      return;
    }

    // Blink while invulnerable after a hit.
    if (turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 10) % 2 === 0) return;

    const bodyY = sliding ? feet - 16 : feet - 26;
    // Tail fan, swaying with the run.
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42 + (jumping ? 0.25 : Math.sin(phase * 0.5) * 0.05);
      const length = sliding ? 26 : 44;
      context.fillStyle = PALETTE.turkeyTail[i];
      context.save();
      context.translate(cx - 18, bodyY);
      context.rotate(angle + Math.PI / 2);
      context.beginPath();
      context.ellipse(0, -length / 2, 9, length / 2, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, bodyY, sliding ? 34 : 26, sliding ? 14 : 22, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = '#6e3f1e';
    context.beginPath();
    context.ellipse(cx - 4, bodyY - (jumping ? 8 : 2), 14, jumping ? 16 : 9, jumping ? -0.7 : 0.2, 0, Math.PI * 2);
    context.fill();
    // Head, beak and wattle.
    const headX = cx + 22;
    const headY = sliding ? feet - 26 : bodyY - 26;
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath();
    context.arc(headX, headY, 11, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyBeak;
    context.beginPath();
    context.moveTo(headX + 9, headY - 2);
    context.lineTo(headX + 22, headY + 2);
    context.lineTo(headX + 9, headY + 6);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.turkeyWattle;
    context.fillRect(headX + 4, headY + 6, 5, 10);
    context.fillStyle = '#111111';
    context.beginPath();
    context.arc(headX + 4, headY - 3, 2, 0, Math.PI * 2);
    context.fill();
    // Legs, running or tucked.
    context.strokeStyle = '#f2a93b';
    context.lineWidth = 4;
    if (!jumping) {
      context.beginPath();
      context.moveTo(cx - 8, feet - 6);
      context.lineTo(cx - 8 + legSwing, feet);
      context.moveTo(cx + 8, feet - 6);
      context.lineTo(cx + 8 - legSwing, feet);
      context.stroke();
    }
  }

  function drawFarmer(state, time) {
    const gap = state.farmerGap;
    const fx = state.turkey.x - gap - 46;
    if (fx < -160) {
      // The farmer is far behind: only his dust and a warning at the edge.
      context.fillStyle = 'rgba(160, 106, 46, 0.5)';
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.arc(14 + i * 10, FIELD.groundY - 8 - Math.sin(time * 6 + i) * 4, 7, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    const feet = FIELD.groundY;
    const phase = state.turkey.runPhase * 1.15;
    const legSwing = Math.sin(phase) * 12;
    // Legs and overalls.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(fx + 20, feet - 46);
    context.lineTo(fx + 20 + legSwing, feet);
    context.moveTo(fx + 38, feet - 46);
    context.lineTo(fx + 38 - legSwing, feet);
    context.stroke();
    // Body and red shirt.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(fx + 8, feet - 92, 52, 50);
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(fx + 14, feet - 92, 40, 26);
    // Arm reaching out with a pitchfork.
    context.strokeStyle = PALETTE.farmerSkin;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(fx + 52, feet - 78);
    context.lineTo(fx + 78, feet - 66);
    context.stroke();
    context.strokeStyle = '#8a8a96';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(fx + 76, feet - 96);
    context.lineTo(fx + 84, feet - 40);
    context.moveTo(fx + 76, feet - 96);
    context.lineTo(fx + 68, feet - 88);
    context.moveTo(fx + 76, feet - 96);
    context.lineTo(fx + 84, feet - 88);
    context.stroke();
    // Head, moustache and straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(fx + 34, feet - 106, 17, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#5a3a22';
    context.fillRect(fx + 24, feet - 100, 20, 5);
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(fx + 34, feet - 118, 30, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(fx + 22, feet - 134, 24, 18);
    // Angry eyes.
    context.fillStyle = '#111111';
    context.beginPath();
    context.arc(fx + 40, feet - 108, 2.5, 0, Math.PI * 2);
    context.arc(fx + 48, feet - 108, 2.5, 0, Math.PI * 2);
    context.fill();
    // Sweat drops when he is falling behind.
    if (gap > 260) {
      context.fillStyle = '#9fd8ff';
      context.beginPath();
      context.arc(fx + 52, feet - 128 + Math.sin(time * 5) * 3, 4, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHeart(x, y, filled) {
    context.fillStyle = filled ? '#e5534b' : 'rgba(255, 246, 224, 0.25)';
    context.beginPath();
    context.moveTo(x, y + 7);
    context.bezierCurveTo(x - 11, y - 4, x - 5, y - 12, x, y - 5);
    context.bezierCurveTo(x + 5, y - 12, x + 11, y - 4, x, y + 7);
    context.closePath();
    context.fill();
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 28, PALETTE.text, 'left');
    text(distanceLabel(Math.floor(state.distance)), FIELD.width / 2, 18, 28, PALETTE.text, 'center');
    text(` — ${STAGES[state.stageIndex].name}`, FIELD.width / 2 + 90, 18, 28, PALETTE.muted, 'left');
    text('Lives', FIELD.width - 24 - HEARTS * 30, 18, 28, PALETTE.text, 'right');
    for (let i = 0; i < HEARTS; i += 1) {
      drawHeart(FIELD.width - 24 - (HEARTS - 1 - i) * 30, 34, i < state.hearts);
    }
    // Farmer proximity bar, bottom left.
    const barWidth = 220;
    const barX = 24;
    const barY = FIELD.height - 34;
    const fill = Math.max(0, Math.min(1, state.farmerGap / 520));
    context.fillStyle = 'rgba(0, 0, 0, 0.45)';
    context.fillRect(barX - 6, barY - 6, barWidth + 12, 26);
    context.fillStyle = fill < 0.3 ? PALETTE.alert : '#7d9b3f';
    context.fillRect(barX, barY, barWidth * fill, 14);
    text('FARMER', barX, barY - 24, 16, PALETTE.text, 'left');
    if (fill < 0.3) text('RUN!', barX + barWidth + 10, barY - 4, 18, PALETTE.alert, 'left');
    // Controls reminder, bottom right.
    text('Space jump ×2 · ↓ slide / hide · P pause · M mute', FIELD.width - 24, FIELD.height - 30, 15, PALETTE.muted, 'right');
  }

  function drawBanner(state) {
    if (state.bannerTime > 0 && state.banner) {
      const alpha = Math.min(1, state.bannerTime);
      context.globalAlpha = alpha;
      text(state.banner, FIELD.width / 2, 150, 52, PALETTE.text, 'center');
      context.globalAlpha = 1;
    }
    if (state.alertTime > 0 && state.alert) {
      const pulse = 1 + Math.sin(state.alertTime * 12) * 0.06;
      context.save();
      context.translate(FIELD.width / 2, 220);
      context.scale(pulse, pulse);
      text(state.alert, 0, 0, 44, PALETTE.alert, 'center');
      context.restore();
    }
  }

  function drawConfetti(seed, time) {
    const random = createRandom(seed);
    for (let i = 0; i < 90; i += 1) {
      const x = random() * FIELD.width;
      const startY = random() * 200;
      const speed = 30 + random() * 60;
      const y = (startY + time * speed) % (FIELD.height + 40) - 20;
      const colors = ['#ffd23f', '#e5534b', '#7d9b3f', '#f2a93b', '#2e5fa3'];
      context.fillStyle = colors[i % colors.length];
      context.save();
      context.translate(x, y);
      context.rotate(time * 2 + i);
      context.fillRect(-5, -3, 10, 6);
      context.restore();
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(0, 0, 0, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + PANEL.top + i * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming. You are the dinner.',
    'Outrun the farmer from the farmyard to the kitchen,',
    'jump the fences, slide under the knives, hide in the hay.',
    'Reach the woods, 1500 m away, and you are free.',
    '',
  ];
  const PAUSED_LINES = ['The farmer will wait for you. Probably.'];
  const CAUGHT_LINES = ['', '', 'The farmer is already sharpening his knife.'];
  const ESCAPED_LINES = ['', '', 'The woods are yours. Happy Thanksgiving!'];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#1d140d';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackground(state, time);

    for (const item of state.pickups) if (item.active) drawPickup(item, time);
    for (const item of state.obstacles) {
      if (!item.active || item.kind === KIND_HAYSTACK) continue;
      drawObstacle(item, time);
    }
    drawFarmer(state, time);
    drawTurkey(state, time);
    for (const item of state.obstacles) {
      if (item.active && item.kind === KIND_HAYSTACK) drawHaystack(item);
    }

    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('GOBBLE DASH', TITLE_LINES, 'Press Space or click to run');
      return;
    }
    drawHud(state);
    drawBanner(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      if (state.escaped) {
        drawConfetti(state.confettiSeed, time);
        ESCAPED_LINES[0] = finalLabel(state.score);
        ESCAPED_LINES[1] = bestLabel(best);
        drawPanel('ESCAPED!', ESCAPED_LINES, 'Press Space or click to run again');
      } else {
        CAUGHT_LINES[0] = finalLabel(state.score);
        CAUGHT_LINES[1] = bestLabel(best);
        drawPanel('CAUGHT FOR DINNER', CAUGHT_LINES, 'Press Space or click to run again');
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
