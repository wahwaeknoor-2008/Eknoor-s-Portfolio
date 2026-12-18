// Pixel art, screen programs and one-button game. No timers run outside this module's draw calls.
const orange = '#ff792b',
  honey = '#ffaf4a',
  vanilla = '#fff1bf',
  shadow = '#d04518',
  black = '#271d23';
const colors = { o: orange, h: honey, c: vanilla, s: shadow, b: black, p: '#ffb085' };
const head = [
  '..oo.............oo..',
  '..oho...........oho..',
  '..ohho.........ohho..',
  '..ohphooooooooohpho..',
  '..ophhoosooosoohhpo..',
  '.oohhooosooosooohhoo.',
  '.ooohooosooosooohooo.',
  '.ooooooooooooooooooo.',
  'ooooooooooooooooooooo',
  'oosooooooooooooooosoo',
  'ossooooooooooooooosso',
  'oooooooocccccoooooooo',
  'oooppoocccccccooppooo',
  '.ooooocccbbbcccooooo.',
  '..ooccccccbccccccoo..',
  '...occccbbcbbccccoo..',
  '.....ccccccccccc.....',
];
const body = [
  '..ooooooooooooo..',
  '.ooooocccccooooo.',
  '.oooocccccccoooo.',
  '.oooocccccccoooo.',
  '.oooocccccccoooo.',
  'ooooocccccccooooo',
  'osooscccccccsooso',
  'ccccc.......ccccc',
];
const heart = ['.oo.oo.', 'ooooooo', 'ooooooo', '.ooooo.', '..ooo..', '...o...'];
export function displayPrograms(canvas, projects) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const W = 640,
    H = 480;
  canvas.width = W;
  canvas.height = H;
  let last = 0,
    mode = 'cat',
    love = 0,
    project = 0,
    score = 0,
    best = 0;
  let playing = false,
    ended = false,
    px = 0,
    py = 0,
    jump = 0,
    velocity = 0,
    obstacle = 650;
  const background = ctx.createRadialGradient(335, 220, 15, 330, 224, 409);
  background.addColorStop(0, '#292e33');
  background.addColorStop(0.73, '#171b20');
  background.addColorStop(1, '#050709');
  const reflection = ctx.createLinearGradient(0, 0, 128, 427);
  reflection.addColorStop(0, 'rgba(230,237,255,.20)');
  reflection.addColorStop(0.3, 'rgba(230,230,245,.025)');
  reflection.addColorStop(0.75, 'rgba(205,196,221,0)');
  reflection.addColorStop(1, 'rgba(180,169,156,.09)');
  const vignette = ctx.createRadialGradient(320, 238, 150, 320, 238, 371);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.81, 'rgba(0,0,0,.07)');
  vignette.addColorStop(1, 'rgba(0,0,0,.52)');
  function rect(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function paint(shape, x, y, s) {
    shape.forEach((line, j) => {
      for (let i = 0; i < line.length; i++) {
        if (colors[line[i]]) rect(x + i * s, y + j * s, s, s, colors[line[i]]);
      }
    });
  }
  function cat(x, y, s, blink, blush, wave) {
    for (let i = 0; i < 10; i++) {
      const dx = i < 5 ? i : 4 + Math.round(Math.sin(i * 0.57 + wave));
      rect(
        x + (17 + dx) * s,
        y + (22 - Math.max(i - 3, 0)) * s,
        s * 3,
        s * 3,
        i >= 8 ? vanilla : i % 4 === 2 ? shadow : orange,
      );
    }
    paint(body, x + s * 2, y + s * 17, s);
    paint(head, x, y, s);
    for (const i of [5, 14]) {
      const a = x + (i + px * 0.55) * s,
        b = y + (8 + py * 0.45) * s;
      if (blush) {
        rect(a, b + s, s * 2, s, black);
        rect(a - s, b + s * 2, s, s, black);
        rect(a + 2 * s, b + s * 2, s, s, black);
      } else if (blink) rect(a - s, b + 2 * s, 4 * s, s, black);
      else {
        rect(a, b, s * 2, s * 4, black);
        rect(a, b, s, s, vanilla);
      }
    }
    if (blush) paint(heart, x + 7 * s, y + 17 * s, s);
  }
  function sparkle(x, y, n, c) {
    rect(x - n / 2, y - n * 2.5, n, n * 5, c);
    rect(x - n * 2.5, y - n / 2, n * 5, n, c);
    rect(x - n, y - n, n * 2, n * 2, c);
  }
  function word(str, x, y, size, color = vanilla) {
    ctx.fillStyle = color;
    ctx.font = 'bold ' + size + 'px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(str, x, y);
  }
  function friend(t, still) {
    let cuddle = t < love;
    const phase = still ? 0 : t * 0.003;
    [
      [91, 138],
      [544, 78],
      [175, 342],
      [504, 316],
      [404, 62],
      [113, 240],
      [433, 386],
      [212, 90],
      [566, 189],
    ].forEach(([x, y], i) => {
      sparkle(
        x,
        y,
        Math.max(2, Math.round((i % 3 === 0 ? 9 : i % 3 === 1 ? 6 : 3) + 2 * Math.sin(phase + i))),
        i % 3 === 2 ? honey : vanilla,
      );
    });
    const x = 179,
      y = 80 + (still ? 0 : Math.round(5 * Math.sin(phase)));
    if (cuddle) {
      paint(heart, 436, 86 - (still ? 0 : (1 - (love - t) / 1200) * 34), 11);
      paint(heart, 107, 231, 7);
    }
    cat(x, y, 13, !still && t % 4460 > 4260, cuddle, phase);
  }
  function arcade(t, dt) {
    // Position is measured from the floor. Integration is independent of the display refresh.
    if (playing) {
      jump += velocity * dt - 1170 * dt * dt;
      velocity -= 2340 * dt;
      if (jump <= 0) {
        jump = velocity = 0;
      }
      obstacle -= (275 + Math.min(200, score * 17)) * dt;
      if (obstacle < 171 && obstacle + 34 > 101 && jump < 59) {
        playing = false;
        ended = true;
        best = Math.max(best, score);
      }
      if (obstacle < -60) {
        score++;
        obstacle = 615 + Math.random() * 118;
      }
    }
    word('CAT HOP', 320, 90, 51, orange);
    word('SCORE ' + score + '     BEST ' + best, 320, 139, 25);
    for (let i = 0; i < 20; i++) rect(i * 34, 358, 24, 6, honey);
    cat(90, 253 - jump, 4, false, false, t * 0.007);
    const ox = playing || ended ? obstacle : 473;
    for (let i = 0; i < 6; i++) rect(ox + i * 3, 296 + i * 10, 36 - i * 6, 10, i === 2 ? orange : vanilla);
    if (ended) word('AGAIN?  PRESS SPACE', 320, 220, 26);
    word(playing ? 'TAP TO JUMP' : ended ? 'TAP TO RESTART' : 'TAP TO START', 320, 423, 28, honey);
  }
  function reel() {
    const p = projects[project];
    word('WORK   ' + String(project + 1).padStart(2, '0') + ' / ' + projects.length, 320, 86, 27, orange);
    rect(67, 113, 506, 3, '#877968');
    const name = p.name.toUpperCase();
    word(name, 320, 236, Math.min(78, Math.floor(830 / name.length)), vanilla);
    word(p.kind.toUpperCase(), 320, 299, 26, honey);
    word('TAP TO OPEN', 320, 393, 30, orange);
  }
  function draw(t, still) {
    const dt = Math.max(0, Math.min(0.05, (t - last) * 0.001));
    last = t;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, W, H);
    if (mode === 'cat') friend(t, still);
    if (mode === 'arcade') arcade(t, dt);
    if (mode === 'work') reel();
    for (let y = 1; y < H; y += 5) rect(0, y, W, 1.5, 'rgba(9,8,18,.25)');
    ctx.fillStyle = reflection;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(248,249,255,.033)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(430, 0);
    ctx.lineTo(0, 291);
    ctx.fill();
  }
  return {
    draw,
    get running() {
      return playing;
    },
    get ended() {
      return ended;
    },
    get current() {
      return projects[project];
    },
    get mode() {
      return mode;
    },
    change(name) {
      mode = name;
      playing = ended = false;
      love = 0;
    },
    next(dir) {
      project = (project + dir + projects.length) % projects.length;
    },
    look(x, y) {
      px = x;
      py = y;
    },
    action() {
      if (mode === 'cat') love = performance.now() + 1200;
      if (mode === 'work') location.href = projects[project].url;
      if (mode === 'arcade') {
        if (!playing) {
          playing = true;
          ended = false;
          obstacle = 530;
          jump = score = velocity = 0;
          last = performance.now();
        } else if (jump === 0) velocity = 710;
      }
    },
  };
}
