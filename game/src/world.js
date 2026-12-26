// world.js — the geography of Lantern Vale: biomes, river, roads, landmarks,
// villages, forests and every collectible placed in the open world.
export const WORLD_W = 3400;
export const WORLD_H = 2500;

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const distance = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The eight named landmarks that pull the traveller across the vale.
export const LANDMARKS = [
  { id: 'village',    name: 'Lanternwick Village', x: 700,  y: 1520, kind: 'village',    icon: '⌂' },
  { id: 'shrine',     name: 'Ember Shrine',        x: 880,  y: 430,  kind: 'shrine',     icon: '⛩' },
  { id: 'windmill',   name: 'Pell’s Windmill',     x: 1560, y: 760,  kind: 'windmill',   icon: '✿' },
  { id: 'lake',       name: 'Mirror Lake',         x: 2380, y: 640,  kind: 'lake',       icon: '≈' },
  { id: 'peak',       name: 'Snowcap Peak',        x: 3060, y: 330,  kind: 'peak',       icon: '▲' },
  { id: 'lighthouse', name: 'Gullspire Light',     x: 3160, y: 1080, kind: 'lighthouse', icon: '♜' },
  { id: 'castle',     name: 'Castle Thistledown',  x: 2580, y: 1280, kind: 'castle',     icon: '♞' },
  { id: 'market',     name: 'Amber Market',        x: 1010, y: 1840, kind: 'market',     icon: '⚖' },
  { id: 'harbor',     name: 'Reed Harbor',         x: 1520, y: 2200, kind: 'harbor',     icon: '⚓' },
  { id: 'dunes',      name: 'Saffron Dunes',       x: 2920, y: 2050, kind: 'dunes',      icon: '☀' },
];
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// The Lantern River winds north to south; two plank bridges cross it.
export const RIVER = [[1180,-80],[1120,300],[1240,620],[1080,950],[1220,1300],[1100,1620],[1260,1950],[1400,2280],[1460,2580]];
export const BRIDGES = [
  { x: 1090, y: 950, w: 300, h: 74, name: 'Old Stone Bridge' },
  { x: 1110, y: 1620, w: 310, h: 74, name: 'Lantern Bridge' },
];
export const LAKE = { x: 2380, y: 640, rx: 430, ry: 265 };
export const HARBOR_POND = { x: 1560, y: 2330, rx: 380, ry: 175 };

// The route network: dirt roads joining every landmark into one traversable loop.
export const ROADS = [
  [[700,1520],[880,1100],[880,430]],                    // village -> shrine
  [[700,1520],[950,1600],[1110,1620],[1500,1500],[2050,1380],[2580,1280]], // village -> bridge -> castle
  [[700,1520],[1010,1840],[1280,2050],[1520,2200]],    // village -> market -> harbor
  [[880,430],[1250,560],[1560,760],[1980,700],[2380,640]], // shrine -> windmill -> lake
  [[1560,760],[1500,1150],[1500,1500]],                // windmill -> meadow crossroads
  [[2380,640],[2760,480],[3060,330]],                  // lake -> peak
  [[2580,1280],[2920,1080],[3160,1080]],               // castle -> lighthouse
  [[2580,1280],[2780,1680],[2920,2050]],               // castle -> dunes
  [[1520,2200],[2050,2120],[2920,2050]],               // harbor -> dunes
  [[1090,950],[1560,760]],                             // stone bridge -> windmill
];

export function pointSegmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return distance(px, py, ax + dx * t, ay + dy * t);
}
export function polylineDistance(px, py, line) {
  let best = 1e9;
  for (let i = 0; i < line.length - 1; i++)
    best = Math.min(best, pointSegmentDistance(px, py, line[i][0], line[i][1], line[i+1][0], line[i+1][1]));
  return best;
}
export const onBridge = (x, y) => BRIDGES.some((b) => Math.abs(x - b.x) < b.w / 2 && Math.abs(y - b.y) < b.h / 2 + 14);
export function inWater(x, y) {
  if (polylineDistance(x, y, RIVER) < 58) return true;
  const lake = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  const pond = ((x - HARBOR_POND.x) / HARBOR_POND.rx) ** 2 + ((y - HARBOR_POND.y) / HARBOR_POND.ry) ** 2;
  return lake < 1 || pond < 1;
}
export function biomeAt(x, y) {
  if (inWater(x, y)) return 'water';
  if (distance(x, y, 3060, 330) < 430) return 'snow';
  if (x > 2480 && y > 1720) return 'desert';
  if (x < 1050 && y < 1050) return 'forest';
  if (distance(x, y, 700, 1520) < 430) return 'village';
  return 'meadow';
}

