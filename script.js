const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ── Animated doomsday clock (hero) ─────────────────────
(function () {
  const cx = 300, cy = 300, R = 250;
  const polar = (ang, r) => { const t = (ang-90)*Math.PI/180; return [cx+r*Math.cos(t), cy+r*Math.sin(t)]; };
  let ticks = '';
  for (let i=0;i<60;i++){
    const hour = i%5===0, inFinal = i>=56 || i===0;
    const [x1,y1]=polar(i*6,R), [x2,y2]=polar(i*6,R-(hour?26:13));
    const col = inFinal ? 'var(--red)' : (hour ? 'rgba(236,238,240,.55)' : 'rgba(236,238,240,.20)');
    ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${inFinal?5:(hour?4:2)}" stroke-linecap="round"/>`;
  }
  const [ax,ay]=polar(56*6,R+16), [bx,by]=polar(60*6,R+16);
  const arc = `<path d="M ${ax.toFixed(1)} ${ay.toFixed(1)} A ${R+16} ${R+16} 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)}" fill="none" stroke="var(--red)" stroke-width="6" stroke-linecap="round"/>`;
  const [mx,my]=polar(0,R+30);
  const midnight = `<polygon points="${mx},${(my-2).toFixed(1)} ${(mx-11).toFixed(1)},${(my-20).toFixed(1)} ${(mx+11).toFixed(1)},${(my-20).toFixed(1)}" fill="var(--red)"/>`;
  const svg = `
<svg class="ddclock" viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Doomsday clock at 23:56">
<defs><radialGradient id="g" cx="50%" cy="50%" r="50%">
  <stop offset="0%" stop-color="var(--red)" stop-opacity="0.18"/>
  <stop offset="60%" stop-color="var(--red)" stop-opacity="0.05"/>
  <stop offset="100%" stop-color="var(--red)" stop-opacity="0"/>
</radialGradient></defs>
<circle cx="${cx}" cy="${cy}" r="${R+60}" fill="url(#g)"/>
<circle cx="${cx}" cy="${cy}" r="${R+8}" fill="none" stroke="rgba(236,238,240,.12)" stroke-width="2"/>
<circle cx="${cx}" cy="${cy}" r="${R-46}" fill="none" stroke="rgba(236,238,240,.06)" stroke-width="1"/>
${ticks}${arc}${midnight}
<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy-(R-110)}" data-hand="hour" transform="rotate(358 ${cx} ${cy})" stroke="var(--ink)" stroke-width="11" stroke-linecap="round"/>
<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy-(R-55)}" data-hand="minute" transform="rotate(336 ${cx} ${cy})" stroke="var(--ink)" stroke-width="7" stroke-linecap="round"/>
<g class="ddclock-sec" style="transform-origin:${cx}px ${cy}px">
  <line x1="${cx}" y1="${cy+34}" x2="${cx}" y2="${cy-205}" stroke="var(--red)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="${cx}" cy="${cy-205}" r="6" fill="var(--red)"/>
</g>
<circle cx="${cx}" cy="${cy}" r="13" fill="var(--ink)"/>
<circle cx="${cx}" cy="${cy}" r="6" fill="var(--red)"/>
</svg>`;
  const el = document.getElementById('heroClock');
  // Radar contacts: [angle in degrees, distance from centre 0-1]. Each lights up
  // as the sweep passes it, so its delay is its angle as a share of one turn.
  const blips = [[62, .62], [148, .48], [205, .74], [287, .56]].map(([a, d]) => {
    const t = (a - 90) * Math.PI / 180;
    return `<i style="left:${50 + 50 * d * Math.cos(t)}%; top:${50 + 50 * d * Math.sin(t)}%; --turn:${a / 360}"></i>`;
  }).join('');
  if (el) el.innerHTML = `<div class="radar"><div class="radar-sweep"></div>${blips}</div>` + svg;
})();

