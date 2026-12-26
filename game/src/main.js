// main.js — Lantern Vale game loop: day-night cycle, weather, screens,
// screenshot staging hooks and wiring between world, player, quests and HUD.
import { VEHICLES, clamp } from './world.js';
import { drawWorld, drawWorldMap, cameraFor, VIEW_W, VIEW_H } from './render.js';
import { drawHud, drawTitleScreen, drawPauseScreen, drawWinScreen } from './hud.js';
import { createPlayer, createVehicles, updatePlayer, tryInteract, sparkle } from './player.js';
import { createQuestState, updateQuests } from './quests.js';
import { installInput, consumePress, endInputFrame, mouse } from './input.js';
import { startAudio, updateMusic, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  time: 0, playTime: 0, dayTime: 0.30, darkness: 0, duskGlow: 0,
  weather: 'fair', weatherTimer: 50,
  player: createPlayer(), vehicles: createVehicles(VEHICLES),
  quests: createQuestState(), particles: [],
  dialogue: null, toast: '', toastTimer: 0, clickTarget: null,
  screen: 'title', won: false, winDismissed: false,
};

// Deterministic scenes for the entry screenshots (?shot=1..4).
function stageScreenshot(n) {
  state.screen = 'play';
  if (n === 1) { // Dusk in Lanternwick Village, quest route to the shrine.
    Object.assign(state.player, { x: 1000, y: 1555, vx: 60, vy: -20 });
    state.dayTime = 0.545; state.quests.index = 1; state.quests.carrying = 'Shrine lantern';
    state.quests.shards = new Set([5, 10]); state.toast = 'Carry the shrine lantern north!';
    state.toastTimer = 9;
  } else if (n === 2) { // The parchment world map with the gold route.
    Object.assign(state.player, { x: 1110, y: 1620 });
    state.dayTime = 0.30; state.quests.index = 2; state.quests.carrying = 'Festival candles';
    state.quests.shards = new Set([5, 10, 6]); state.screen = 'map';
  } else if (n === 3) { // Riding Bramble across Lantern Bridge at midday.
    const horse = state.vehicles.find((v) => v.kind === 'horse');
    Object.assign(state.player, { x: 1110, y: 1604, vx: 300, vy: 0, facing: 1, mount: horse });
    horse.x = 1110; horse.y = 1620; horse.facing = 1;
    state.dayTime = 0.26; state.quests.index = 3; state.quests.carrying = 'Flour parcel';
    state.quests.shards = new Set([5, 10, 6, 1]);
    state.toast = 'Riding Bramble the Horse — much faster!'; state.toastTimer = 9;
  } else if (n === 4) { // Night at the castle beacon, dialogue open.
    Object.assign(state.player, { x: 2660, y: 1210, vx: 40, vy: -10 });
    state.dayTime = 0.78; state.weather = 'fireflies';
    state.quests.index = 5; state.quests.shards = new Set([0,1,2,3,4,5,6,7]);
    state.quests.beacons = new Set(['b-shrine', 'b-windmill', 'b-harbor']);
    state.dialogue = { name: 'Odo the Ruin-Warden',
      text: 'You lit three beacons already — Castle Thistledown is next. Press E at the tower and let the vale see its light again!' };
  }
  updateSky(0);
  window.__lanternReady = true;
}
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) stageScreenshot(Number(shotParam));

installInput(canvas, startAudio);

function updateSky(dt) {
  state.dayTime = (state.dayTime + dt / 240) % 1; // a full day every four minutes
  const sun = Math.sin(state.dayTime * Math.PI * 2); // 0=sunrise 06:00, .25=noon, .5=sunset, .75=midnight
  state.darkness = clamp(-sun * 1.15 + 0.12, 0, 1);
  state.duskGlow = clamp(1 - Math.abs(sun) * 2.6, 0, 1);
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = 55 + Math.random() * 45;
    state.weather = ['fair', 'fair', 'rain', 'fireflies'][Math.floor(Math.random() * 4)];
    if (state.weather === 'rain') { state.toast = 'Rain sweeps over the vale…'; state.toastTimer = 3; }
  }
}

function handleKeys() {
  if (consumePress('b')) {
    state.toast = toggleMute() ? 'Sound off' : 'Sound on'; state.toastTimer = 2;
  }
  if (state.screen === 'title') {
    if (consumePress('enter', ' ') || mouse.clicked) state.screen = 'play';
    return;
  }
  if (consumePress('m')) state.screen = state.screen === 'map' ? 'play' : 'map';
  if (consumePress('p')) state.screen = state.screen === 'pause' ? 'play' : 'pause';
  if (consumePress('escape')) {
    if (state.won && !state.winDismissed) state.winDismissed = true;
    else state.screen = state.screen === 'play' ? 'pause' : 'play';
  }
  if (state.screen !== 'play') return;
  if (consumePress('e')) tryInteract(state);
  if (mouse.clicked && !state.dialogue) {
    const cam = cameraFor(state);
    state.clickTarget = { x: mouse.x + cam.x, y: mouse.y + cam.y };
    for (let i = 0; i < 8; i++) state.particles.push(sparkle(state.clickTarget.x, state.clickTarget.y));
  } else if (mouse.clicked && state.dialogue) state.dialogue = null;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  handleKeys();
  if (state.screen === 'play') {
    state.playTime += dt;
    if (!state.dialogue) updatePlayer(state, dt);
    updateQuests(state);
    updateSky(dt);
    updateMusic(dt, state.darkness > 0.5);
    if (state.toastTimer > 0) state.toastTimer -= dt;
    for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt; p.life -= dt; }
    state.particles = state.particles.filter((p) => p.life > 0);
  } else if (state.screen === 'title' || state.screen === 'map') {
    updateSky(state.screen === 'title' ? dt * 0.25 : 0);
  }
  drawWorld(ctx, state);
  if (state.screen === 'map') drawWorldMap(ctx, state);
  else if (state.screen === 'title') drawTitleScreen(ctx, state);
  else {
    drawHud(ctx, state);
    if (state.screen === 'pause') drawPauseScreen(ctx);
    if (state.won && !state.winDismissed) drawWinScreen(ctx, state);
  }
  endInputFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__lanternState = state;
