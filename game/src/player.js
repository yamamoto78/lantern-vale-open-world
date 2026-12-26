// player.js — the traveller: walking, sprinting, riding, boating, talking.
import { WORLD_W, WORLD_H, inWater, onBridge, distance, clamp, NPCS, BEACONS, SHARDS } from './world.js';
import { moveAxis, held } from './input.js';
import { collectShard, lightBeacon } from './quests.js';

export function createPlayer() {
  return { x: 700, y: 1695, vx: 0, vy: 0, facing: 1, walkPhase: 0, moving: false,
           stamina: 100, mount: null, hop: 0, color: '#d95f4b' };
}
export function createVehicles(spawns) {
  return spawns.map((v) => ({ ...v, facing: 1, phase: Math.random() * 6 }));
}

function blocked(state, x, y) {
  if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) return true;
  const kind = state.player.mount?.kind;
  if (inWater(x, y) && !onBridge(x, y) && kind !== 'boat') return true;
  if (!inWater(x, y) && kind === 'boat' && !onBridge(x, y)) return true;
  return false;
}

export function updatePlayer(state, dt) {
  const p = state.player;
  const axis = moveAxis();
  let tx = axis.x, ty = axis.y;
  if (!axis.active && state.clickTarget) {
    const dx = state.clickTarget.x - p.x, dy = state.clickTarget.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 16) state.clickTarget = null; else { tx = dx / d; ty = dy / d; }
  } else if (axis.active) state.clickTarget = null;

  const sprinting = held('shift') && p.stamina > 1 && !p.mount;
  const base = p.mount ? p.mount.speed : sprinting ? 305 : 185;
  p.moving = tx !== 0 || ty !== 0;
  const accel = p.mount ? 3.2 : 9;
  p.vx += (tx * base - p.vx) * Math.min(1, accel * dt);
  p.vy += (ty * base - p.vy) * Math.min(1, accel * dt);
  if (Math.abs(p.vx) > 8) p.facing = Math.sign(p.vx);

  const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  if (!blocked(state, nx, p.y)) p.x = nx; else p.vx = 0;
  if (!blocked(state, p.x, ny)) p.y = ny; else p.vy = 0;
  if (p.mount) { p.mount.x = p.x; p.mount.y = p.y + 16; p.mount.facing = p.facing; }

  const speed = Math.hypot(p.vx, p.vy);
  p.walkPhase += dt * (2 + speed / 26);
  p.stamina = clamp(p.stamina + (sprinting && p.moving ? -26 : 15) * dt, 0, 100);
  if (p.hop > 0) p.hop = Math.max(0, p.hop - dt * 2.4);
  if (p.moving && Math.random() < dt * 7) {
    state.particles.push({ x: p.x + (Math.random() - 0.5) * 22, y: p.y + 20, vx: -p.vx * 0.08,
      vy: -14 - Math.random() * 16, life: 0.7, max: 0.7, color: 'rgba(255,244,214,0.8)', size: 3 + Math.random() * 4 });
  }
  for (const shard of SHARDS) {
    if (!state.quests.shards.has(shard.id) && distance(p.x, p.y, shard.x, shard.y) < 42) {
      collectShard(state, shard);
      for (let i = 0; i < 16; i++) state.particles.push(sparkle(shard.x, shard.y));
    }
  }
}
export function sparkle(x, y) {
  const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 90;
  return { x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r - 40, life: 0.9, max: 0.9,
           color: 'rgba(255,214,90,0.95)', size: 2.5 + Math.random() * 3.5 };
}

// E key: talk, light a beacon, mount or dismount — nearest thing wins.
export function tryInteract(state) {
  const p = state.player;
  if (state.dialogue) { state.dialogue = null; return; }
  if (p.mount) {
    state.toast = `You step down from ${p.mount.name}.`; state.toastTimer = 2.5;
    p.mount.x = p.x + 46 * p.facing; p.mount.y = p.y + 18; p.mount = null; return;
  }
  for (const beacon of BEACONS) {
    if (distance(p.x, p.y, beacon.x, beacon.y) < 95 && !state.quests.beacons.has(beacon.id)) {
      lightBeacon(state, beacon);
      for (let i = 0; i < 42; i++) state.particles.push(sparkle(beacon.x, beacon.y - 70));
      return;
    }
  }
  for (const npc of NPCS) {
    if (distance(p.x, p.y, npc.x, npc.y) < 85) {
      state.dialogue = { name: npc.name, text: npc.lines.join(' ') }; return;
    }
  }
  for (const vehicle of state.vehicles) {
    if (distance(p.x, p.y, vehicle.x, vehicle.y) < 95) {
      p.mount = vehicle; p.x = vehicle.x; p.y = vehicle.y - 16;
      state.toast = `Riding ${vehicle.name} — much faster! Press E to dismount.`; state.toastTimer = 3.5;
      return;
    }
  }
  p.hop = 1;
}
export function nearestPrompt(state) {
  const p = state.player;
  if (state.dialogue) return 'E — close';
  if (p.mount) return `E — dismount ${p.mount.name}`;
  for (const b of BEACONS)
    if (distance(p.x, p.y, b.x, b.y) < 95 && !state.quests.beacons.has(b.id)) return `E — light the ${b.name}`;
  for (const n of NPCS)
    if (distance(p.x, p.y, n.x, n.y) < 85) return `E — talk to ${n.name.split(' the')[0]}`;
  for (const v of state.vehicles)
    if (distance(p.x, p.y, v.x, v.y) < 95) return `E — ride ${v.name}`;
  return null;
}
