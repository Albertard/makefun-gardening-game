// Kebun Senja — the garden's state and its rules: soil, crops, water, days.
// Nothing here draws anything; render.js reads this state to paint the garden.

import { CAN, CROPS, GRID, SEASON, START_SEEDS, cropById } from './config.js';
import { makeRng } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_END = 'end';

export const STAGE_SPROUT = 0;
export const STAGE_GROWING = 1;
export const STAGE_BUDDING = 2;
export const STAGE_MATURE = 3;

/** A fresh garden for the given seed. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const plots = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      plots.push({
        row,
        col,
        tilled: false,
        cropId: null,
        growth: 0,
        moisture: 0,
        regrowsLeft: 0,
        stalled: false,
        // A little per-plot variation so the soil never looks stamped out.
        speckle: rng(),
        sproutLean: (rng() - 0.5) * 10,
      });
    }
  }
  return {
    rng,
    screen: SCREEN_TITLE,
    paused: false,
    day: 1,
    daySeconds: 0,
    coins: SEASON.startCoins,
    earnedToday: 0,
    earnedTotal: 0,
    harvestedTotal: 0,
    seeds: { ...START_SEEDS },
    harvest: {},
    canLevel: CAN.startLevel,
    tool: 'hoe',
    selectedCrop: 'lobak',
    plots,
    particles: [],
    floaters: [],
    overnight: null,
    bestCoins: SEASON.startCoins,
    won: false,
  };
}

/** The screen rectangle of one plot, in logical coordinates. */
export function plotRect(plot) {
  return {
    x: GRID.x + plot.col * (GRID.plot + GRID.gap),
    y: GRID.y + plot.row * (GRID.plot + GRID.gap),
    w: GRID.plot,
    h: GRID.plot,
  };
}

/** The plot under a logical point, or null. */
export function plotAt(world, x, y) {
  for (const plot of world.plots) {
    const rect = plotRect(plot);
    if (x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h) return plot;
  }
  return null;
}

/** Growth stage of a plot: sprout, growing, budding, or mature. */
export function growthStage(plot) {
  if (plot.cropId === null) return -1;
  if (plot.growth >= 1) return STAGE_MATURE;
  if (plot.growth >= 0.55) return STAGE_BUDDING;
  if (plot.growth >= 0.2) return STAGE_GROWING;
  return STAGE_SPROUT;
}

export function isMature(plot) {
  return plot.cropId !== null && plot.growth >= 1;
}

export function cropOf(plot) {
  return plot.cropId === null ? null : cropById(plot.cropId);
}

/** Current hour of the day, 6.0 (dawn) to 18.0 (dusk). */
export function hourOfDay(world) {
  const fraction = Math.min(1, world.daySeconds / SEASON.dayLengthSeconds);
  return SEASON.dayStartHour + fraction * (SEASON.dayEndHour - SEASON.dayStartHour);
}

/** Advance the day clock; returns true when the sun has set. */
export function tickClock(world, dt) {
  if (world.screen !== SCREEN_PLAY || world.paused) return false;
  world.daySeconds += dt;
  return world.daySeconds >= SEASON.dayLengthSeconds;
}

// ---- particles and floating text (juice for every action) ----

export function spawnParticles(world, x, y, color, count, speed = 90) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const velocity = speed * (0.4 + world.rng() * 0.8);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 40,
      life: 0.5 + world.rng() * 0.4,
      age: 0,
      size: 2 + world.rng() * 3,
      color,
    });
  }
}

export function spawnFloater(world, x, y, text, color = '#fff7d6') {
  world.floaters.push({ x, y, text, color, age: 0, life: 1.1 });
}

export function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
  for (const f of world.floaters) {
    f.age += dt;
    f.y -= 28 * dt;
  }
  world.floaters = world.floaters.filter((f) => f.age < f.life);
}

// ---- tools ----

/** Till an untilled plot. Returns 'ok' or a reason it failed. */
export function tillPlot(world, plot) {
  if (plot.tilled) return 'already-tilled';
  plot.tilled = true;
  plot.moisture = 0;
  const rect = plotRect(plot);
  spawnParticles(world, rect.x + rect.w / 2, rect.y + rect.h / 2, '#8a5a33', 12, 70);
  return 'ok';
}

