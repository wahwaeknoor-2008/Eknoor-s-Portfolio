// An inclined stellar disk and three-dimensional particle fields, all in local coordinates.
(() => {
  const canvas = document.querySelector('#universe-canvas'),
    ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { PI, sin, cos, log, sqrt } = Math,
    tau = 2 * PI;
  const spin = document.querySelector('#spin'),
    label = document.querySelector('#shape-name');
  const disk = new Image();
  disk.src = 'images/spiral.webp';
  const root = document.documentElement,
    reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const names = ['Galaxy', 'Torus knot', 'Wave'];
  const orientations = [
    [1.01, -0.49, 0.22],
    [0.35, 0.36, -0.35],
    [1.06, -0.34, 0.08],
  ];
  let figure = 0,
    [tilt, roll, angle] = orientations[0],
    drag = null,
    paused = false,
    visible = false;
  let frame = 0,
    last = 0,
    w,
    h,
    dpr;
  const mobileWidth = matchMedia('(max-width:680px)');
  let seed = 688;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const gaussian = () => sqrt(-2 * log(1 - random())) * cos(tau * random());
  const sky = Array.from({ length: 840 }, () => [random(), random(), 0.25 + random() ** 7 * 1.22]);
  const galaxy = [],
    knot = [],
    wave = [];
  for (let i = 0; i < 2200; i++) {
    const r = random() ** 0.88,
      theta =
        4.42 * log(1 + 4 * r) -
        4 +
        PI * (i % 2) +
        (i % 6 ? 0 : PI / 2) +
        gaussian() * (0.18 + random() * 0.48);
    galaxy.push([
      r * cos(theta),
      r * sin(theta),
      gaussian() * (0.032 + 0.048 * (1 - r)),
      (0.61 + random() ** 8 * 2.15) * (1 - r ** 4),
    ]);
  }
  for (let i = 0; i < 184; i++) {
    const t = (i * tau) / 184;
    for (let j = 0; j < 36; j++) {
      const v = (j * tau) / 36 + t * 2;
      const radius = 0.74 + 0.21 * cos(3 * t) + 0.16 * cos(v);
      knot.push([
        radius * cos(2 * t),
        radius * sin(2 * t),
        0.35 * sin(3 * t) + 0.16 * sin(v),
        1.08 + 0.48 * cos(v),
      ]);
    }
  }
  for (let i = 0; i <= 100; i++)
    for (let j = 0; j <= 54; j++) {
      const x = (i - 50) / 50,
        y = (j - 27) / 36;
      wave.push([x, y, 0.26 * sin(x * 6 + y * 4) * cos(3 * y), 1.1 + 0.56 * sin(4 * x + 2 * y)]);
    }
  // A small atlas of antialiased stars, shared across frames.
  function star(color) {
    const image = document.createElement('canvas');
    image.width = image.height = 48;
    const g = image.getContext('2d'),
      gradient = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    for (const [pos, alpha] of [
      [0, 'ff'],
      [0.14, 'ff'],
      [0.23, '93'],
      [0.36, '30'],
      [1, '00'],
    ])
      gradient.addColorStop(pos, color + alpha);
    g.fillStyle = gradient;
    g.fillRect(0, 0, 48, 48);
    return image;
  }
  const colors = ['#a5ffdf', '#e3ffff', '#8cd9ff', '#6f91ad'].map(star);
  function field(points, scale, ct, st, ca, sa) {
    const unit = Math.max(0.76, Math.min(1.3, scale / 365)) * (figure === 0 ? 1 : 1.42);
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        x = p[0] * ca - p[1] * sa,
        v = p[0] * sa + p[1] * ca,
        y = v * ct - p[2] * st,
        z = v * st + p[2] * ct;
      const d = p[3] * unit * (3.3 + 1.05 * z);
      if (d < 0.8) continue;
      ctx.drawImage(colors[i % 4], x * scale - d / 2, y * scale - d / 2, d, d);
    }
  }
  const skyImage = document.createElement('canvas');
  function background() {
    skyImage.width = canvas.width;
    skyImage.height = canvas.height;
    const space = skyImage.getContext('2d');
    space.scale(dpr, dpr);
    space.fillStyle = root.dataset.theme === 'dark' ? '#090d12' : '#000';
    space.fillRect(0, 0, w + 1, h + 1);
    for (let i = 0; i < sky.length; i++) {
      const p = sky[i],
        d = p[2] * 3;
      space.drawImage(colors[i % 4], p[0] * w, p[1] * h, d, d);
    }
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(skyImage, 0, 0, w, h);
    const mobile = mobileWidth.matches;
    const scale = mobile ? w * 0.55 : Math.min(w * 0.399, h * 0.75);
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(mobile ? w * 0.5 : w * 0.573, mobile ? h * 0.49 : h * 0.453);
    ctx.rotate(roll);
    const ct = cos(tilt),
      st = sin(tilt),
      ca = cos(angle),
      sa = sin(angle);
    if (figure === 0 && disk.naturalWidth) {
      ctx.save();
      ctx.scale(1, ct);
      ctx.rotate(angle);
      ctx.drawImage(disk, -scale, -scale, 2 * scale, 2 * scale);
      ctx.restore();
    }
    field(
      [galaxy, knot, wave][figure],
      scale * (figure === 0 ? 1 : figure === 1 ? 0.62 : 0.73),
      ct,
      st,
      ca,
      sa,
    );
  }
  function animate(now) {
    frame = 0;
    if (!visible || document.hidden || !w) return;
    const playing = !paused && !drag && root.dataset.motion !== 'off' && !reduced.matches;
    const dt = now - last;
    if (!last || dt >= 40 || !playing) {
      if (playing && last) angle += Math.min(64, dt) * 0.000064;
      draw();
      last = now;
    }
    if (playing) frame = requestAnimationFrame(animate);
  }
  function refresh() {
    last = 0;
    if (!frame) frame = requestAnimationFrame(animate);
  }
  function controls() {
    const off = root.dataset.motion === 'off' || reduced.matches;
    spin.hidden = off;
    spin.title = paused ? 'Resume rotation' : 'Pause rotation';
    spin.setAttribute('aria-label', spin.title);
    spin.querySelector('path').setAttribute('d', paused ? 'M6 4v16l13-8z' : 'M8 5v14m8-14v14');
    refresh();
  }
  function show(index) {
    figure = (index + names.length) % names.length;
    [tilt, roll, angle] = orientations[figure];
    label.textContent = names[figure];
    canvas.setAttribute(
      'aria-label',
      '3D ' + names[figure] + '. Drag or use arrow keys to rotate. Enter changes the figure.',
    );
    refresh();
  }
  spin.onclick = () => {
    paused = !paused;
    controls();
  };
  document.querySelector('#previous-figure').onclick = () => show(figure - 1);
  document.querySelector('#next-figure').onclick = () => show(figure + 1);
  function turn(x, y) {
    angle += x;
    tilt = Math.max(-1.46, Math.min(1.46, tilt + y));
    refresh();
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'Enter') show(figure + 1);
    const delta = { ArrowLeft: [-0.18, 0], ArrowRight: [0.18, 0], ArrowUp: [0, -0.18], ArrowDown: [0, 0.18] }[
      e.key
    ];
    if (delta) {
      e.preventDefault();
      turn(...delta);
    }
  };
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = e;
  };
  canvas.onpointermove = (e) => {
    if (drag?.pointerId !== e.pointerId) return;
    turn((e.clientX - drag.clientX) * 0.009, (e.clientY - drag.clientY) * 0.007);
    drag = e;
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    refresh();
  };
  disk.onload = refresh;
  new ResizeObserver(() => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    background();
    refresh();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(canvas);
  new MutationObserver(() => {
    if (w) background();
    controls();
  }).observe(root, { attributes: true, attributeFilter: ['data-motion', 'data-theme'] });
  document.addEventListener('visibilitychange', refresh);
  document.addEventListener('galaxy', () => show(0));
  controls();
})();