// ── Hero embers ────────────────────────────────────────
(function () {
  const canvas = document.getElementById('embers');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let w = 0, h = 0, embers = [], frame = 0, last = 0, onScreen = true;

  // Each ember is a small pre-drawn image: bright core, soft halo.
  const sprite = (rgb) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fill.addColorStop(0, `rgba(${rgb},1)`);
    fill.addColorStop(0.16, `rgba(${rgb},.9)`);
    fill.addColorStop(0.3, `rgba(${rgb},.22)`);
    fill.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 64);
    return c;
  };
  const RED = sprite('255,58,63'), AMBER = sprite('245,178,58');

  const spawn = (anywhere) => ({
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : h + 10,
    r: 0.7 + Math.random() * 1.7,
    rise: 14 + Math.random() * 34,       // pixels per second
    sway: 6 + Math.random() * 16,
    phase: Math.random() * 6.28,
    glow: 0.3 + Math.random() * 0.5,
    image: Math.random() < 0.25 ? AMBER : RED,
  });

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(55, Math.max(18, w / 24)));
    embers = Array.from({ length: count }, () => spawn(true));
  }

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    embers.forEach((e, i) => {
      e.y -= e.rise * dt;
      e.phase += dt;
      if (e.y < -10) { embers[i] = spawn(false); return; }
      const x = e.x + Math.sin(e.phase) * e.sway;
      const flicker = 0.75 + 0.25 * Math.sin(e.phase * 5);
      const alpha = e.glow * flicker * Math.min(1, e.y / (h * 0.6)); // burn out near the top
      const size = e.r * 10;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.drawImage(e.image, x - size / 2, e.y - size / 2, size, size);
    });
    frame = requestAnimationFrame(draw);
  }

  // Only burn CPU while the hero can be seen and motion is welcome.
  function update() {
    cancelAnimationFrame(frame);
    if (onScreen && !document.hidden && !reducedMotion.matches) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    } else if (reducedMotion.matches) ctx.clearRect(0, 0, w, h);
  }

  resize(); update();
  // Phone address bars change the height while scrolling: only rebuild on width.
  window.addEventListener('resize', () => { if (canvas.clientWidth !== w) resize(); });
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', update);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      document.getElementById('top').classList.toggle('offscreen', !onScreen);
      update();
    }).observe(canvas);
  }
})();

// ── News crawl content ─────────────────────────────────
(function () {
  const items = [
    ['BREAKING', 'the spiders are coordinating'],
    ['ALERT', '5G now 20% more sentient'],
    ['DEVELOPING', 'your toaster has filed for your job'],
    ['EXCLUSIVE', 'UFO disclosure delayed until engagement peaks'],
    ['URGENT', 'bottled air futures hit all-time high'],
    ['ADVISORY', 'global worming enters phase nine'],
    ['UPDATE', 'tinfoil shortage declared a lifestyle'],
    ['WARNING', 'civilization collapse: great for Q4'],
  ];
  const block = items.map(([k,v]) => `<span class="item" data-kind="${k}"><b>${k}</b>&nbsp;&nbsp;${v}</span><span class="item sep">✶</span>`).join('');
  const track = document.getElementById('crawlTrack');
  track.innerHTML = block + block; // duplicate for seamless loop
})();

// ── Scroll reveal (IO as progressive enhancement, with robust fallback) ──
(function () {
  const els = [...document.querySelectorAll('.reveal')];
  const revealAll = () => els.forEach(e => e.classList.add('in'));

  // Failsafe: if IO is missing OR simply never fires in this environment,
  // everything must still resolve to visible. Reveal on load + a timeout.
  let ioFired = false;
  window.addEventListener('load', () => { setTimeout(() => { if (!ioFired) revealAll(); }, 400); });
  setTimeout(() => { if (!ioFired) revealAll(); }, 1200);

  if (!('IntersectionObserver' in window)) { revealAll(); return; }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        ioFired = true;
        const sibs = [...e.target.parentElement.querySelectorAll(':scope > .reveal')];
        const idx = sibs.indexOf(e.target);
        e.target.style.animationDelay = (Math.max(0, idx) * 0.06) + 's';
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
  els.forEach(e => io.observe(e));
})();

