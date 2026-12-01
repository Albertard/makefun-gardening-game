// Kebun Senja — tuning, crops, prices and layout constants.
// Everything the rules need lives here so the rest of the game only reads it.

export const VIEW = { width: 1280, height: 720 };

// The garden: 6 columns by 4 rows of plots.
export const GRID = { cols: 6, rows: 4, x: 48, y: 108, plot: 128, gap: 14 };

// A season is 7 days long. The goal is the coin target at the end of day 7.
export const SEASON = {
  name: 'Musim Semi',
  days: 7,
  goal: 300,
  startCoins: 60,
  // One in-game day lasts this many real seconds before the sun sets on its own.
  dayLengthSeconds: 120,
  dayStartHour: 6,
  dayEndHour: 18,
};

// The watering can holds this many waterings; refill it at the well.
export const CAN = { capacity: 10, startLevel: 10 };

// One crop per entry: days it needs, seed price, sale price and whether it
// grows back once after the first harvest.
export const CROPS = [
  {
    id: 'lobak',
    name: 'Lobak',
    days: 1,
    seedPrice: 3,
    sellPrice: 8,
    regrows: false,
    leaf: '#5da24a',
    fruit: '#d94f5c',
    blurb: 'Cepat panen, untung kecil.',
  },
  {
    id: 'wortel',
    name: 'Wortel',
    days: 2,
    seedPrice: 5,
    sellPrice: 14,
    regrows: false,
    leaf: '#4c8a3f',
    fruit: '#e8822e',
    blurb: 'Daun lebat, umbi oranye.',
  },
  {
    id: 'stroberi',
    name: 'Stroberi',
    days: 3,
    seedPrice: 8,
    sellPrice: 22,
    regrows: true,
    leaf: '#3f7d38',
    fruit: '#e23b4e',
    blurb: 'Tumbuh lagi sekali setelah panen.',
  },
  {
    id: 'matahari',
    name: 'Bunga Matahari',
    days: 3,
    seedPrice: 7,
    sellPrice: 20,
    regrows: false,
    leaf: '#4f8f3d',
    fruit: '#f2b705',
    blurb: 'Tinggi menjulang, bunga emas.',
  },
  {
    id: 'labu',
    name: 'Labu',
    days: 4,
    seedPrice: 12,
    sellPrice: 35,
    regrows: false,
    leaf: '#3e7a34',
    fruit: '#e8721d',
    blurb: 'Paling mahal, paling besar.',
  },
];

// Starting seed pouch: enough to fill the first beds right away.
export const START_SEEDS = { lobak: 4, wortel: 3, stroberi: 2, matahari: 2, labu: 1 };

// The four tools, in toolbar order, with their hotkeys.
export const TOOLS = [
  { id: 'hoe', name: 'Cangkul', key: '1', blurb: 'Olah tanah kosong' },
  { id: 'seed', name: 'Benih', key: '2', blurb: 'Tanam benih pilihan' },
  { id: 'water', name: 'Ember Siram', key: '3', blurb: 'Siram petak (isi air)' },
  { id: 'harvest', name: 'Panen', key: '4', blurb: 'Petik tanaman matang' },
];

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}