// Deterministic scenery, scattered once so the world is identical every visit.
const rng = seededRandom(20261224);
function scatter(count, accept) {
  const out = [];
  let guard = count * 40;
  while (out.length < count && guard-- > 0) {
    const x = 60 + rng() * (WORLD_W - 120), y = 60 + rng() * (WORLD_H - 120);
    if (accept(x, y)) out.push({ x, y, s: 0.75 + rng() * 0.7, hue: rng() });
  }
  return out;
}
const clearOfRoadsAndWater = (x, y) =>
  !inWater(x, y) && ROADS.every((r) => polylineDistance(x, y, r) > 82) &&
  LANDMARKS.every((l) => distance(x, y, l.x, l.y) > 195) &&
  distance(x, y, 700, 1520) > 330 && distance(x, y, 1010, 1840) > 240;
export const TREES = scatter(390, (x, y) => clearOfRoadsAndWater(x, y) && biomeAt(x, y) !== 'desert');
export const PINES = scatter(150, (x, y) => clearOfRoadsAndWater(x, y) && (biomeAt(x, y) === 'forest' || biomeAt(x, y) === 'snow'));
export const FLOWERS = scatter(650, (x, y) => !inWater(x, y) && biomeAt(x, y) === 'meadow');
export const ROCKS = scatter(130, (x, y) => clearOfRoadsAndWater(x, y));
export const CACTI = scatter(70, (x, y) => biomeAt(x, y) === 'desert' && clearOfRoadsAndWater(x, y));
export const GRASS_PATCHES = scatter(260, (x, y) => !inWater(x, y));

// Village houses, market stalls and harbor boats (hand-placed for composition).
export const HOUSES = [
  [560,1400,'#b8543f'],[700,1360,'#c97b3d'],[845,1410,'#a34a52'],[585,1560,'#c97b3d'],
  [820,1575,'#7d9b5a'],[665,1685,'#b8543f'],[470,1500,'#8a6bb8'],[905,1500,'#c9a13d'],
].map(([x, y, roof]) => ({ x, y, roof, w: 92, h: 74 }));
export const STALLS = [[930,1780],[1010,1765],[1090,1785],[965,1885],[1055,1895]]
  .map(([x, y], i) => ({ x, y, color: ['#d95f4b','#3f8f7a','#e0a83c','#7d6bb8','#4b7fd9'][i] }));
export const BOATS = [[1430,2300],[1600,2380],[1720,2290],[1500,2220]]
  .map(([x, y], i) => ({ x, y, color: ['#c95f3d','#3f7f9f','#e0a83c','#7d9b5a'][i], phase: i * 1.7 }));

// Five beacon towers to light, twelve star shards to gather.
export const BEACONS = [
  { id: 'b-shrine', name: 'Shrine Beacon', x: 880, y: 300 },
  { id: 'b-windmill', name: 'Windmill Beacon', x: 1690, y: 660 },
  { id: 'b-peak', name: 'Peak Beacon', x: 3060, y: 205 },
  { id: 'b-castle', name: 'Castle Beacon', x: 2720, y: 1160 },
  { id: 'b-harbor', name: 'Harbor Beacon', x: 1330, y: 2130 },
];
export const SHARDS = [
  [430,620],[1240,430],[1830,980],[2190,420],[2860,760],[640,1980],
  [1330,1820],[2050,1620],[3120,1560],[2480,2220],[420,1080],[1760,2050],
].map(([x, y], i) => ({ id: i, x, y }));

// Villagers with something to say, and the mounts waiting by the road.
export const NPCS = [
  { id: 'mira', name: 'Mira the Lantern-Keeper', x: 740, y: 1480, color: '#e0a83c',
    lines: ['The Festival of Returning Light is tonight!', 'Carry my lanterns to every corner of the vale, and light the five beacons before the stars fade.'] },
  { id: 'pell', name: 'Pell the Miller', x: 1500, y: 830, color: '#7d9b5a',
    lines: ['Wind’s perfect today. My mill can see Mirror Lake from here.', 'Take this parcel of flour down to Reed Harbor, would you?'] },
  { id: 'sana', name: 'Sana the Fisher', x: 1470, y: 2150, color: '#4b7fd9',
    lines: ['The harbor boat is yours if you need the water. Press E beside her.', 'Star shards fell all over the vale last winter. Twelve of them, they say.'] },
  { id: 'odo', name: 'Odo the Ruin-Warden', x: 2520, y: 1360, color: '#8a6bb8',
    lines: ['Castle Thistledown fell a hundred years ago. Its beacon still answers a kind hand.', 'The dunes road east is hot, but the view from Gullspire Light is worth it.'] },
  { id: 'tia', name: 'Tia the Trader', x: 1010, y: 1810, color: '#d95f4b',
    lines: ['Amber Market! Best honey in the vale, no contest.', 'A cart waits by my stall. Ride it — the roads are long and the day is short.'] },
];
export const VEHICLES = [
  { id: 'horse', name: 'Bramble the Horse', kind: 'horse', x: 830, y: 1610, speed: 355 },
  { id: 'cart', name: 'Market Cart', kind: 'cart', x: 1120, y: 1860, speed: 315 },
  { id: 'boat', name: 'Harbor Boat', kind: 'boat', x: 1560, y: 2280, speed: 330 },
];
export const LANTERNS = scatter(90, (x, y) => ROADS.some((r) => polylineDistance(x, y, r) < 46) && !inWater(x, y));