// ── Mobile menu ────────────────────────────────────────
(function () {
  const btn = document.getElementById('menuBtn');
  const links = document.getElementById('navLinks');
  const setOpen = (open) => {
    links.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', () => setOpen(!links.classList.contains('open')));
  links.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('click', (e) => { if (!e.target.closest('nav')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && links.classList.contains('open')) { setOpen(false); btn.focus(); }
  });
})();

// ── Doomsday clock: scrolling moves it from 23:56 to midnight ──
(function () {
  const START = 4 * 60; // seconds before midnight at the top of the page
  const LEVELS = ['Mild concern', 'Elevated unease', 'Severe', 'Beyond severe', 'Brand opportunity'];
  const closing = document.getElementById('contact');
  const navClock = document.getElementById('navClock');
  const times = document.querySelectorAll('[data-time]');
  const threat = document.querySelector('[data-threat]');
  const hands = [...document.querySelectorAll('[data-hand]')].map((el) => {
    const c = el.getAttribute('x1');
    return { el, c, perSecond: el.dataset.hand === 'minute' ? 0.1 : 0.1 / 12 };
  });

  let midnightAt = 1, lastLeft = -1, struck = false, queued = false, userScrolled = false;

  // Midnight falls when the closing section is well in view, but always
  // before the page runs out of scroll (matters on very tall screens).
  function measure() {
    const r = closing.getBoundingClientRect();
    const target = r.top + window.scrollY + r.height / 2 - window.innerHeight * 0.6;
    const max = document.documentElement.scrollHeight - window.innerHeight - 4;
    midnightAt = Math.max(1, Math.min(target, max));
  }

  function render() {
    queued = false;
    const p = Math.min(1, Math.max(0, window.scrollY / midnightAt));
    const left = Math.ceil(START * (1 - p));
    if (left === lastLeft) return;
    lastLeft = left;

    const now = START - left;
    const text = left === 0 ? '00:00:00'
      : '23:' + (56 + Math.floor(now / 60)) + ':' + String(now % 60).padStart(2, '0');
    times.forEach((el) => { el.textContent = text; });
    hands.forEach((h) => h.el.setAttribute('transform', `rotate(${-left * h.perSecond} ${h.c} ${h.c})`));

    const level = left === 0 ? 4 : Math.min(3, Math.floor(p * 4));
    navClock.dataset.level = level;
    threat.textContent = LEVELS[level];
    closing.classList.toggle('midnight', left === 0);
    if (left === 0 && userScrolled) strike();
  }

  function strike() {
    if (struck) return;
    struck = true;
    if (reducedMotion.matches) return;
    closing.classList.add('strike');
    const flash = document.createElement('div');
    flash.className = 'flash';
    flash.addEventListener('animationend', () => flash.remove());
    document.body.append(flash);
  }

  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };
  // A page restored at the bottom should show midnight without the bang.
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((t) =>
    window.addEventListener(t, () => { userScrolled = true; }, { passive: true }));
  window.addEventListener('scroll', queue, { passive: true });
  const remeasure = () => { measure(); queue(); };
  window.addEventListener('resize', remeasure);
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  measure(); render();
})();

