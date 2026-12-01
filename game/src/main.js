// Kebun Senja — the game loop and wiring: canvas setup, input routing, the
// day clock, shot scenes, and the ready flag screenshots wait on.

import { SEASON } from './config.js';
import { bindKeys, createPointer, inside } from './input.js';
import { seedFromLocation } from './random.js';
import { drawWorld, panelLayout } from './render.js';
import { sfx, toggleMute } from './audio.js';
import { stageShot } from './shots.js';
import {
  SCREEN_END,
  SCREEN_PLAY,
  SCREEN_SUMMARY,
  SCREEN_TITLE,
  buySeed,
  createWorld,
  cycleSeed,
  endDay,
  harvestPlot,
  plotAt,
  plantPlot,
  refillCan,
  restart,
  tickClock,
  tillPlot,
  updateParticles,
  waterPlot,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = seedFromLocation(window.location.search);
const shotName = params.get('shot');

const world = createWorld(seed);
// A debug handle for automated play-testing; the game never reads it.
window.__kebun = world;
const pointer = createPointer(canvas);
let hoverPlot = null;
let lastTime = performance.now();
let framesPainted = 0;

/** The tool action for the plot under the cursor. */
function useToolOnPlot(plot) {
  let result;
  if (world.tool === 'hoe') result = tillPlot(world, plot);
  else if (world.tool === 'seed') result = plantPlot(world, plot);
  else if (world.tool === 'water') result = waterPlot(world, plot);
  else result = harvestPlot(world, plot);
  if (result === 'ok') {
    if (world.tool === 'hoe') sfx.till();
    else if (world.tool === 'seed') sfx.plant();
    else if (world.tool === 'water') sfx.water();
    else {
      sfx.harvest();
      sfx.coin();
    }
  } else if (result === 'can-empty') {
    sfx.error();
    world.tool = 'water';
  } else {
    sfx.error();
  }
}

/** Route one click: overlays first, then the panel, then the garden. */
function onClick(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  const layout = panelLayout();

  if (world.screen === SCREEN_TITLE) {
    if (inside(x, y, layout.titleStart)) {
      world.screen = SCREEN_PLAY;
      sfx.click();
    }
    return;
  }
  if (world.screen === SCREEN_SUMMARY) {
    if (inside(x, y, layout.summaryNext)) {
      world.screen = SCREEN_PLAY;
      sfx.dayEnd();
    }
    return;
  }
  if (world.screen === SCREEN_END) {
    if (inside(x, y, layout.endRestart)) {
      restart(world);
      sfx.click();
    }
    return;
  }
  if (world.paused) return;

  // Panel buttons.
  for (const button of layout.tools) {
    if (inside(x, y, button)) {
      world.tool = button.id;
      sfx.click();
      return;
    }
  }
  for (const seedRow of layout.seeds) {
    if (inside(x, y, seedRow.buy)) {
      if (buySeed(world, seedRow.id) === 'ok') {
        sfx.coin();
      } else {
        sfx.error();
      }
      return;
    }
    if (inside(x, y, seedRow.row)) {
      world.selectedCrop = seedRow.id;
      world.tool = 'seed';
      sfx.click();
      return;
    }
  }
  if (inside(x, y, layout.well)) {
    if (refillCan(world) === 'ok') sfx.refill();
    else sfx.error();
    return;
  }
  if (inside(x, y, layout.endDay)) {
    endDay(world);
    sfx.dayEnd();
    return;
  }

  const plot = plotAt(world, x, y);
  if (plot !== null) useToolOnPlot(plot);
}

canvas.addEventListener('click', onClick);

bindKeys({
  1: () => { world.tool = 'hoe'; sfx.click(); },
  2: () => { world.tool = 'seed'; sfx.click(); },
  3: () => { world.tool = 'water'; sfx.click(); },
  4: () => { world.tool = 'harvest'; sfx.click(); },
  5: () => { world.selectedCrop = 'lobak'; world.tool = 'seed'; sfx.click(); },
  6: () => { world.selectedCrop = 'wortel'; world.tool = 'seed'; sfx.click(); },
  7: () => { world.selectedCrop = 'stroberi'; world.tool = 'seed'; sfx.click(); },
  8: () => { world.selectedCrop = 'matahari'; world.tool = 'seed'; sfx.click(); },
  9: () => { world.selectedCrop = 'labu'; world.tool = 'seed'; sfx.click(); },
  q: () => { cycleSeed(world); sfx.click(); },
  ' ': () => {
    if (world.screen === SCREEN_TITLE) world.screen = SCREEN_PLAY;
    else if (world.screen === SCREEN_SUMMARY) world.screen = SCREEN_PLAY;
    else if (world.screen === SCREEN_END) restart(world);
    else if (world.screen === SCREEN_PLAY && !world.paused) {
      endDay(world);
      sfx.dayEnd();
    }
  },
  enter: () => {
    if (world.screen === SCREEN_PLAY && !world.paused) {
      endDay(world);
      sfx.dayEnd();
    }
  },
  r: () => {
    restart(world);
    sfx.click();
  },
  escape: () => {
    if (world.screen === SCREEN_PLAY) world.paused = !world.paused;
  },
  m: () => { toggleMute(); },
});

// Size the canvas to its display box at the game's logical resolution.
function resize() {
  canvas.width = 1280;
  canvas.height = 720;
}
resize();

// A ?shot= scene stages its garden before the first frame.
if (shotName !== null) {
  stageShot(shotName, world);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (world.screen === SCREEN_PLAY && !world.paused) {
    if (tickClock(world, dt)) {
      endDay(world);
      sfx.dayEnd();
    }
  }
  updateParticles(world, dt);
  hoverPlot = pointer.inside ? plotAt(world, pointer.x, pointer.y) : null;
  drawWorld(ctx, world, { pointer, hoverPlot });
  framesPainted += 1;
  // Screenshots wait on this flag: two painted frames means the scene is settled.
  if (shotName !== null && framesPainted >= 2) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Keep the document title honest about the season.
document.title = `Kebun Senja — ${SEASON.name}, Hari ${world.day}`;
