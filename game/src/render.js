// Kebun Senja — every pixel is drawn here, in code: dusk sky, soil, crops,
// the tool in hand, the HUD, the panels and the overlays. No images, no fonts
// from the network; the palette is the game's own warm dusk.

import { CAN, CROPS, GRID, SEASON, TOOLS, VIEW, cropById } from './config.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, growthStage, hourOfDay, isMature, plotRect } from './world.js';

const PANEL = { x: 908, y: 92, w: 348, h: 608 };

// ---- shared panel layout (render and hit-testing use the same numbers) ----

export function panelLayout() {
  const tools = TOOLS.map((tool, i) => ({
    id: tool.id,
    x: PANEL.x + 12 + (i % 2) * 166,
    y: PANEL.y + 34 + Math.floor(i / 2) * 58,
    w: 158,
    h: 50,
  }));
  const seeds = CROPS.map((crop, i) => ({
    id: crop.id,
    row: { x: PANEL.x + 12, y: PANEL.y + 218 + i * 44, w: 324, h: 38 },
    buy: { x: PANEL.x + 268, y: PANEL.y + 223 + i * 44, w: 56, h: 28 },
  }));
  return {
    tools,
    seeds,
    well: { x: PANEL.x + 12, y: PANEL.y + 520, w: 158, h: 44 },
    endDay: { x: PANEL.x + 182, y: PANEL.y + 520, w: 154, h: 44 },
    summaryNext: { x: VIEW.width / 2 - 110, y: 470, w: 220, h: 52 },
    titleStart: { x: VIEW.width / 2 - 130, y: 520, w: 260, h: 56 },
    endRestart: { x: VIEW.width / 2 - 130, y: 540, w: 260, h: 56 },
  };
}

// ---- small drawing helpers ----

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, length, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(length / 2, 0, length / 2, length / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function text(ctx, value, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

// ---- sky and scenery ----

function drawSky(ctx, world) {
  const hour = hourOfDay(world);
  // Dusk deepens as the day runs on: warm gold at dawn, violet at dusk.
  const t = (hour - 6) / 12;
  const top = t < 0.5 ? '#7d5a8f' : '#4a3566';
  const bottom = t < 0.5 ? '#f2a65e' : '#e2725b';
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(0.55, '#c97e6d');
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // The low sun slides across the sky with the hour.
  const sunX = 120 + t * (VIEW.width - 240);
  const sunY = 150 - Math.sin(t * Math.PI) * 70;
  ctx.fillStyle = '#ffd98a';
  ellipse(ctx, sunX, sunY, 34, 34);
  ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
  ellipse(ctx, sunX, sunY, 58, 58);

  // Distant hills and a fence behind the beds.
  ctx.fillStyle = '#5d4a68';
  ctx.beginPath();
  ctx.moveTo(0, 130);
  ctx.quadraticCurveTo(320, 70, 640, 120);
  ctx.quadraticCurveTo(980, 165, VIEW.width, 105);
  ctx.lineTo(VIEW.width, 200);
  ctx.lineTo(0, 200);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6d5a72';
  ctx.beginPath();
  ctx.moveTo(0, 170);
  ctx.quadraticCurveTo(400, 120, 800, 165);
  ctx.quadraticCurveTo(1080, 195, VIEW.width, 155);
  ctx.lineTo(VIEW.width, 240);
  ctx.lineTo(0, 240);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx) {
  ctx.fillStyle = '#7a9a58';
  ctx.fillRect(0, 84, VIEW.width, VIEW.height - 84);
  ctx.fillStyle = '#6d8c4e';
  for (let i = 0; i < 40; i += 1) {
    const x = ((i * 173) % VIEW.width) + 20;
    const y = 700 - ((i * 37) % 26);
    ellipse(ctx, x, y, 26, 5);
  }
}

// ---- crops ----

/** Draw one crop at its growth stage, centred on (x, y) at the given size. */
export function drawCrop(ctx, crop, stage, x, y, size, lean = 0) {
  const s = size / 64;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean * 0.12);
  ctx.scale(s, s);
  if (stage === 0) {
    // Sprout: two fresh leaves.
    leaf(ctx, 0, 0, 16, -0.7, crop.leaf);
    leaf(ctx, 0, 0, 16, -2.4, crop.leaf);
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -8);
    ctx.stroke();
  } else if (stage === 1) {
    // Growing: a fuller tuft, still no fruit.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -16);
    ctx.stroke();
    leaf(ctx, 0, -8, 20, -0.6, crop.leaf);
    leaf(ctx, 0, -8, 20, -2.5, crop.leaf);
    leaf(ctx, 0, -14, 16, -1.5, crop.leaf);
    if (crop.id === 'wortel') {
      ctx.strokeStyle = '#6fae56';
      ctx.lineWidth = 1.6;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(i * 6, -26, i * 8, -32 - Math.abs(i));
        ctx.stroke();
      }
    }
  } else if (stage === 2) {
    drawBuddingCrop(ctx, crop);
  } else {
    drawMatureCrop(ctx, crop);
  }
  ctx.restore();
}