// ── Apocalypse generator ───────────────────────────────
// Each product has three levels of escalation: [ticker alert, headline].
// In GENERIC, {p} is replaced by whatever the visitor typed.
(function () {
  const COPY = {
    'supplements': [
      ['Vitamins A through E decline to comment', "Your vitamins know what's coming. Do you?"],
      ['Vitamin F discovered. The F is for fear', 'Your immune system is one missed capsule from resigning.'],
      ['Multivitamins now outrank the government', 'In the end, only the well-absorbed will remain.'],
    ],
    'bunkers': [
      ['Neighbors seen digging. Quietly', 'Your neighbors already have one. Ask them why.'],
      ['Open-plan living declared a tactical error', 'Your house has windows. So does their plan.'],
      ['Surface discontinued', "The surface was a trial period. It's over."],
    ],
    'antivirus software': [
      ['Your cursor moved. Was that you?', "Your laptop is fine. That's what it told us to say."],
      ['Printer seen speaking with the router', 'Something is in your computer, and it has read your drafts.'],
      ['Internet to be turned off and not on again', 'When the machines rise, renew annually and save 20%.'],
    ],
    'bottled air': [
      ['Local air described as "previously used"', 'Do you know where your air has been?'],
      ['Sky recalled over quality concerns', 'You have been breathing strangers. For years.'],
      ['Atmosphere enters closing-down sale', 'Inhale now. Supplies are literally everything.'],
    ],
    'premium tinfoil hats': [
      ['Budget foil found to be "basically a menu"', 'They can hear you reading this. Not clearly, but still.'],
      ['Signals now fluent in your inner voice', 'That song stuck in your head was placed there.'],
      ['Final thoughts to be collected at noon', 'Your mind is the last private place. Wrap it.'],
    ],
  };
  const GENERIC = [
    ['Questions mount over {p}', "Are you getting enough {p}? Experts won't say."],
    ['Officials refuse to rule out {p}', 'They called it "just {p}." They have stopped calling.'],
    ['Civilization\'s last words: "{p}"', 'When the sky goes dark, only {p} will remain.'],
  ];
  const DREAD = [140, 340, 999];

  const $ = (id) => document.getElementById(id);
  const report = $('genReport'), chips = [...document.querySelectorAll('.chip[data-product]')];
  let product = '', level = 0, frame = 0, shown = 0;

  // Visitor text only ever reaches the page through textContent, never innerHTML.
  function publish(announce) {
    const [alert, headline] = (Object.hasOwn(COPY, product) ? COPY[product] : GENERIC)[level]
      .map((line) => line.split('{p}').join(product));
    $('genAlert').textContent = alert;
    $('genHeadline').textContent = headline;
    $('genBar').style.transform = `scaleX(${DREAD[level] / 999})`;
    $('genEscalate').textContent = level < 2 ? 'Escalate' : 'Deny everything';
    $('genCopy').textContent = 'Leak to the press';
    $('genBook').href = 'mailto:hello@doomsday.pr?subject=' + encodeURIComponent('Apocalypse booking: ' + product) +
      '&body=' + encodeURIComponent(headline + '\n\nDread index: +' + DREAD[level] + '%\n\n');
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.product === product)));
    countTo(DREAD[level]);

    if (!announce) return;
    $('genStatus').textContent = `Breaking: ${alert}. ${headline} Dread index ${DREAD[level]} percent.`;
    report.classList.remove('stamp');
    void report.offsetWidth; // restart the stamp animation
    report.classList.add('stamp');
    // The visitor's crisis also makes the news crawl.
    document.querySelectorAll('#crawlTrack [data-kind="BREAKING"]').forEach((el) => {
      const b = document.createElement('b');
      b.textContent = 'BREAKING';
      el.replaceChildren(b, '\u00a0\u00a0' + alert);
    });
  }

  function countTo(target) {
    cancelAnimationFrame(frame);
    const from = shown, t0 = performance.now();
    const draw = (v) => { shown = v; $('genDread').textContent = '+' + v + '%'; };
    if (reducedMotion.matches) return draw(target);
    const step = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 700));
      draw(Math.round(from + (target - from) * (1 - (1 - k) ** 3)));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  chips.forEach((c) => c.addEventListener('click', () => {
    product = c.dataset.product; level = 0; $('genProduct').value = ''; publish(true);
  }));
  $('genForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = $('genProduct').value.trim().replace(/\s+/g, ' ');
    if (!typed) return;
    product = Object.hasOwn(COPY, typed.toLowerCase()) ? typed.toLowerCase() : typed;
    level = 0; publish(true);
  });
  $('genEscalate').addEventListener('click', () => { level = (level + 1) % 3; publish(true); });
  $('genCopy').addEventListener('click', async () => {
    const text = `BREAKING: ${$('genAlert').textContent}\n${$('genHeadline').textContent}\n- Doomsday PR`;
    let message = 'Leaked to clipboard';
    try { await navigator.clipboard.writeText(text); } catch { message = 'Leak contained. Copy failed'; }
    $('genCopy').textContent = message;
    $('genStatus').textContent = message;
  });

  product = 'bottled air';
  publish(false);
})();

