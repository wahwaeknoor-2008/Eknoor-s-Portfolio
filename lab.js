// Browser simulations, technology graph, chronology and portfolio dialogs.
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s),
    $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const demos = $('#mv-demo');
  if (!demos) return;
  const projects = $$('.panel').map((p) => ({
    id: p.id.replace('panel-', ''),
    title: $('h3', p).textContent.trim(),
    desc: $('.panel-sum', p).textContent,
    meta: $('.panel-meta', p).textContent.trim(),
    tags: $$('.tech li', p).map((t) => t.textContent),
    url: $('.links a', p).getAttribute('href'),
  }));
  const byId = (id) => projects.find((p) => p.id === id);
  const motion = () =>
    document.documentElement.dataset.motion !== 'off' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tried = new Set();
  let cleanup = () => {},
    active = '';
  const recordTry = (message) => {
    tried.add(active);
    $('#mv-progress').textContent = `${tried.size} of 5 tried`;
    $('#mv-status').textContent = message + (tried.size === 5 ? ' · ALL EXPERIMENTS COMPLETE' : '');
  };
  const controls = (title, desc, markup) => {
    demos.innerHTML = `<p class="mv-eyebrow">Simulation</p><h3>${title}</h3><p>${desc}</p><div class="mv-demo-body">${markup}</div>`;
    return demos;
  };
  const canvasHTML = (label) =>
    `<div class="mv-screen"><canvas width="600" height="360" tabindex="${active === 'radar' ? '-1' : '0'}" aria-label="${label}"></canvas></div>`;
  const ctxSetup = () => {
    const c = $('canvas', demos);
    return [c, c.getContext('2d')];
  };
  function grid(ctx) {
    ctx.fillStyle = '#101a24';
    ctx.fillRect(0, 0, 600, 360);
    ctx.strokeStyle = '#ffffff0b';
    ctx.lineWidth = 1;
    for (let i = 0; i < 600; i += 30) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 360);
      ctx.stroke();
    }
    for (let i = 0; i < 360; i += 30) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(600, i);
      ctx.stroke();
    }
  }
  function radar() {
    controls(
      'Arduino radar bench',
      'Change the target position and sensor range. Run a scan to see whether an obstacle is inside the detection area.',
      canvasHTML('Radar display showing target position and detection radius') +
        `<div class="mv-controls"><label>Target distance · <output id="mv-dist-o">90 cm</output><input id="mv-dist" type="range" min="10" max="180" value="90"></label><label>Target angle · <output id="mv-angle-o">45°</output><input id="mv-angle" type="range" min="0" max="180" value="45"></label><label>Sensor range · <output id="mv-range-o">120 cm</output><input id="mv-range" type="range" min="20" max="180" value="120"></label><button class="mv-action primary" id="mv-scan" type="button">Run scan</button><output id="mv-radar-result" aria-live="polite">Awaiting scan.</output></div>`,
    );
    const [c, g] = ctxSetup();
    let frame = 0,
      scan = 0,
      scanned = false;
    const draw = () => {
      grid(g);
      const d = +$('#mv-dist').value,
        a = +$('#mv-angle').value,
        r = +$('#mv-range').value;
      const X = 300,
        Y = 315,
        k = 1.45;
      g.lineWidth = 1;
      for (let i = 30; i <= 180; i += 30) {
        g.strokeStyle = '#85e4c740';
        g.beginPath();
        g.arc(X, Y, i * k, Math.PI, 2 * Math.PI);
        g.stroke();
        g.fillStyle = '#c0d9d6';
        g.font = '12px monospace';
        g.fillText(i + 'cm', X + i * k + 3, Y - 4);
      }
      g.fillStyle = '#9ef6ce15';
      g.beginPath();
      g.moveTo(X, Y);
      g.arc(X, Y, r * k, Math.PI, 2 * Math.PI);
      g.closePath();
      g.fill();
      const t = (a * Math.PI) / 180,
        x = X - Math.cos(t) * d * k,
        y = Y - Math.sin(t) * d * k;
      g.strokeStyle = '#9ef6ce44';
      g.beginPath();
      g.moveTo(X, Y);
      g.lineTo(x, y);
      g.stroke();
      if (scanned) {
        g.strokeStyle = '#9ef6ce';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(X, Y);
        g.lineTo(X - Math.cos(scan) * 180 * k, Y - Math.sin(scan) * 180 * k);
        g.stroke();
      }
      g.fillStyle = scanned ? (d <= r ? '#9ef6ce' : '#ffb985') : '#e1eeef';
      g.beginPath();
      g.arc(x, y, 7, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#9ef6ce';
      g.fillRect(X - 12, Y - 4, 24, 12);
      g.font = '13px monospace';
      g.fillText('SIMULATED ULTRASONIC SENSOR', 20, 25);
    };
    const read = () => {
      for (const [id, s] of [
        ['dist', ' cm'],
        ['angle', '°'],
        ['range', ' cm'],
      ])
        $('#mv-' + id + '-o').textContent = $('#mv-' + id).value + s;
      scanned = false;
      cancelAnimationFrame(frame);
      $('#mv-radar-result').textContent = 'Parameters changed. Run a new scan.';
      draw();
    };
    $$('input', demos).forEach((x) => x.addEventListener('input', read));
    $('#mv-scan').onclick = () => {
      cancelAnimationFrame(frame);
      scanned = true;
      const a = (+$('#mv-angle').value * Math.PI) / 180,
        d = +$('#mv-dist').value,
        r = +$('#mv-range').value;
      const finish = () => {
        scan = a;
        draw();
        $('#mv-radar-result').textContent = d <= r ? `DETECTED · ${d} cm` : `OUT OF RANGE · ${d} cm`;
        recordTry('RADAR / scan complete');
      };
      if (!motion()) {
        finish();
        return;
      }
      const start = performance.now();
      const tick = (n) => {
        const p = Math.min((n - start) / 750, 1);
        scan = p * a;
        draw();
        if (p < 1) frame = requestAnimationFrame(tick);
        else finish();
      };
      frame = requestAnimationFrame(tick);
    };
    draw();
    cleanup = () => cancelAnimationFrame(frame);
  }
  function air() {
    controls(
      'AirTouch interaction bench',
      'Move the virtual cursor with your mouse, finger or arrow keys. Select each target in order to simulate a pinch.',
      canvasHTML('Virtual cursor target game. Use arrow keys to move and Enter to select.') +
        `<div class="mv-controls"><div class="mv-eyebrow">CURSOR / SELECT</div><output id="mv-air-score" aria-live="polite">0 / 5 targets</output><button class="mv-action primary" id="mv-pinch" type="button">Simulate pinch</button><button class="mv-action" id="mv-air-reset" type="button">Reset targets</button><a class="mv-action" href="https://air-touch-alpha.vercel.app/" target="_blank" rel="noopener">Live AirTouch demo ↗</a><p>Keyboard: arrows to move, Enter to select. Mouse or touch: tap a target.</p></div>`,
    );
    const [c, g] = ctxSetup();
    let x = 300,
      y = 180,
      i = 0;
    const targets = [
      [130, 95],
      [460, 245],
      [300, 80],
      [125, 260],
      [480, 90],
    ];
    function draw() {
      grid(g);
      targets.forEach(([a, b], j) => {
        g.strokeStyle = j < i ? '#9ef6ce' : j === i ? '#9ef6ce' : '#8391a6';
        g.lineWidth = j === i ? 3 : 1;
        g.beginPath();
        g.arc(a, b, 29, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = j < i ? '#9ef6ce' : '#bac7d6';
        g.font = '15px monospace';
        g.fillText(j < i ? '✓' : String(j + 1), a - 5, b + 5);
      });
      g.strokeStyle = '#ffb985';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, 13, 0, Math.PI * 2);
      g.moveTo(x - 19, y);
      g.lineTo(x + 19, y);
      g.moveTo(x, y - 19);
      g.lineTo(x, y + 19);
      g.stroke();
      g.fillStyle = '#9ef6ce';
      g.font = '13px monospace';
      g.fillText('POINTER / ' + Math.round(x) + ', ' + Math.round(y), 18, 24);
    }
    function select() {
      if (i < 5 && Math.hypot(x - targets[i][0], y - targets[i][1]) <= 34) {
        i++;
        $('#mv-air-score').textContent = `${i} / 5 targets${i === 5 ? ' · COMPLETE' : ''}`;
        recordTry(i === 5 ? 'AIRTOUCH / all targets selected' : 'AIRTOUCH / target selected');
      } else $('#mv-status').textContent = 'AIRTOUCH / move to the highlighted target';
      draw();
    }
    function move(e) {
      const r = c.getBoundingClientRect();
      x = Math.max(0, Math.min(600, ((e.clientX - r.left) * 600) / r.width));
      y = Math.max(0, Math.min(360, ((e.clientY - r.top) * 360) / r.height));
      draw();
    }
    c.onpointermove = move;
    c.onpointerdown = (e) => {
      move(e);
      select();
    };
    c.onkeydown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        if (e.key === 'Enter' || e.key === ' ') select();
        else {
          x = Math.max(0, Math.min(600, x + (e.key === 'ArrowLeft' ? -15 : e.key === 'ArrowRight' ? 15 : 0)));
          y = Math.max(0, Math.min(360, y + (e.key === 'ArrowUp' ? -15 : e.key === 'ArrowDown' ? 15 : 0)));
          draw();
        }
      }
    };
    $('#mv-pinch').onclick = select;
    $('#mv-air-reset').onclick = () => {
      i = 0;
      x = 300;
      y = 180;
      $('#mv-air-score').textContent = '0 / 5 targets';
      draw();
    };
    draw();
  }
  function resume() {
    controls(
      'Keyword matching sandbox',
      'Compare two text snippets locally. The score counts exact keyword matches. It runs independently of Resumind.',
      `<div class="mv-screen"><div class="mv-match-results"><span>EXACT KEYWORD COVERAGE</span><strong id="mv-match-pct">—</strong><div class="mv-meter"><i id="mv-match-bar"></i></div><div>Matched <p id="mv-matched">Run a comparison.</p></div><div>Missing <p id="mv-missing">—</p></div></div></div><div class="mv-controls"><label>Sample résumé text<textarea id="mv-resume">Python React FastAPI Arduino Git</textarea></label><label>Target keywords (comma or space separated)<textarea id="mv-job">Python, React, SQL, Git, TypeScript</textarea></label><button type="button" class="mv-action primary" id="mv-match">Compare locally</button><p>Text stays in this browser tab.</p></div>`,
    );
    const tokens = (s) => [
      ...new Set((s.toLowerCase().match(/[a-z0-9][a-z0-9+#.-]*/g) || []).map((w) => w.replace(/\.$/, ''))),
    ];
    $('#mv-match').onclick = () => {
      const r = new Set(tokens($('#mv-resume').value)),
        j = tokens($('#mv-job').value);
      if (!j.length) {
        $('#mv-match-pct').textContent = '—';
        $('#mv-matched').textContent = 'Enter target keywords.';
        $('#mv-missing').textContent = '—';
        $('#mv-match-bar').style.width = '0%';
        return;
      }
      const m = j.filter((w) => r.has(w)),
        n = j.filter((w) => !r.has(w)),
        p = Math.round((100 * m.length) / j.length);
      $('#mv-match-pct').textContent = p + '%';
      $('#mv-match-bar').style.width = p + '%';
      $('#mv-matched').textContent = m.join(' · ') || 'None';
      $('#mv-missing').textContent = n.join(' · ') || 'None';
      recordTry('RESUMIND / comparison complete');
    };
  }
  function study() {
    controls(
      'Source retrieval sandbox',
      'Search the original project descriptions. A local keyword ranker returns an exact source excerpt, illustrating retrieval before generation. No AI model or external service is used.',
      `<div class="mv-screen"><div class="mv-source" id="mv-source"><b>SOURCE / WAITING FOR QUERY</b><p>Ask a question about the portfolio to retrieve a relevant source.</p></div></div><div class="mv-controls"><label>Search original project content<input id="mv-query" value="Arduino sensors" maxlength="200"></label><button type="button" class="mv-action primary" id="mv-retrieve">Retrieve source</button><button type="button" class="mv-action" data-query="NFC Android credential">Try NFC credentials</button><button type="button" class="mv-action" data-query="Python computer vision">Try computer vision</button><p>Matching terms are ranked in titles, tags and descriptions.</p></div>`,
    );
    const search = () => {
      const words = [
        ...new Set(
          (
            $('#mv-query')
              .value.toLowerCase()
              .match(/[a-z0-9+#]+/g) || []
          ).filter(
            (w) =>
              w.length > 1 &&
              !['the', 'what', 'how', 'does', 'with', 'about', 'and', 'for', 'is', 'in', 'my', 'a'].includes(
                w,
              ),
          ),
        ),
      ];
      const ranked = projects
        .map((p) => ({
          p,
          score: words.reduce(
            (n, w) =>
              n +
              (p.title.toLowerCase().includes(w) ? 3 : 0) +
              (p.tags.join(' ').toLowerCase().includes(w) ? 2 : 0) +
              (p.desc.toLowerCase().includes(w) ? 1 : 0),
            0,
          ),
        }))
        .sort((a, b) => b.score - a.score);
      const out = $('#mv-source');
      out.replaceChildren();
      if (!ranked[0]?.score) {
        out.append(el('b', 'NO MATCH'), el('p', 'Try a project name or technology.'));
        return;
      }
      const p = ranked[0].p;
      const a = el('a', 'View source');
      a.href = p.url;
      out.append(el('b', 'SOURCE / ' + p.title), el('p', p.desc), a);
      recordTry('RETRIEVAL / source found');
    };
    $('#mv-retrieve').onclick = search;
    $('#mv-query').onkeydown = (e) => {
      if (e.key === 'Enter') search();
    };
    $$('[data-query]', demos).forEach(
      (b) =>
        (b.onclick = () => {
          $('#mv-query').value = b.dataset.query;
          search();
        }),
    );
  }
  function bounce() {
    controls(
      'Bounce physics challenge',
      'Move the paddle to keep the ball in play. Where the ball strikes the paddle changes the angle of its next bounce.',
      canvasHTML('Bounce mini-game. Left and right arrows move the paddle. Pointer or touch moves it too.') +
        `<div class="mv-controls"><output id="mv-bounce-score" aria-live="polite">Score: 0</output><button type="button" class="mv-action primary" id="mv-game-start">Start game</button><button type="button" class="mv-action" id="mv-game-pause" disabled>Pause</button><div class="mv-command-chips"><button type="button" data-move="-1">← Left</button><button type="button" data-move="1">Right →</button></div><p>Move your mouse or finger across the field, or focus the game and use arrow keys. The game moves only after you start.</p></div>`,
    );
    const [c, g] = ctxSetup();
    let x = 300,
      y = 140,
      vx = 2.7,
      vy = 3.1,
      p = 300,
      score = 0,
      playing = false,
      started = false,
      frame = 0,
      last = 0;
    const pauseButton = $('#mv-game-pause');
    const keys = new Set();
    function draw() {
      grid(g);
      g.fillStyle = '#9ef6ce';
      g.fillRect(p - 50, 323, 100, 10);
      g.fillStyle = '#ffb985';
      g.beginPath();
      g.arc(x, y, 10, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#9ef6ce';
      g.font = '14px monospace';
      g.fillText('SCORE / ' + score, 18, 25);
      if (!playing) {
        g.fillStyle = '#101a24cf';
        g.fillRect(0, 0, 600, 360);
        g.fillStyle = '#9ef6ce';
        g.textAlign = 'center';
        g.font = '23px monospace';
        g.fillText(started ? 'PAUSED / READY' : 'READY TO BOUNCE', 300, 180);
        g.textAlign = 'left';
      }
    }
    function stop() {
      playing = false;
      pauseButton.disabled = !started;
      pauseButton.textContent = started ? 'Resume' : 'Pause';
      cancelAnimationFrame(frame);
      frame = 0;
      keys.clear();
      draw();
    }
    function step(t) {
      if (!playing) return;
      const dt = Math.min((t - last) / 16.67, 2);
      last = t;
      if (keys.has('ArrowLeft')) p -= 7 * dt;
      if (keys.has('ArrowRight')) p += 7 * dt;
      p = Math.max(50, Math.min(550, p));
      const old = y;
      x += vx * dt;
      y += vy * dt;
      if (x < 10 || x > 590) {
        x = Math.max(10, Math.min(590, x));
        vx *= -1;
      }
      if (y < 10) {
        y = 10;
        vy = Math.abs(vy);
      }
      if (vy > 0 && old <= 313 && y >= 313 && Math.abs(x - p) < 60) {
        y = 313;
        vy = -Math.min(8, Math.abs(vy) + 0.18);
        vx = Math.max(-7, Math.min(7, vx + (x - p) * 0.035));
        score++;
        $('#mv-bounce-score').textContent = 'Score: ' + score;
        recordTry('BOUNCE / collision detected');
      }
      if (y > 370) {
        started = false;
        stop();
        $('#mv-bounce-score').textContent = 'Game over · Score: ' + score;
        return;
      }
      draw();
      frame = requestAnimationFrame(step);
    }
    function start() {
      pauseButton.disabled = false;
      pauseButton.textContent = 'Pause';
      $('#mv-game-start').textContent = 'Restart';
      playing = true;
      started = true;
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
    $('#mv-game-start').onclick = () => {
      stop();
      x = 300;
      y = 140;
      vx = 2.7;
      vy = 3.1;
      p = 300;
      score = 0;
      $('#mv-bounce-score').textContent = 'Score: 0';
      recordTry('BOUNCE / game started');
      start();
      c.focus({ preventScroll: true });
    };
    pauseButton.onclick = () => {
      if (playing) stop();
      else if (started) start();
    };
    c.onpointermove = (e) => {
      const r = c.getBoundingClientRect();
      p = Math.max(50, Math.min(550, ((e.clientX - r.left) * 600) / r.width));
      draw();
    };
    c.onkeydown = (e) => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        keys.add(e.key);
        if (!playing) {
          p = Math.max(50, Math.min(550, p + (e.key === 'ArrowLeft' ? -25 : 25)));
          draw();
        }
      }
    };
    c.onkeyup = (e) => keys.delete(e.key);
    c.onblur = () => keys.clear();
    $$('[data-move]', demos).forEach(
      (b) =>
        (b.onclick = () => {
          p = Math.max(50, Math.min(550, p + Number(b.dataset.move) * 45));
          draw();
        }),
    );
    const vis = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', vis);
    const obs = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting && playing) stop();
    });
    obs.observe(c);
    draw();
    cleanup = () => {
      stop();
      obs.disconnect();
      document.removeEventListener('visibilitychange', vis);
    };
  }
  const configs = {
    radar: [radar, 'arduino'],
    air: [air, 'airtouch'],
    resume: [resume, 'resumind'],
    study: [study, 'study'],
    bounce: [bounce, 'bounce'],
  };
  function show(id) {
    if (!configs[id]) return;
    cleanup();
    cleanup = () => {};
    active = id;
    $$('[data-demo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.demo === id)));
    demos.classList.remove('mv-enter');
    configs[id][0]();
    if (motion()) {
      void demos.offsetWidth;
      demos.classList.add('mv-enter');
    }
    $('#mv-project').href = byId(configs[id][1]).url;
    $('#mv-status').textContent = 'Ready';
  }
  $$('[data-demo]').forEach((b) => (b.onclick = () => show(b.dataset.demo)));
  show('radar');
  // A graph derived from existing project tags, no inferred skills.
  const skills = $('#mv-skills'),
    nodes = $('#mv-nodes'),
    hub = $('#mv-hub'),
    svg = $('#mv-lines');
  let selected = 'All';
  const tags = [...new Set(projects.flatMap((p) => p.tags))].sort((a, b) => a.localeCompare(b));
  for (const t of ['All', ...tags]) {
    const b = el('button', t);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(t === 'All'));
    b.onclick = () => {
      selected = t;
      filter();
    };
    skills.append(b);
  }
  for (const p of projects) {
    const a = el('a', p.title);
    a.href = p.url;
    a.dataset.pid = p.id;
    nodes.append(a);
  }
  function lines() {
    const base = svg.getBoundingClientRect(),
      h = hub.getBoundingClientRect();
    svg.replaceChildren();
    if (!base.width) return;
    for (const a of $$('a', nodes)) {
      const r = a.getBoundingClientRect();
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'),
        x = h.right - base.left,
        y = h.top + h.height / 2 - base.top,
        xx = r.left - base.left,
        yy = r.top + r.height / 2 - base.top;
      path.setAttribute('d', `M${x} ${y} C${x + 20} ${y},${xx - 20} ${yy},${xx} ${yy}`);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', a.classList.contains('is-match') ? 'var(--accent)' : 'var(--line-strong)');
      path.setAttribute('stroke-width', a.classList.contains('is-match') ? '1.6' : '1');
      svg.append(path);
    }
  }
  function filter() {
    for (const b of $$('button', skills)) b.setAttribute('aria-pressed', String(b.textContent === selected));
    let n = 0;
    for (const a of $$('a', nodes)) {
      const match = selected === 'All' || byId(a.dataset.pid).tags.includes(selected);
      a.classList.toggle('is-match', match);
      a.classList.toggle('is-dim', !match);
      if (match) n++;
    }
    hub.textContent = selected === 'All' ? 'ALL\nPROJECTS' : selected;
    $('#mv-graph-status').textContent = `${n} / ${projects.length} PROJECTS CONNECTED`;
    lines();
  }
  new ResizeObserver(lines).observe($('.mv-graph'));
  filter();
  // A chronological lens; source facts remain in the original record and journey.
  const milestones = [
    ['2023', 'IH Website Builders', 'Founded a freelance web design service in November 2023.', '#record'],
    ['2024', 'Crossroads Branding Company', 'Student internship, April to June 2024.', '#record'],
    ['2025', '2S Auction Ltd.', 'Auction operations assistant, June to August 2025.', '#record'],
    ['Summer ’26', 'Indian Head Museum', 'History museum interpreter, July to September 2026.', '#record'],
    ['Fall ’26', 'University of Waterloo', 'Started Computer Science (Co-op) in September 2026.', '#record'],
    ['2027', 'Spring co-op', 'Seeking a full-time co-op from May to August 2027.', '#contact'],
  ];
  const tb = $('#mv-time-buttons'),
    td = $('#mv-time-detail');
  function time(i) {
    $$('button', tb).forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    const m = milestones[i],
      a = el('a', 'More details', 'text-link');
    a.href = m[3];
    td.replaceChildren(el('strong', m[1]), el('p', m[2]), a);
  }
  milestones.forEach((m, i) => {
    const b = el('button', m[0]);
    b.type = 'button';
    b.onclick = () => time(i);
    tb.append(b);
  });
  time(0);
  // Local terminal and recruiter dossier. No arbitrary shell execution.
  const term = $('#mv-terminal'),
    dossier = $('#mv-dossier'),
    output = $('#mv-output'),
    input = $('#mv-input');
  function open(name) {
    const d = name === 'terminal' ? term : dossier;
    $('#palette').close();
    for (const other of [term, dossier]) if (other !== d && other.open) other.close();
    if (!d.open) d.showModal();
    if (d === term) input.focus();
  }
  $$('[data-open]:not([data-open=movie])').forEach((b) => (b.onclick = () => open(b.dataset.open)));
  $$('[data-close]').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
  for (const d of [term, dossier])
    d.addEventListener('click', (e) => {
      if (e.target === d) {
        const r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
      }
    });
  function print(text, href) {
    const p = el('p');
    if (href) {
      const a = el('a', text);
      a.href = href;
      p.append(a);
    } else p.textContent = text;
    output.append(p);
    output.scrollTop = output.scrollHeight;
  }
  function jump(h) {
    term.close();
    if (h === 'connections') $('#connections').open = true;
    location.hash = h;
  }
  const commands = [
    'help',
    'about',
    'projects',
    'open <project>',
    'skills',
    'lab',
    'journey',
    'github',
    'hackathons',
    'contact',
    'resume',
    'clear',
    'whoami',
    'unlock universe',
  ];
  function run(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    print('visitor@ew:~$ ' + raw);
    if (cmd === 'clear') {
      output.replaceChildren();
      return;
    }
    if (cmd === 'help') print(commands.join('  ·  '));
    else if (cmd === 'about' || cmd === 'whoami')
      print('Eknoor Wadhwa · Computer Science (Co-op), University of Waterloo · Seeking Spring 2027 co-op.');
    else if (cmd === 'projects') projects.forEach((p) => print(p.id + ' — ' + p.title, p.url));
    else if (cmd.startsWith('open ')) {
      const q = cmd.slice(5),
        p = projects.find((p) => p.id === q || p.title.toLowerCase() === q);
      if (p) location.href = p.url;
      else print('Unknown project. Type projects for IDs.');
    } else if (cmd === 'skills') jump('connections');
    else if (['lab', 'journey', 'github', 'hackathons', 'contact'].includes(cmd)) jump(cmd);
    else if (cmd === 'resume') open('dossier');
    else if (cmd === 'unlock universe') {
      print('SECRET / You found the hidden command. A new shape awaits.');
      term.close();
      document.querySelector('#universe').open = true;
      location.hash = 'universe';
      document.dispatchEvent(new Event('galaxy'));
    } else print('Command not found. Type help.');
  }
  $('#mv-command').onsubmit = (e) => {
    e.preventDefault();
    run(input.value);
    input.value = '';
  };
  $$('[data-command]').forEach((b) => (b.onclick = () => run(b.dataset.command)));
  const content = $('#mv-dossier-content');
  function dossierTab(id) {
    $$('[data-dossier]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dossier === id)));
    content.replaceChildren();
    if (id === 'projects') {
      for (const p of projects) {
        const a = el('a', 'View project');
        a.href = p.url;
        const item = el('article');
        item.append(el('h3', p.title), el('p', p.meta), el('p', p.desc), a);
        content.append(item);
      }
    } else {
      const selector = {
        experience: '#record .record-col:first-child .role',
        education: '#record .record-col:nth-child(2) .role,#record .awards li',
        skills: '#profile .tk',
        hackathons: '#hackathons .hack-card',
      }[id];
      for (const node of $$(selector)) {
        const item = el('article');
        const heading = $('h4,h3,strong', node);
        item.append(el('h3', heading?.textContent || 'Details'));
        const text = [...node.querySelectorAll('p,li')].map((x) => x.textContent.trim()).filter(Boolean);
        if (id === 'skills') item.append(el('p', text.join(' · ')));
        else text.forEach((t) => item.append(el('p', t)));
        content.append(item);
      }
    }
  }
  $$('[data-dossier]').forEach((b) => (b.onclick = () => dossierTab(b.dataset.dossier)));
  dossierTab('projects');
})();