function drawBuddingCrop(ctx, crop) {
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(0, -20);
  ctx.stroke();
  leaf(ctx, 0, -10, 24, -0.5, crop.leaf);
  leaf(ctx, 0, -10, 24, -2.6, crop.leaf);
  leaf(ctx, 0, -18, 20, -1.4, crop.leaf);
  if (crop.id === 'lobak') {
    ctx.fillStyle = '#e8a0a8';
    ellipse(ctx, 0, 2, 7, 6);
  } else if (crop.id === 'wortel') {
    ctx.fillStyle = '#eda05c';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'stroberi') {
    ctx.fillStyle = '#ffffff';
    for (const [fx, fy] of [[-12, -22], [12, -24], [0, -30]]) {
      ellipse(ctx, fx, fy, 3.5, 3.5);
    }
  } else if (crop.id === 'matahari') {
    ctx.fillStyle = '#7a9a3a';
    ellipse(ctx, 0, -26, 7, 7);
  } else if (crop.id === 'labu') {
    ctx.fillStyle = '#8fae4e';
    ellipse(ctx, -10, 2, 8, 6);
    ellipse(ctx, 10, 2, 8, 6);
  }
}

function drawMatureCrop(ctx, crop) {
  if (crop.id === 'lobak') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, -26);
    ctx.stroke();
    leaf(ctx, 0, -18, 22, -0.6, crop.leaf);
    leaf(ctx, 0, -18, 22, -2.5, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, 0, 0, 15, 13);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ellipse(ctx, -5, -4, 4, 3);
  } else if (crop.id === 'wortel') {
    ctx.strokeStyle = '#6fae56';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(i * 7, -26, i * 9, -36 - Math.abs(i));
      ctx.stroke();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-9, -8);
    ctx.lineTo(9, -8);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'stroberi') {
    leaf(ctx, 0, -6, 26, -0.4, crop.leaf);
    leaf(ctx, 0, -6, 26, -2.7, crop.leaf);
    leaf(ctx, 0, -14, 22, -1.5, crop.leaf);
    for (const [bx, by] of [[-12, 0], [12, -2], [0, 6], [-5, -10]]) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(bx, by + 6);
      ctx.quadraticCurveTo(bx - 6, by - 2, bx, by - 5);
      ctx.quadraticCurveTo(bx + 6, by - 2, bx, by + 6);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ellipse(ctx, bx, by - 3, 1.4, 1.4);
    }
  } else if (crop.id === 'matahari') {
    ctx.strokeStyle = '#4f8f3d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, -34);
    ctx.stroke();
    leaf(ctx, 0, -12, 24, -0.5, crop.leaf);
    leaf(ctx, 0, -12, 24, -2.6, crop.leaf);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 13, -38 + Math.sin(a) * 13, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ellipse(ctx, 0, -38, 10, 10);
    ctx.fillStyle = '#8a5a33';
    ellipse(ctx, -3, -41, 2, 2);
    ellipse(ctx, 3, -36, 2, 2);
    ellipse(ctx, 0, -40, 1.6, 1.6);
  } else if (crop.id === 'labu') {
    leaf(ctx, -8, -4, 28, -0.5, crop.leaf);
    leaf(ctx, 8, -4, 28, -2.6, crop.leaf);
    leaf(ctx, 0, -12, 24, -1.5, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, 0, 0, 17, 14);
    ctx.strokeStyle = '#c65a12';
    ctx.lineWidth = 1.6;
    for (const off of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(off, -12);
      ctx.quadraticCurveTo(off + 3, 0, off, 12);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4f8f3d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.quadraticCurveTo(4, -20, 10, -20);
    ctx.stroke();
  }
}