// ── Campaign card gags: hover with a mouse, scroll to centre on touch ──
(function () {
  const svg = (cls, viewBox, body, fit) =>
    `<svg class="gag ${cls}" viewBox="${viewBox}" preserveAspectRatio="${fit}" aria-hidden="true">${body}</svg>`;

  const wave = 'M-10 24 q 8 -14 16 0' + ' t 16 0'.repeat(26);
  const spider = (x, i) => `<g style="--i:${i}; --y:${[14, -14, 20, -6, 10][i]}px">
    <path d="M${x} -80V30" stroke="rgba(236,238,240,.35)" fill="none"/>
    <path d="M${x - 9} 27l5 5 4 2 4-2 5-5M${x - 10} 34l6 0M${x + 10} 34l-6 0M${x - 9} 43l5-6 8 0 5 6" stroke="var(--ink)" stroke-width="1.4" fill="none"/>
    <circle cx="${x}" cy="35" r="5" fill="var(--ink)"/><circle cx="${x}" cy="35" r="1.8" fill="var(--red)"/></g>`;

  const OVERLAYS = {
    worm: svg('gag-worm', '0 0 400 40', `<path d="${wave}"/>`, 'xMidYMax meet'),
    renew: '<div class="gag gag-renew" aria-hidden="true"><span>Auto-renewed</span></div>',
    ufo: svg('gag-ufo', '0 0 360 230', `
      <defs><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2FD3A5" stop-opacity=".45"/><stop offset="1" stop-color="#2FD3A5" stop-opacity="0"/>
      </linearGradient></defs>
      <polygon class="beam" points="190,30 230,30 330,170 90,170" fill="url(#beam)"/>
      <g class="ship"><path d="M194 21a16 14 0 0 1 32 0z" fill="#2FD3A5"/>
        <ellipse cx="210" cy="25" rx="38" ry="9" fill="#ECEEF0"/>
        <circle cx="188" cy="26" r="2.4" fill="#FF3A3F"/><circle cx="210" cy="28" r="2.4" fill="#FF3A3F"/><circle cx="232" cy="26" r="2.4" fill="#FF3A3F"/></g>`, 'xMidYMin meet'),
    spiders: svg('gag-spiders', '0 0 360 230', [180, 214, 248, 282, 316].map(spider).join(''), 'xMaxYMin meet'),
  };

  const cards = [...document.querySelectorAll('.camp[data-gag]')];
  cards.forEach((card) => {
    if (OVERLAYS[card.dataset.gag]) card.insertAdjacentHTML('beforeend', OVERLAYS[card.dataset.gag]);
    if (card.dataset.gag === 'melt') splitLetters(card.querySelector('h3'));
  });

  function splitLetters(h) {
    const text = h.textContent;
    const plain = document.createElement('span');
    plain.className = 'sr-only';
    plain.textContent = text;
    const show = document.createElement('span');
    show.className = 'melt';
    show.setAttribute('aria-hidden', 'true');
    let n = 0;
    text.split(' ').forEach((word, i) => {
      if (i) show.append(' ');
      const w = document.createElement('span');
      w.className = 'w';
      for (const ch of word) {
        const l = document.createElement('span');
        l.className = 'l';
        l.textContent = ch;
        l.style.setProperty('--m', (((n * 7) % 5) / 4).toFixed(2));  // how far it melts
        l.style.setProperty('--d', (((n * 3) % 7) / 12).toFixed(2)); // when it starts
        n++;
        w.append(l);
      }
      show.append(w);
    });
    h.replaceChildren(plain, show);
  }

  // The AI card deletes its own copy and types a better one.
  const aiText = document.querySelector('.camp[data-gag="ai"] p');
  const original = aiText.textContent;
  const REWRITE = 'This text has been improved by your toaster. It tested 14% scarier. The copywriter has been informed.';
  let timer = 0;
  function rewrite() {
    aiText.style.minHeight = aiText.offsetHeight + 'px';
    let n = original.length, typing = false;
    timer = setInterval(() => {
      if (!typing) {
        n = Math.max(0, n - 6);
        aiText.textContent = original.slice(0, n);
        typing = n === 0;
      } else {
        aiText.textContent = REWRITE.slice(0, ++n);
        if (n >= REWRITE.length) clearInterval(timer);
      }
    }, 24);
  }
  function restore() {
    clearInterval(timer);
    aiText.textContent = original;
    aiText.style.minHeight = '';
  }

  function play(card, on) {
    if (on && reducedMotion.matches) return;
    if (card.classList.contains('playing') === on) return;
    card.classList.toggle('playing', on);
    if (card.dataset.gag === 'ai') (on ? rewrite : restore)();
  }

  if (window.matchMedia('(hover: hover)').matches) {
    cards.forEach((card) => {
      card.addEventListener('pointerenter', () => play(card, true));
      card.addEventListener('pointerleave', () => play(card, false));
    });
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => play(e.target, e.isIntersecting)),
      { rootMargin: '-48% 0px -48% 0px' });
    cards.forEach((card) => io.observe(card));
  }
})();

