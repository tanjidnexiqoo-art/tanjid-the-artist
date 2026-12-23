/* tanjidtheartist — renders the whole page from content.json, then wires up the interactions.
   Edit content from /admin (when running server.js) or by editing data/content.json. */
(() => {
const d = document, b = d.body, root = d.documentElement;
root.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- helpers ---------- */
const {parts, E, U} = window.TTA_CORE;
const $ = id => d.getElementById(id);

/* ---------- render everything from content (templates live in render-core.js) ---------- */
function render(C) {
  if (C.seo && C.seo.title) d.title = C.seo.title;
  const {h, t, a} = parts(C);
  for (const [id, html] of Object.entries(h)) { if (id.startsWith('__')) continue; const el = $(id); if (el) el.innerHTML = html; }
  for (const [id, v] of Object.entries(t)) { const el = $(id); if (el) el.textContent = v; }
  for (const [id, attrs] of Object.entries(a)) { const el = $(id); if (!el) continue; for (const [k, v] of Object.entries(attrs)) { if (v === false) el.removeAttribute(k); else if (v === true) el.setAttribute(k, ''); else el.setAttribute(k, v); } }
  d.querySelectorAll('[data-socials]').forEach(el => el.innerHTML = h.__socials);
  const c2 = $('cta2'); if (c2) c2.querySelector('span').textContent = h.__cta2;
  const rv = $('reelvid');
  if (rv) { const mob = matchMedia('(max-width: 760px)').matches && rv.dataset.srcM; const src = mob ? rv.dataset.srcM : rv.dataset.src; if (src && rv.getAttribute('src') !== src) rv.src = src; }
  return C;
}

/* ---------- interactions (run after render) ---------- */
function init(C) {
  const intro = $('intro');
  const skipAll = reduce || /[?&](static|nointro)/.test(location.search) || (C.intro && C.intro.enabled === false);
  let ended = false;
  function start() { b.classList.remove('locked'); b.classList.add('ready'); const h = $('home'); h._autoplay && h._autoplay(); }
  function endIntro() { if (ended) return; ended = true; intro.getAnimations({subtree: true}).forEach(a => { if (!(window.CSSAnimation && a instanceof CSSAnimation)) a.cancel(); }); intro.classList.add('zoom'); setTimeout(() => { intro.classList.add('gone'); start(); }, 650); }
  function playIntro() {
    const card = d.querySelector('.finder'), wel = $('iwel'), bar = $('ibar'), halo = $('ihalo'), words = [...wel.querySelectorAll('.wd')];
    const spring = 'cubic-bezier(.34,1.56,.64,1)', out = 'cubic-bezier(.16,1,.3,1)';
    const A = (el, k, o) => el.animate(k, Object.assign({fill: 'both'}, o));
    setTimeout(() => {
      card.classList.add('on');
      const c = card.getBoundingClientRect(), fx = c.left + c.width / 2, fy = c.top + c.height / 2;
      [halo, ...intro.querySelectorAll('.shape')].forEach((sh, i) => {
        const r = sh.getBoundingClientRect(), ox = fx - (r.left + r.width / 2), oy = fy - (r.top + r.height / 2);
        const end = sh === halo ? .9 : (sh.classList.contains('sh4') ? 1 : (sh.classList.contains('sh1') ? .32 : (sh.classList.contains('sh2') ? .22 : .25)));
        sh.animate([{opacity: 0, transform: `translate(${ox}px,${oy}px) scale(.05)`}, {opacity: end, transform: 'none'}], {duration: 1300 + i * 120, delay: i * 90, easing: 'cubic-bezier(.22,1.2,.36,1)', fill: 'forwards'});
      });
    }, 250);
    A(card, [{transform: 'scale(.9)'}, {transform: 'none'}], {duration: 900, delay: 250, easing: out});
    words.forEach((w, i) => A(w, [{opacity: 0, transform: 'translateY(60%) scale(.4) rotate(-6deg)', filter: 'blur(6px)'}, {opacity: 1, transform: 'translateY(-10%) scale(1.12) rotate(1deg)', filter: 'blur(0)', offset: .6}, {opacity: 1, transform: 'none', filter: 'blur(0)'}], {duration: 750, delay: 900 + i * 140, easing: spring}));
    setTimeout(() => wel.classList.add('glint'), 900 + words.length * 140 + 300);
    wel.animate([{filter: 'drop-shadow(0 0 0 rgba(201,53,46,0))'}, {filter: 'drop-shadow(0 0 24px rgba(201,53,46,.5))'}, {filter: 'drop-shadow(0 6px 14px rgba(201,53,46,.16))'}], {duration: 1400, delay: 900 + words.length * 140 + 200, easing: 'ease-out', fill: 'forwards'});
    A(bar, [{transform: 'scaleX(0)'}, {transform: 'scaleX(1)'}], {duration: 1000, delay: 1900, easing: out});
    setTimeout(endIntro, 3200 + words.length * 140);
  }
  if (skipAll) { intro.classList.add('gone'); start(); }
  else { requestAnimationFrame(playIntro); $('skip').onclick = endIntro; }

  // showreel hero
  { const hero = $('home'), v = $('reelvid'), pb = $('reelplay'), cl = $('reelclose'), bg = hero.querySelector('.reelbg') || hero;
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); }
    // sound toggle — the reel always starts muted; visitors switch sound on (and off) themselves
    const ICON_ON = '<svg class="i" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const ICON_OFF = '<svg class="i" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const pill = d.createElement('button'); pill.className = 'sound-pill'; pill.type = 'button';
    const paintPill = () => { pill.innerHTML = v.muted ? `${ICON_OFF}<span>Sound off</span>` : `${ICON_ON}<span>Sound on</span>`; pill.setAttribute('aria-pressed', String(!v.muted)); pill.setAttribute('aria-label', v.muted ? 'Turn the showreel sound on' : 'Turn the showreel sound off'); pill.classList.toggle('on', !v.muted); };
    bg.appendChild(pill);
    const setMuted = m => { v.muted = m; paintPill(); if (!m && v.paused && !v.ended) v.play().catch(() => {}); };
    pill.addEventListener('click', e => { e.stopPropagation(); setMuted(!v.muted); });
    v.muted = true; paintPill();

    const AUTO = !reduce && (C.hero || {}).autoplay !== false;
    const open = () => { const ring = d.querySelector('.cursor'); if (ring) ring.classList.remove('big'); hero.classList.add('playing'); v.loop = false; v.currentTime = 0; hero.removeAttribute('data-cursor'); v.play().catch(() => {}); };
    const close = () => { hero.classList.remove('playing'); v.loop = true; hero._sync ? hero._sync() : (!reduce && v.play().catch(() => {})); hero.setAttribute('data-cursor', 'Play'); };
    if (AUTO) { hero.classList.add('playing', 'auto'); hero.removeAttribute('data-cursor'); v.controls = false; v.loop = false; [cl, hero.querySelector('.reel-center')].forEach(el => el && el.remove()); }
    hero._autoplay = () => { if (!AUTO) return; v.currentTime = 0; v.muted = !!v.muted; v.play().catch(() => {}); };
    const heroVisibleNow = () => { const r = hero.getBoundingClientRect(); return r.bottom > innerHeight * .35 && r.top < innerHeight * .65; };
    if (b.classList.contains('ready')) hero._autoplay();

    // ambient glow (only used where CSS shows the canvas)
    const amb = $('reelblur'), ctx = amb && amb.getContext && amb.getContext('2d');
    if (ctx && !reduce) { let last = 0; const paint = ts => { requestAnimationFrame(paint); if (ts - last < 180 || v.paused || v.readyState < 2 || getComputedStyle(amb).display === 'none') return; last = ts; try { ctx.drawImage(v, 0, 0, amb.width, amb.height); } catch (e) {} }; requestAnimationFrame(paint); }

    if (pb) pb.addEventListener('click', e => { e.stopPropagation(); open(); });
    hero.addEventListener('click', e => { if (e.target.closest('a,button')) return; if (!hero.classList.contains('playing')) open(); });
    if (cl) cl.addEventListener('click', e => { e.stopPropagation(); close(); });

    // when the reel ends: hold on the last frame and glide down to the next section.
    // Coming back up to the reel later starts it again from the beginning.
    let restartOnReturn = false;
    v.addEventListener('ended', () => {
      if (!AUTO) return close();
      hero.classList.add('ended');
      if (heroVisibleNow()) setTimeout(() => { const next = $('me'); if (next && heroVisibleNow()) next.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start'}); }, 700);
    });

    // play only while the hero is on screen (at least ~35% visible) and the tab is open; pause otherwise
    let heroVisible = true;
    const sync = () => {
      if (reduce) return;
      if (heroVisible && !d.hidden) {
        if (v.ended || hero.classList.contains('ended')) { if (restartOnReturn) { restartOnReturn = false; hero.classList.remove('ended'); v.currentTime = 0; v.play().catch(() => {}); } }
        else if (v.paused) v.play().catch(() => {});
      } else {
        if (!v.paused) v.pause();
        if (v.ended || hero.classList.contains('ended')) restartOnReturn = true;
      }
    };
    new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting && en.intersectionRatio >= .35; sync(); }, {threshold: [0, .35, .6, 1]}).observe(hero);
    d.addEventListener('visibilitychange', sync);
    hero._sync = sync;
  }

  // work videos: hover to play (mouse) / play while on screen (touch)
  { const vids = [...d.querySelectorAll('.tile video.art')], fine = matchMedia('(hover:hover)').matches;
    const play = v => { if (reduce) return; v.preload = 'auto'; v.play().catch(() => {}); };
    if (fine) vids.forEach(v => { const t = v.closest('.tile'); t.addEventListener('mouseenter', () => play(v)); t.addEventListener('mouseleave', () => v.pause()); });
    else { const vo = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? play(e.target) : e.target.pause(); }), {threshold: .6}); vids.forEach(v => vo.observe(v)); }
  }

  // poster wall: fill columns left-to-right so the order reads row by row
  function wallLayout() {
    d.querySelectorAll('.wall2.rm').forEach(w => {
      const tiles = w._tiles || (w._tiles = [...w.querySelectorAll(':scope > .tile, :scope > .wcol > .tile')]);
      const gap = innerWidth <= 560 ? 10 : 16, cw = w.clientWidth;
      const n = innerWidth <= 560 ? 2 : Math.max(1, Math.min(4, Math.floor((cw + gap) / (240 + gap))));
      if (w._n === n) return; w._n = n;
      const cols = Array.from({length: n}, () => { const c = d.createElement('div'); c.className = 'wcol'; return c; });
      tiles.forEach((t, i) => cols[i % n].appendChild(t));
      w.replaceChildren(...cols);
    });
  }
  wallLayout(); addEventListener('resize', wallLayout);

  // big type stays on one line
  function fit(el) { el.style.fontSize = ''; const box = el.parentElement.clientWidth; let fs = parseFloat(getComputedStyle(el).fontSize), g = 0; while (el.scrollWidth > box && g++ < 40) { fs *= .97; el.style.fontSize = fs + 'px'; } }
  function fitAll() { d.querySelectorAll('.giant').forEach(fit); if (innerWidth > 560) d.querySelectorAll('.wordmark').forEach(el => { el.style.whiteSpace = 'nowrap'; fit(el); });
    else d.querySelectorAll('.wordmark').forEach(el => { // phones: each word on its own line, shrink until the longest word fits
      el.style.fontSize = ''; const box = el.parentElement.clientWidth * .94; let fs = parseFloat(getComputedStyle(el).fontSize), g = 0;
      const widest = () => Math.max(...[...el.querySelectorAll('.w > span')].map(s => s.scrollWidth));
      while (widest() > box && g++ < 40) { fs *= .96; el.style.fontSize = fs + 'px'; }
    }); }
  (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(fitAll); addEventListener('resize', fitAll);

  // running timecode
  const tcs = d.querySelectorAll('[data-tc]'), t0 = performance.now(), p = n => String(n).padStart(2, '0');
  (function tick() { const f = Math.floor((performance.now() - t0) / 40), s = Math.floor(f / 25); const t = `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}:${p(f % 25)}`; tcs.forEach(e => e.textContent = t); requestAnimationFrame(tick); })();

  // pages rise as they enter
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: .04});
  d.querySelectorAll('.page').forEach(s => io.observe(s));

  // About: the photo lands, then a road is drawn out from under it (trim path) — left, right, left… —
  // and each workplace appears when the road reaches it. It only draws as far as the visitor has scrolled.
  { const box = $('abx'), photo = $('abportrait'), me = $('rdme'), svgEl = $('road');
    const stops = box ? [...box.querySelectorAll('.stop')] : [];
    if (box && !stops.length) { svgEl.remove(); me.remove(); }
    else if (box) {
      const [track, base, line] = svgEl.querySelectorAll('path');
      let len = 0, at = [], cur = 0, hold = 0, prev = 0, running = false, go = false;
      const pos = el => { let x = 0, y = 0, n = el; while (n && n !== box) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return {x, y, w: el.offsetWidth, h: el.offsetHeight}; };
      const build = () => {
        const w = box.clientWidth, cs = getComputedStyle(box), pl = parseFloat(cs.paddingLeft), iw = w - pl - parseFloat(cs.paddingRight), phone = innerWidth <= 700;
        const p = pos(photo), pts = [[p.x + p.w / 2, p.y + p.h - 30]];
        stops.forEach((s, i) => { const r = pos(s); pts.push([pl + iw * (i % 2 ? (phone ? 1 : .63) : (phone ? 0 : .37)) + (phone ? (i % 2 ? -22 : 22) : 0), r.y + r.h / 2]); });
        box.style.setProperty('--rw', phone ? 20 : 30);
        const frac = len ? cur / len : 0; let dd = `M${pts[0]}`; at = [];
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
          if (phone) { // straight down past the text, then across in the gap between two stops
            const r = 24, s = Math.sign(x1 - x0), r0 = pos(stops[i - 1]).y, gap = i === 1 ? 76 : 76, ym = r0 - gap / 2;
            dd += ` V${ym - r} Q${x0} ${ym} ${x0 + s * r} ${ym} H${x1 - s * r} Q${x1} ${ym} ${x1} ${ym + r} V${y1}`;
          } else { const k = (y1 - y0) * .62; dd += ` C${x0} ${y0 + k} ${x1} ${y1 - k} ${x1} ${y1}`; }
          track.setAttribute('d', dd); at.push(track.getTotalLength());
        }
        [track, base, line].forEach(q => q.setAttribute('d', dd));
        len = track.getTotalLength(); cur = frac * len; paint();
      };
      const paint = () => {
        base.style.strokeDasharray = `${cur} ${len + 60}`; base.style.visibility = cur > 1 ? '' : 'hidden';
        let dash = '', n = 0; while (n + 26 < cur) { dash += '12 14 '; n += 26; }
        line.style.strokeDasharray = `${dash}${Math.min(12, cur - n)} ${len + 60}`; line.style.visibility = cur > 1 ? '' : 'hidden';
        const q = base.getPointAtLength(cur), q0 = base.getPointAtLength(Math.max(0, cur - 6)); // arrow head points along the road
        me.style.transform = `translate(${q.x}px,${q.y}px) rotate(${cur > 1 ? Math.atan2(q.y - q0.y, q.x - q0.x) * 180 / Math.PI : 90}deg)`;
        me.classList.toggle('on', cur > 60);
        at.forEach((l, i) => { if (cur >= l - 1) stops[i].classList.add('on'); });
      };
      const reach = () => { // how far down the road the visitor can currently see
        const y = innerHeight * .95 - box.getBoundingClientRect().top; let lo = 0, hi = len;
        if (base.getPointAtLength(len).y <= y) return len;
        for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; base.getPointAtLength(m).y <= y ? lo = m : hi = m; }
        return lo;
      };
      const step = ts => {
        const dt = Math.min(50, ts - prev) / 1000; prev = ts;
        const goal = reach();
        if (ts >= hold && cur < goal) {
          const next = at.find(l => l > cur + .5) ?? len, speed = 560 + Math.max(0, goal - cur - 700) * 1.6;
          cur = Math.min(goal, cur + speed * dt, next);
          if (cur === next) hold = ts + 420; // pause a beat at each workplace
          paint();
        }
        if (cur < goal || ts < hold) requestAnimationFrame(step); else running = false;
      };
      const wake = () => { if (go && !running && cur < len) { running = true; prev = performance.now(); requestAnimationFrame(step); } };
      build();
      new ResizeObserver(build).observe(box);
      if (reduce) { cur = len; paint(); }
      else {
        box.classList.add('anim');
        const see = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; see.disconnect(); box.classList.add('seen'); setTimeout(() => { go = true; wake(); }, 950); }, {threshold: .2});
        see.observe(photo);
        addEventListener('scroll', wake, {passive: true});
      }
    }
  }

  // client logos pop in one after another, each once it has scrolled into view
  const lg = document.getElementById('logos');
  if (lg && !reduce && 'IntersectionObserver' in window) {
    lg.classList.add('pop');
    const queue = []; let timer = 0;
    const next = () => { const c = queue.shift(); if (c) { c.classList.add('on'); timer = setTimeout(next, 110); } else timer = 0; };
    const lio = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { lio.unobserve(e.target); queue.push(e.target); } });
      if (!timer) next();
    }, { threshold: .35, rootMargin: '0px 0px -6% 0px' });
    [...lg.children].forEach(c => lio.observe(c));
  }

  // active nav, jump bar, WhatsApp button
  function spy(sel) { const links = [...d.querySelectorAll(sel)], secs = links.map(a => d.querySelector(a.getAttribute('href')));
    return () => { let k = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .45) k = i; }); links.forEach((l, i) => l.setAttribute('aria-current', i === k)); }; }
  const wa = $('wa'), s1 = spy('.nav ul a'), s2 = spy('.jump a'), s3 = spy('.drawer a[href^="#"]');
  addEventListener('scroll', () => { s1(); s2(); s3(); wa.classList.toggle('show', scrollY > innerHeight * .7); }, {passive: true}); s1();

  // custom zoom cursor (mouse only)
  if (matchMedia('(pointer:fine)').matches && !reduce) {
    b.classList.add('has-cursor');
    const ring = d.querySelector('.cursor'), dot = d.querySelector('.cursor-dot'), lab = ring.querySelector('span');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`; });
    (function loop() { rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`; requestAnimationFrame(loop); })();
    d.querySelectorAll('[data-cursor]').forEach(el => {
      el.addEventListener('mouseenter', () => { if (!el.dataset.cursor) return; lab.innerHTML = (el.dataset.cursor === 'Play' ? '<svg class="i" style="width:14px;height:14px;fill:currentColor;stroke:none"><use href="#i-play"/></svg>' : '') + E(el.dataset.cursor); ring.classList.add('big'); el.classList.add('zoom'); });
      el.addEventListener('mouseleave', () => { ring.classList.remove('big'); el.classList.remove('zoom'); });
      el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--ox', ((e.clientX - r.left) / r.width * 100) + '%'); el.style.setProperty('--oy', ((e.clientY - r.top) / r.height * 100) + '%'); });
    });
    d.querySelectorAll('a:not([data-cursor]),button').forEach(el => { el.addEventListener('mouseenter', () => ring.classList.add('link')); el.addEventListener('mouseleave', () => ring.classList.remove('link')); });
    d.querySelectorAll('.btn-fire').forEach(btn => { btn.addEventListener('mousemove', e => { const r = btn.getBoundingClientRect(); btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .2}px,${(e.clientY - r.top - r.height / 2) * .3}px)`; }); btn.addEventListener('mouseleave', () => btn.style.transform = ''); });
  }

  // dropdown menu
  const mb = $('menuBtn'), dr = $('drawer');
  function toggle(o) { dr.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); mb.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); mb.innerHTML = `<svg class="i"><use href="#i-${o ? 'x' : 'menu'}"/></svg>`; if (o) dr.querySelector('a').focus({preventScroll: true}); }
  mb.onclick = e => { e.stopPropagation(); toggle(!dr.classList.contains('open')); };
  dr.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggle(false)));
  d.addEventListener('click', e => { if (dr.classList.contains('open') && !dr.contains(e.target)) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && dr.classList.contains('open')) { toggle(false); mb.focus(); } });

  // contact form → opens the visitor's email app with the message filled in
  $('form').onsubmit = e => { e.preventDefault(); let ok = true;
    [['fn', v => v.trim().length > 1], ['fe', v => /^\S+@\S+\.\S+$/.test(v)]].forEach(([id, t]) => { const el = $(id), good = t(el.value); el.closest('.f').classList.toggle('bad', !good); el.setAttribute('aria-invalid', !good); if (!good && ok) { el.focus(); ok = false; } });
    if (!ok) return;
    const f = e.target, needs = [...f.querySelectorAll('input[name=need]:checked')].map(i => i.value).join(', ');
    const body = `Name: ${$('fn').value}\nEmail: ${$('fe').value}\nNeeds: ${needs}\nBudget: ${$('fb').value}\n\n${$('fm').value}`;
    const to = (C.contact || {}).email;
    $('sent').style.display = 'block';
    if (to) location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent('New project inquiry from ' + $('fn').value)}&body=${encodeURIComponent(body)}`;
  };
}

/* ---------- boot ---------- */
fetch('content.json', {cache: 'no-store'})
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(render).then(C => { init(C); window.TTA_CONTENT = C; document.dispatchEvent(new CustomEvent('tta:ready', {detail: C})); })
  .catch(err => { console.error(err); b.classList.remove('locked'); $('intro').classList.add('gone');
    const n = d.createElement('div'); n.className = 'cms-error'; n.textContent = 'The site content could not be loaded. Open the site through the server (node server.js) so content.json is available.'; b.appendChild(n); });
})();
