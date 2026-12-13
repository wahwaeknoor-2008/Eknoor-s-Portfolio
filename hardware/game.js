import { kits } from './catalog.js';

const $ = (s) => document.querySelector(s);
const all = (s) => document.querySelectorAll(s);
const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const preview = (kit, i) => 'previews/' + kit.id + (i === undefined ? '' : '-' + i) + '.webp';
const canvas = $('canvas');
const scene = $('#scene');
const parts = $('#parts');
const targets = $('#targets');
const memory = 'ew-hardware-scores-v1';
const sessions = new Map();
const scores = {};
try {
  const saved = JSON.parse(localStorage.getItem(memory));
  for (const { id } of kits) if ([1, 2, 3].includes(saved?.[id])) scores[id] = saved[id];
} catch {}
let viewer,
  kit,
  state,
  inspected = -1,
  signal = false,
  projectPoint;
function directory() {
  $('#total').textContent = Object.keys(scores).length + ' / ' + kits.length + ' built';
  for (const dir of all('.directory')) {
    dir.innerHTML = kits
      .map((k, i) => {
        const group = i === 0 ? '<h3>Board kits</h3>' : i === 2 ? '<h3>My Arduino builds</h3>' : '';
        const done = scores[k.id]
          ? '<span aria-label="Built, ' +
            scores[k.id] +
            ' stars" role="img" class="done">' +
            icon('check') +
            '</span>'
          : '';
        return (
          group +
          '<a href="#' +
          k.id +
          '" ' +
          (kit === k ? 'aria-current="page"' : '') +
          '><img alt="" width="50" height="41" src="' +
          preview(k) +
          '">' +
          k.name +
          done +
          '</a>'
        );
      })
      .join('');
  }
}
$('#choose').onclick = () => $('#menu').showModal();
for (const button of all('.library'))
  button.onclick = () => {
    $('#menu').close();
    $('#library').showModal();
  };