// ── Doom audit quiz ────────────────────────────────────
// Answers score 1, 2 or 3 points, in the order they are written.
(function () {
  const QUESTIONS = [
    ['What is currently wrong with your brand?', [
      'Nothing. Customers seem happy.',
      'Something, but Legal asked us not to name it.',
      'The spiders have asked for a meeting.',
    ]],
    ['How do customers feel after seeing your ads?', [
      'Informed.',
      'Mildly watched.',
      "They've stopped making long-term plans.",
    ]],
    ["The world ends on Friday. What's your first move?", [
      'Check on our loved ones.',
      'Move the newsletter to Thursday.',
      'Ask if we can be the official sponsor.',
    ]],
  ];
  // First result whose `upTo` covers the total (3 to 9 points).
  const RESULTS = [
    { upTo: 5, name: 'Dangerously calm', rx: 'Panic Naming', link: '#no-emergency',
      verdict: 'Your brand is stable, trusted and well liked. We caught it just in time.' },
    { upTo: 6, name: 'Promisingly uneasy', rx: 'Fear Funnels', link: '#no-emergency',
      verdict: "There is dread here, but it's unbranded. Competitors could be using it for free." },
    { upTo: 9, name: 'Apocalypse-ready', rx: 'End-of-the-world launch campaign', link: '#services',
      verdict: 'We have nothing to teach you. Please stop calling our spiders.' },
  ];

  const $ = (id) => document.getElementById(id);
  const dialog = $('audit'), title = $('auditTitle'), body = $('auditBody');
  if (!dialog.showModal) return; // very old browser: the button stays an email link

  let step = 0, picks = []; // picks[i] = index of the chosen answer

  function render() {
    const done = step === QUESTIONS.length;
    $('auditStep').textContent = done ? 'Diagnosis' : `Question ${step + 1} of ${QUESTIONS.length}`;
    $('auditBar').style.transform = `scaleX(${step / QUESTIONS.length})`;
    $('auditAnswers').hidden = done;
    $('auditResult').hidden = !done;
    $('auditBack').hidden = step === 0;
    $('auditBack').textContent = done ? 'Demand a second opinion' : 'Back';
    if (done) renderResult(); else renderQuestion();

    body.classList.remove('enter');
    void body.offsetWidth; // restart the entrance animation
    body.classList.add('enter');
    title.focus({ preventScroll: true }); // screen readers announce the new step
    dialog.scrollTop = 0;
  }

  function renderQuestion() {
    const [question, answers] = QUESTIONS[step];
    title.textContent = question;
    $('auditAnswers').replaceChildren(...answers.map((text, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.setAttribute('aria-pressed', String(picks[step] === i));
      b.addEventListener('click', () => { picks[step] = i; step++; render(); });
      return b;
    }));
  }

  function renderResult() {
    const points = picks.reduce((sum, i) => sum + i + 1, 0);
    const result = RESULTS.find((r) => points <= r.upTo);
    title.textContent = result.name;
    $('auditVerdict').textContent = result.verdict;
    $('auditRx').textContent = result.rx;
    $('auditRx').href = result.link;
    const lines = [`Diagnosis: ${result.name}`, `Prescription: ${result.rx}`, '',
      ...QUESTIONS.flatMap(([q, a], i) => [q, `- ${a[picks[i]]}`, ''])];
    $('auditSend').href = 'mailto:hello@doomsday.pr?subject=' +
      encodeURIComponent('Doom audit: ' + result.name) + '&body=' + encodeURIComponent(lines.join('\r\n'));
  }

  const restart = () => { step = 0; picks = []; };
  $('auditOpen').setAttribute('aria-haspopup', 'dialog');
  $('auditOpen').addEventListener('click', (e) => {
    e.preventDefault();
    if (step === QUESTIONS.length) restart(); // unfinished audits resume where they stopped
    dialog.showModal();
    render();
  });
  $('auditBack').addEventListener('click', () => {
    if (step === QUESTIONS.length) restart(); else step--;
    render();
  });
  $('auditClose').addEventListener('click', () => dialog.close());
  $('auditRx').addEventListener('click', () => dialog.close());
  // A press that starts and ends on the backdrop closes it.
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => { pressedOutside = e.target === dialog; });
  dialog.addEventListener('click', (e) => { if (e.target === dialog && pressedOutside) dialog.close(); });
})();

