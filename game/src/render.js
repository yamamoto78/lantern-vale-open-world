// render.js — painting Lantern Vale: terrain, river, roads, landmarks,
// characters, vehicles, weather, day-night light and the world map.
import { WORLD_W, WORLD_H, LANDMARKS, RIVER, ROADS, BRIDGES, LAKE, HARBOR_POND,
         TREES, PINES, FLOWERS, ROCKS, CACTI, GRASS_PATCHES, HOUSES, STALLS, BOATS,
         BEACONS, SHARDS, NPCS, LANTERNS, clamp, distance } from './world.js';
import { questTarget } from './quests.js';

export const VIEW_W = 1280, VIEW_H = 800;
export function cameraFor(state) {
  return { x: clamp(state.player.x - VIEW_W / 2, 0, WORLD_W - VIEW_W),
           y: clamp(state.player.y - VIEW_H / 2, 0, WORLD_H - VIEW_H) };
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { rr as roundedRect };
function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function strokePath(ctx, line, width, color, dash) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash(dash || []); ctx.beginPath();
  line.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke(); ctx.setLineDash([]);
}

export function drawWorld(ctx, state) {
  const cam = cameraFor(state);
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, state, cam);
  drawRoadsAndRiver(ctx, state);
  drawQuestRoute(ctx, state);
  drawSceneryAndActors(ctx, state, cam);
  drawLabels(ctx, state, cam);
  ctx.restore();
  drawSkyLight(ctx, state, cam);
  drawWeather(ctx, state);
}

function drawTerrain(ctx, state, cam) {
  const g = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  g.addColorStop(0, '#5d9c5f'); g.addColorStop(0.45, '#7cb56b');
  g.addColorStop(0.75, '#93bd6d'); g.addColorStop(1, '#c2b06d');
  ctx.fillStyle = g; ctx.fillRect(cam.x - 40, cam.y - 40, VIEW_W + 80, VIEW_H + 80);
  // Biome washes: pinewood, snowfield, saffron desert, village green.
  ellipse(ctx, 480, 520, 720, 620, 'rgba(46,104,66,0.55)');
  ellipse(ctx, 3060, 330, 560, 470, 'rgba(238,244,248,0.92)');
  ellipse(ctx, 3060, 330, 430, 350, 'rgba(255,255,255,0.95)');
  ellipse(ctx, 3050, 2050, 720, 560, 'rgba(232,196,116,0.95)');
  ellipse(ctx, 3050, 2050, 520, 400, 'rgba(240,210,140,0.9)');
  ellipse(ctx, 700, 1520, 470, 400, 'rgba(140,190,105,0.75)');
  ellipse(ctx, 1750, 1350, 620, 430, 'rgba(155,205,110,0.55)');
  // Farm fields beside the village.
  const fields = [[300,1750,'#d9b95c'],[430,1880,'#8fbf6a'],[250,1600,'#c98f4b'],[980,1280,'#a8cc72'],[1800,1050,'#d9c96a']];
  for (const [x, y, c] of fields) {
    ctx.fillStyle = c; rr(ctx, x, y, 230, 130, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,30,0.25)'; ctx.lineWidth = 3;
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + 8, y + i * 21); ctx.lineTo(x + 222, y + i * 21); ctx.stroke(); }
  }
  for (const p of GRASS_PATCHES) {
    if (p.x < cam.x - 90 || p.x > cam.x + VIEW_W + 90 || p.y < cam.y - 90 || p.y > cam.y + VIEW_H + 90) continue;
    ellipse(ctx, p.x, p.y, 46 * p.s, 20 * p.s, p.hue > 0.5 ? 'rgba(255,255,220,0.10)' : 'rgba(30,90,40,0.12)');
  }
  for (const f of FLOWERS) {
    if (f.x < cam.x - 30 || f.x > cam.x + VIEW_W + 30 || f.y < cam.y - 30 || f.y > cam.y + VIEW_H + 30) continue;
    ctx.fillStyle = ['#ff8fab','#ffd166','#ffffff','#c39bd3'][Math.floor(f.hue * 4)];
    ctx.beginPath(); ctx.arc(f.x, f.y, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  // Dune ridges.
  ctx.strokeStyle = 'rgba(190,140,60,0.5)'; ctx.lineWidth = 7;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(2620 + i * 95, 1880 + (i % 3) * 150, 120, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
  }
}

function drawRoadsAndRiver(ctx, state) {
  for (const road of ROADS) strokePath(ctx, road, 40, 'rgba(196,164,110,0.95)');
  for (const road of ROADS) strokePath(ctx, road, 30, '#dec493');
  for (const road of ROADS) strokePath(ctx, road, 3, 'rgba(140,110,64,0.55)', [16, 20]);
  // River with sandy banks and moving sparkle.
  strokePath(ctx, RIVER, 148, '#e6d3a3');
  strokePath(ctx, RIVER, 126, '#4f9db8');
  strokePath(ctx, RIVER, 92, '#63b4cc');
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < RIVER.length - 1; i++) {
    for (let t = 0.12; t < 1; t += 0.22) {
      const x = RIVER[i][0] + (RIVER[i+1][0] - RIVER[i][0]) * t + Math.sin(state.time * 1.6 + i * 3 + t * 9) * 16;
      const y = RIVER[i][1] + (RIVER[i+1][1] - RIVER[i][1]) * t;
      ctx.beginPath(); ctx.moveTo(x - 17, y); ctx.quadraticCurveTo(x, y - 6, x + 17, y); ctx.stroke();
    }
  }
  for (const [lake, label] of [[LAKE], [HARBOR_POND]]) {
    ellipse(ctx, lake.x, lake.y, lake.rx + 22, lake.ry + 18, '#e6d3a3');
    ellipse(ctx, lake.x, lake.y, lake.rx, lake.ry, '#55a8c4');
    ellipse(ctx, lake.x - 60, lake.y - 40, lake.rx * 0.62, lake.ry * 0.55, 'rgba(140,215,235,0.55)');
  }
  for (const b of BRIDGES) drawBridge(ctx, b);
}
function drawBridge(ctx, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; rr(ctx, b.x - b.w / 2, b.y - b.h / 2 + 12, b.w, b.h, 12); ctx.fill();
  ctx.fillStyle = '#9a6b42'; rr(ctx, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12); ctx.fill();
  ctx.fillStyle = '#b58352';
  for (let x = b.x - b.w / 2 + 8; x < b.x + b.w / 2 - 14; x += 26) ctx.fillRect(x, b.y - b.h / 2 + 6, 18, b.h - 12);
  ctx.fillStyle = '#7c5433';
  ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2 - 5, b.w, 9);
  ctx.fillRect(b.x - b.w / 2, b.y + b.h / 2 - 4, b.w, 9);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    ctx.fillStyle = '#5d3f24'; ctx.fillRect(b.x + sx * (b.w / 2 - 16) - 5, b.y + sy * (b.h / 2) - 26, 10, 30);
    glowDot(ctx, b.x + sx * (b.w / 2 - 16), b.y + sy * (b.h / 2) - 32, 9, '#ffd166');
  }
}
export function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4.2);
  g.addColorStop(0, color); g.addColorStop(0.35, 'rgba(255,190,80,0.55)'); g.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
}