// ---- plots ----

function drawPlots(ctx, world, hoverPlot) {
  for (const plot of world.plots) {
    const rect = plotRect(plot);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    if (!plot.tilled) {
      ctx.fillStyle = '#5f8a45';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
      ctx.fill();
      ctx.fillStyle = '#6f9c52';
      roundRect(ctx, rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8, 9);
      ctx.fill();
      // A few grass blades so untilled beds read as meadow, not dirt.
      ctx.strokeStyle = '#4c7a38';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        const gx = rect.x + 18 + i * 22 + plot.speckle * 8;
        ctx.beginPath();
        ctx.moveTo(gx, rect.y + rect.h - 16);
        ctx.quadraticCurveTo(gx + 3, rect.y + rect.h - 30, gx + 6, rect.y + rect.h - 34);
        ctx.stroke();
      }
    } else {
      const wet = plot.moisture > 0.25;
      ctx.fillStyle = wet ? '#5d3d22' : '#7a5230';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
      ctx.fill();
      ctx.fillStyle = wet ? '#6b4728' : '#8a5f38';
      roundRect(ctx, rect.x + 5, rect.y + 5, rect.w - 10, rect.h - 10, 9);
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = wet ? '#4e3319' : '#6b4526';
      ctx.lineWidth = 3;
      for (let i = 1; i <= 3; i += 1) {
        const fy = rect.y + (i * rect.h) / 4;
        ctx.beginPath();
        ctx.moveTo(rect.x + 10, fy);
        ctx.lineTo(rect.x + rect.w - 10, fy);
        ctx.stroke();
      }
      if (wet) {
        ctx.fillStyle = 'rgba(110, 198, 245, 0.5)';
        ellipse(ctx, rect.x + rect.w - 20, rect.y + 18, 6, 8);
        ellipse(ctx, rect.x + rect.w - 32, rect.y + 28, 4, 6);
      }
    }
    if (plot.cropId !== null) {
      const crop = cropById(plot.cropId);
      const stage = growthStage(plot);
      drawCrop(ctx, crop, stage, cx, cy + 18, 62, plot.sproutLean);
      if (stage === 3) {
        // A soft glow marks a plot ready to harvest.
        ctx.strokeStyle = 'rgba(255, 217, 77, 0.9)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        roundRect(ctx, rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 10);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (plot.stalled) {
        ctx.fillStyle = '#ff9d4d';
        ellipse(ctx, rect.x + rect.w - 16, rect.y + 16, 11, 11);
        text(ctx, '!', rect.x + rect.w - 16, rect.y + 17, 16, '#fff', '800', 'center');
      }
    }
    if (hoverPlot === plot && world.screen === SCREEN_PLAY) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      roundRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 11);
      ctx.stroke();
    }
  }
}

