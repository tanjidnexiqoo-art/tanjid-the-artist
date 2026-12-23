/* tanjidtheartist — "Message Tanjid" mascot button, pill and greeting bubble; all open WhatsApp directly. */
(() => {
const d = document;
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic = id => `<svg class="i"><use href="#i-${id}"/></svg>`;
const SVG = {
  grid: '<svg class="i" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="3.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="3.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="2.2"/></g></svg>',
  lines: '<svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M6 12h12M9 17h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  ne: '<svg class="i" viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14m0 0-5-5m5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  x: '<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  send: '<svg class="i" viewBox="0 0 24 24"><path d="M4 12 20 4l-6 16-3-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  wa: '<svg class="i" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.2-.8-2.7-1.1-4.4-3.9-4.5-4-.1-.2-1.1-1.4-1.1-2.7s.7-1.9.9-2.2c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>',
};

function boot(C) {
  const A = Object.assign({
    enabled: true, name: 'Tanjid', label: 'Message Tanjid',
    greeting: 'Hi there! Planning a project? Message me on WhatsApp and I’ll reply within a few hours.',
    opener: 'Hi there 👋 What are you dreaming up?',
    avatar: 'mascot-face.webp', head: 'mascot-face.webp', mascot: 'mascot.webp',
    services: ['Video editing', 'Reels & Shorts', 'Motion graphics', 'Posters & social design', 'Brand identity', 'AI video', 'Something else'],
    timelines: ['As soon as possible', 'Within 1–2 weeks', 'This month', "I'm flexible"],
  }, C.assistant || {});
  if (A.enabled === false) return;
  const CT = C.contact || {}, P = C.profile || {};
  const waNum = String(CT.whatsapp || '').replace(/\D/g, '');
  const waDirect = waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(A.waText || "Hi Tanjid! I found you on your website and I'd like to talk about a project.")}` : '#contact';
  const budgets = (CT.budgets && CT.budgets.length) ? CT.budgets : ['Under $100', '$100 – $300', '$300 – $1,000', '$1,000+'];
  d.body.classList.add('has-dock');

  /* ---------- markup ---------- */
  const NAV = [['home', 'Home'], ['portfolio', 'Portfolio'], ['services', 'Services'], ['clients', 'Clients'], ['about', 'About'], ['contact', 'Contact']];
  const crafts = ((C.portfolio || {}).sections || []).filter(s => s.visible !== false);
  const wrap = d.createElement('div');
  wrap.innerHTML = `
  <div class="ask" id="ask">
    <div class="ask-bubble" id="askBubble" role="status">
      <img src="${E(A.avatar)}" alt="">
      <div><b>${E(A.label)}</b><p>${E(A.greeting)}</p></div>
      <button class="ask-x" id="askX" aria-label="Dismiss">${SVG.x}</button>
    </div>
    <a class="ask-pill" id="askPill" href="${E(waDirect)}" target="_blank" rel="noopener">${SVG.wa}${E(A.label)}</a>
    <a class="ask-av" id="askAv" href="${E(waDirect)}" target="_blank" rel="noopener" aria-label="${E(A.label)} on WhatsApp"><img src="${E(A.mascot)}" alt=""><span class="ask-dot"></span><span class="ask-ring"></span></a>
  </div>
`;
  d.body.append(...wrap.children);
  const $ = id => d.getElementById(id);
  const bubble = $('askBubble');
  const openWA = () => { bubble.classList.remove('on'); if (waNum) window.open(waDirect, '_blank', 'noopener'); else location.hash = '#contact'; };

  /* ---------- greeting bubble ---------- */
  let dismissed = false; try { dismissed = sessionStorage.getItem('tta_bubble') === '0'; } catch {}
  if (!dismissed) {
    // on phones, wait until the visitor scrolls past the showreel so the bubble never covers it
    const showBubble = () => { if (!bubble.classList.contains('on')) bubble.classList.add('on'); };
    if (innerWidth > 760) setTimeout(showBubble, 4500);
    else { const onS = () => { if (scrollY > innerHeight * .8) { removeEventListener('scroll', onS); setTimeout(showBubble, 1200); } }; addEventListener('scroll', onS, {passive: true}); }
  }
  $('askX').onclick = e => { e.stopPropagation(); bubble.classList.remove('on'); try { sessionStorage.setItem('tta_bubble', '0'); } catch {} };
  bubble.addEventListener('click', openWA);

  /* ---------- "Message Tanjid" pill + mascot button: straight to WhatsApp ---------- */
  if (!waNum) [$('askPill'), $('askAv')].forEach(el => el.addEventListener('click', e => { e.preventDefault(); location.hash = '#contact'; }));
  else [$('askPill'), $('askAv')].forEach(el => el.addEventListener('click', () => bubble.classList.remove('on')));
}

if (window.TTA_CONTENT) boot(window.TTA_CONTENT);
else d.addEventListener('tta:ready', e => boot(e.detail), {once: true});
})();