for (const dialog of all('dialog')) {
  dialog.querySelector('.dismiss').onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target.closest('a')) dialog.close();
  };
}
function navigate() {
  kit = kits.find((k) => k.id === location.hash.slice(1)) || kits[0];
  const num = kits.indexOf(kit);
  state = sessions.get(kit.id) || { mode: 'inspect' };
  sessions.set(kit.id, state);
  document.title = kit.name + ' | 3D hardware lab | Eknoor Wadhwa';
  $('#name').textContent = kit.name;
  $('#serial').textContent = (num < 2 ? 'Board kit' : 'Arduino build') + '   /   0' + (num + 1);
  $('#preview').src = preview(kit);
  $('#preview').alt = kit.name + ' model';
  viewer?.setModel(kit.id);
  projectPoint = null;
  directory();
  panel();
  window.scrollTo(0, 0);
}
function feedback(message = '', tone = '') {
  $('#feedback').textContent = message;
  $('#feedback').className = tone;
}
function label(primary, secondary) {
  $('#primary').innerHTML = primary;
  $('#secondary').innerHTML = secondary;
}
function updatePreview() {
  const { mode, placed } = state;
  const building = mode === 'build';
  const info = mode === 'inspect';
  parts.innerHTML = '';
  const list = building ? state.order : [0, 1, 2, 3, 4];
  for (const i of list) {
    const part = kit.parts[i];
    const button = document.createElement('button');
    button.dataset.part = i;
    button.innerHTML =
      '<img width="52" height="43" src="' + preview(kit, i) + '" alt=""><span>' + part.name + '</span>';
    button.disabled = building && placed.has(i);
    if (button.disabled) {
      button.innerHTML += icon('check');
      button.setAttribute('aria-label', part.name + ' placed');
    } else {
      button.setAttribute('aria-pressed', 'false');
      if (info) button.innerHTML += '<span class="detail" aria-hidden="true">+</span>';
      button.onclick = () => pick(i, true);
    }
    parts.append(button);
  }
}
function pick(i, byHand = false) {
  const playing = state.mode === 'build';
  if (playing) {
    state.selected = i;
    feedback('Choose a spot for the ' + kit.parts[i].name + '.');
  } else {
    inspected = inspected === i ? -1 : i;
    viewer?.inspect(inspected);
    feedback(inspected === -1 ? '' : kit.parts[inspected].tip);
  }
  for (const part of parts.children) {
    if (!part.disabled)
      part.setAttribute('aria-pressed', +part.dataset.part === (playing ? state.selected : inspected));
  }
  if (playing) {
    for (const slot of targets.children) slot.className = '';
    if (byHand && matchMedia('(max-width: 740px)').matches && scene.getBoundingClientRect().top < 0)
      window.scrollTo(0, 0);
    if (byHand && document.activeElement.matches(':focus-visible')) targets.querySelector('button')?.focus();
  }
}
function hint() {
  const index = state.selected;
  if (!state.hints.has(index)) {
    state.hints.add(index);
    state.errors++;
  }
  const target = $('[data-slot="' + index + '"]');
  target.className = 'hint';
  feedback(kit.parts[index].tip + ' Try spot ' + target.textContent + '.', 'good');
}
function place(i) {
  if (state.mode !== 'build' || state.placed.has(i)) return;
  if (i !== state.selected) {
    state.errors++;
    feedback('Try again. ' + kit.parts[state.selected].tip, 'wrong');
    const target = $('[data-slot="' + i + '"]');
    target.classList.remove('miss');
    void target.offsetWidth;
    target.classList.add('miss');
    return;
  }
  const keyboard = document.activeElement.matches(':focus-visible');
  state.placed.add(i);
  viewer?.place(i);
  $('[data-slot="' + i + '"]').remove();
  const count = state.placed.size;
  if (count === kit.parts.length) {
    state.stars = state.errors === 0 ? 3 : state.errors < 4 ? 2 : 1;
    scores[kit.id] = Math.max(scores[kit.id] || 0, state.stars);
    try {
      localStorage.setItem(memory, JSON.stringify(scores));
    } catch {}
    directory();
    test(true);
    return;
  }
  progress();
  updatePreview();
  const next = state.order.find((p) => !state.placed.has(p));
  pick(next);
  feedback(kit.parts[i].name + ' placed. Now fit the ' + kit.parts[next].name + '.', 'good');
  if (keyboard) targets.querySelector('button')?.focus({ preventScroll: true });
}
function progress() {
  $('#counter').textContent = state.placed.size + ' / ' + kit.parts.length;
  $('#bar').style.setProperty('--progress', (state.placed.size / kit.parts.length) * 100 + '%');
}
function addTargets() {
  for (let n = 0; n < kit.parts.length; n++) {
    const i = state.sockets[n];
    if (state.placed.has(i)) continue;
    const slot = document.createElement('button');
    slot.dataset.slot = i;
    slot.textContent = n + 1;
    slot.setAttribute('aria-label', 'Spot ' + (n + 1) + '. ' + kit.parts[i].tip);
    slot.onclick = () => place(i);
    targets.append(slot);
  }
}
function position(project, w, h) {
  projectPoint = project;
  // Keep all touch targets reachable when the model rotates edge-on.
  const clamp = (n, limit) => Math.min(Math.max(23, n), limit - 23);
  const placed = [];
  const gap = 44;
  for (const slot of targets.children) {
    const [a, b] = project(kit.parts[+slot.dataset.slot].at, +slot.dataset.slot);
    let x = clamp(a, w),
      y = clamp(b, h);
    for (let k = 0; k < 80 && placed.some(([u, v]) => Math.hypot(x - u, y - v) < gap); k++) {
      const r = gap * (1 + Math.floor(k / 12));
      x = clamp(a + r * Math.cos((k * Math.PI) / 6), w);
      y = clamp(b + r * Math.sin((k * Math.PI) / 6), h);
    }
    placed.push([x, y]);
    slot.style.left = x + 'px';
    slot.style.top = y + 'px';
  }
  if (signal && kit.lamp) {
    const [x, y] = project(kit.lamp);
    $('#signal').style.cssText = 'left:' + x + 'px;top:' + y + 'px';
  }
}
function flat() {
  if (viewer || !kit) return;
  const w = scene.clientWidth,
    h = scene.clientHeight;
  const width = Math.min(w * 0.9, h * 1.22 * 0.9),
    height = width / 1.22;
  position(
    (coords, i) => {
      const [x, y] = i === undefined ? kit.lampFlat : kit.parts[i].flat;
      return [w / 2 + (x / 100 - 0.5) * width, h / 2 + (y / 100 - 0.5) * height];
    },
    w,
    h,
  );
}
function positionNow() {
  if (!viewer) flat();
  else if (projectPoint) position(projectPoint, scene.clientWidth, scene.clientHeight);
}
function read(value) {
  state.value = value;
  const t = kit.test;
  const on = t ? t.success(value) : value === 1;
  $('#value').textContent = value + (t?.unit || '');
  $('#readout').textContent = t ? (on ? t.yes : t.no) : on ? 'LED on' : 'LED off';
  $('#readout').className = on ? 'active' : '';
  $('#power').textContent = on ? 'Switch off LED' : 'Switch on LED';
  $('#power').setAttribute('aria-pressed', on);
  $('#range').setAttribute('aria-valuetext', $('#value').textContent);
  viewer?.test(value);
  signal = on && !!kit.lamp;
  $('#signal').hidden = !signal;
  $('#signal').className = kit.id === 'alarm' ? 'red' : '';
  positionNow();
}
function nextProject() {
  const current = kits.indexOf(kit);
  return [...kits.slice(current + 1), ...kits.slice(0, current)].find((k) => !scores[k.id]);
}
function panel() {
  const { mode } = state;
  const building = mode === 'build',
    info = mode === 'inspect';
  const testing = !building && !info;
  document.body.dataset.mode = mode;
  inspected = -1;
  signal = false;
  targets.replaceChildren();
  $('#signal').hidden = true;
  $('#explode').hidden = !viewer || !info;
  $('#explode').setAttribute('aria-pressed', 'false');
  viewer?.explode(false);
  viewer?.inspect(-1);
  viewer?.show(building ? state.placed : null);
  viewer?.test(kit.test?.initial ?? 0);
  $('#test').hidden = !testing;
  $('#parts').hidden = testing;
  $('#bar').hidden = !building;
  $('#counter').textContent = info ? '05 parts' : '';
  feedback();
  if (!testing) updatePreview();
  if (info) {
    $('#panelTitle').textContent = 'Assembly';
    $('#description').textContent = kit.summary;
    label('Start build ' + icon('arrow'), icon('play') + 'Test model');
  } else if (building) {
    $('#panelTitle').textContent = 'Place the parts';
    $('#description').textContent =
      'Select a part, then tap its numbered spot. Earn three stars with no hints or misses.';
    label('Show hint', 'Exit build');
    addTargets();
    progress();
    pick(state.selected);
    positionNow();
  } else {
    const t = kit.test;
    const done = mode === 'complete';
    $('#panelTitle').textContent = done ? 'Build complete' : 'Test model';
    $('#stars').hidden = !done;
    if (done) {
      if (!nextProject()) {
        const total = Object.values(scores).reduce((sum, value) => sum + value, 0);
        feedback('All five builds complete. Best total of ' + total + ' out of 15 stars.', 'good');
      }
      $('#stars').innerHTML =
        '<span aria-hidden="true">' +
        '★'.repeat(state.stars) +
        '<span>' +
        '★'.repeat(3 - state.stars) +
        '</span></span> ' +
        state.stars +
        ' of 3 stars';
    }
    $('#description').textContent =
      t?.help || 'Toggle the signal to check the onboard LED. Look for a green light on the board.';
    $('#sensor').hidden = !t;
    $('#power').hidden = !!t;
    if (t) {
      $('#inputName').textContent = t.label;
      Object.assign($('#range'), { min: t.min, max: t.max, value: state.value });
    }
    read(state.value);
    label(
      (done ? (nextProject() ? 'Next project' : 'Build again') : 'Start build') + ' ' + icon('arrow'),
      'Back to model',
    );
  }
}
function change(mode) {
  state.mode = mode;
  panel();
  $('#panelTitle').focus({ preventScroll: true });
  if (matchMedia('(max-width: 740px)').matches) window.scrollTo(0, 0);
}
function shuffledIndices() {
  const list = kit.parts.map((_, i) => i);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = list[i];
    list[i] = list[j];
    list[j] = temp;
  }
  return list;
}
function start() {
  state.placed = new Set();
  state.order = shuffledIndices();
  state.sockets = shuffledIndices();
  state.selected = state.order[0];
  state.errors = 0;
  state.hints = new Set();
  viewer?.reset();
  change('build');
}
function test(done = false) {
  state.value = kit.test?.initial ?? 0;
  viewer?.reset();
  change(done ? 'complete' : 'test');
}
$('#primary').onclick = () => {
  if (state.mode === 'build') hint();
  else if (state.mode === 'complete' && nextProject()) location.hash = nextProject().id;
  else start();
};
$('#secondary').onclick = () => (state.mode === 'inspect' ? test() : change('inspect'));
$('#range').oninput = (e) => read(+e.target.value);
$('#power').onclick = () => read(1 - state.value);
$('#home').onclick = () => viewer?.reset();
$('#in').onclick = () => viewer?.scale(1.15);
$('#out').onclick = () => viewer?.scale(1 / 1.15);
$('#explode').onclick = (e) => {
  const next = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', next);
  viewer?.explode(next);
};
function usePreview() {
  viewer = null;
  canvas.hidden = true;
  $('#views').hidden = true;
  $('#preview').hidden = false;
  $('#drag').textContent = '2D preview · WebGL unavailable';
  document.body.classList.add('flat');
  new ResizeObserver(flat).observe(scene);
  panel();
}
async function init() {
  window.addEventListener('hashchange', navigate);
  navigate();
  try {
    if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) throw new Error('WebGL unavailable');
    const { createViewer } = await import('./viewer.js');
    canvas.hidden = false;
    viewer = createViewer(canvas, position);
    viewer.setModel(kit.id);
    $('#preview').hidden = true;
    panel();
    canvas.addEventListener('webglcontextlost', usePreview, { once: true });
  } catch (error) {
    console.warn('Using a static model preview.', error);
    usePreview();
  }
}
init();