// ── Panic slider ───────────────────────────────────────
(function () {
  const LEVELS = [
    'Local pond is slightly warm.',
    'Local pond is warmer than experts would like.',
    'Pond temperature rises. Ducks decline to comment.',
    'Pond nears boiling. Ducks seen leaving with luggage.',
    'The pond is coming. The ducks knew.',
  ];
  const slider = document.getElementById('panicSlider');
  const headline = document.getElementById('panicHeadline');
  const show = () => {
    headline.textContent = LEVELS[slider.value];
    headline.style.setProperty('--panic', slider.value);
    slider.setAttribute('aria-valuetext', LEVELS[slider.value]);
  };
  slider.addEventListener('input', show);
  show();
})();

// ── Things the crawl reports about this visitor. Kept in this page only:
//    nothing is stored or sent anywhere. ──
const visitor = { arrived: Date.now(), presses: 0, cameBack: false };

// ── Do not press ───────────────────────────────────────
(function () {
  const BANNER = 'This is not a drill. It is a campaign.';
  const MESSAGES = [
    "Thank you. Your panic has been added to our mailing list. (We don't have your address. Yet.)",
    'You pressed it again. Marketing is thrilled.',
    "Engagement is up 300%. That's you. You are the 300%.",
    "The button isn't connected to anything. Emotionally, neither are we.",
    'We have named a campaign after you. You will not enjoy it.',
  ];
  const button = document.getElementById('bigRed');
  const message = document.getElementById('pressMessage');
  let busy = false;

  button.addEventListener('click', () => {
    if (busy) return;
    const reply = MESSAGES[visitor.presses++ % MESSAGES.length];
    if (reducedMotion.matches) { message.textContent = reply; return; }
    busy = true;
    button.classList.add('down');
    message.textContent = 'Oh no.';
    const siren = document.createElement('div');
    siren.className = 'siren';
    siren.setAttribute('aria-hidden', 'true');
    const banner = document.createElement('span');
    banner.textContent = BANNER;
    siren.append(banner);
    document.body.append(siren);
    setTimeout(() => {
      siren.remove();
      button.classList.remove('down');
      message.textContent = reply;
      busy = false;
    }, 3400);
  });
})();

