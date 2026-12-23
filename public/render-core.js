/* tanjidtheartist — shared page templates. Used by the browser (site.js) and by server.js,
   which pre-renders the same HTML so search engines and link previews see the full page. */
(function (root) {
'use strict';
/* ---------- helpers ---------- */
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const U = u => { u = String(u ?? '').trim(); if (!u) return ''; if (/^(https?:|mailto:|tel:|#|\/|\.\/)/i.test(u) || !/^[a-z][a-z0-9+.-]*:/i.test(u)) return u; return ''; };
const NET = {linkedin:['in','LinkedIn'],behance:['be','Behance'],youtube:['yt','YouTube'],facebook:['fb','Facebook'],instagram:['ig','Instagram'],whatsapp:['chat','WhatsApp'],telegram:['tg','Telegram'],x:['x2','X (Twitter)'],tiktok:['tt','TikTok'],website:['globe','Website'],email:['mail','Email'],mail:['mail','Email']};
const icon = (name, cls = 'i') => { const id = (NET[name] || [name])[0]; return `<svg class="${cls}"><use href="#i-${E(id)}"/></svg>`; };
const PLAY = '<span class="play" aria-hidden="true"><svg><use href="#i-play"/></svg></span>';
const waLink = n => { const digits = String(n || '').replace(/\D/g, ''); return digits ? `https://wa.me/${digits}` : ''; };
const accentTitle = (plain, accent, cls = 'fire') => `${E(plain)}${accent ? ` <em class="${cls}">${E(accent)}</em>` : ''}`;
const head = (sec, id) => `<div><span class="label">${E(sec.label)}</span><h2 class="h2" id="${id}">${accentTitle(sec.title, sec.accent)}</h2></div>${sec.lede ? `<p class="lede">${E(sec.lede)}</p>` : ''}`;

function socials(list) {
  const items = (list || []).filter(s => U(s.url));
  if (!items.length) return '';
  return `<nav class="socials" aria-label="Social media">${items.map(s => `<a href="${E(U(s.url))}" target="_blank" rel="noopener" aria-label="${E((NET[s.network] || [, s.network])[1])}">${icon(s.network)}</a>`).join('')}</nav>`;
}

function tile(it, cls = '', layout = '') {
  const cap = `<div class="cap"><div><b>${E(it.title)}</b><small>${E(it.subtitle)}</small></div>${it.tag ? `<span class="tag">${E(it.tag)}</span>` : ''}</div>`;
  const shape = it.shape === 'vertical' ? '9/16' : it.shape === 'horizontal' ? '16/9' : it.shape === 'square' ? '1/1' : '';
  if (it.type === 'video') {
    const style = layout === 'masonry' ? ` style="aspect-ratio:${shape || '16/9'}"` : '';
    return `<div class="tile ${cls}" data-cursor="Play"${style}><video class="art" src="${E(U(it.src))}"${it.poster ? ` poster="${E(U(it.poster))}"` : ''} muted loop playsinline preload="none" aria-label="${E([it.title, it.subtitle].filter(Boolean).join(' — '))}${it.craft ? ' | ' + E(it.craft) : ''}"></video>${PLAY}${cap}</div>`;
  }
  const style = layout === 'masonry' && shape ? ` style="aspect-ratio:${shape}"` : '';
  const imgStyle = layout === 'masonry' && shape ? ' style="position:absolute;inset:0;height:100%"' : '';
  return `<div class="tile ${cls}" data-cursor="View"${style}><img class="art" src="${E(U(it.src))}" alt="${E([it.title, it.subtitle].filter(Boolean).join(' — '))}${it.craft ? ' | ' + E(it.craft) + ' by ' + E(it.by || 'Tanjid Islam') : ''}" loading="lazy" decoding="async"${imgStyle}>${cap}</div>`;
}

const MORE = {};
function moreTile(s) {
  const url = U(s.moreUrl), be = /behance/i.test(url);
  return `<a class="tile more-tile" href="${E(url)}" target="_blank" rel="noopener" data-cursor="Open"><span class="mt-in">${icon(be ? 'be' : 'arrow', 'i mt-ic')}<b>${E(s.moreTileLabel || 'Show more')}</b><small>${be ? 'See all my work on Behance' : 'See all my work'}</small><span class="mt-go">${icon('arrow')}</span></span></a>`;
}
function craft(s) {
  const items = (s.items || []).filter(i => i && i.src);
  const count = s.count || `${items.length} ${items.length === 1 ? 'piece' : 'pieces'}`;
  // optional: show only the first N items and put a "Show more" tile (linking to moreUrl) at a chosen position
  const limit = +s.limit > 0 ? +s.limit : 0, hasTile = !!(limit && U(s.moreUrl));
  const shown = limit ? items.slice(0, limit) : items.slice();
  if (hasTile) shown.splice(Math.min(Math.max((+s.morePos || shown.length + 1) - 1, 0), shown.length), 0, MORE);
  let body = '';
  if (!items.length) body = `<div class="empty-note">No work added to this section yet.</div>`;
  else if (s.layout === 'masonry') body = `<div class="wall2 rm">${shown.map(i => i === MORE ? moreTile(s) : tile(i, '', 'masonry')).join('')}</div>`;
  else if (s.layout === 'reels') {
    const v = items.filter(i => i.shape !== 'horizontal'), h = items.filter(i => i.shape === 'horizontal');
    body = (v.length ? `<div class="reels6">${v.map(i => tile(i, 'reel-v')).join('')}</div>` : '') + (h.length ? `<div class="wide2">${h.map(i => tile(i)).join('')}</div>` : '');
  } else if (s.layout === 'bento') body = `<div class="bento">${items.map(i => tile(i, i.size === 'big' ? 'w2 tall' : i.size === 'wide' ? 'w2' : '')).join('')}</div>`;
  else if (s.layout === 'feature') {
    const [first, ...rest] = items;
    body = `<div class="ai">${tile(first, 'ai-big')}<div>${rest.length ? `<div class="ai-grid">${rest.map(i => tile(i)).join('')}</div>` : ''}${(s.tools || []).length ? `<div class="stack">${s.tools.map(t => `<span>${E(t)}</span>`).join('')}</div>` : ''}</div></div>`;
  } else body = `<div class="grid3">${shown.map(i => i === MORE ? moreTile(s) : tile(i)).join('')}</div>`;
  if (s.layout !== 'feature' && (s.tools || []).length) body += `<div class="stack">${s.tools.map(t => `<span>${E(t)}</span>`).join('')}</div>`;
  const tilePlaced = hasTile && (s.layout === 'masonry' || !['reels', 'bento', 'feature'].includes(s.layout));
  const more = !tilePlaced && s.moreLabel && U(s.moreUrl) ? `<div class="more"><a href="${E(U(s.moreUrl))}" target="_blank" rel="noopener" class="btn btn-line">${/behance/i.test(s.moreUrl) ? icon('be') : icon('arrow')}${E(s.moreLabel)}</a></div>` : '';
  return `<article class="craft" id="${E(s.id)}"><div class="craft-head"><h3><span class="count">${E(count)}</span>${E(s.title)}</h3><p>${E(s.description)}</p></div>${body}${more}</article>`;
}

function parts(C) {
  const h = {}, t = {}, a = {};
  const set = (id, html) => { h[id] = html; };
  const txt = (id, v) => { t[id] = v ?? ''; };
  const attr = (id, k, v) => { (a[id] = a[id] || {})[k] = v; };
  const P = C.profile || {}, H = C.hero || {}, S = C.spotlight || {}, B = C.brand || {}, CT = C.contact || {};

  // intro
  set('iwel', String((C.intro || {}).text || '').split(/\s+/).filter(Boolean).map(w => `<span class="wd">${E(w)}</span>`).join(' '));
  attr('iwel', 'aria-label', (C.intro || {}).text || '');
  if ((C.intro || {}).enabled === false) attr('intro', 'hidden', true);

  // nav
  set('brand', `${E(B.first)}<span class="bx">${E(B.mid)}</span>${E(B.last)}`);
  attr('brand', 'aria-label', `${[B.first, B.mid, B.last].filter(Boolean).join(' ')}, home`);
  const NAV = [['home','Home'],['portfolio','Portfolio'],['services','Services'],['clients','Clients'],['about','About'],['contact','Contact']];
  set('navlinks', NAV.map(([h, l]) => `<li><a href="#${h}">${l}</a></li>`).join(''));
  txt('navcta', B.cta || 'Start a project');
  set('drawer', NAV.map(([h, l]) => `<a href="#${h}" role="menuitem">${l}</a>`).join('') + (waLink(CT.whatsapp) ? `<a href="${waLink(CT.whatsapp)}" class="dm-cta" role="menuitem">${icon('chat')}WhatsApp me</a>` : ''));

  // hero showreel
  if (H.video) attr('reelvid', 'data-src', U(H.video)); if (H.videoMobile) attr('reelvid', 'data-src-m', U(H.videoMobile)); if (H.poster) attr('reelvid', 'poster', U(H.poster)); if (H.poster) attr('reelblur', 'style', `--poster:url('${String(U(H.poster)).replace(/['()\\]/g, '')}')`); attr('reelvid', 'aria-label', H.title || 'Showreel');
  txt('reellabel', H.label); txt('reeltitle', H.title); txt('reelsub', H.subtitle);
  if (P.avatar) attr('reelavatar', 'src', U(P.avatar)); attr('reelavatar', 'alt', P.name || ''); txt('reelname', P.name); txt('reelrole', P.role);
  h.__socials = socials(C.socials);

  // name + fan
  set('wordmark', `<span class="w"><span>${E(S.wordFirst)}</span></span> <span class="w"><span>${E(S.wordLast)}<span class="dot">.</span></span></span><span class="sr-only"> — ${E(P.role || '')}${P.location ? ', ' + E(P.location) : ''}</span>`);
  set('herosub', `<b>${E(S.subBold)}</b> ${E(S.subRest)} <span class="serif" style="color:#8A1A18">${E(S.subAccent)}</span>.`);
  const cards = (S.cards || []).filter(c => c.image).slice(0, 6), half = Math.ceil(cards.length / 2);
  const OFF = [['min(13.5vw,190px)', 5, 0], ['min(27vw,380px)', 11, 14], ['min(40vw,560px)', 16, 40]];
  const left = cards.slice(0, half).reverse(), right = cards.slice(half);
  const cardHTML = (c, i, side) => { const [x, r, y] = OFF[Math.min(i, 2)]; const tx = side < 0 ? `calc(${x} * -1)` : x;
    return `<div class="card" style="--tx:${tx};--r:${side * r}deg;--ty:${y}px" data-cursor="View"><img class="art" src="${E(U(c.image))}" alt="${E([c.title, c.subtitle].filter(Boolean).join(' — '))} | design by ${E(P.name || '')}" decoding="async"><div class="lbl">${E(c.title)}<small>${E(c.subtitle)}</small></div></div>`; };
  set('fan', left.map((c, i) => cardHTML(c, i, -1)).reverse().join('')
    + `<div class="card me" style="--tx:0px;--r:0deg;--ty:-10px" data-cursor="Hi!"><img src="${E(U(P.photo))}" alt="${E(P.name)}" width="720" height="960"></div>`
    + right.map((c, i) => cardHTML(c, i, 1)).join('')
    + (S.tags || []).slice(0, 4).map((t, i) => `<div class="tagfly t${i + 1}" aria-hidden="true"><svg><use href="#i-ptr"/></svg><span>${E(t)}</span></div>`).join(''));
  txt('herostatus', P.status); txt('heroloc', S.locationLine);
  txt('cta1', S.primaryCta); h.__cta2 = S.secondaryCta || 'WhatsApp'; attr('cta2', 'href', waLink(CT.whatsapp) || '#contact');

  // portfolio
  const PF = C.portfolio || {}, secs = (PF.sections || []).filter(s => s.visible !== false);
  set('pfhead', head(PF, 'pf-title'));
  set('jump', secs.map(s => `<a href="#${E(s.id)}">${icon(s.icon || 'spark')}${E(s.title)}</a>`).join(''));
  set('crafts', secs.map(s => craft(Object.assign({}, s, {items: (s.items || []).map(it => Object.assign({craft: s.title, by: P.name}, it))}))).join(''));

  // services
  const SV = C.services || {};
  set('svhead', head(SV, 'sv-title'));
  set('svcgrid', (SV.items || []).map(s => s.featured
    ? `<div class="svc lead-svc"><span class="ic">${icon(s.icon || 'film')}</span><h3>${E(s.title)}</h3><p>${E(s.text)}</p>${(s.bullets || []).length ? `<ul>${s.bullets.map(x => `<li>${E(x)}</li>`).join('')}</ul>` : ''}</div>`
    : `<div class="svc glass"><span class="ic">${icon(s.icon || 'spark')}</span><h3>${E(s.title)}</h3><p>${E(s.text)}</p></div>`).join(''));
  set('flow', (SV.steps || []).map(s => `<div><h4>${E(s.title)}</h4><p>${E(s.text)}</p></div>`).join(''));
  attr('flow', 'hidden', !(SV.steps || []).length);

  // clients
  const CL = C.clients || {};
  set('clhead', head(CL, 'cl-title'));
  // each cell holds one logo; with a website it becomes a link that covers the whole cell
  const site = u => { u = String(u || '').trim(); return !u ? '' : U(/^https?:\/\//i.test(u) ? u : /^[\w-]+(\.[\w-]+)+/.test(u) ? 'https://' + u : ''); };
  set('logos', (CL.logos || []).map(l => {
    const inner = `${l.logo ? `<img src="${E(U(l.logo))}" alt="${E(l.name)}">` : `<b class="wm">${E(l.name)}</b>`}<small>${E(l.logo ? l.name : l.subtitle)}</small>`;
    const href = site(l.url);
    return `<div>${href ? `<a class="lg" href="${E(href)}" target="_blank" rel="noopener" aria-label="${E(l.name)} website (opens in a new tab)">${inner}<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>` : `<span class="lg">${inner}</span>`}</div>`;
  }).join(''));
  const q = (CL.quotes || []).filter(x => x.quote);
  set('quotes', q.map(x => `<figure class="quote glass"><p>${E(x.quote)}</p><figcaption class="who">${x.photo ? `<img src="${E(U(x.photo))}" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover">` : '<i></i>'}<div>${E(x.name)}<small>${E(x.role)}</small></div></figcaption></figure>`).join(''));
  attr('quotes', 'hidden', !q.length);

  // about
  const AB = C.about || {};
  if (P.photo) attr('abphoto', 'src', U(P.photo)); attr('abphoto', 'alt', `Portrait of ${P.name || ''}, ${P.role || ''}`);
  txt('abname', P.name); txt('abloc', P.location); txt('abstatus', P.status);
  set('abhead', `<span class="label">${E(AB.label)}</span><h2 class="h2" id="ab-title">${accentTitle(AB.title, AB.accent)}</h2>`);
  set('abbio', String(AB.bio || '').split(/\n\s*\n/).filter(p => p.trim()).map(p => `<p class="lede">${E(p.trim())}</p>`).join(''));
  set('timeline', (AB.timeline || []).map(t => `<li class="stop"><span class="stop-logo" aria-hidden="true">${U(t.logo) ? `<img src="${E(U(t.logo))}" alt="" loading="lazy">` : E(String(t.title || '').trim().charAt(0).toUpperCase())}</span><div><time>${E(t.time)}</time><h3>${E(t.title)}</h3><p>${E(t.role)}</p></div></li>`).join(''));
  attr('timeline', 'hidden', !(AB.timeline || []).length);
  set('tools', (AB.tools || []).map(t => `<span>${E(t)}</span>`).join(''));

  // contact
  set('ct-title', accentTitle(CT.title, CT.accent, 'serif fire'));
  txt('ctlede', CT.lede);
  set('channels', (CT.channels || []).filter(c => c.value).map(c => `<a href="${E(U(c.url) || '#')}" target="_blank" rel="noopener"><span class="ic">${icon(c.icon || 'globe')}</span><div><small>${E(c.label)}</small>${E(c.value)}</div>${icon('arrow', 'i go')}</a>`).join(''));
  set('needs', (CT.needs || []).map((n, i) => `<label><input type="checkbox" name="need" value="${E(n)}"${i === 0 ? ' checked' : ''}><span>${E(n)}</span></label>`).join(''));
  set('fb', (CT.budgets || []).map(x => `<option>${E(x)}</option>`).join(''));
  attr('wa', 'href', waLink(CT.whatsapp) || '#contact'); attr('wa', 'hidden', !waLink(CT.whatsapp));

  // footer
  const F = C.footer || {};
  set('footbrand', F.logo ? `<div class="foot-logo"><img src="${E(U(F.logo))}" alt="${E(F.giantText || P.name || 'Logo')}"></div>` : `<div class="giant" aria-hidden="true">${E(F.giantText || P.name)}</div>`);
  set('footsoc', F.showSocials !== false ? socials(C.socials) : '');
  txt('copyright', F.copyright); txt('tagline', F.tagline);
  set('footlinks', (F.links || []).filter(l => l.label).map(l => `<a href="${E(U(l.url) || '#')}"${/^https?:/i.test(l.url) ? ' target="_blank" rel="noopener"' : ''}>${E(l.label)}</a>`).join(''));
  return {h, t, a};
}


const api = {parts, E, U};
if (typeof module === 'object' && module.exports) module.exports = api; else root.TTA_CORE = api;
})(typeof self !== 'undefined' ? self : this);
