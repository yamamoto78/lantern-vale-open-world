// quests.js — the Festival of Returning Light: a delivery chain across the
// whole vale, twelve star shards, and five beacons to light before dawn.
import { landmarkById, distance } from './world.js';
import { chime, fanfare } from './audio.js';

export const QUEST_CHAIN = [
  { title: 'Speak with Mira', detail: 'Find Mira the Lantern-Keeper in Lanternwick Village.', target: 'village', arrive: 130 },
  { title: 'Carry the shrine lantern', detail: 'Take Mira’s lantern north to the Ember Shrine.', target: 'shrine', arrive: 120 },
  { title: 'Deliver to the windmill', detail: 'Bring the festival candles to Pell at his windmill.', target: 'windmill', arrive: 130 },
  { title: 'Flour for the harbor', detail: 'Carry Pell’s flour parcel south to Reed Harbor.', target: 'harbor', arrive: 140 },
  { title: 'Gather star shards', detail: 'Collect 6 fallen star shards scattered over the vale.', target: null, shards: 6 },
  { title: 'Light the five beacons', detail: 'Press E at each beacon tower to kindle its flame.', target: null, beacons: 5 },
  { title: 'Return for the festival', detail: 'Come home to Lanternwick Village and begin the festival!', target: 'village', arrive: 150 },
];

export function createQuestState() {
  return { index: 0, shards: new Set(), beacons: new Set(), done: false, carrying: '—' };
}
export function currentQuest(state) {
  return QUEST_CHAIN[Math.min(state.quests.index, QUEST_CHAIN.length - 1)];
}
export function questTarget(state) {
  const q = currentQuest(state);
  if (q.target) { const l = landmarkById(q.target); return { x: l.x, y: l.y, name: l.name }; }
  return null;
}
export function questProgressText(state) {
  const q = currentQuest(state);
  if (q.shards) return `${state.quests.shards.size} / ${q.shards} shards (12 in the vale)`;
  if (q.beacons) return `${state.quests.beacons.size} / ${q.beacons} beacons lit`;
  const t = questTarget(state);
  if (t) return `${Math.round(distance(state.player.x, state.player.y, t.x, t.y) / 10)} paces to ${t.name}`;
  return '';
}
function advance(state, toast, dialogue) {
  state.quests.index += 1;
  if (state.quests.index >= QUEST_CHAIN.length) {
    state.quests.done = true; state.won = true; fanfare();
    return;
  }
  chime();
  state.toast = toast; state.toastTimer = 4.5;
  if (dialogue) state.dialogue = dialogue;
}
export function updateQuests(state) {
  if (state.quests.done || state.dialogue) return;
  const q = currentQuest(state), p = state.player;
  const t = questTarget(state);
  if (t && distance(p.x, p.y, t.x, t.y) < q.arrive) {
    const arrivals = [
      ['Mira trusts you with the festival lanterns.', { name: 'Mira the Lantern-Keeper', text: 'Take this lantern to the Ember Shrine, north through the pinewood. Follow the gold route on your map — press M any time.' }],
      ['The shrine lantern glows warm and steady.', { name: 'Ember Shrine', text: 'The keeper bows. “Pell at the windmill needs his festival candles next — east, across the Old Stone Bridge.”' }],
      ['Pell loads your pack with a flour parcel.', { name: 'Pell the Miller', text: 'Reed Harbor, far south, is waiting on this flour. Ride Bramble or the market cart if your feet tire — press E beside a mount.' }],
      ['Sana receives the flour with a grin.', { name: 'Sana the Fisher', text: 'Now the sky-work: gather six star shards from the fields and forests. They glitter gold — walk over one to collect it.' }],
      null, null,
      ['The whole village is waiting under the lanterns…', null],
    ];
    const [toast, dialogue] = arrivals[state.quests.index] ?? ['Quest complete!', null];
    state.quests.carrying = ['Shrine lantern','Festival candles','Flour parcel','—','—','—','—'][state.quests.index] ?? '—';
    advance(state, toast, dialogue);
  } else if (q.shards && state.quests.shards.size >= q.shards) {
    advance(state, 'Six shards hum in your pack like tiny bells.',
      { name: 'Star Shards', text: 'Their light points to the five beacon towers. Press E at each tower to kindle it — shrine, windmill, peak, castle and harbor.' });
  } else if (q.beacons && state.quests.beacons.size >= q.beacons) {
    advance(state, 'All five beacons burn across the vale!',
      { name: 'The Vale at Dusk', text: 'From Snowcap Peak to Reed Harbor, the beacons answer each other. Return home to Lanternwick Village for the festival.' });
  }
}
export function collectShard(state, shard) {
  state.quests.shards.add(shard.id);
  state.toast = `Star shard gathered! (${state.quests.shards.size} of 12)`;
  state.toastTimer = 3; chime();
}
export function lightBeacon(state, beacon) {
  state.quests.beacons.add(beacon.id);
  state.toast = `${beacon.name} lit! (${state.quests.beacons.size} of 5)`;
  state.toastTimer = 3.5; fanfare();
}