/** Plant the selected seed on a tilled, empty plot. */
export function plantPlot(world, plot) {
  if (!plot.tilled) return 'needs-till';
  if (plot.cropId !== null) return 'occupied';
  const crop = cropById(world.selectedCrop);
  if (crop === null) return 'no-crop';
  if ((world.seeds[crop.id] ?? 0) <= 0) return 'no-seeds';
  world.seeds[crop.id] -= 1;
  plot.cropId = crop.id;
  plot.growth = 0;
  plot.regrowsLeft = crop.regrows ? 1 : 0;
  plot.stalled = false;
  const rect = plotRect(plot);
  spawnParticles(world, rect.x + rect.w / 2, rect.y + rect.h / 2, crop.leaf, 10, 60);
  return 'ok';
}

/** Water a tilled plot; the can must have water left. */
export function waterPlot(world, plot) {
  if (!plot.tilled) return 'needs-till';
  if (world.canLevel <= 0) return 'can-empty';
  world.canLevel -= 1;
  plot.moisture = 1;
  plot.stalled = false;
  const rect = plotRect(plot);
  for (let i = 0; i < 10; i += 1) {
    world.particles.push({
      x: rect.x + 14 + world.rng() * (rect.w - 28),
      y: rect.y + 8,
      vx: (world.rng() - 0.5) * 20,
      vy: 120 + world.rng() * 90,
      life: 0.45 + world.rng() * 0.2,
      age: 0,
      size: 2 + world.rng() * 2,
      color: '#6ec6f5',
    });
  }
  return 'ok';
}

/** Harvest a mature crop: coins in, harvest counted, strawberry regrows once. */
export function harvestPlot(world, plot) {
  if (!isMature(plot)) return 'not-ready';
  const crop = cropOf(plot);
  world.coins += crop.sellPrice;
  world.earnedToday += crop.sellPrice;
  world.earnedTotal += crop.sellPrice;
  world.harvestedTotal += 1;
  world.harvest[crop.id] = (world.harvest[crop.id] ?? 0) + 1;
  world.bestCoins = Math.max(world.bestCoins, world.coins);
  const rect = plotRect(plot);
  spawnParticles(world, rect.x + rect.w / 2, rect.y + rect.h / 2, crop.fruit, 14, 110);
  spawnFloater(world, rect.x + rect.w / 2, rect.y + 6, `+${crop.sellPrice} koin`, '#ffd94d');
  if (crop.regrows && plot.regrowsLeft > 0) {
    plot.regrowsLeft -= 1;
    plot.growth = 0.45;
    plot.moisture = Math.max(0, plot.moisture - 0.4);
  } else {
    plot.cropId = null;
    plot.growth = 0;
  }
  return 'ok';
}

/** Buy one seed of a crop from the shop. */
export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (crop === null) return 'no-crop';
  if (world.coins < crop.seedPrice) return 'no-coins';
  world.coins -= crop.seedPrice;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  return 'ok';
}

/** Refill the watering can at the well. */
export function refillCan(world) {
  if (world.canLevel >= CAN.capacity) return 'already-full';
  world.canLevel = CAN.capacity;
  return 'ok';
}

/** Cycle the selected seed to the next crop. */
export function cycleSeed(world) {
  const index = CROPS.findIndex((crop) => crop.id === world.selectedCrop);
  world.selectedCrop = CROPS[(index + 1) % CROPS.length].id;
}

/** End the day: watered crops grow, dry ones stall, soil dries a little. */
export function endDay(world) {
  let grown = 0;
  let stalled = 0;
  let matured = 0;
  for (const plot of world.plots) {
    if (plot.cropId === null) continue;
    const crop = cropOf(plot);
    if (plot.moisture > 0) {
      const before = plot.growth;
      plot.growth = Math.min(1, plot.growth + 1 / crop.days);
      plot.moisture = Math.max(0, plot.moisture - 0.5);
      plot.stalled = false;
      grown += 1;
      if (before < 1 && plot.growth >= 1) matured += 1;
    } else {
      plot.stalled = true;
      stalled += 1;
    }
  }
  world.overnight = {
    day: world.day,
    grown,
    stalled,
    matured,
    earned: world.earnedToday,
  };
  world.earnedToday = 0;
  world.daySeconds = 0;
  world.day += 1;
  if (world.day > SEASON.days) {
    world.won = world.coins >= SEASON.goal;
    world.screen = SCREEN_END;
  } else {
    world.screen = SCREEN_SUMMARY;
  }
  return world.overnight;
}

/** Back to day 1 with a fresh garden. */
export function restart(world) {
  const fresh = createWorld(Math.floor(world.rng() * 1000000));
  Object.assign(world, fresh, { screen: SCREEN_PLAY });
}
