(function () {
  'use strict';

  var STORE = 'seedlings.tasks.v2';
  var THEME = 'seedlings.theme';
  var STREAK = 'seedlings.streak';
  var NS = 'http://www.w3.org/2000/svg';

  var STAGES = ['seed', 'sprout', 'bloom'];
  var NAMES = { quick: 'Marigold', steady: 'Poppy', deep: 'Foxglove' };
  var COLORS = { quick: 'var(--marigold)', steady: 'var(--poppy)', deep: 'var(--foxglove)' };
  var STEM_HEIGHT = { quick: 52, steady: 74, deep: 96 };
  var PETALS = { quick: 8, steady: 5, deep: 6 };
  var ACTIONS = ['Water it', 'Help it bloom', 'Back to seed'];

  var RANKS = [
    { days: 30, name: 'Garden legend' },
    { days: 14, name: 'Master gardener' },
    { days: 7, name: 'Green thumb' },
    { days: 3, name: 'Sprouting streak' }
  ];

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var tasks = load();
  var streak = loadStreak();
  var filter = 'all';
  var lastGrown = null;
  var critterCount = -1;

  var $ = function (id) { return document.getElementById(id); };
  var form = $('plant-form');
  var input = $('task-text');
  var dueInput = $('task-due');
  var formMsg = $('form-msg');
  var list = $('task-list');
  var empty = $('empty');
  var plants = $('plants');
  var summary = $('plot-summary');
  var meter = $('meter-fill');
  var themeBtn = $('theme-toggle');
  var themeLabel = $('theme-label');
  var garden = $('garden');
  var fx = $('fx');
  var streakBadge = $('streak-badge');
  var streakText = $('streak-text');
  var streakRank = $('streak-rank');
  var filterBtns = document.querySelectorAll('[data-filter]');

  /* ---------- storage ---------- */

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(STORE));
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(tasks)); } catch (e) { /* storage unavailable */ }
  }

  function loadStreak() {
    var blank = { last: '', count: 0, best: 0 };
    try {
      var s = JSON.parse(localStorage.getItem(STREAK));
      if (s && typeof s.count === 'number' && typeof s.last === 'string') {
        return { last: s.last, count: s.count, best: Math.max(s.best || 0, s.count) };
      }
    } catch (e) { /* ignore */ }
    return blank;
  }

  function saveStreak() {
    try { localStorage.setItem(STREAK, JSON.stringify(streak)); } catch (e) { /* ignore */ }
  }

  /* ---------- SVG plants ---------- */

  function svg(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  // One plant, drawn in a 60 x 120 box with the ground at y = 118.
  function drawPlant(stage, energy) {
    var s = svg('svg', { viewBox: '0 0 60 120', focusable: 'false', 'aria-hidden': 'true' });
    var ink = 'var(--ink)';
    var cx = 30, ground = 116;

    svg('ellipse', { cx: cx, cy: ground, rx: 15, ry: 4, fill: 'var(--soil)', stroke: ink, 'stroke-width': 1.5 }, s);

    if (stage === 0) {
      svg('path', { d: 'M20 116 Q30 100 40 116 Z', fill: 'var(--soil-2)', stroke: ink, 'stroke-width': 1.5 }, s);
      svg('ellipse', { cx: cx, cy: 108, rx: 3, ry: 4.5, fill: COLORS[energy], stroke: ink, 'stroke-width': 1.2 }, s);
      return s;
    }

    var h = stage === 1 ? 34 : STEM_HEIGHT[energy];
    var top = ground - h;

    svg('path', {
      d: 'M30 116 Q' + (cx + 4) + ' ' + (ground - h / 2) + ' ' + cx + ' ' + top,
      fill: 'none', stroke: 'var(--leaf)', 'stroke-width': 3.5, 'stroke-linecap': 'round'
    }, s);

    var leafY = ground - h * 0.4;
    var leafSize = stage === 1 ? 12 : 14;
    svg('path', {
      d: 'M30 ' + leafY + ' q-' + leafSize + ' -2 -' + leafSize + ' -' + (leafSize * 0.8) + ' q' + leafSize + ' 0 ' + leafSize + ' ' + (leafSize * 0.8) + ' z',
      fill: 'var(--leaf-2)', stroke: ink, 'stroke-width': 1.2
    }, s);
    svg('path', {
      d: 'M31 ' + (leafY - 8) + ' q' + leafSize + ' -2 ' + leafSize + ' -' + (leafSize * 0.8) + ' q-' + leafSize + ' 0 -' + leafSize + ' ' + (leafSize * 0.8) + ' z',
      fill: 'var(--leaf)', stroke: ink, 'stroke-width': 1.2
    }, s);

    if (stage === 2) {
      var n = PETALS[energy];
      var r = energy === 'deep' ? 9 : 8;
      var g = svg('g', { transform: 'translate(' + cx + ' ' + top + ')' }, s);
      for (var i = 0; i < n; i++) {
        svg('ellipse', {
          cx: 0, cy: -r, rx: energy === 'steady' ? 7 : 4.2, ry: r,
          fill: COLORS[energy], stroke: ink, 'stroke-width': 1.2,
          transform: 'rotate(' + (360 / n) * i + ')'
        }, g);
      }
      svg('circle', { cx: 0, cy: 0, r: 4.5, fill: 'var(--ink)' }, g);
      svg('circle', { cx: 0, cy: 0, r: 1.6, fill: 'var(--paper)' }, g);
    } else {
      svg('ellipse', { cx: cx, cy: top - 2, rx: 4, ry: 6, fill: 'var(--leaf-2)', stroke: ink, 'stroke-width': 1.2 }, s);
    }
    return s;
  }

  /* ---------- helpers ---------- */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function plural(n, word) {
    return n + ' ' + word + (n === 1 ? '' : 's');
  }

  function todayISO() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function isoOf(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function dayBefore(iso) {
    var p = iso.split('-');
    return isoOf(new Date(+p[0], +p[1] - 1, +p[2] - 1));
  }

  function prettyDate(iso) {
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }

  /* ---------- render ---------- */

  function visibleTasks() {
    var shown = tasks.filter(function (t) {
      return filter === 'all' || String(t.stage) === filter;
    });
    // blooms sink to the bottom, then earliest harvest date first
    return shown.slice().sort(function (a, b) {
      if ((a.stage === 2) !== (b.stage === 2)) return a.stage === 2 ? 1 : -1;
      var da = a.due || '9999', db = b.due || '9999';
      return da < db ? -1 : da > db ? 1 : a.id - b.id;
    });
  }

  function render() {
    renderList();
    renderGarden();
    filterBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
    });
  }

  function renderList() {
    list.innerHTML = '';
    var shown = visibleTasks();
    var today = todayISO();

    shown.forEach(function (t) {
      var li = el('li', 'task');
      li.dataset.stage = t.stage;
      li.dataset.id = t.id;

      var thumb = el('div', 'thumb');
      thumb.appendChild(drawPlant(t.stage, t.energy));

      var body = el('div', 'body');
      body.appendChild(el('h3', null, t.text));

      var meta = el('div', 'meta');
      meta.appendChild(el('span', 'stamp ' + t.energy, NAMES[t.energy]));
      meta.appendChild(el('span', null, STAGES[t.stage]));
      if (t.due) {
        var late = t.stage < 2 && t.due < today;
        var due = el('span', late ? 'late' : null, (late ? 'Overdue: ' : 'Harvest ') + prettyDate(t.due));
        meta.appendChild(due);
      }
      body.appendChild(meta);

      var actions = el('div', 'actions');
      var water = el('button', 'water', ACTIONS[t.stage]);
      water.type = 'button';
      water.setAttribute('aria-label', ACTIONS[t.stage] + ': ' + t.text + ' (now a ' + STAGES[t.stage] + ')');
      water.addEventListener('click', function () { advance(t.id); });

      var rm = el('button', 'remove', 'Pull it up');
      rm.type = 'button';
      rm.setAttribute('aria-label', 'Remove ' + t.text);
      rm.addEventListener('click', function () { remove(t.id); });

      actions.appendChild(water);
      actions.appendChild(rm);

      li.appendChild(thumb);
      li.appendChild(body);
      li.appendChild(actions);
      list.appendChild(li);
    });

    if (shown.length) {
      empty.hidden = true;
    } else {
      empty.hidden = false;
      empty.textContent = tasks.length
        ? 'Nothing at this stage right now.'
        : 'The plot is bare. Fill in a seed packet and put your first task in the ground.';
    }
  }

  function renderGarden() {
    plants.innerHTML = '';
    tasks.forEach(function (t) {
      var wrap = el('div', 'plant' + (t.id === lastGrown ? ' grew' : ''));
      wrap.appendChild(drawPlant(t.stage, t.energy));
      plants.appendChild(wrap);
    });
    lastGrown = null;

    var counts = [0, 0, 0];
    tasks.forEach(function (t) { counts[t.stage]++; });
    renderCritters(counts[2]);
    var total = tasks.length;
    var score = total ? (counts[1] * 0.5 + counts[2]) / total : 0;
    meter.style.width = Math.round(score * 100) + '%';

    if (!total) {
      summary.textContent = 'Your plot is empty. Plant something.';
    } else if (counts[2] === total) {
      summary.textContent = 'Every plant is in bloom. Nice work. ' + total + ' of ' + total + ' done.';
    } else {
      summary.textContent = plural(counts[0], 'seed') + ', ' + plural(counts[1], 'sprout') +
        ' and ' + plural(counts[2], 'bloom') + ' in the ground.';
    }
  }

  /* ---------- streak ---------- */

  // Counts today toward the streak. Only moving a plant forward counts.
  function markWatered() {
    var today = todayISO();
    if (streak.last === today) return false;
    streak.count = streak.last === dayBefore(today) ? streak.count + 1 : 1;
    streak.last = today;
    streak.best = Math.max(streak.best, streak.count);
    saveStreak();
    return true;
  }

  // A streak that missed yesterday has ended, even though the old count is stored.
  function activeStreak() {
    var today = todayISO();
    return streak.last === today || streak.last === dayBefore(today) ? streak.count : 0;
  }

  function renderStreak(popped) {
    var count = activeStreak();
    var wateredToday = streak.last === todayISO();

    streakBadge.textContent = count;
    streakBadge.classList.toggle('lit', wateredToday);
    if (popped && !reduceMotion) {
      streakBadge.classList.remove('pop');
      void streakBadge.offsetWidth; // restart the animation
      streakBadge.classList.add('pop');
    }

    var rank = null;
    for (var i = 0; i < RANKS.length; i++) {
      if (count >= RANKS[i].days) { rank = RANKS[i]; break; }
    }
    streakRank.hidden = !rank;
    streakRank.textContent = rank ? rank.name : '';

    var msg;
    if (count && wateredToday) {
      msg = plural(count, 'day') + ' in a row. Your garden is watered for today.';
    } else if (count) {
      msg = plural(count, 'day') + ' in a row. Water a plant today to keep it going.';
    } else if (streak.best) {
      msg = 'The streak ended. Your best was ' + plural(streak.best, 'day') + '. Water a plant to start again.';
    } else {
      msg = 'Water a plant to start your streak.';
    }
    if (count && streak.best > count) msg += ' Best: ' + plural(streak.best, 'day') + '.';
    streakText.textContent = msg;
  }

  /* ---------- small animations ---------- */

  function bit(cls, x, y, dx, dy, delay, color) {
    var s = el('span', 'fx-bit ' + cls);
    s.style.left = x + 'px';
    s.style.top = y + 'px';
    s.style.setProperty('--dx', dx + 'px');
    s.style.setProperty('--dy', dy + 'px');
    if (delay) s.style.animationDelay = delay + 'ms';
    if (color) s.style.background = color;
    s.addEventListener('animationend', function () { s.remove(); });
    fx.appendChild(s);
  }

  // Where one garden plant sits, in pixels inside the garden box.
  function plantBox(index) {
    var p = plants.children[index];
    if (!p) return null;
    var g = garden.getBoundingClientRect();
    var r = p.getBoundingClientRect();
    return { x: r.left - g.left + r.width / 2, top: r.top - g.top, height: r.height };
  }

  function waterFx(index) {
    var box = plantBox(index);
    if (reduceMotion || !box) return;
    for (var i = 0; i < 7; i++) {
      bit('drop', box.x + (i - 3) * 7, box.top - 24, 0, 46 + (i % 3) * 8, i * 55);
    }
  }

  function bloomFx(index, energy) {
    var box = plantBox(index);
    if (reduceMotion || !box) return;
    var y = box.top + box.height * ((116 - STEM_HEIGHT[energy]) / 120);
    var n = 12;
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * 2 * i) / n;
      var far = i % 2 ? 46 : 32;
      bit(i % 2 ? 'petal' : 'spark', box.x, y, Math.cos(a) * far, Math.sin(a) * far - 8, 180, i % 2 ? COLORS[energy] : null);
    }
  }

  function butterfly() {
    var s = svg('svg', { viewBox: '0 0 28 22', focusable: 'false', 'aria-hidden': 'true' });
    svg('ellipse', { 'class': 'wing wing-l', cx: 8, cy: 9, rx: 7, ry: 8, fill: 'var(--poppy)', stroke: 'var(--ink)', 'stroke-width': 1.2 }, s);
    svg('ellipse', { 'class': 'wing wing-r', cx: 20, cy: 9, rx: 7, ry: 8, fill: 'var(--foxglove)', stroke: 'var(--ink)', 'stroke-width': 1.2 }, s);
    svg('ellipse', { cx: 14, cy: 11, rx: 1.8, ry: 7, fill: 'var(--ink)' }, s);
    return s;
  }

  // One butterfly (day) and one firefly (night) for every few blooms, up to three.
  function renderCritters(blooms) {
    var want = reduceMotion ? 0 : Math.min(3, Math.ceil(blooms / 2));
    if (want === critterCount) return;
    critterCount = want;
    fx.querySelectorAll('.critter').forEach(function (c) { c.remove(); });
    for (var i = 0; i < want; i++) {
      var b = el('span', 'critter butterfly');
      b.style.animationDelay = (-i * 6.5) + 's';
      b.style.marginTop = (i * 14) + 'px';
      b.appendChild(butterfly());
      fx.appendChild(b);

      var f = el('span', 'critter firefly');
      f.style.animationDelay = (-i * 4) + 's, ' + (-i * 1.1) + 's';
      f.style.marginTop = (i * 22) + 'px';
      fx.appendChild(f);
    }
  }

  /* ---------- actions ---------- */

  function advance(id) {
    var index = -1, grew = false, task = null;
    tasks.forEach(function (t, i) {
      if (t.id !== id) return;
      index = i;
      t.stage = (t.stage + 1) % 3;
      task = t;
      grew = t.stage > 0; // sending a bloom back to a seed is not watering
    });
    lastGrown = id;
    var popped = grew && markWatered();
    save();
    render();
    renderStreak(popped);
    if (grew && task) {
      waterFx(index);
      if (task.stage === 2) bloomFx(index, task.energy);
    }
    var row = list.querySelector('[data-id="' + id + '"] .water');
    if (row) row.focus();
  }

  function remove(id) {
    tasks = tasks.filter(function (t) { return t.id !== id; });
    save();
    render();
    input.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) {
      formMsg.className = 'form-msg warn';
      formMsg.textContent = 'Name your seed first.';
      input.focus();
      return;
    }
    var task = {
      id: Date.now(),
      text: text,
      energy: form.elements.energy.value,
      due: dueInput.value || '',
      stage: 0
    };
    tasks.push(task);
    lastGrown = task.id;
    save();
    input.value = '';
    dueInput.value = '';
    formMsg.className = 'form-msg';
    formMsg.textContent = 'Planted: ' + text;
    input.focus();
    render();
  });

  filterBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      filter = b.dataset.filter;
      render();
    });
  });

  $('clear-bloomed').addEventListener('click', function () {
    var before = tasks.length;
    tasks = tasks.filter(function (t) { return t.stage !== 2; });
    save();
    render();
    formMsg.className = 'form-msg';
    formMsg.textContent = (before - tasks.length) + ' blooms picked and cleared.';
  });

  /* ---------- theme ---------- */

  function applyTheme(night) {
    document.documentElement.dataset.theme = night ? 'night' : 'day';
    themeBtn.setAttribute('aria-pressed', String(night));
    themeLabel.textContent = night ? 'Switch to day' : 'Switch to night';
  }

  themeBtn.addEventListener('click', function () {
    var night = document.documentElement.dataset.theme !== 'night';
    applyTheme(night);
    try { localStorage.setItem(THEME, night ? 'night' : 'day'); } catch (e) { /* ignore */ }
  });

  var savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME); } catch (e) { /* ignore */ }
  applyTheme(savedTheme === 'night');

  /* ---------- legend + start ---------- */

  $('legend-seed').appendChild(drawPlant(0, 'quick'));
  $('legend-sprout').appendChild(drawPlant(1, 'quick'));
  $('legend-bloom').appendChild(drawPlant(2, 'steady'));

  render();
  renderStreak(false);
})();
