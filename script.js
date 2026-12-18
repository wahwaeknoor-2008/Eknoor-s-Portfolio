(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s),
    $$ = (s, el = document) => [...el.querySelectorAll(s)];
  function save(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {}
  }
  function theme() {
    const light = root.dataset.theme === 'light';
    const label = light ? 'Switch to dark mode' : 'Switch to light mode';
    $('.theme-toggle').setAttribute('aria-label', label);
    $('.theme-toggle').title = label;
    $('meta[name="theme-color"]').content = light ? '#f8f7f2' : '#151614';
  }
  theme();
  $('.theme-toggle').onclick = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    save('eknoor-theme', root.dataset.theme);
    theme();
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = root.dataset.motion === 'off';
  const motion = document.createElement('button');
  $('.foot-links').append(motion);
  function updateMotion() {
    const action = $('[data-action=motion]');
    if (action) action.closest('li').hidden = reduced.matches;
    root.dataset.motion = paused || reduced.matches ? 'off' : 'on';
    motion.disabled = reduced.matches;
    motion.textContent = reduced.matches ? 'Motion reduced' : paused ? 'Enable motion' : 'Reduce motion';
  }
  motion.onclick = () => {
    paused = !paused;
    save('ew-universe-motion', paused ? 'off' : 'on');
    updateMotion();
  };
  reduced.addEventListener('change', updateMotion);
  updateMotion();

  const menu = $('#menu-button'),
    nav = $('#site-nav');
  function toggle(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.onclick = () => {
    toggle(!nav.classList.contains('open'));
    if (nav.classList.contains('open')) $('a', nav).focus();
  };
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) toggle(false);
  });
  document.addEventListener('focusin', (e) => {
    if (!nav.contains(e.target) && e.target !== menu) toggle(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggle(false);
      menu.focus();
    }
  });
  matchMedia('(max-width:820px)').onchange = () => toggle(false);
  const anchors = $$('nav a[href^="#"]', $('header'));
  const sections = anchors.map((a) => $(a.hash));
  let queued = false;
  function progress() {
    queued = false;
    const max = root.scrollHeight - root.clientHeight;
    const pc = max > 0 ? Math.min(100, Math.max(0, (scrollY / max) * 100)) : 0;
    $('#progress-bar').style.transform = 'scaleX(' + pc / 100 + ')';
    $('#progress-n').textContent = Math.round(pc) + '%';
    let index = sections.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.36);
    if (pc > 99) index = sections.length - 1;
    anchors.forEach((a, i) => {
      if (i === index) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  function queue() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(progress);
    }
  }
  window.addEventListener('scroll', queue, { passive: true });
  new ResizeObserver(queue).observe(document.body);
  queue();
  const gallery = $('#collection');
  if (!gallery) return;

  // Native scroll snapping also allows touch, trackpad and tab navigation.
  const panels = $$('.panel'),
    indexToggle = $('#index-toggle');
  const list = () => gallery.classList.contains('list');
  for (const art of $$('.art', gallery)) {
    art.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons || list() || root.dataset.motion !== 'on') return;
      const bounds = art.getBoundingClientRect();
      const x = (e.clientX - bounds.left) / bounds.width;
      const y = (e.clientY - bounds.top) / bounds.height;
      art.style.setProperty('--ry', (x - 0.5) * 8 + 'deg');
      art.style.setProperty('--rx', (0.5 - y) * 8 + 'deg');
      art.style.setProperty('--shine-x', x * 100 + '%');
      art.style.setProperty('--shine-y', y * 100 + '%');
    });
    art.addEventListener('pointerleave', () => {
      for (const name of ['--rx', '--ry', '--shine-x', '--shine-y']) art.style.removeProperty(name);
    });
  }
  function current() {
    const x = gallery.getBoundingClientRect().left;
    return panels.findIndex((p) => p.getBoundingClientRect().left >= x - 3);
  }
  function scrollToItem(i) {
    gallery.scrollTo({
      left: panels[i].offsetLeft,
      behavior: root.dataset.motion === 'on' ? 'smooth' : 'instant',
    });
  }
  function move(dir) {
    const limit = gallery.scrollWidth - gallery.clientWidth;
    const i = current();
    if (dir < 0 && gallery.scrollLeft < 2) scrollToItem(panels.length - 1);
    else if (dir > 0 && gallery.scrollLeft >= limit - 2) scrollToItem(0);
    else scrollToItem(Math.max(0, Math.min(panels.length - 1, i + dir)));
  }
  $('#project-next').onclick = () => move(1);
  $('#project-prev').onclick = () => move(-1);
  gallery.onkeydown = (e) => {
    if (list()) return;
    const i = panels.indexOf(e.target.closest('.panel'));
    const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: panels.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    if (i === -1 && e.key.startsWith('Arrow')) return move(e.key === 'ArrowLeft' ? -1 : 1);
    const id = Math.max(0, Math.min(panels.length - 1, next));
    scrollToItem(id);
    $('h3 a', panels[id]).focus({ preventScroll: true });
  };
  let timer;
  gallery.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (list()) return;
      $('#project-count').textContent = String(current() + 1).padStart(2, '0') + ' / ' + String(panels.length).padStart(2, '0');
    }, 180);
  });
  let drag;
  gallery.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || list() || !e.target.closest('.art a')) return;
    drag = { x: e.clientX, index: current(), start: gallery.scrollLeft };
  });
  gallery.ondragstart = (e) => {
    if (drag) e.preventDefault();
  };
  gallery.addEventListener('pointermove', (e) => {
    if (!drag || !e.buttons) return;
    const diff = drag.x - e.clientX;
    if (!drag.active && Math.abs(diff) > 6) {
      drag.active = true;
      gallery.setPointerCapture(e.pointerId);
      gallery.classList.add('dragging');
    }
    if (drag.active) gallery.scrollLeft = drag.start + diff;
  });
  function endDrag(e) {
    if (drag?.active) {
      gallery.classList.remove('dragging');
      const stride = panels[1].offsetLeft;
      const diff = drag.x - e.clientX;
      scrollToItem(
        Math.max(
          0,
          Math.min(
            panels.length - 1,
            drag.index + Math.sign(diff) * Math.max(1, Math.round(Math.abs(diff) / stride)),
          ),
        ),
      );
    }
    drag = null;
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  indexToggle.onclick = () => {
    const active = gallery.classList.toggle('list');
    if (!active) $('#project-count').textContent = '01 / ' + String(panels.length).padStart(2, '0');
    indexToggle.setAttribute('aria-pressed', String(active));
    $('span', indexToggle).textContent = active ? 'Show gallery' : 'All projects';
    $('.pager').hidden = active;
    gallery.tabIndex = active ? -1 : 0;
  };
  function reveal() {
    const dest = document.getElementById(location.hash.slice(1));
    if (!dest) return;
    if (dest.matches('details')) dest.open = true;
    if (dest.id === 'airtouch-video' && !$('#movie').open) $('#movie').showModal();
    const panel = dest.closest('.panel');
    if (panel && !list()) gallery.scrollLeft = panel.offsetLeft;
  }
  window.addEventListener('hashchange', reveal);
  document.addEventListener('click', (e) => {
    if (e.target.closest('a')?.hash === location.hash && location.hash) reveal();
  });
  reveal();
  const movie = $('#movie');
  $('[data-open=movie]').onclick = () => {
    movie.showModal();
    $('video', movie)
      .play()
      .catch(() => {});
  };
  movie.onclose = () => {
    $('video', movie).pause();
    if (location.hash === '#airtouch-video') history.replaceState(null, '', '#work');
  };
  movie.onclick = (e) => {
    if (e.target === movie) movie.close();
  };

  // Search uses ordinary links and buttons. Arrow keys preview results from the field.
  const palette = $('#palette'),
    input = $('#palette-input'),
    results = $('#palette-list');
  const items = $$('li:not(.pgroup)', results);

  const visible = () => items.filter((li) => !li.hidden);
  let active = 0;
  function point(i) {
    const choices = visible();
    active = (i + choices.length) % choices.length || 0;
    items.forEach((li) => li.classList.toggle('active', li === choices[active]));
    $('#search-status').textContent = choices.length
      ? choices[active].innerText + ', ' + (active + 1) + ' of ' + choices.length
      : 'No matches';
    if (palette.open) choices[active]?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  const clean = (t) =>
    t
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  function filter() {
    const q = clean(input.value);
    for (const li of items)
      li.hidden = !clean(li.textContent).includes(q) || (reduced.matches && !!$('[data-action=motion]', li));
    for (const title of $$('.pgroup', results)) {
      let li = title.nextElementSibling;
      while (li?.hidden && !li.classList.contains('pgroup')) li = li.nextElementSibling;
      title.hidden = !li || li.classList.contains('pgroup');
    }
    $('#palette-empty').hidden = visible().length > 0;
    point(0);
  }
  function openSearch() {
    toggle(false);
    input.value = '';
    palette.showModal();
    input.focus();
    filter();
    results.scrollTop = 0;
  }
  $('#palette-open').onclick = openSearch;
  input.oninput = filter;
  input.onkeydown = (e) => {
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Enter') visible()[active]?.firstElementChild.click();
    else point(active + (e.key === 'ArrowDown' ? 1 : -1));
  };
  results.onclick = (e) => {
    const a = e.target.closest('a,button');
    if (!a) return;
    palette.close();
    if (a.dataset.action === 'theme') $('.theme-toggle').click();
    if (a.dataset.action === 'motion') motion.click();
    if (a.dataset.project) {
      e.preventDefault();
      location.hash = 'panel-' + a.dataset.project;
      reveal();
      $('#tab-' + a.dataset.project).focus({ preventScroll: true });
    }
    if (a.dataset.focus) {
      e.preventDefault();
      location.hash = 'map';
      $('#ask-input').focus({ preventScroll: true });
    }
  };
  palette.onclick = (e) => {
    if (e.target === palette) palette.close();
  };
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette.open) palette.close();
      else if (!$('dialog[open]')) openSearch();
    }
  });
  const copy = $('#copy-email'),
    feedback = $('#copy-status');
  let clear;
  copy.onclick = async () => {
    const address = $('#email-link');
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      feedback.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {}
      feedback.textContent = ok ? 'Copied' : 'Select and copy the address above.';
    }
    clearTimeout(clear);
    clear = setTimeout(() => (feedback.textContent = ''), 3000);
  };
  const form = $('.contact-form'),
    send = $('button', form),
    status = $('#form-status');
  for (const el of $$('[required]', form))
    el.oninput = () => el.setCustomValidity(el.value.trim() ? '' : 'Please fill in this field.');
  let submitTimer;
  form.onsubmit = (e) => {
    if (!navigator.onLine) {
      e.preventDefault();
      status.textContent = 'You’re offline. Reconnect and try again, or email me directly.';
      return;
    }
    send.disabled = true;
    status.textContent = 'Opening FormSubmit…';
    submitTimer = setTimeout(() => {
      send.disabled = false;
      status.textContent = 'Still here? Try again or email me directly.';
    }, 12000);
  };
  window.addEventListener('pageshow', () => {
    clearTimeout(submitTimer);
    send.disabled = false;
    status.textContent = '';
  });
})();