function drawQuestRoute(ctx, state) {
  const t = questTarget(state);
  if (state.clickTarget) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([4, 10]);
    ctx.beginPath(); ctx.moveTo(state.player.x, state.player.y);
    ctx.lineTo(state.clickTarget.x, state.clickTarget.y); ctx.stroke(); ctx.setLineDash([]);
    glowDot(ctx, state.clickTarget.x, state.clickTarget.y, 7, '#ffffff');
  }
  if (!t) return;
  ctx.strokeStyle = 'rgba(255,196,64,0.95)'; ctx.lineWidth = 5;
  ctx.setLineDash([18, 14]); ctx.lineDashOffset = -state.time * 46;
  ctx.beginPath(); ctx.moveTo(state.player.x, state.player.y - 8);
  ctx.quadraticCurveTo((state.player.x + t.x) / 2, (state.player.y + t.y) / 2 - 60, t.x, t.y);
  ctx.stroke(); ctx.setLineDash([]);
  const pulse = 34 + Math.sin(state.time * 3.2) * 8;
  ctx.strokeStyle = 'rgba(255,214,90,0.95)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(t.x, t.y, pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('★', t.x, t.y - 118 + Math.sin(state.time * 2.4) * 8);
  const beam = ctx.createLinearGradient(t.x, t.y - 340, t.x, t.y);
  beam.addColorStop(0, 'rgba(255,220,110,0)'); beam.addColorStop(1, 'rgba(255,220,110,0.5)');
  ctx.fillStyle = beam; ctx.fillRect(t.x - 13, t.y - 340, 26, 340);
}

function drawSceneryAndActors(ctx, state, cam) {
  const items = [];
  const inView = (x, y, m = 190) => x > cam.x - m && x < cam.x + VIEW_W + m && y > cam.y - m && y < cam.y + VIEW_H + m;
  for (const t of TREES) if (inView(t.x, t.y)) items.push({ y: t.y, draw: () => drawTree(ctx, t, false) });
  for (const t of PINES) if (inView(t.x, t.y)) items.push({ y: t.y, draw: () => drawTree(ctx, t, true) });
  for (const r of ROCKS) if (inView(r.x, r.y)) items.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const c of CACTI) if (inView(c.x, c.y)) items.push({ y: c.y, draw: () => drawCactus(ctx, c) });
  for (const h of HOUSES) if (inView(h.x, h.y)) items.push({ y: h.y + 40, draw: () => drawHouse(ctx, h, state) });
  for (const s of STALLS) if (inView(s.x, s.y)) items.push({ y: s.y + 30, draw: () => drawStall(ctx, s) });
  for (const b of BOATS) if (inView(b.x, b.y)) items.push({ y: b.y, draw: () => drawBoat(ctx, b.x, b.y + Math.sin(state.time * 1.3 + b.phase) * 4, b.color, 1) });
  for (const l of LANTERNS) if (inView(l.x, l.y, 80)) items.push({ y: l.y, draw: () => drawLanternPost(ctx, l, state) });
  for (const lm of LANDMARKS) if (inView(lm.x, lm.y, 420) && !['village','market','harbor','lake','dunes'].includes(lm.kind))
    items.push({ y: lm.y + 30, draw: () => drawLandmark(ctx, lm, state) });
  if (inView(1520, 2200, 420)) items.push({ y: 2240, draw: () => drawHarborDock(ctx, state) });
  for (const b of BEACONS) if (inView(b.x, b.y, 260))
    items.push({ y: b.y + 24, draw: () => drawBeacon(ctx, b, state.quests.beacons.has(b.id), state) });
  for (const s of SHARDS) if (!state.quests.shards.has(s.id) && inView(s.x, s.y, 90))
    items.push({ y: s.y, draw: () => drawShard(ctx, s, state) });
  for (const n of NPCS) if (inView(n.x, n.y, 90))
    items.push({ y: n.y, draw: () => drawPerson(ctx, n.x, n.y, n.color, state.time * 2 + n.x, false, n.name.split(' the')[0]) });
  for (const v of state.vehicles) if (v !== state.player.mount && inView(v.x, v.y, 140))
    items.push({ y: v.y, draw: () => drawVehicle(ctx, v, state, false) });
  items.push({ y: state.player.y + 22, draw: () => drawPlayer(ctx, state) });
  items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function shadow(ctx, x, y, rx, ry = rx * 0.32) { ellipse(ctx, x, y, rx, ry, 'rgba(30,50,30,0.28)'); }
