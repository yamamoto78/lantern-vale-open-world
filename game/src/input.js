// input.js — keyboard and mouse state for Lantern Vale.
export const keys = new Set();
export const pressed = new Set();
export const mouse = { x: 0, y: 0, clicked: false };

export function installInput(canvas, onAnyInput) {
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    onAnyInput();
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('click', () => { mouse.clicked = true; onAnyInput(); });
}
export const held = (...names) => names.some((n) => keys.has(n));
export function consumePress(...names) {
  for (const n of names) if (pressed.has(n)) { pressed.delete(n); return true; }
  return false;
}
export function endInputFrame() { pressed.clear(); mouse.clicked = false; }
export function moveAxis() {
  let x = 0, y = 0;
  if (held('a', 'arrowleft')) x -= 1;
  if (held('d', 'arrowright')) x += 1;
  if (held('w', 'arrowup')) y -= 1;
  if (held('s', 'arrowdown')) y += 1;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
}
