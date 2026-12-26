// hud.js — quest tracker, minimap, compass, inventory, dialogue and screens.
import { WORLD_W, WORLD_H, LANDMARKS, RIVER, ROADS, LAKE, clamp } from './world.js';
import { roundedRect as rr, VIEW_W, VIEW_H, glowDot } from './render.js';
import { currentQuest, questProgressText, questTarget } from './quests.js';
import { nearestPrompt } from './player.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,26,48,0.80)'; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,90,0.75)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 16); ctx.stroke();
}
export function clockText(state) {
  const hours = (state.dayTime * 24 + 6) % 24;
  const hh = Math.floor(hours), mm = Math.floor((hours - hh) * 60);
  const phase = hours < 5 ? 'Night' : hours < 8 ? 'Dawn' : hours < 17 ? 'Day' : hours < 20 ? 'Dusk' : 'Night';
  return `${phase} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function drawHud(ctx, state) {
  drawQuestTracker(ctx, state);
  drawMinimap(ctx, state);
  drawCompass(ctx, state);
  drawInventory(ctx, state);
  drawStaminaAndPrompt(ctx, state);
  if (state.toastTimer > 0 && state.toast) drawToast(ctx, state);
  if (state.dialogue) drawDialogue(ctx, state);
}
function drawQuestTracker(ctx, state) {
  const q = currentQuest(state);
  panel(ctx, 18, 18, 392, 138);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('🏮 LANTERN VALE', 38, 50);
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(clockText(state), 390, 50);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`★ ${q.title}`, 38, 84);
  ctx.fillStyle = '#e8e2d2'; ctx.font = '16.5px Georgia, serif';
  wrapText(ctx, q.detail, 38, 108, 352, 21);
  ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(questProgressText(state), 38, 146);
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) { ctx.fillText(line, x, yy); line = ''; yy += lineHeight; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
function drawMinimap(ctx, state) {
  const x = VIEW_W - 252, y = 18, w = 234, h = 176;
  panel(ctx, x, y, w, h);
  const sx = (wx) => x + 12 + (wx / WORLD_W) * (w - 24);
  const sy = (wy) => y + 30 + (wy / WORLD_H) * (h - 44);
  ctx.save(); rr(ctx, x + 8, y + 26, w - 16, h - 36, 10); ctx.clip();
  ctx.fillStyle = '#8fbf7a'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ecc987'; ctx.fillRect(sx(2480), sy(1720), w, h);
  ctx.fillStyle = '#f4f8fa'; ctx.beginPath(); ctx.arc(sx(3060), sy(330), 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const road of ROADS) {
    ctx.beginPath(); road.forEach(([rx, ry], i) => i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))); ctx.stroke();
  }
  ctx.strokeStyle = '#5aa9c6'; ctx.lineWidth = 6;
  ctx.beginPath(); RIVER.forEach(([rx, ry], i) => i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))); ctx.stroke();
  ctx.fillStyle = '#5aa9c6'; ctx.beginPath();
  ctx.ellipse(sx(LAKE.x), sy(LAKE.y), 30, 18, 0, 0, Math.PI * 2); ctx.fill();
  for (const lm of LANDMARKS) {
    ctx.fillStyle = '#33415e'; ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 4, 0, Math.PI * 2); ctx.fill();
  }
  const t = questTarget(state);
  if (t) {
    ctx.strokeStyle = '#e08a1e'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(sx(state.player.x), sy(state.player.y)); ctx.lineTo(sx(t.x), sy(t.y)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e08a1e'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('★', sx(t.x), sy(t.y) + 7);
  }
  ctx.fillStyle = '#d95f4b'; ctx.beginPath();
  ctx.arc(sx(state.player.x), sy(state.player.y), 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('MAP — press M', x + 16, y + 21);
  ctx.textAlign = 'right'; ctx.fillText(state.weather === 'rain' ? '🌧 rain' : state.darkness > 0.45 ? '✦ fireflies' : '☀ fair', x + w - 14, y + 21);
}
function drawCompass(ctx, state) {
  const w = 430, x = VIEW_W / 2 - w / 2, y = 16;
  panel(ctx, x, y, w, 44);
  const heading = Math.atan2(state.player.vx, -state.player.vy);
  const dirs = [['N', 0], ['NE', Math.PI / 4], ['E', Math.PI / 2], ['SE', 3 * Math.PI / 4],
                ['S', Math.PI], ['SW', -3 * Math.PI / 4], ['W', -Math.PI / 2], ['NW', -Math.PI / 4]];
  ctx.textAlign = 'center';
  for (const [label, angle] of dirs) {
    let d = angle - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) > 1.25) continue;
    const px = VIEW_W / 2 + d * 160;
    ctx.fillStyle = label === 'N' ? '#ffd65a' : '#e8e2d2';
    ctx.font = label.length === 1 ? 'bold 21px Georgia, serif' : 'bold 15px Georgia, serif';
    ctx.fillText(label, px, y + 29);
  }
  for (const lm of LANDMARKS) {
    const angle = Math.atan2(lm.x - state.player.x, -(lm.y - state.player.y));
    let d = angle - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) > 1.25) continue;
    ctx.fillStyle = '#ffd65a'; ctx.font = '15px Georgia, serif';
    ctx.fillText(lm.icon, VIEW_W / 2 + d * 160, y + 43);
  }
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath(); ctx.moveTo(VIEW_W / 2 - 7, y + 2); ctx.lineTo(VIEW_W / 2 + 7, y + 2);
  ctx.lineTo(VIEW_W / 2, y + 12); ctx.closePath(); ctx.fill();
}
function drawInventory(ctx, state) {
  panel(ctx, 18, VIEW_H - 92, 392, 74);
  ctx.textAlign = 'left'; ctx.font = 'bold 18px Georgia, serif'; ctx.fillStyle = '#ffe9b8';
  ctx.fillText(`✦ Shards ${state.quests.shards.size}/12`, 38, VIEW_H - 58);
  ctx.fillText(`♜ Beacons ${state.quests.beacons.size}/5`, 190, VIEW_H - 58);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = '#e8e2d2';
  ctx.fillText(`🎒 Carrying: ${state.quests.carrying}`, 38, VIEW_H - 30);
  ctx.fillText(state.player.mount ? `🐴 ${state.player.mount.name}` : '👣 On foot', 250, VIEW_H - 30);
}
function drawStaminaAndPrompt(ctx, state) {
  const w = 300, x = VIEW_W / 2 - w / 2, y = VIEW_H - 46;
  ctx.fillStyle = 'rgba(20,26,48,0.75)'; rr(ctx, x, y, w, 18, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fb069'); grad.addColorStop(1, '#ffd65a');
  ctx.fillStyle = grad; rr(ctx, x + 3, y + 3, (w - 6) * (state.player.stamina / 100), 12, 6); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(state.player.mount ? 'RIDING — E to dismount' : 'STAMINA — hold Shift to sprint', VIEW_W / 2, y - 8);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = 'rgba(255,246,224,0.92)';
  ctx.fillText('WASD move · Click set route · E talk / ride / light · M map · P pause · B sound', VIEW_W / 2, VIEW_H - 12);
  const prompt = nearestPrompt(state);
  if (prompt && !state.dialogue) {
    ctx.font = 'bold 20px Georgia, serif';
    const pw = ctx.measureText(prompt).width + 40;
    panel(ctx, VIEW_W / 2 - pw / 2, VIEW_H - 132, pw, 40);
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(prompt, VIEW_W / 2, VIEW_H - 105);
  }
}
function drawToast(ctx, state) {
  ctx.font = 'bold 23px Georgia, serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(state.toast).width + 56;
  const alpha = clamp(state.toastTimer, 0, 1);
  ctx.globalAlpha = alpha;
  panel(ctx, VIEW_W / 2 - w / 2, 76, w, 46);
  ctx.fillStyle = '#ffe9b8'; ctx.fillText(state.toast, VIEW_W / 2, 107);
  ctx.globalAlpha = 1;
}
function drawDialogue(ctx, state) {
  const w = 860, x = VIEW_W / 2 - w / 2, y = VIEW_H - 238;
  panel(ctx, x, y, w, 128);
  glowDot(ctx, x + 52, y + 52, 15, '#ffbe55');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(state.dialogue.name, x + 92, y + 44);
  ctx.fillStyle = '#fff6e0'; ctx.font = '20px Georgia, serif';
  wrapText(ctx, state.dialogue.text, x + 92, y + 78, w - 130, 27);
  ctx.textAlign = 'right'; ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('E — continue ▸', x + w - 26, y + 108);
}

export function drawTitleScreen(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, 'rgba(24,28,66,0.42)'); g.addColorStop(1, 'rgba(24,20,52,0.72)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 430, 96, 860, 470);
  ctx.textAlign = 'center';
  ctx.font = '54px Georgia, serif'; ctx.fillText('🏮', VIEW_W / 2, 178);
  ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('LANTERN VALE', VIEW_W / 2, 258);
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('An open-world journey through one small, glowing valley', VIEW_W / 2, 300);
  ctx.fillStyle = '#fff6e0'; ctx.font = '20px Georgia, serif';
  const lines = [
    'Walk or ride from Lanternwick Village to Snowcap Peak:',
    'cross the Lantern River, sail Reed Harbor, climb to Gullspire Light.',
    'Deliver the festival lanterns, gather 12 star shards,',
    'and light all five beacons before the Festival of Returning Light.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 352 + i * 30));
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('WASD / Arrows — move      Click — set a route      E — talk · ride · light', VIEW_W / 2, 500);
  ctx.fillText('Shift — sprint      M — world map      P — pause      B — sound', VIEW_W / 2, 530);
  const pulse = 0.72 + Math.sin(state.time * 3) * 0.28;
  ctx.globalAlpha = pulse; ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('Press Enter or click to begin', VIEW_W / 2, 636);
  ctx.globalAlpha = 1;
}
export function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(12,16,34,0.62)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 280, 250, 560, 270);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 52px Georgia, serif'; ctx.fillText('Paused', VIEW_W / 2, 340);
  ctx.fillStyle = '#fff6e0'; ctx.font = '21px Georgia, serif';
  ctx.fillText('The lanterns wait for you.', VIEW_W / 2, 392);
  ctx.fillText('P / Esc — resume · M — world map', VIEW_W / 2, 446);
}
export function drawWinScreen(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, 'rgba(30,24,70,0.35)'); g.addColorStop(1, 'rgba(60,30,60,0.66)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let i = 0; i < 70; i++) {
    const x = (i * 197) % VIEW_W, y = (i * 131 + Math.sin(state.time + i) * 16) % 430;
    glowDot(ctx, x, y, 4 + (i % 4), i % 3 ? '#ffd65a' : '#ff9d9d');
  }
  panel(ctx, VIEW_W / 2 - 440, 190, 880, 390);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 62px Georgia, serif';
  ctx.fillText('✦ The Festival Begins ✦', VIEW_W / 2, 292);
  ctx.fillStyle = '#fff6e0'; ctx.font = '23px Georgia, serif';
  ctx.fillText('Five beacons answer across the vale, and Lanternwick glows.', VIEW_W / 2, 352);
  ctx.fillText(`Star shards gathered: ${state.quests.shards.size} of 12 · Beacons lit: 5 of 5`, VIEW_W / 2, 402);
  ctx.fillText(`Journey time: ${Math.floor(state.playTime / 60)} min ${Math.floor(state.playTime % 60)} s`, VIEW_W / 2, 446);
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('Keep exploring — the vale is yours. (Esc to close this panel)', VIEW_W / 2, 512);
}