// ── Campaign numbers count up, overshoot, then settle ──
(function () {
  if (!('IntersectionObserver' in window)) return;

  function count(el) {
    const text = el.textContent;
    const [, before, digits, after] = text.match(/^(\D*)([\d.]+)(.*)$/);
    const target = parseFloat(digits), places = (digits.split('.')[1] || '').length;
    // Never overshoot into an extra digit (94 stops at 99), so lines don't rewrap.
    const cap = 10 ** digits.split('.')[0].length - 10 ** -places;
    el.style.minWidth = el.offsetWidth + 'px';
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / 1400));
      if (k === 1) {
        el.textContent = text;
        el.style.minWidth = '';
        el.classList.add('settled');
        return;
      }
      const back = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // rises past 1, then returns
      // "Proof: 0" briefly finds one piece of proof, then loses it.
      const v = target === 0 ? (k > 0.35 && k < 0.8 ? 1 : 0) : Math.min(cap, Math.max(0, target * back));
      el.textContent = before + v.toFixed(places) + after;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    if (!reducedMotion.matches) e.target.querySelectorAll('b').forEach(count);
  }), { threshold: 1 });
  document.querySelectorAll('.camp .metric').forEach((el) => io.observe(el));
})();

// ── Motto trembles for a few seconds each time it comes into view ──
(function () {
  const motto = document.getElementById('motto');
  if (!('IntersectionObserver' in window)) return;
  // Wrap each plain word; "Buy Now" sits in its own <em> and stays perfectly still.
  const plain = motto.firstChild;
  const parts = document.createDocumentFragment();
  plain.textContent.trim().split(/\s+/).forEach((word, i) => {
    const s = document.createElement('span');
    s.className = 'tremble';
    s.style.setProperty('--i', i % 5);
    s.textContent = word;
    parts.append(s, ' ');
  });
  plain.replaceWith(parts);
  new IntersectionObserver(([e]) => motto.classList.toggle('shaking', e.isIntersecting), { threshold: 0.6 }).observe(motto);
})();

// ── Live crawl alerts about the visitor ────────────────
(function () {
  const crawl = document.querySelector('.crawl');
  const live = document.getElementById('crawlLive'), text = document.getElementById('crawlLiveText');
  if (!('IntersectionObserver' in window)) return;
  const FIRST = 8000, EVERY = 20000, SHOWN = 5500; // milliseconds
  let timer = 0, turn = 0, scrolled = false;

  function stories() {
    const seconds = Math.round((Date.now() - visitor.arrived) / 1000);
    const time = seconds < 120 ? `${seconds} seconds` : `${Math.floor(seconds / 60)} minutes`;
    const list = [];
    if (visitor.presses) list.push(`Local user pressed button marked "do not press"${visitor.presses > 1 ? ` ${visitor.presses} times` : ''}`);
    if (visitor.cameBack) list.push('Local user left. Local user came back. They always do');
    list.push(scrolled ? 'Local user still scrolling' : 'Local user refuses to scroll. Experts baffled');
    list.push(`Local user has stared at this page for ${time}`);
    if (new Date().getHours() < 5) list.push('Local user awake at this hour. Sources concerned');
    list.push('Local user yet to start a crisis. Bunker standing by');
    return list;
  }

  function show() {
    const list = stories();
    text.textContent = list[turn++ % list.length];
    live.classList.add('on');
    timer = setTimeout(() => { live.classList.remove('on'); timer = setTimeout(show, EVERY); }, SHOWN);
  }

  // The clock only runs while the crawl can actually be seen.
  let inView = false;
  function update() {
    clearTimeout(timer);
    live.classList.remove('on');
    if (inView && !document.hidden) timer = setTimeout(show, scrolled || visitor.cameBack ? 2500 : FIRST);
  }
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (!inView) { scrolled = true; turn = 0; }
    update();
  }).observe(crawl);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { visitor.cameBack = true; turn = 0; }
    update();
  });
})();
