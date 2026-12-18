import { displayPrograms } from './display.js';
const el = document.querySelector('#computer');
const shell = el.querySelector('.device');
const panel = el.querySelector('.monitor');
const projects = [...document.querySelectorAll('#collection .panel')].map((p) => ({
  name: p.querySelector('h3').textContent.trim(),
  kind: p.querySelector('.panel-meta').textContent.split('/').pop().trim(),
  url: p.querySelector('h3 a').getAttribute('href'),
}));
const display = displayPrograms(panel, projects);
const reset = el.querySelector('.reset-pc');
const controls = el.querySelector('.program-help');
const action = el.querySelector('.pc-action');
const programs = [...el.querySelectorAll('[data-program]')];
const home = -0.39,
  height = 0.28,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let yaw = home,
  pitch = height,
  goal = home,
  elevation = height;
let focus = 0,
  frame = 0,
  last = 0,
  seen = false,
  dirty = true,
  model = null,
  drag,
  expire,
  previous = 0;
const still = () => document.documentElement.dataset.motion === 'off';
function controlsForMode() {
  const cat = display.mode === 'cat',
    files = display.mode === 'work';
  el.classList.toggle('files', files);
  el.classList.toggle('closeup', !cat);
  controls.hidden = cat;
  programs.forEach((b) => b.setAttribute('aria-pressed', b.dataset.program === display.mode));
  shell.setAttribute(
    'aria-label',
    (model && cat ? '3D computer. Drag or use arrows to turn. ' : '') +
      (files
        ? 'Open ' + display.current.name + '. Use left or right to select a project.'
        : cat
          ? 'Pet the pixel cat.'
          : 'Cat Hop. Press space or tap to start and jump.'),
  );
  const message = files
    ? 'Open ' + display.current.name + ' ↗'
    : display.ended
      ? 'Play again'
      : display.running
        ? 'Jump · Space or tap'
        : 'Start game';
  if (action.textContent !== message) action.textContent = message;
}
function request() {
  if (!frame && seen && !document.hidden) frame = requestAnimationFrame(tick);
}
function render() {
  dirty = true;
  request();
}
function tick(now) {
  frame = 0;
  if (!seen || document.hidden) return;
  const delta = now - last;
  const target = display.mode === 'cat' ? 0 : 1;
  const turning = Math.abs(yaw - goal) + Math.abs(pitch - elevation) + Math.abs(focus - target) > 0.0003;
  if (!turning && !dirty && delta < (display.running ? 15 : 80)) {
    request();
    return;
  }
  const elapsed = clamp(now - previous, 0, 64);
  const k = still() ? 1 : 1 - Math.exp(-elapsed * 0.018);
  const step = still() ? 1 : elapsed / 445;
  focus += clamp(target - focus, -step, step);
  previous = now;
  yaw += k * (goal - yaw);
  pitch += k * (elevation - pitch);
  const update = dirty || display.running || (!still() && display.mode === 'cat' && delta > 58);
  if (update) {
    const run = display.running;
    display.draw(now, still());
    if (run !== display.running) controlsForMode();
    last = now;
  }
  dirty = false;
  if (model) model.draw(yaw, pitch, update, focus * focus * (3 - 2 * focus));
  if (turning || display.running || (!still() && display.mode === 'cat')) request();
}
function orient(x, y) {
  goal = x;
  elevation = clamp(y, 0.075, 1.02);
  reset.hidden = Math.abs(x - home) + Math.abs(y - height) < 0.01;
  render();
}
function returnHome() {
  if (!still()) yaw = home + ((yaw - home) % (2 * Math.PI));
  if (yaw - home > Math.PI) yaw -= 2 * Math.PI;
  if (yaw - home < -Math.PI) yaw += 2 * Math.PI;
  orient(home, height);
}
function activate() {
  display.action();
  if (display.mode === 'cat') {
    clearTimeout(expire);
    expire = setTimeout(render, 1250);
  }
  controlsForMode();
  render();
}
function select(name) {
  previous = performance.now();
  display.look(0, 0);
  returnHome();
  display.change(name);
  controlsForMode();
  render();
}
programs.forEach(
  (b) =>
    (b.onclick = () => {
      if (display.mode === b.dataset.program && display.mode === 'cat' && reset.hidden) activate();
      else select(b.dataset.program);
    }),
);
function advance(dir) {
  display.next(dir);
  controlsForMode();
  render();
}
el.querySelector('.channel-back').onclick = () => advance(-1);
el.querySelector('.channel-fwd').onclick = () => advance(1);
action.onclick = activate;
reset.onclick = returnHome;
shell.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || drag) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: goal, lift: elevation, moved: false };
  shell.setPointerCapture(e.pointerId);
});
shell.addEventListener('pointermove', (e) => {
  if (!drag) {
    if (!model || still() || display.mode !== 'cat' || e.pointerType !== 'mouse' || !reset.hidden) return;
    const r = shell.getBoundingClientRect();
    const u = ((e.clientX - r.left) / r.width) * 2 - 1,
      v = ((e.clientY - r.top) / r.height) * 2 - 1;
    display.look(u, v);
    goal = home + u * 0.125;
    elevation = height + v * 0.07;
    render();
    return;
  }
  if (drag.id !== e.pointerId) return;
  const x = e.clientX - drag.x,
    y = e.clientY - drag.y;
  if (Math.hypot(x, y) > 6) drag.moved = true;
  if (model && display.mode === 'cat' && drag.moved)
    orient(drag.start + (x * 5) / shell.clientWidth, drag.lift + (y * 2) / shell.clientHeight);
});
shell.addEventListener('pointerleave', () => {
  if (!drag && reset.hidden && display.mode === 'cat') {
    display.look(0, 0);
    returnHome();
  }
});
shell.addEventListener('pointerup', (e) => {
  if (drag?.id !== e.pointerId) return;
  const tap = !drag.moved;
  drag = null;
  if (tap) {
    if (!reset.hidden) returnHome();
    else activate();
  }
});
shell.onlostpointercapture = shell.onpointercancel = () => {
  drag = null;
};
shell.onclick = (e) => {
  if (e.detail === 0) activate();
};
document.addEventListener('keydown', (e) => {
  if (!el.contains(document.activeElement) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (display.mode === 'work' && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
    e.preventDefault();
    advance(e.key === 'ArrowRight' ? 1 : -1);
    return;
  }
  if (
    (e.key === ' ' &&
      display.mode === 'arcade' &&
      (document.activeElement === action || document.activeElement.dataset.program === 'arcade')) ||
    (document.activeElement === shell && ['Enter', ' '].includes(e.key))
  ) {
    e.preventDefault();
    if (!e.repeat) activate();
    return;
  }
  if (e.key === 'Escape') {
    select('cat');
    shell.focus({ preventScroll: true });
  }
  if (document.activeElement !== shell || !model || display.mode !== 'cat') return;
  if (e.key === 'Home') {
    e.preventDefault();
    returnHome();
  }
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    orient(
      goal + ({ ArrowRight: 0.22, ArrowLeft: -0.22 }[e.key] || 0),
      elevation + ({ ArrowUp: 0.1, ArrowDown: -0.1 }[e.key] || 0),
    );
  }
});
function fallback() {
  model = null;
  el.classList.remove('ready');
  el.classList.add('flat');
  reset.hidden = true;
  controlsForMode();
  render();
}
new IntersectionObserver(([entry]) => {
  seen = entry.isIntersecting;
  render();
}).observe(el);
new ResizeObserver(() => {
  model?.resize();
  render();
}).observe(shell);
new MutationObserver(render).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['data-motion'],
});
document.addEventListener('visibilitychange', render);
shell.addEventListener('webglcontextlost', fallback);
try {
  if (!shell.getContext('webgl2', { antialias: true, alpha: true })) throw Error('WebGL unavailable');
  const { build } = await import('./machine.js');
  model = build(shell, panel);
  display.draw(performance.now(), still());
  model.resize();
  model.draw(yaw, pitch, true);
  el.classList.add('ready');
  controlsForMode();
  render();
} catch (error) {
  fallback();
}