// ---- HUD: top bar with coins, calendar and clock ----

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(40, 26, 48, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, 72);
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, 44, 36, 13, 13);
  text(ctx, 'Kebun Senja', 66, 37, 26, '#fff7e0', '700');
  text(ctx, `${world.coins} koin`, 250, 37, 22, '#ffd94d', '700');
  text(ctx, `Target ${SEASON.goal}`, 250, 56, 12, '#d8c8e8', '500');

  // The season calendar: seven day boxes, past days ticked, today lit.
  text(ctx, SEASON.name, 470, 26, 13, '#d8c8e8', '600', 'center');
  for (let d = 1; d <= SEASON.days; d += 1) {
    const x = 400 + (d - 1) * 46;
    const done = d < world.day;
    const today = d === world.day && world.screen !== SCREEN_END;
    ctx.fillStyle = today ? '#ffd94d' : done ? '#7fb069' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, 34, 38, 30, 7);
    ctx.fill();
    text(ctx, done ? '✓' : String(d), x + 19, 50, 16, today ? '#3a2a1a' : '#fff', '700', 'center');
  }
  text(ctx, `Hari ${Math.min(world.day, SEASON.days)}/${SEASON.days}`, 400 + 7 * 46 + 18, 50, 15, '#fff', '600');

  // Clock: the hour and a little sun sliding across its arc.
  const hour = hourOfDay(world);
  const hh = Math.floor(hour);
  const mm = Math.floor((hour - hh) * 60);
  text(ctx, `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 1180, 30, 20, '#fff', '700', 'center');
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(1180, 52, 14, Math.PI, 0);
  ctx.stroke();
  const sunAngle = Math.PI + ((hour - 6) / 12) * Math.PI;
  ctx.fillStyle = '#ffd98a';
  ellipse(ctx, 1180 + Math.cos(sunAngle) * 14, 52 - Math.sin(sunAngle) * 14, 4, 4);
}

// ---- right panel: tools, seeds, harvest, well ----

function drawWaterCanIcon(ctx, x, y, size, color = '#4aa3d8') {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, size * 0.62, size * 0.5, 4);
  ctx.fill();
  ctx.fillStyle = '#35759e';
  ctx.beginPath();
  ctx.moveTo(x + size * 0.62, y + size * 0.1);
  ctx.lineTo(x + size, y - size * 0.08);
  ctx.lineTo(x + size, y + size * 0.02);
  ctx.lineTo(x + size * 0.62, y + size * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x + size * 0.1, y + size * 0.25, size * 0.16, Math.PI * 0.6, Math.PI * 1.6);
  ctx.stroke();
}

function drawPanel(ctx, world) {
  const layout = panelLayout();
  ctx.fillStyle = 'rgba(40, 26, 48, 0.82)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fill();

  text(ctx, 'Peralatan  (1–4)', PANEL.x + 14, PANEL.y + 20, 15, '#ffd94d', '700');
  for (let i = 0; i < TOOLS.length; i += 1) {
    const tool = TOOLS[i];
    const rect = layout.tools[i];
    const active = world.tool === tool.id;
    ctx.fillStyle = active ? '#ffd94d' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();
    if (tool.id === 'water') drawWaterCanIcon(ctx, rect.x + 10, rect.y + 14, 26);
    if (tool.id === 'hoe') {
      ctx.strokeStyle = active ? '#3a2a1a' : '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rect.x + 16, rect.y + 36);
      ctx.lineTo(rect.x + 34, rect.y + 14);
      ctx.stroke();
      ctx.fillStyle = active ? '#3a2a1a' : '#fff';
      ctx.beginPath();
      ctx.moveTo(rect.x + 34, rect.y + 12);
      ctx.lineTo(rect.x + 42, rect.y + 22);
      ctx.lineTo(rect.x + 32, rect.y + 24);
      ctx.closePath();
      ctx.fill();
    }
    if (tool.id === 'seed') {
      ctx.fillStyle = active ? '#3a2a1a' : '#fff';
      ellipse(ctx, rect.x + 24, rect.y + 26, 7, 9);
    }
    if (tool.id === 'harvest') {
      ctx.strokeStyle = active ? '#3a2a1a' : '#fff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(rect.x + 24, rect.y + 24, 10, 0.3, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rect.x + 32, rect.y + 14);
      ctx.lineTo(rect.x + 38, rect.y + 8);
      ctx.stroke();
    }
    text(ctx, `${tool.key}  ${tool.name}`, rect.x + 48, rect.y + 25, 15, active ? '#3a2a1a' : '#fff', '700');
  }

  // Water level under the tools.
  text(ctx, 'Air di ember', PANEL.x + 14, PANEL.y + 164, 13, '#d8c8e8', '600');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, PANEL.x + 110, PANEL.y + 154, 220, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#6ec6f5';
  roundRect(ctx, PANEL.x + 110, PANEL.y + 154, 220 * (world.canLevel / CAN.capacity), 16, 8);
  ctx.fill();
  text(ctx, `${world.canLevel}/${CAN.capacity}`, PANEL.x + 336, PANEL.y + 162, 13, '#fff', '700', 'right');

  // Seed inventory + shop: click a row to select it, Beli to buy one more.
  text(ctx, 'Benih  (klik pilih • Q ganti)', PANEL.x + 14, PANEL.y + 200, 15, '#ffd94d', '700');
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const { row, buy } = layout.seeds[i];
    const selected = world.selectedCrop === crop.id;
    ctx.fillStyle = selected ? 'rgba(255, 217, 77, 0.25)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    drawCrop(ctx, crop, 3, row.x + 22, row.y + 30, 30);
    text(ctx, crop.name, row.x + 46, row.y + 13, 14, '#fff', '700');
    text(ctx, `${crop.days} hari • jual ${crop.sellPrice}`, row.x + 46, row.y + 29, 11, '#d8c8e8', '500');
    text(ctx, `×${world.seeds[crop.id] ?? 0}`, row.x + 208, row.y + 19, 16, '#fff', '700', 'center');
    ctx.fillStyle = world.coins >= crop.seedPrice ? '#7fb069' : 'rgba(255,255,255,0.2)';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    text(ctx, `Beli ${crop.seedPrice}`, buy.x + buy.w / 2, buy.y + buy.h / 2 + 1, 11, '#fff', '700', 'center');
  }

  // Harvest inventory: what the season has yielded so far.
  text(ctx, 'Panen', PANEL.x + 14, PANEL.y + 448, 15, '#ffd94d', '700');
  const harvested = Object.entries(world.harvest);
  if (harvested.length === 0) {
    text(ctx, 'Belum ada panen — tanaman matang bisa dipetik.', PANEL.x + 14, PANEL.y + 472, 12, '#d8c8e8', '500');
  } else {
    let hx = PANEL.x + 14;
    for (const [id, count] of harvested) {
      const crop = cropById(id);
      drawCrop(ctx, crop, 3, hx + 12, PANEL.y + 478, 24);
      text(ctx, `×${count}`, hx + 28, PANEL.y + 472, 13, '#fff', '700');
      hx += 62;
    }
    text(ctx, `Total panen: ${world.harvestedTotal} • Hasil: ${world.earnedTotal} koin`, PANEL.x + 14, PANEL.y + 496, 12, '#d8c8e8', '500');
  }

  // Well refill and End Day.
  ctx.fillStyle = world.canLevel >= CAN.capacity ? 'rgba(255,255,255,0.2)' : '#4aa3d8';
  roundRect(ctx, layout.well.x, layout.well.y, layout.well.w, layout.well.h, 9);
  ctx.fill();
  drawWaterCanIcon(ctx, layout.well.x + 12, layout.well.y + 12, 22, '#ffffff');
  text(ctx, 'Isi Air (Sumur)', layout.well.x + 44, layout.well.y + 22, 14, '#fff', '700');
  ctx.fillStyle = '#e2725b';
  roundRect(ctx, layout.endDay.x, layout.endDay.y, layout.endDay.w, layout.endDay.h, 9);
  ctx.fill();
  text(ctx, 'Akhiri Hari ⏎', layout.endDay.x + layout.endDay.w / 2, layout.endDay.y + 22, 14, '#fff', '700', 'center');
}

// ---- the tool in hand, following the cursor ----

function drawCursorTool(ctx, world, pointer) {
  if (!pointer.inside || world.screen !== SCREEN_PLAY || world.paused) return;
  ctx.save();
  ctx.globalAlpha = 0.95;
  if (world.tool === 'water') {
    drawWaterCanIcon(ctx, pointer.x - 8, pointer.y - 34, 34);
    ctx.fillStyle = '#6ec6f5';
    for (let i = 0; i < 3; i += 1) {
      ellipse(ctx, pointer.x + 22 + i * 4, pointer.y - 12 + i * 5, 2.5, 3.5);
    }
  } else if (world.tool === 'seed') {
    const crop = cropById(world.selectedCrop);
    drawCrop(ctx, crop, 0, pointer.x, pointer.y - 12, 34);
    text(ctx, crop.name, pointer.x, pointer.y + 16, 12, '#fff', '700', 'center');
  } else if (world.tool === 'hoe') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pointer.x - 8, pointer.y + 10);
    ctx.lineTo(pointer.x + 8, pointer.y - 12);
    ctx.stroke();
  } else if (world.tool === 'harvest') {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y - 4, 12, 0.3, Math.PI * 1.4);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- overlays ----

function dim(ctx) {
  ctx.fillStyle = 'rgba(30, 18, 40, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function panelCard(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(43, 30, 52, 0.96)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

function drawTitle(ctx, world) {
  dim(ctx);
  panelCard(ctx, VIEW.width / 2 - 320, 130, 640, 480);
  text(ctx, 'KEBUN SENJA', VIEW.width / 2, 190, 52, '#ffd94d', '800', 'center');
  text(ctx, 'Sebuah kebun kecil di ujung senja', VIEW.width / 2, 232, 18, '#fff7e0', '500', 'center');
  text(ctx, 'Olah tanah, tanam benih, siram setiap hari, dan panen', VIEW.width / 2, 290, 16, '#fff', '500', 'center');
  text(ctx, 'sebelum musim berakhir. Kumpulkan 300 koin dalam 7 hari!', VIEW.width / 2, 314, 16, '#fff', '500', 'center');
  text(ctx, '1–4 alat  •  Q ganti benih  •  Klik petak untuk bekerja', VIEW.width / 2, 360, 15, '#d8c8e8', '500', 'center');
  text(ctx, 'Spasi akhiri hari  •  R ulang  •  Esc jeda  •  M suara', VIEW.width / 2, 384, 15, '#d8c8e8', '500', 'center');
  const layout = panelLayout();
  const b = layout.titleStart;
  ctx.fillStyle = '#7fb069';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, 'Mulai Berkebun', b.x + b.w / 2, b.y + b.h / 2, 20, '#fff', '700', 'center');
  text(ctx, 'atau tekan Spasi', VIEW.width / 2, 596, 13, '#d8c8e8', '500', 'center');
}

function drawSummary(ctx, world) {
  dim(ctx);
  const o = world.overnight ?? { day: world.day - 1, grown: 0, stalled: 0, matured: 0, earned: 0 };
  panelCard(ctx, VIEW.width / 2 - 300, 150, 600, 360);
  text(ctx, `Malam Hari ${o.day} — bulan naik`, VIEW.width / 2, 200, 28, '#ffd94d', '700', 'center');
  text(ctx, `Tanaman tumbuh: ${o.grown}`, VIEW.width / 2, 268, 18, '#fff', '600', 'center');
  text(ctx, `Tanaman layu karena kering: ${o.stalled}`, VIEW.width / 2, 300, 18, o.stalled > 0 ? '#ff9d4d' : '#fff', '600', 'center');
  text(ctx, `Tanaman siap panen: ${o.matured}`, VIEW.width / 2, 332, 18, '#7fb069', '600', 'center');
  text(ctx, `Koin dari panen hari ini: ${o.earned}`, VIEW.width / 2, 364, 18, '#ffd94d', '600', 'center');
  text(ctx, `Koinmu sekarang: ${world.coins} / ${SEASON.goal}`, VIEW.width / 2, 404, 18, '#fff', '700', 'center');
  const layout = panelLayout();
  const b = layout.summaryNext;
  ctx.fillStyle = '#7fb069';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, `Lanjut ke Hari ${world.day}`, b.x + b.w / 2, b.y + b.h / 2, 18, '#fff', '700', 'center');
}

function drawEnd(ctx, world) {
  dim(ctx);
  panelCard(ctx, VIEW.width / 2 - 320, 120, 640, 500);
  text(ctx, world.won ? 'PANEN RAYA!' : 'MUSIM BERAKHIR', VIEW.width / 2, 180, 40, world.won ? '#ffd94d' : '#fff', '800', 'center');
  text(
    ctx,
    world.won
      ? `Target ${SEASON.goal} koin tercapai — kebunmu makmur!`
      : `Kamu mengumpulkan ${world.coins} dari target ${SEASON.goal} koin.`,
    VIEW.width / 2, 228, 17, '#fff7e0', '500', 'center',
  );
  text(ctx, `Total panen: ${world.harvestedTotal} tanaman`, VIEW.width / 2, 300, 18, '#fff', '600', 'center');
  text(ctx, `Total hasil panen: ${world.earnedTotal} koin`, VIEW.width / 2, 332, 18, '#ffd94d', '600', 'center');
  text(ctx, `Koin akhir: ${world.coins}`, VIEW.width / 2, 364, 18, '#fff', '700', 'center');
  // A little harvest basket as a trophy, clear of the text above it.
  ctx.fillStyle = '#a4713b';
  roundRect(ctx, VIEW.width / 2 - 60, 415, 120, 34, 8);
  ctx.fill();
  drawCrop(ctx, cropById('labu'), 3, VIEW.width / 2 - 30, 417, 40);
  drawCrop(ctx, cropById('stroberi'), 3, VIEW.width / 2 + 10, 417, 36);
  drawCrop(ctx, cropById('matahari'), 3, VIEW.width / 2 + 42, 411, 44);
  const layout = panelLayout();
  const b = layout.endRestart;
  ctx.fillStyle = '#7fb069';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, 'Main Lagi (R)', b.x + b.w / 2, b.y + b.h / 2, 20, '#fff', '700', 'center');
}

function drawPaused(ctx) {
  dim(ctx);
  panelCard(ctx, VIEW.width / 2 - 200, 260, 400, 160);
  text(ctx, 'Jeda', VIEW.width / 2, 310, 36, '#ffd94d', '800', 'center');
  text(ctx, 'Esc untuk melanjutkan', VIEW.width / 2, 360, 16, '#fff', '500', 'center');
}

// ---- particles, floaters, hint bar ----

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ellipse(ctx, p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    text(ctx, f.text, f.x, f.y, 16, f.color, '800', 'center');
  }
  ctx.globalAlpha = 1;
}

function drawHintBar(ctx, world) {
  const tool = TOOLS.find((t) => t.id === world.tool);
  const crop = cropById(world.selectedCrop);
  text(
    ctx,
    `Alat: ${tool.name}  •  Benih: ${crop.name} (×${world.seeds[crop.id] ?? 0})  •  1–4 alat • Q ganti benih • Spasi akhiri hari • R ulang • Esc jeda • M suara`,
    48, 690, 14, '#fff7e0', '500',
  );
}

// ---- the frame ----

/** Paint one frame. `ui` carries the pointer and the hovered plot. */
export function drawWorld(ctx, world, ui) {
  drawSky(ctx, world);
  drawGround(ctx);
  drawPlots(ctx, world, ui.hoverPlot);
  drawParticles(ctx, world);
  drawTopBar(ctx, world);
  drawPanel(ctx, world);
  drawHintBar(ctx, world);
  drawCursorTool(ctx, world, ui.pointer);
  if (world.paused && world.screen === SCREEN_PLAY) drawPaused(ctx);
  else if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_SUMMARY) drawSummary(ctx, world);
  else if (world.screen === SCREEN_END) drawEnd(ctx, world);
}
