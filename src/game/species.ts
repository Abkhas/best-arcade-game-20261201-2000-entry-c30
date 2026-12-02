import { SPECIES_TOTAL } from './config.ts';

export interface Species {
  id: number;
  name: string;
  class: string;
  value: number;
  fight: number;
  body: string;
  fin: string;
  belly: string;
  shape: number;
}

type Row = [name: string, cls: string, value: number, fight: number, body: string, fin: string, belly: string, shape: number];

const ROWS: Row[] = [
  ['Copper Eel', 'eel', 180, 0.9, '#b96a36', '#e0a05a', '#f2cf8b', 0.35],
  ['Lantern Ray', 'ray', 260, 1.0, '#2f8f8b', '#7dd8c4', '#ffd28a', 0.2],
  ['Brine Cod', 'cod', 140, 0.7, '#6f8f73', '#b8c89a', '#e9dfb4', 0.55],
  ['Gutter Pike', 'pike', 210, 1.2, '#3f7a5e', '#88c08a', '#d9d2a0', 0.42],
  ['Glass Squid', 'squid', 330, 1.3, '#7fb9c6', '#d5f4ef', '#f4e7e2', 0.28],
  ['Moon Herring', 'herring', 120, 0.6, '#a9b9c9', '#e7f1f5', '#f6f0d8', 0.5],
  ['Rust Bass', 'bass', 240, 0.9, '#8a4a2d', '#c47a43', '#e9bf7f', 0.6],
  ['Anchor Crab', 'crab', 300, 1.1, '#9d3d30', '#d86a4f', '#f0b07c', 0.8],
  ['Black Keel', 'keel', 420, 1.4, '#24373f', '#4a7b7e', '#b7d6ca', 0.38],
  ['Salt Hound', 'hound', 360, 1.25, '#5a6a4f', '#9aaa74', '#e1d7a2', 0.7],
  ['Harbour Ghost', 'ghost', 520, 1.1, '#b8d7d4', '#e6fff9', '#f7f4df', 0.3],
  ['Iron Mackerel', 'mackerel', 190, 0.8, '#395b70', '#6fa5b5', '#dce8df', 0.48],
  ['Soot Squid', 'squid', 280, 1.15, '#2d3641', '#596b78', '#c7b9a5', 0.26],
  ['Bell Jelly', 'jelly', 230, 0.65, '#b57bb6', '#e6b6dc', '#f7e8f1', 0.85],
  ['Cinder Perch', 'perch', 170, 0.85, '#a34d32', '#e3824d', '#f1c27f', 0.52],
  ['Chain Skate', 'skate', 380, 1.3, '#4d5361', '#8b93a5', '#d7d3bf', 0.22],
  ['Low-Tide Wrasse', 'wrasse', 150, 0.75, '#3e8a6c', '#88cda0', '#f1dca0', 0.58],
  ['Lamprey Prince', 'lamprey', 610, 1.45, '#6f2f45', '#b35d74', '#f2b2a5', 0.3],
  ['Barnacle Boar', 'boar', 470, 1.35, '#5a5147', '#9d8b74', '#e4d2a8', 0.78],
  ['Night Pollock', 'pollock', 160, 0.7, '#435d62', '#7c9b9c', '#dfe3c9', 0.45],
  ['Drowned Koi', 'koi', 430, 0.95, '#c96b42', '#f6b06b', '#fff0cf', 0.56],
  ['Wire Eel', 'eel', 250, 1.2, '#576570', '#a3b5ba', '#e3e7d2', 0.28],
  ['Foam Viper', 'viper', 340, 1.35, '#4f8c7a', '#9ee0c1', '#e9f5d8', 0.32],
  ['Coal Grouper', 'grouper', 390, 1.1, '#333d3c', '#5f7670', '#cdbf9b', 0.72],
  ['Silver Sprat', 'sprat', 110, 0.55, '#9baab7', '#dbe9ec', '#fff4ce', 0.46],
  ['Hooktooth Bream', 'bream', 290, 1.15, '#7a5a45', '#c29a70', '#f4d7a0', 0.6],
  ['Mist Sturgeon', 'sturgeon', 560, 1.4, '#4d6470', '#8fb1b8', '#e7e5ca', 0.55],
  ['Deep Lantern', 'lantern', 490, 1.2, '#24545b', '#6bc0b2', '#ffe08c', 0.88],
  ['Rope Moray', 'moray', 350, 1.3, '#6d6d3f', '#bab66a', '#efe6a4', 0.3],
  ['Kelp Ram', 'ram', 440, 1.25, '#3e6b45', '#7cae70', '#dedda4', 0.74],
  ['Glint Snapper', 'snapper', 320, 1.0, '#a25e38', '#e09b58', '#ffe2a4', 0.58],
  ['Pale Hammerhead', 'hammer', 530, 1.45, '#94a9ae', '#d3e4e2', '#f5eed0', 0.34],
  ['Sunken Idol', 'idol', 720, 1.5, '#7d6a3c', '#c9ac5c', '#ffe7a1', 0.82],
  ['Tar Turtle', 'turtle', 480, 1.0, '#3a3a34', '#6f705c', '#cac29a', 0.9],
  ['Glass Pike', 'pike', 410, 1.35, '#6eaeb2', '#c6f2e8', '#fff7da', 0.38],
  ['Bellows Toad', 'toad', 360, 1.1, '#7d6a4a', '#bfae79', '#e9dfab', 0.92],
  ['Gull-Feather Ray', 'ray', 330, 1.05, '#c7d5d2', '#f0fbf6', '#f7e5ba', 0.24],
  ['Undertow Wolf', 'wolf', 600, 1.5, '#46575e', '#829aa0', '#d8dcc4', 0.66],
  ['Copper Marlin', 'marlin', 680, 1.4, '#a85f35', '#ef9c58', '#ffdea2', 0.4],
  ['Sleepy Halibut', 'halibut', 270, 0.8, '#77806a', '#b8c19a', '#eee4bd', 0.84],
  ['Crowned Whelk', 'whelk', 450, 0.9, '#b08a4a', '#e5c37c', '#f8e8ba', 1.0],
  ['Blackwater Dace', 'dace', 200, 0.9, '#394950', '#6f8587', '#d8ddc8', 0.5],
  ['Rusted Sawfish', 'sawfish', 640, 1.4, '#8f5839', '#d3925f', '#f1d2a1', 0.44],
  ['Lantern Angler', 'angler', 690, 1.35, '#295356', '#72b7a8', '#ffcf78', 0.75],
  ['Brine Widow', 'widow', 580, 1.45, '#543348', '#96627f', '#ecb6ae', 0.52],
  ['Pier Spider Crab', 'crab', 420, 1.2, '#8f5236', '#d18b5f', '#f3c792', 0.86],
  ['Moon Mackerel', 'mackerel', 300, 0.95, '#6c859a', '#b5cad2', '#f5f0d4', 0.46],
  ['Saltglass Squid', 'squid', 540, 1.3, '#79a5ad', '#c6e8e3', '#f4f2dd', 0.25],
  ['Harbour Serpent', 'serpent', 760, 1.5, '#2f6b62', '#78c4a8', '#f1d99f', 0.3],
  ['Cinder Ray', 'ray', 470, 1.15, '#9b4a36', '#dc8057', '#ffd6a0', 0.22],
  ['Gutmaw Cod', 'cod', 510, 1.3, '#647253', '#a9b37d', '#f0e4b5', 0.7],
  ['Chain Eel', 'eel', 430, 1.35, '#57616a', '#9eabb2', '#dbddc7', 0.28],
  ['Fogfin', 'fogfin', 620, 1.2, '#83999a', '#c4d9d3', '#f7efd6', 0.54],
  ['Silt Stingray', 'ray', 490, 1.1, '#7b6a50', '#bda47a', '#f0dfb2', 0.23],
  ['Bottle Octopus', 'octopus', 660, 1.4, '#596e5e', '#9bb78e', '#f1e2b4', 0.88],
  ['Tin Sardine', 'sardine', 130, 0.6, '#9fa9aa', '#d7e0da', '#fff3cf', 0.44],
  ['Drowned Lantern', 'lantern', 810, 1.45, '#284f59', '#6ab7b0', '#ffd77e', 0.86],
  ['Nailtail Gurnard', 'gurnard', 570, 1.3, '#8a6247', '#c99a71', '#f6d9aa', 0.62],
  ['Sable Cod', 'cod', 660, 1.35, '#333b42', '#64727b', '#c7c3ab', 0.68],
  ['Gilded Perch', 'perch', 740, 1.3, '#c28a3e', '#f2c467', '#fff0bb', 0.58],
  ['Lantern Koi', 'koi', 870, 1.4, '#d67a45', '#ffc06e', '#fff5d2', 0.56],
  ['Brine Basilisk', 'basilisk', 920, 1.5, '#3c7062', '#89caa5', '#f5dfa5', 0.36],
  ['Copper Whale', 'whale', 880, 1.45, '#996338', '#d99b5d', '#f5d9a4', 0.74],
  ['Last Light', 'lastlight', 990, 1.5, '#b68b54', '#f3cf87', '#fff5cf', 0.4]
];

export const SPECIES: readonly Species[] = ROWS.map((row, i) => ({
  id: i,
  name: row[0],
  class: row[1],
  value: row[2],
  fight: row[3],
  body: row[4],
  fin: row[5],
  belly: row[6],
  shape: row[7]
}));

if (SPECIES.length !== SPECIES_TOTAL) {
  throw new Error(`species codex must hold ${SPECIES_TOTAL}, found ${SPECIES.length}`);
}

export function availableSpecies(wave: number): number {
  return Math.max(10, Math.min(SPECIES_TOTAL, 10 + Math.floor(wave * 0.42)));
}

export function pickSpecies(rng: () => number, wave: number): Species {
  const span = availableSpecies(wave);
  const idx = Math.min(span - 1, Math.floor(rng() * span));
  const found = SPECIES[idx];
  if (found === undefined) throw new Error('species table gap');
  return found;
}

export function speciesById(id: number): Species {
  const found = SPECIES[id];
  if (found === undefined) throw new Error(`no species ${id}`);
  return found;
}
