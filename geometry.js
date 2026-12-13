// Orthographic figures. Render on input only, with a lighter mesh while dragging.
(() => {
  const canvas = document.getElementById('universe-canvas');
  const g = canvas.getContext('2d');
  if (!g) return;
  const { sin, cos, hypot, PI } = Math,
    TAU = PI * 2;
  const names = ['Trefoil knot', 'Spiral galaxy', 'Wave field'];
  let figure = 0,
    ax = 0.16,
    ay = 0.35,
    az = -0.29,
    frame = 0,
    drag = null;
  const centers = Array.from({ length: 384 }, (_, i) => {
    const t = (i / 384) * TAU;
    return [sin(t) + 2 * sin(2 * t), cos(t) - 2 * cos(2 * t), -1.12 * sin(3 * t)];
  });
  function rotate([x, y, z]) {
    [y, z] = [y * cos(ax) - z * sin(ax), z * cos(ax) + y * sin(ax)];
    [x, z] = [x * cos(ay) - z * sin(ay), z * cos(ay) + x * sin(ay)];
    return [x * cos(az) - y * sin(az), y * cos(az) + x * sin(az), z];
  }
  // Project each tube cross-section onto two axes perpendicular to the tangent.
  // The visible half faces the viewer. Increase the ink near the other strands.
  function knot(ink, paper) {
    const coarse = !!drag,
      step = coarse ? 2 : 1,
      M = coarse ? 16 : 48,
      r = 0.745;
    const path = centers.map(rotate),
      N = path.length,
      rings = [];
    for (let i = 0; i < N; i += step) {
      const [x, y, z] = path[i],
        v = path[(i + 1) % N].map((q, k) => q - path[(i + N - 1) % N][k]),
        l = hypot(...v),
        [a, b, d] = v.map((q) => q / l),
        p = hypot(a, b) || 1;
      const ring = [];
      for (let j = 0; j <= M; j++) {
        const h = (j / M) * PI,
          X = (b * cos(h) - a * d * sin(h)) / p,
          Y = (-a * cos(h) - b * d * sin(h)) / p,
          Z = p * sin(h);
        const px = x + r * X,
          py = y + r * Y,
          pz = z + r * Z;
        let dist = 4;
        if (!coarse)
          for (let k = 40; k < N - 39; k += 9) {
            const q = path[(i + k) % N],
              dd = (q[0] - px) ** 2 + (q[1] - py) ** 2 + (q[2] - pz) ** 2;
            if (dd < dist) dist = dd;
          }
        ring.push([px, py, -0.55 * X - 0.67 * Y + 0.32 * Z - (2 - Math.sqrt(dist)) * 1.04]);
      }
      rings.push({ ring, z, i: i / step });
    }
    // Paint from back to front to resolve the knot crossings.
    g.lineJoin = g.lineCap = 'round';
    for (const { ring, i } of [...rings].sort((a, b) => a.z - b.z)) {
      const next = rings[(i + 1) % rings.length].ring;
      g.fillStyle = g.strokeStyle = paper;
      g.lineWidth = 0.009;
      g.beginPath();
      for (const [x, y] of ring) g.lineTo(x, y);
      for (let j = M; j >= 0; j--) g.lineTo(next[j][0], next[j][1]);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = ink;
      for (let j = 0; j < M; j += 4) {
        g.lineWidth = 0.014 + 0.031 * Math.pow(1 - ring[j + 2][2], 1.5);
        g.beginPath();
        for (let k = j; k <= j + 4; k++) g.lineTo(ring[k][0], ring[k][1]);
        g.stroke();
      }
      g.lineWidth = coarse ? 0.017 : 0.011;
      g.beginPath();
      for (let j = 0; j <= M; j += 2) {
        g.moveTo(ring[j][0], ring[j][1]);
        g.lineTo(next[j][0], next[j][1]);
      }
      g.stroke();
    }
  }
  function galaxy() {
    let seed = 33;
    const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296 - 0.5;
    for (let i = 0; i < 6200; i++) {
      const r = Math.pow(rnd() + 0.5, 0.8),
        a = ((i % 4) * PI) / 2 + r * 5 + rnd() * 0.75;
      const [x, y, z] = rotate([
        3.65 * r * cos(a) + rnd() * 0.22,
        3.65 * r * sin(a) + rnd() * 0.22,
        rnd() * (1.4 - r),
      ]);
      g.beginPath();
      g.arc(x, y, 0.011 + (0.5 + rnd()) * 0.022 + z * 0.002, 0, TAU);
      g.fill();
    }
  }
  function wave() {
    g.lineWidth = 0.016;
    for (let j = -36; j <= 36; j++) {
      g.beginPath();
      for (let i = -50; i <= 50; i++) {
        const u = i * 0.062,
          v = j * 0.077,
          [x, y] = rotate([u, v, 0.82 * sin(1.7 * u + v) * cos(0.9 * v)]);
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  function draw() {
    frame = 0;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2.5, Math.max(1.5, window.devicePixelRatio));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const style = getComputedStyle(canvas),
      ink = style.getPropertyValue('--ink-red'),
      paper = style.getPropertyValue('--paper');
    const scale = Math.min(canvas.width / 8.85, canvas.height / (figure === 2 ? 8.9 : 7.17));
    g.setTransform(scale, 0, 0, scale * 0.91, canvas.width / 2, canvas.height * (figure === 0 ? 0.52 : 0.5));
    g.fillStyle = g.strokeStyle = ink;
    [knot, galaxy, wave][figure](ink, paper);
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function show(n) {
    figure = (n + 3) % 3;
    [ax, ay, az] = [
      [0.16, 0.35, -0.29],
      [0.66, 0, -0.4],
      [0.94, 0.1, 0.14],
    ][figure];
    document.querySelector('#shape-name').innerHTML = '<b>Fig. 0' + (figure + 1) + '</b> — ' + names[figure];
    canvas.setAttribute(
      'aria-label',
      '3D ' + names[figure] + '. Drag or use arrow keys to rotate. Enter changes the figure.',
    );
    request();
  }
  document.querySelector('#previous-figure').onclick = () => show(figure - 1);
  document.querySelector('#next-figure').onclick = () => show(figure + 1);
  canvas.onkeydown = (e) => {
    const dir = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (e.key === 'Enter') show(figure + 1);
    if (!dir) return;
    e.preventDefault();
    ax += dir[0] * 0.15;
    ay += dir[1] * 0.15;
    request();
  };
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = e;
  };
  canvas.onpointermove = (e) => {
    if (drag?.pointerId !== e.pointerId) return;
    ax -= (e.clientY - drag.clientY) * 0.009;
    ay += (e.clientX - drag.clientX) * 0.009;
    drag = e;
    request();
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    request();
  };
  new ResizeObserver(request).observe(canvas);
  new MutationObserver(request).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  document.addEventListener('galaxy', () => show(1));
})();
