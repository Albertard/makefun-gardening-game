// Kebun Senja — scripted screenshot scenes behind ?shot=1|2|3 (or start|play|end).
// Each scene builds its garden by playing the real rules forward from a fresh
// world with the seeded RNG, so the frame is what a real game looks like and
// the same seed always gives the same frame. main.js sets window.__shotReady
// once the scene has been painted.

import { SEASON } from './config.js';
import {
  SCREEN_END,
  SCREEN_PLAY,
  SCREEN_TITLE,
  endDay,
  harvestPlot,
  plantPlot,
  refillCan,
  tillPlot,
  waterPlot,
} from './world.js';

/**
 * Stage the named scene on `world` and return the screen to show.
 * The scene is built with the world's own tools, never by poking pixels.
 */
export function stageShot(name, world) {
  const scene = name === '2' || name === 'play' ? 'play' : name === '3' || name === 'end' ? 'end' : 'start';
  if (scene === 'start') return stageStart(world);
  if (scene === 'play') return stagePlay(world);
  return stageEnd(world);
}

/** Scene 1 — the title over a fresh garden: a few tilled beds, first sprouts. */
function stageStart(world) {
  world.screen = SCREEN_TITLE;
  const tilled = [0, 1, 2, 6, 7, 12, 13];
  for (const index of tilled) tillPlot(world, world.plots[index]);
  world.selectedCrop = 'lobak';
  plantPlot(world, world.plots[0]);
  plantPlot(world, world.plots[1]);
  world.selectedCrop = 'wortel';
  plantPlot(world, world.plots[6]);
  world.tool = 'hoe';
  return SCREEN_TITLE;
}

/** Scene 2 — mid-season play: crops at every stage, can in hand, full HUD. */
function stagePlay(world) {
  world.screen = SCREEN_PLAY;
  world.day = 3;
  world.daySeconds = SEASON.dayLengthSeconds * 0.45;
  world.coins = 145;
  // Till the whole garden, then plant a spread of crops.
  for (const plot of world.plots) tillPlot(world, plot);
  const plan = [
    ['lobak', 0], ['lobak', 1], ['wortel', 2], ['wortel', 3],
    ['stroberi', 6], ['stroberi', 7], ['matahari', 8], ['labu', 9],
    ['wortel', 12], ['stroberi', 13], ['matahari', 14], ['labu', 15],
    ['lobak', 18], ['wortel', 19],
  ];
  for (const [crop, index] of plan) {
    world.selectedCrop = crop;
    plantPlot(world, world.plots[index]);
  }
  // Two days of watering and growth, so stages spread out.
  for (let day = 0; day < 2; day += 1) {
    for (const plot of world.plots) {
      if (plot.cropId !== null) waterPlot(world, plot);
    }
    refillCan(world);
    endDay(world);
    world.screen = SCREEN_PLAY;
    world.day = 3;
  }
  // Water a few plots again this morning and leave the can in hand.
  world.tool = 'water';
  waterPlot(world, world.plots[0]);
  waterPlot(world, world.plots[6]);
  waterPlot(world, world.plots[13]);
  // A little harvest history, so the harvest inventory is not empty.
  world.selectedCrop = 'lobak';
  plantPlot(world, world.plots[20]);
  world.plots[20].growth = 1;
  harvestPlot(world, world.plots[20]);
  world.selectedCrop = 'wortel';
  plantPlot(world, world.plots[21]);
  world.plots[21].growth = 1;
  harvestPlot(world, world.plots[21]);
  // Restock the seed pouch so the inventory reads as a real stock, not empty.
  world.seeds = { lobak: 3, wortel: 2, stroberi: 2, matahari: 1, labu: 1 };
  world.selectedCrop = 'wortel';
  world.tool = 'water';
  return SCREEN_PLAY;
}

/** Scene 3 — the season's end: a full garden and the win summary. */
function stageEnd(world) {
  world.screen = SCREEN_PLAY;
  world.day = 7;
  world.daySeconds = SEASON.dayLengthSeconds * 0.92;
  world.coins = 287;
  for (const plot of world.plots) tillPlot(world, plot);
  const plan = [
    ['labu', 0], ['labu', 1], ['matahari', 2], ['matahari', 3],
    ['stroberi', 6], ['stroberi', 7], ['wortel', 8], ['wortel', 9],
    ['lobak', 12], ['lobak', 13], ['stroberi', 14], ['matahari', 15],
    ['labu', 18], ['wortel', 19], ['stroberi', 20], ['lobak', 21],
  ];
  for (const [crop, index] of plan) {
    world.selectedCrop = crop;
    plantPlot(world, world.plots[index]);
  }
  // Grow the garden for several watered days so most crops are mature.
  for (let day = 0; day < 4; day += 1) {
    for (const plot of world.plots) {
      if (plot.cropId !== null) waterPlot(world, plot);
    }
    refillCan(world);
    endDay(world);
    world.screen = SCREEN_PLAY;
    world.day = 7;
  }
  // Harvest a few mature crops to push the coins over the goal.
  world.tool = 'harvest';
  for (const index of [0, 2, 6, 12]) {
    if (world.plots[index].growth >= 1) harvestPlot(world, world.plots[index]);
  }
  // Late dusk for the end-of-season light.
  world.daySeconds = SEASON.dayLengthSeconds * 0.92;
  // Close the season: the end screen shows the win.
  world.screen = SCREEN_END;
  world.won = world.coins >= SEASON.goal;
  return SCREEN_END;
}