function drawTree(ctx, t, pine) {
  t = { ...t, s: t.s * 0.8 };
  shadow(ctx, t.x, t.y + 8, 30 * t.s);
  ctx.fillStyle = '#6d4a2f'; ctx.fillRect(t.x - 5 * t.s, t.y - 26 * t.s, 10 * t.s, 34 * t.s);
  if (pine) {
    const greens = ['#2e6b4f', '#35795a', '#3f8a64'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = greens[i]; ctx.beginPath();
      const w = (44 - i * 11) * t.s, top = t.y - (52 + i * 30) * t.s;
      ctx.moveTo(t.x - w, t.y - 14 * t.s - i * 24 * t.s);
      ctx.lineTo(t.x + w, t.y - 14 * t.s - i * 24 * t.s);
      ctx.lineTo(t.x, top); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(t.x, t.y - 108 * t.s, 7 * t.s, 0, Math.PI * 2); ctx.fill();
  } else {
    const greens = ['#3e8a4c', '#4da35a', '#63b96b', '#7cc47a'];
    [[0,-62,38],[-30,-42,28],[30,-42,28],[0,-34,32]].forEach(([dx, dy, r], i) => {
      ctx.fillStyle = greens[(i + Math.floor(t.hue * 3)) % 4];
      ctx.beginPath(); ctx.arc(t.x + dx * t.s, t.y + dy * t.s, r * t.s, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = t.hue > 0.72 ? '#e88ca0' : '#ffd166';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(t.x + Math.sin(t.hue * 40 + i * 2.2) * 30 * t.s, t.y - (42 + (i % 3) * 14) * t.s, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function drawRock(ctx, r) {
  shadow(ctx, r.x, r.y + 6, 24 * r.s);
  ctx.fillStyle = '#8d97a3'; ctx.beginPath();
  ctx.moveTo(r.x - 24 * r.s, r.y + 8); ctx.lineTo(r.x - 10 * r.s, r.y - 20 * r.s);
  ctx.lineTo(r.x + 14 * r.s, r.y - 14 * r.s); ctx.lineTo(r.x + 26 * r.s, r.y + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aeb8c2'; ctx.beginPath();
  ctx.moveTo(r.x - 10 * r.s, r.y - 20 * r.s); ctx.lineTo(r.x + 14 * r.s, r.y - 14 * r.s);
  ctx.lineTo(r.x + 2 * r.s, r.y + 2); ctx.closePath(); ctx.fill();
}
function drawCactus(ctx, c) {
  shadow(ctx, c.x, c.y + 8, 20 * c.s);
  ctx.strokeStyle = '#4d8a5a'; ctx.lineWidth = 13 * c.s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(c.x, c.y + 8); ctx.lineTo(c.x, c.y - 52 * c.s); ctx.stroke();
  ctx.lineWidth = 9 * c.s;
  ctx.beginPath(); ctx.moveTo(c.x, c.y - 30 * c.s); ctx.lineTo(c.x - 20 * c.s, c.y - 30 * c.s); ctx.lineTo(c.x - 20 * c.s, c.y - 46 * c.s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c.x, c.y - 20 * c.s); ctx.lineTo(c.x + 20 * c.s, c.y - 20 * c.s); ctx.lineTo(c.x + 20 * c.s, c.y - 38 * c.s); ctx.stroke();
  ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(c.x, c.y - 56 * c.s, 5, 0, Math.PI * 2); ctx.fill();
}
function drawHouse(ctx, h, state) {
  shadow(ctx, h.x, h.y + h.h / 2 + 8, h.w * 0.62);
  ctx.fillStyle = '#f3e3c2'; rr(ctx, h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(120,85,45,0.5)'; ctx.lineWidth = 3; rr(ctx, h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, 6); ctx.stroke();
  ctx.fillStyle = h.roof; ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 14, h.y - h.h / 2 + 6); ctx.lineTo(h.x, h.y - h.h / 2 - 46);
  ctx.lineTo(h.x + h.w / 2 + 14, h.y - h.h / 2 + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath();
  ctx.moveTo(h.x, h.y - h.h / 2 - 46); ctx.lineTo(h.x + h.w / 2 + 14, h.y - h.h / 2 + 6);
  ctx.lineTo(h.x + 8, h.y - h.h / 2 + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7c5433'; rr(ctx, h.x - 11, h.y + 2, 22, 34, 8); ctx.fill();
  const lit = state.darkness > 0.25;
  for (const dx of [-30, 30]) {
    ctx.fillStyle = lit ? '#ffd166' : '#bfe3ee';
    rr(ctx, h.x + dx - 10, h.y - 16, 20, 20, 4); ctx.fill();
    if (lit) glowDot(ctx, h.x + dx, h.y - 6, 7, '#ffd166');
  }
  ctx.fillStyle = '#9a6b42'; ctx.fillRect(h.x + 24, h.y - h.h / 2 - 34, 13, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(h.x + 31 + Math.sin(state.time + i * 2) * 5, h.y - h.h / 2 - 44 - i * 15 - (state.time * 9 + i * 8) % 12, 6 + i * 3, 0, Math.PI * 2); ctx.fill();
  }
}
function drawStall(ctx, s) {
  shadow(ctx, s.x, s.y + 34, 52);
  ctx.fillStyle = '#a8743f'; ctx.fillRect(s.x - 44, s.y, 88, 34);
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(s.x - 44, s.y, 88, 8);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fff6e0' : s.color;
    ctx.beginPath();
    ctx.moveTo(s.x - 54 + i * 18, s.y - 4); ctx.lineTo(s.x - 36 + i * 18, s.y - 4);
    ctx.lineTo(s.x - 28 + i * 14, s.y - 40); ctx.lineTo(s.x - 42 + i * 14, s.y - 40);
    ctx.closePath(); ctx.fill();
  }
  const goods = ['#e4572e','#f2b33d','#7fb069','#c95f8a','#5b8e7d'];
  goods.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(s.x - 32 + i * 16, s.y + 16, 7, 0, Math.PI * 2); ctx.fill(); });
}
function drawBoat(ctx, x, y, color, facing) {
  shadow(ctx, x, y + 16, 52, 13);
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x - 56 * facing, y); ctx.lineTo(x + 56 * facing, y);
  ctx.lineTo(x + 34 * facing, y + 24); ctx.lineTo(x - 34 * facing, y + 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(x - 3, y - 58, 6, 60);
  ctx.fillStyle = '#fff6e0'; ctx.beginPath();
  ctx.moveTo(x + 5, y - 56); ctx.lineTo(x + 5, y - 6); ctx.lineTo(x + 44 * facing, y - 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath();
  ctx.moveTo(x + 3, y - 58); ctx.lineTo(x + 30 * facing, y - 50); ctx.lineTo(x + 3, y - 42);
  ctx.closePath(); ctx.fill();
}
function drawHarborDock(ctx, state) {
  ctx.fillStyle = '#9a6b42'; rr(ctx, 1360, 2190, 330, 34, 8); ctx.fill();
  ctx.fillStyle = '#b58352';
  for (let x = 1370; x < 1680; x += 28) ctx.fillRect(x, 2195, 19, 24);
  for (const x of [1390, 1520, 1650]) drawLanternPost(ctx, { x, y: 2172 }, state);
  ctx.fillStyle = '#f3e3c2'; rr(ctx, 1600, 2110, 96, 66, 6); ctx.fill();
  ctx.fillStyle = '#4b7fd9'; ctx.beginPath();
  ctx.moveTo(1590, 2116); ctx.lineTo(1648, 2072); ctx.lineTo(1706, 2116); ctx.closePath(); ctx.fill();
}
function drawLanternPost(ctx, l, state) {
  ctx.fillStyle = '#5d4630'; ctx.fillRect(l.x - 3, l.y - 44, 6, 46);
  ctx.fillStyle = '#3d2c1e'; rr(ctx, l.x - 10, l.y - 62, 20, 24, 5); ctx.fill();
  if (state.darkness > 0.12) glowDot(ctx, l.x, l.y - 50, 10, '#ffbe55');
  else { ctx.fillStyle = '#ffe9a8'; rr(ctx, l.x - 6, l.y - 58, 12, 16, 3); ctx.fill(); }
}
function drawBeacon(ctx, b, lit, state) {
  shadow(ctx, b.x, b.y + 22, 44);
  ctx.fillStyle = '#8d97a3'; ctx.beginPath();
  ctx.moveTo(b.x - 30, b.y + 24); ctx.lineTo(b.x - 18, b.y - 74);
  ctx.lineTo(b.x + 18, b.y - 74); ctx.lineTo(b.x + 30, b.y + 24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a7b2bd'; ctx.fillRect(b.x - 24, b.y - 40, 48, 8); ctx.fillRect(b.x - 27, b.y - 8, 54, 8);
  ctx.fillStyle = '#5d4630'; rr(ctx, b.x - 26, b.y - 92, 52, 20, 5); ctx.fill();
  if (lit) {
    const flick = Math.sin(state.time * 9 + b.x) * 5;
    glowDot(ctx, b.x, b.y - 112, 22, '#ff9d3c');
    ctx.fillStyle = '#ff8c42'; ctx.beginPath();
    ctx.moveTo(b.x - 17, b.y - 90); ctx.quadraticCurveTo(b.x - 6, b.y - 132 + flick, b.x, b.y - 148 + flick);
    ctx.quadraticCurveTo(b.x + 8, b.y - 126, b.x + 17, b.y - 90); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd65a'; ctx.beginPath();
    ctx.moveTo(b.x - 9, b.y - 90); ctx.quadraticCurveTo(b.x, b.y - 124 + flick, b.x + 9, b.y - 90);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#6b5636'; ctx.beginPath(); ctx.arc(b.x, b.y - 96, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('unlit', b.x, b.y - 122);
  }
}
function drawShard(ctx, s, state) {
  const bob = Math.sin(state.time * 2.6 + s.id * 1.4) * 7;
  glowDot(ctx, s.x, s.y - 18 + bob, 11, '#ffd65a');
  ctx.fillStyle = '#ffe27a'; ctx.strokeStyle = '#e0a83c'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 9 : 21, a = -Math.PI / 2 + i * Math.PI / 5 + state.time * 0.7;
    const x = s.x + Math.cos(a) * r, y = s.y - 18 + bob + Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
export function drawPerson(ctx, x, y, color, phase, isPlayer, name) {
  const bob = Math.abs(Math.sin(phase)) * 4;
  shadow(ctx, x, y + 24, 20);
  ctx.strokeStyle = '#3d3a55'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 5, y + 8 - bob); ctx.lineTo(x - 8 + Math.sin(phase) * 9, y + 23); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 5, y + 8 - bob); ctx.lineTo(x + 8 - Math.sin(phase) * 9, y + 23); ctx.stroke();
  ctx.fillStyle = color; rr(ctx, x - 14, y - 22 - bob, 28, 34, 11); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(x - 14, y - 2 - bob, 28, 6);
  ctx.strokeStyle = color; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x - 13, y - 14 - bob); ctx.lineTo(x - 21, y + 4 - bob + Math.sin(phase) * 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 13, y - 14 - bob); ctx.lineTo(x + 21, y + 4 - bob - Math.sin(phase) * 6); ctx.stroke();
  ctx.fillStyle = '#f2c094'; ctx.beginPath(); ctx.arc(x, y - 34 - bob, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = isPlayer ? '#5d3a1e' : '#3a3a3a';
  ctx.beginPath(); ctx.arc(x, y - 39 - bob, 13.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (isPlayer) {
    ctx.fillStyle = '#2e7d6b'; ctx.beginPath();
    ctx.moveTo(x - 19, y - 42 - bob); ctx.lineTo(x + 19, y - 42 - bob); ctx.lineTo(x, y - 66 - bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd65a'; ctx.beginPath(); ctx.arc(x, y - 66 - bob, 5, 0, Math.PI * 2); ctx.fill();
    glowDot(ctx, x + 24, y - 2 - bob, 8, '#ffbe55');
    ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 3;
    ctx.strokeRect(x + 17, y - 12 - bob, 14, 18);
  }
  ctx.fillStyle = '#2b2b3a';
  ctx.beginPath(); ctx.arc(x - 4.5, y - 33 - bob, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 4.5, y - 33 - bob, 1.8, 0, Math.PI * 2); ctx.fill();
  if (name) {
    ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(name).width + 16;
    ctx.fillStyle = 'rgba(24,30,52,0.72)'; rr(ctx, x - w / 2, y - 98 - bob, w, 22, 11); ctx.fill();
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(name, x, y - 82 - bob);
  }
}
function drawVehicle(ctx, v, state, ridden) {
  const bob = v.kind === 'boat' ? Math.sin(state.time * 1.6) * 3 : Math.abs(Math.sin(state.player.walkPhase)) * 3;
  if (v.kind === 'boat') { drawBoat(ctx, v.x, v.y - 6 + bob, '#c95f3d', v.facing); return; }
  shadow(ctx, v.x, v.y + 22, v.kind === 'cart' ? 62 : 48);
  if (v.kind === 'horse') {
    ctx.strokeStyle = '#7a4f2c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const [dx, ph] of [[-26, 0], [-14, 3.1], [24, 3.1], [36, 0]]) {
      ctx.beginPath(); ctx.moveTo(v.x + dx * v.facing, v.y + 2);
      ctx.lineTo(v.x + (dx + Math.sin(state.player.walkPhase * 1.4 + ph) * 12) * v.facing, v.y + 26); ctx.stroke();
    }
    ctx.fillStyle = '#96633a'; rr(ctx, v.x - 56, v.y - 44 - bob, 112, 52, 24); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)'; rr(ctx, v.x - 56, v.y - 44 - bob, 112, 18, 9); ctx.fill();
    ctx.fillStyle = '#7a4f2c'; ctx.beginPath();
    ctx.moveTo(v.x + 34 * v.facing, v.y - 38 - bob); ctx.lineTo(v.x + 74 * v.facing, v.y - 78 - bob);
    ctx.lineTo(v.x + 100 * v.facing, v.y - 56 - bob); ctx.lineTo(v.x + 56 * v.facing, v.y - 14 - bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b2b3a'; ctx.beginPath();
    ctx.arc(v.x + 80 * v.facing, v.y - 62 - bob, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a2f1a';
    ctx.beginPath(); ctx.moveTo(v.x + 34 * v.facing, v.y - 34 - bob);
    ctx.lineTo(v.x + 60 * v.facing, v.y - 66 - bob); ctx.lineTo(v.x + 50 * v.facing, v.y - 30 - bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8543f'; rr(ctx, v.x - 22, v.y - 42 - bob, 44, 22, 8); ctx.fill();
    ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(v.x - 44 * v.facing, v.y - 28 - bob);
    ctx.quadraticCurveTo(v.x - 66 * v.facing, v.y - 2, v.x - 56 * v.facing, v.y + 22); ctx.stroke();
  } else {
    ctx.fillStyle = '#a8743f'; rr(ctx, v.x - 56, v.y - 36 - bob, 112, 42, 8); ctx.fill();
    ctx.fillStyle = '#c98f4b'; rr(ctx, v.x - 56, v.y - 36 - bob, 112, 13, 6); ctx.fill();
    for (const dx of [-36, 36]) {
      ctx.fillStyle = '#5d3f24'; ctx.beginPath(); ctx.arc(v.x + dx, v.y + 12, 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9b95c'; ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const a = state.player.walkPhase + i * Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(v.x + dx, v.y + 12);
        ctx.lineTo(v.x + dx + Math.cos(a) * 15, v.y + 12 + Math.sin(a) * 15); ctx.stroke();
      }
    }
    const goods = ['#e4572e','#f2b33d','#7fb069','#ffd166'];
    goods.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(v.x - 36 + i * 24, v.y - 40 - bob, 11, 0, Math.PI * 2); ctx.fill(); });
    glowDot(ctx, v.x + 58 * v.facing, v.y - 44 - bob, 8, '#ffbe55');
  }
  if (!ridden) {
    ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(v.name).width + 16;
    ctx.fillStyle = 'rgba(24,30,52,0.72)'; rr(ctx, v.x - w / 2, v.y - 96, w, 22, 11); ctx.fill();
    ctx.fillStyle = '#cfe8ff'; ctx.fillText(v.name, v.x, v.y - 80);
  }
}
function drawPlayer(ctx, state) {
  const p = state.player;
  if (p.mount) drawVehicle(ctx, { ...p.mount, x: p.x, y: p.y + 16 }, state, true);
  const hopY = Math.sin(Math.min(1, p.hop) * Math.PI) * 16;
  drawPerson(ctx, p.x, p.y - (p.mount ? 30 : 0) - hopY, p.color,
             p.moving || p.mount ? p.walkPhase : state.time * 1.6, true, 'You');
  // Direction chevron so the hero reads instantly in a screenshot.
  ctx.fillStyle = 'rgba(255,214,90,0.95)';
  const chevY = p.y - (p.mount ? 150 : 122) - hopY;
  ctx.beginPath(); ctx.moveTo(p.x - 11, chevY); ctx.lineTo(p.x + 11, chevY);
  ctx.lineTo(p.x, chevY + 14); ctx.closePath(); ctx.fill();
}

function drawLandmark(ctx, lm, state) {
  const { x, y } = lm;
  if (lm.kind === 'windmill') {
    shadow(ctx, x, y + 78, 62);
    ctx.fillStyle = '#f0dfbc'; ctx.beginPath();
    ctx.moveTo(x - 42, y + 80); ctx.lineTo(x - 26, y - 88); ctx.lineTo(x + 26, y - 88); ctx.lineTo(x + 42, y + 80);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8543f'; ctx.beginPath();
    ctx.moveTo(x - 40, y - 84); ctx.lineTo(x, y - 136); ctx.lineTo(x + 40, y - 84); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7c5433'; rr(ctx, x - 13, y + 34, 26, 46, 10); ctx.fill();
    ctx.fillStyle = state.darkness > 0.25 ? '#ffd166' : '#bfe3ee';
    rr(ctx, x - 11, y - 52, 22, 24, 5); ctx.fill();
    ctx.save(); ctx.translate(x, y - 96); ctx.rotate(state.time * 0.55);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#fff6e0'; ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(17, -16); ctx.lineTo(13, -104); ctx.lineTo(-4, -104);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,85,45,0.6)'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#7c5433'; ctx.beginPath(); ctx.arc(x, y - 96, 11, 0, Math.PI * 2); ctx.fill();
  } else if (lm.kind === 'lighthouse') {
    shadow(ctx, x, y + 92, 56);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f6f0e2' : '#d95f4b';
      const wTop = 30 - i * 2.4, wBot = 33 - i * 2.4, top = y - 118 + i * 42;
      ctx.beginPath(); ctx.moveTo(x - wBot, top + 42); ctx.lineTo(x - wTop, top);
      ctx.lineTo(x + wTop, top); ctx.lineTo(x + wBot, top + 42); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#33415e'; rr(ctx, x - 30, y - 152, 60, 36, 7); ctx.fill();
    glowDot(ctx, x, y - 134, 15, '#ffe27a');
    ctx.fillStyle = '#22304d'; ctx.beginPath();
    ctx.moveTo(x - 38, y - 150); ctx.lineTo(x, y - 192); ctx.lineTo(x + 38, y - 150); ctx.closePath(); ctx.fill();
    if (state.darkness > 0.18) {
      const a = Math.sin(state.time * 0.45) * 0.65;
      ctx.save(); ctx.translate(x, y - 134); ctx.rotate(a);
      const beam = ctx.createLinearGradient(0, 0, 560, 0);
      beam.addColorStop(0, 'rgba(255,232,150,0.55)'); beam.addColorStop(1, 'rgba(255,232,150,0)');
      ctx.fillStyle = beam; ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(560, -72); ctx.lineTo(560, 72); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  } else if (lm.kind === 'castle') {
    shadow(ctx, x, y + 86, 150, 34);
    ctx.fillStyle = '#98a2ae'; rr(ctx, x - 118, y - 52, 236, 132, 8); ctx.fill();
    ctx.fillStyle = '#aeb8c2';
    for (let i = 0; i < 8; i++) ctx.fillRect(x - 112 + i * 30, y - 76, 18, 28);
    for (const [dx, h, broken] of [[-128, 196, false], [128, 152, true], [0, 228, false]]) {
      ctx.fillStyle = '#8d97a3'; rr(ctx, x + dx - 34, y + 80 - h, 68, h, 8); ctx.fill();
      ctx.fillStyle = '#aeb8c2';
      for (let i = 0; i < 3; i++) if (!broken || i !== 1) ctx.fillRect(x + dx - 34 + i * 24, y + 62 - h, 16, 22);
      if (!broken) {
        ctx.fillStyle = '#5b6fb8'; ctx.beginPath();
        ctx.moveTo(x + dx - 42, y + 66 - h); ctx.lineTo(x + dx, y + 8 - h); ctx.lineTo(x + dx + 42, y + 66 - h);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd65a'; ctx.beginPath();
        ctx.moveTo(x + dx, y + 8 - h); ctx.lineTo(x + dx + 34, y + 20 - h); ctx.lineTo(x + dx, y + 32 - h);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = state.darkness > 0.25 ? '#ffd166' : '#33415e';
      rr(ctx, x + dx - 8, y + 96 - h, 16, 26, 7); ctx.fill();
    }
    ctx.fillStyle = '#3d4356'; ctx.beginPath();
    ctx.moveTo(x - 30, y + 80); ctx.lineTo(x - 30, y + 8); ctx.quadraticCurveTo(x, y - 26, x + 30, y + 8);
    ctx.lineTo(x + 30, y + 80); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,120,70,0.8)'; ctx.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(x - 100 + i * 48, y + 78);
      ctx.quadraticCurveTo(x - 88 + i * 48, y + 20, x - 104 + i * 48, y - 26); ctx.stroke();
    }
  } else if (lm.kind === 'shrine') {
    shadow(ctx, x, y + 58, 96, 26);
    ctx.fillStyle = '#c94f42';
    ctx.fillRect(x - 78, y - 78, 16, 132); ctx.fillRect(x + 62, y - 78, 16, 132);
    rr(ctx, x - 112, y - 108, 224, 22, 9); ctx.fill();
    rr(ctx, x - 92, y - 66, 184, 15, 7); ctx.fill();
    ctx.fillStyle = '#f3e3c2'; rr(ctx, x - 44, y - 30, 88, 84, 6); ctx.fill();
    ctx.fillStyle = '#7d4a3a'; ctx.beginPath();
    ctx.moveTo(x - 58, y - 26); ctx.lineTo(x, y - 66); ctx.lineTo(x + 58, y - 26); ctx.closePath(); ctx.fill();
    glowDot(ctx, x, y + 8, 15, '#ffbe55');
    for (const dx of [-104, 104]) drawLanternPost(ctx, { x: x + dx, y: y + 44 }, state);
    ctx.fillStyle = '#e88ca0';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(x - 130 + (i * 37) % 260, y + 66 + Math.sin(state.time * 1.4 + i) * 5, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (lm.kind === 'peak') {
    shadow(ctx, x, y + 120, 210, 40);
    ctx.fillStyle = '#7e93a8'; ctx.beginPath();
    ctx.moveTo(x - 240, y + 128); ctx.lineTo(x - 40, y - 210); ctx.lineTo(x + 90, y - 60);
    ctx.lineTo(x + 240, y + 128); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#93a9bd'; ctx.beginPath();
    ctx.moveTo(x - 40, y - 210); ctx.lineTo(x + 90, y - 60); ctx.lineTo(x + 240, y + 128);
    ctx.lineTo(x + 30, y + 128); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath();
    ctx.moveTo(x - 112, y - 96); ctx.lineTo(x - 40, y - 210); ctx.lineTo(x + 34, y - 92);
    ctx.lineTo(x + 4, y - 116); ctx.lineTo(x - 34, y - 88); ctx.lineTo(x - 66, y - 118);
    ctx.closePath(); ctx.fill();
  }
}

function drawLabels(ctx, state, cam) {
  ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    if (lm.x < cam.x - 160 || lm.x > cam.x + VIEW_W + 160 || lm.y < cam.y - 160 || lm.y > cam.y + VIEW_H + 160) continue;
    const labelY = lm.y - (lm.kind === 'peak' ? 248 : lm.kind === 'lighthouse' ? 222 :
      lm.kind === 'castle' ? 196 : lm.kind === 'windmill' ? 228 : 128);
    ctx.font = 'bold 23px Georgia, serif';
    const w = ctx.measureText(lm.name).width + 44;
    ctx.fillStyle = 'rgba(22,28,50,0.78)'; rr(ctx, lm.x - w / 2, labelY - 27, w, 38, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,90,0.85)'; ctx.lineWidth = 2; rr(ctx, lm.x - w / 2, labelY - 27, w, 38, 19); ctx.stroke();
    ctx.fillStyle = '#ffd65a'; ctx.fillText(lm.icon, lm.x - w / 2 + 24, labelY + 2);
    ctx.fillStyle = '#fff6e0'; ctx.fillText(lm.name, lm.x + 13, labelY + 2);
  }
  for (const b of BRIDGES) {
    if (b.x < cam.x - 140 || b.x > cam.x + VIEW_W + 140 || b.y < cam.y - 100 || b.y > cam.y + VIEW_H + 100) continue;
    ctx.font = 'italic bold 18px Georgia, serif';
    const w = ctx.measureText(b.name).width + 28;
    ctx.fillStyle = 'rgba(22,28,50,0.66)'; rr(ctx, b.x - w / 2, b.y + 52, w, 30, 15); ctx.fill();
    ctx.fillStyle = '#cfe8ff'; ctx.fillText(b.name, b.x, b.y + 73);
  }
}

function drawSkyLight(ctx, state, cam) {
  if (state.darkness > 0.02) {
    ctx.fillStyle = `rgba(16,22,58,${state.darkness * 0.52})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.save(); ctx.translate(-cam.x, -cam.y);
    for (const l of LANTERNS) if (distance(l.x, l.y, state.player.x, state.player.y) < 760)
      glowDot(ctx, l.x, l.y - 50, 13, '#ffbe55');
    glowDot(ctx, state.player.x + 24, state.player.y - 4, 17, '#ffbe55');
    for (const b of BEACONS) if (state.quests.beacons.has(b.id)) glowDot(ctx, b.x, b.y - 112, 30, '#ff9d3c');
    ctx.restore();
  }
  if (state.duskGlow > 0.02) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, `rgba(255,140,66,${state.duskGlow * 0.20})`);
    g.addColorStop(1, `rgba(120,60,140,${state.duskGlow * 0.16})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const v = ctx.createRadialGradient(VIEW_W/2, VIEW_H/2, VIEW_H * 0.42, VIEW_W/2, VIEW_H/2, VIEW_H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,16,36,0.30)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
function drawWeather(ctx, state) {
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,255,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (i * 173 + state.time * 260) % (VIEW_W + 80) - 40;
      const y = (i * 311 + state.time * 640) % (VIEW_H + 60) - 30;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 24);
    }
    ctx.stroke();
  } else if (state.weather === 'fireflies' || state.darkness > 0.45) {
    for (let i = 0; i < 46; i++) {
      const x = (i * 271 + Math.sin(state.time * 0.7 + i * 2.4) * 60 + VIEW_W) % VIEW_W;
      const y = (i * 167 + Math.cos(state.time * 0.9 + i * 1.7) * 44 + VIEW_H) % VIEW_H;
      glowDot(ctx, x, y, 3.4 + Math.sin(state.time * 3 + i) * 1.4, '#ffe27a');
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 430 + state.time * 13) % (VIEW_W + 360)) - 180, y = 54 + i * 34;
      ellipse(ctx, x, y, 74, 21, 'rgba(255,255,255,0.5)');
      ellipse(ctx, x + 44, y + 7, 54, 17, 'rgba(255,255,255,0.45)');
    }
    for (let i = 0; i < 7; i++) {
      const x = (i * 211 + state.time * 42) % VIEW_W;
      const y = 110 + Math.sin(state.time * 2 + i * 2) * 22 + i * 13;
      ctx.strokeStyle = 'rgba(40,50,80,0.75)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x - 8, y, 8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.arc(x + 8, y, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
  }
}

// The parchment world map (M key): terrain, route, landmarks and legend.
export function drawWorldMap(ctx, state) {
  ctx.fillStyle = 'rgba(12,16,34,0.78)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const mx = 86, my = 52, mw = VIEW_W - 172, mh = VIEW_H - 104;
  ctx.fillStyle = '#f0dfba'; rr(ctx, mx, my, mw, mh, 22); ctx.fill();
  ctx.strokeStyle = '#a8743f'; ctx.lineWidth = 5; rr(ctx, mx, my, mw, mh, 22); ctx.stroke();
  ctx.strokeStyle = 'rgba(168,116,63,0.5)'; ctx.lineWidth = 2; rr(ctx, mx + 14, my + 14, mw - 28, mh - 28, 16); ctx.stroke();
  const sx = (x) => mx + 34 + (x / WORLD_W) * (mw - 68);
  const sy = (y) => my + 86 + (y / WORLD_H) * (mh - 150);
  ctx.save(); rr(ctx, mx + 20, my + 72, mw - 40, mh - 128, 14); ctx.clip();
  ctx.fillStyle = '#a9cc86'; ctx.fillRect(mx, my, mw, mh);
  ellipse(ctx, sx(480), sy(520), 150, 120, 'rgba(70,140,90,0.8)');
  ellipse(ctx, sx(3060), sy(330), 118, 92, '#f4f8fa');
  ellipse(ctx, sx(3050), sy(2050), 150, 108, '#ecc987');
  ellipse(ctx, sx(700), sy(1520), 104, 84, 'rgba(150,205,115,0.9)');
  const mapLine = (line, w, c, dash) => {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.setLineDash(dash || []);
    ctx.beginPath(); line.forEach(([x, y], i) => i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)));
    ctx.stroke(); ctx.setLineDash([]);
  };
  for (const road of ROADS) mapLine(road, 7, '#c9a86a');
  mapLine(RIVER, 17, '#5aa9c6');
  ellipse(ctx, sx(LAKE.x), sy(LAKE.y), 92, 56, '#5aa9c6');
  ellipse(ctx, sx(HARBOR_POND.x), sy(HARBOR_POND.y), 82, 38, '#5aa9c6');
  for (const t of TREES) if ((t.x + t.y) % 7 < 1) {
    ctx.fillStyle = 'rgba(46,110,66,0.75)';
    ctx.beginPath(); ctx.arc(sx(t.x), sy(t.y), 4.5, 0, Math.PI * 2); ctx.fill();
  }
  const t = questTarget(state);
  if (t) {
    ctx.strokeStyle = '#e08a1e'; ctx.lineWidth = 5; ctx.setLineDash([13, 10]);
    ctx.lineDashOffset = -state.time * 34;
    ctx.beginPath(); ctx.moveTo(sx(state.player.x), sy(state.player.y));
    ctx.quadraticCurveTo(sx((state.player.x + t.x) / 2), sy((state.player.y + t.y) / 2) - 26, sx(t.x), sy(t.y));
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#e08a1e'; ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('★', sx(t.x), sy(t.y) - 22);
  }
  for (const s of SHARDS) if (!state.quests.shards.has(s.id)) {
    ctx.fillStyle = '#f2b33d'; ctx.font = '16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('✦', sx(s.x), sy(s.y));
  }
  for (const b of BEACONS) {
    ctx.fillStyle = state.quests.beacons.has(b.id) ? '#ff8c42' : '#8d97a3';
    ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  for (const lm of LANDMARKS) {
    ctx.fillStyle = '#33415e'; ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(lm.icon, sx(lm.x), sy(lm.y) + 5);
    ctx.font = 'bold 17px Georgia, serif';
    const w = ctx.measureText(lm.name).width + 14;
    ctx.fillStyle = 'rgba(255,248,226,0.92)'; rr(ctx, sx(lm.x) - w / 2, sy(lm.y) - 38, w, 24, 12); ctx.fill();
    ctx.fillStyle = '#33415e'; ctx.fillText(lm.name, sx(lm.x), sy(lm.y) - 21);
  }
  const px = sx(state.player.x), py = sy(state.player.y);
  ctx.fillStyle = '#d95f4b'; ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#a83a2a'; rr(ctx, px - 27, py + 16, 54, 24, 12); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillText('YOU', px, py + 33);
  ctx.restore();
  ctx.fillStyle = '#5d3f24'; ctx.textAlign = 'center';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('✦  LANTERN VALE  ✦', VIEW_W / 2, my + 52);
  ctx.font = 'italic 19px Georgia, serif'; ctx.fillStyle = '#8a6a45';
  ctx.fillText('One vale, ten landmarks, five beacons — the gold route is yours to walk or ride', VIEW_W / 2, my + mh - 28);
  ctx.textAlign = 'left'; ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = '#5d3f24';
  ctx.fillText('★ quest  ✦ shard  ● beacon', mx + 34, my + 52);
  ctx.textAlign = 'right'; ctx.fillText('M / Esc — close map', mx + mw - 34, my + 52);
}
