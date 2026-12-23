#!/usr/bin/env node
/* tanjidtheartist — website + admin panel server. No npm packages needed.
   Run:  node server.js          → site at http://localhost:8000, admin at http://localhost:8000/admin
   Env:  PORT=8000  ADMIN_PASSWORD=yourpass (optional; otherwise you set one the first time you open /admin) */
'use strict';
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUB = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data');
const CONTENT = path.join(DATA, 'content.json');
const ADMIN = path.join(DATA, 'admin.json');
const BACKUPS = path.join(DATA, 'backups');
const UPLOADS = path.join(PUB, 'uploads');
const PORT = +process.env.PORT || 8000;
const MAX_UPLOAD = 1024 * 1024 * 1024; // 1 GB per file
const TOKEN_TTL = 1000 * 60 * 60 * 24 * 7; // 7 days

// On Vercel (or any read-only host) the site is served read-only: pages render, editing is done on your computer.
const READ_ONLY = !!(process.env.VERCEL || process.env.READ_ONLY);
if (!READ_ONLY) for (const d of [DATA, BACKUPS, UPLOADS]) { try { fs.mkdirSync(d, { recursive: true }); } catch {} }
const TEMPLATE = fs.existsSync(path.join(ROOT, 'templates', 'index.html')) ? path.join(ROOT, 'templates', 'index.html') : path.join(PUB, 'index.html');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/mp4', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const UPLOAD_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg', '.mp4', '.webm', '.mov', '.m4v']);

/* ---------- auth ---------- */
const sessions = new Map(); // token -> expiry
function readAdmin() { try { return JSON.parse(fs.readFileSync(ADMIN, 'utf8')); } catch { return null; } }
function hashPw(pw, salt = crypto.randomBytes(16).toString('hex')) { return { salt, hash: crypto.scryptSync(String(pw), salt, 64).toString('hex') }; }
function checkPw(pw) {
  if (process.env.ADMIN_PASSWORD) { const a = Buffer.from(String(pw)), b = Buffer.from(process.env.ADMIN_PASSWORD); return a.length === b.length && crypto.timingSafeEqual(a, b); }
  const rec = readAdmin(); if (!rec) return false;
  const h = crypto.scryptSync(String(pw), rec.salt, 64); return crypto.timingSafeEqual(h, Buffer.from(rec.hash, 'hex'));
}
const hasPassword = () => !!process.env.ADMIN_PASSWORD || !!readAdmin();
function newToken() { const t = crypto.randomBytes(32).toString('hex'); sessions.set(t, Date.now() + TOKEN_TTL); return t; }
function authed(req) { const m = /^Bearer (\w+)$/.exec(req.headers.authorization || ''); if (!m) return false; const exp = sessions.get(m[1]); if (!exp || exp < Date.now()) { sessions.delete(m[1]); return false; } return true; }
const fails = new Map(); // ip -> {n, until}
function limited(ip) { const f = fails.get(ip); return f && f.until > Date.now(); }
function failed(ip) { const f = fails.get(ip) || { n: 0, until: 0 }; f.n++; if (f.n >= 5) { f.until = Date.now() + 60_000; f.n = 0; } fails.set(ip, f); }

/* ---------- helpers ---------- */
function send(res, code, body, type = 'application/json; charset=utf-8', extra = {}) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': buf.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(buf);
}
const json = (res, code, obj) => send(res, code, obj);
function readBody(req, limit = 5 * 1024 * 1024) {
  return new Promise((ok, bad) => { let n = 0; const chunks = [];
    req.on('data', c => { n += c.length; if (n > limit) { bad(Object.assign(new Error('Body too large'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks).toString('utf8'))); req.on('error', bad); });
}
function safeName(name) {
  const ext = path.extname(name).toLowerCase();
  const base = path.basename(name, path.extname(name)).normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file';
  return { base, ext };
}
async function uniquePath(dir, base, ext) { let n = 0, p; do { p = path.join(dir, `${base}${n ? '-' + n : ''}${ext}`); n++; } while (await fsp.access(p).then(() => true, () => false)); return p; }
async function writeAtomic(file, text) { const tmp = file + '.' + process.pid + '.tmp'; await fsp.writeFile(tmp, text); await fsp.rename(tmp, file); }
async function pruneBackups(keep = 40) { const f = (await fsp.readdir(BACKUPS)).filter(x => x.endsWith('.json')).sort(); for (const x of f.slice(0, Math.max(0, f.length - keep))) await fsp.unlink(path.join(BACKUPS, x)).catch(() => {}); }

/* ---------- static files with Range support ---------- */
async function serveStatic(req, res, rel) {
  let file = path.normalize(path.join(PUB, decodeURIComponent(rel)));
  if (!file.startsWith(PUB)) return send(res, 403, 'Forbidden', 'text/plain');
  let st = await fsp.stat(file).catch(() => null);
  if (st && st.isDirectory()) { file = path.join(file, 'index.html'); st = await fsp.stat(file).catch(() => null); }
  if (!st) return send(res, 404, 'Not found', 'text/plain');
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const cache = /\.(html|js|json)$/.test(file) ? 'no-cache' : 'public, max-age=3600';
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (range) {
    let start = range[1] ? +range[1] : st.size - +range[2], end = range[1] && range[2] ? +range[2] : st.size - 1;
    if (!range[1] && !range[2] || start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
    end = Math.min(end, st.size - 1);
    res.writeHead(206, { 'Content-Type': type, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Cache-Control': cache });
    if (req.method === 'HEAD') return res.end();
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

/* ---------- API ---------- */
async function api(req, res, url) {
  const ip = req.socket.remoteAddress, p = url.pathname, m = req.method;

  if (p === '/api/status' && m === 'GET') return json(res, 200, READ_ONLY ? { readOnly: true } : { hasPassword: hasPassword(), authed: authed(req), envPassword: !!process.env.ADMIN_PASSWORD });
  if (READ_ONLY) return json(res, 403, { error: 'This is the live website, which is read-only. Edit on your computer (http://localhost:8000/admin), then upload the changed files to GitHub.' });

  if (p === '/api/setup' && m === 'POST') {
    if (hasPassword()) return json(res, 409, { error: 'A password is already set. Log in instead.' });
    const { password } = JSON.parse(await readBody(req) || '{}');
    if (!password || String(password).length < 6) return json(res, 400, { error: 'Use at least 6 characters.' });
    await writeAtomic(ADMIN, JSON.stringify(hashPw(password)));
    return json(res, 200, { token: newToken() });
  }

  if (p === '/api/login' && m === 'POST') {
    if (limited(ip)) return json(res, 429, { error: 'Too many tries. Wait a minute and try again.' });
    const { password } = JSON.parse(await readBody(req) || '{}');
    if (!hasPassword()) return json(res, 400, { error: 'No password set yet.' });
    if (!checkPw(password || '')) { failed(ip); return json(res, 401, { error: 'Wrong password.' }); }
    fails.delete(ip); return json(res, 200, { token: newToken() });
  }

  if (!authed(req)) return json(res, 401, { error: 'Log in first.' });

  if (p === '/api/logout' && m === 'POST') { sessions.delete((req.headers.authorization || '').slice(7)); return json(res, 200, { ok: true }); }

  if (p === '/api/password' && m === 'POST') {
    if (process.env.ADMIN_PASSWORD) return json(res, 400, { error: 'The password comes from ADMIN_PASSWORD. Change it there.' });
    const { current, password } = JSON.parse(await readBody(req) || '{}');
    if (!checkPw(current || '')) return json(res, 401, { error: 'Current password is wrong.' });
    if (!password || String(password).length < 6) return json(res, 400, { error: 'Use at least 6 characters.' });
    await writeAtomic(ADMIN, JSON.stringify(hashPw(password)));
    return json(res, 200, { ok: true });
  }

  if (p === '/api/content' && m === 'GET') return send(res, 200, await fsp.readFile(CONTENT));

  if (p === '/api/content' && m === 'PUT') {
    const text = await readBody(req);
    let data; try { data = JSON.parse(text); } catch { return json(res, 400, { error: 'That is not valid JSON.' }); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return json(res, 400, { error: 'Content must be an object.' });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    await fsp.copyFile(CONTENT, path.join(BACKUPS, `content-${stamp}.json`)).catch(() => {});
    await writeAtomic(CONTENT, JSON.stringify(data, null, 2));
    pruneBackups();
    return json(res, 200, { ok: true, savedAt: new Date().toISOString() });
  }

  if (p === '/api/backups' && m === 'GET') {
    const f = (await fsp.readdir(BACKUPS)).filter(x => x.endsWith('.json')).sort().reverse();
    return json(res, 200, f.map(name => ({ name })));
  }
  if (p === '/api/restore' && m === 'POST') {
    const { name } = JSON.parse(await readBody(req) || '{}');
    if (!/^content-[\w-]+\.json$/.test(name || '')) return json(res, 400, { error: 'Unknown backup.' });
    const src = path.join(BACKUPS, name); const text = await fsp.readFile(src, 'utf8').catch(() => null);
    if (!text) return json(res, 404, { error: 'Backup not found.' });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    await fsp.copyFile(CONTENT, path.join(BACKUPS, `content-${stamp}.json`)).catch(() => {});
    await writeAtomic(CONTENT, text);
    return json(res, 200, { ok: true });
  }

  if (p === '/api/upload' && m === 'POST') {
    const { base, ext } = safeName(url.searchParams.get('name') || 'file');
    if (!UPLOAD_EXT.has(ext)) return json(res, 400, { error: `File type ${ext || '(none)'} is not allowed. Use images (png, jpg, webp, gif, svg) or video (mp4, webm, mov).` });
    const len = +req.headers['content-length'] || 0;
    if (len > MAX_UPLOAD) return json(res, 413, { error: 'File is larger than 1 GB.' });
    const dest = await uniquePath(UPLOADS, base, ext), tmp = dest + '.part';
    let n = 0, aborted = false;
    await new Promise((ok, bad) => {
      const out = fs.createWriteStream(tmp);
      req.on('data', c => { n += c.length; if (n > MAX_UPLOAD && !aborted) { aborted = true; req.unpipe(out); out.destroy(); bad(Object.assign(new Error('File is larger than 1 GB.'), { code: 413 })); } });
      req.pipe(out); out.on('finish', ok); out.on('error', bad); req.on('error', bad);
    }).catch(async e => { await fsp.unlink(tmp).catch(() => {}); throw e; });
    if (!n) { await fsp.unlink(tmp).catch(() => {}); return json(res, 400, { error: 'The file was empty.' }); }
    await fsp.rename(tmp, dest);
    return json(res, 200, { path: 'uploads/' + path.basename(dest), bytes: n });
  }

  if (p === '/api/uploads' && m === 'GET') {
    const names = (await fsp.readdir(UPLOADS)).filter(x => !x.startsWith('.') && !x.endsWith('.part'));
    const list = await Promise.all(names.map(async name => { const st = await fsp.stat(path.join(UPLOADS, name)); return { path: 'uploads/' + name, bytes: st.size, modified: st.mtimeMs }; }));
    return json(res, 200, list.sort((a, b) => b.modified - a.modified));
  }

  if (p === '/api/upload' && m === 'DELETE') {
    const rel = url.searchParams.get('path') || '';
    if (!/^uploads\/[^/\\]+$/.test(rel) || rel.includes('..')) return json(res, 400, { error: 'Only files in uploads/ can be deleted.' });
    await fsp.unlink(path.join(PUB, rel)).catch(() => {});
    return json(res, 200, { ok: true });
  }

  return json(res, 404, { error: 'Unknown API route.' });
}

/* ---------- SEO: server-side render of the homepage ---------- */
const core = require('./public/render-core.js');
const escA = v => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escT = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function siteUrl(C, req) {
  const set = ((C.seo || {}).siteUrl || '').trim().replace(/\/+$/, '');
  if (set) return set;
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0];
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host || 'localhost:' + PORT}`;
}
const abs = (base, p) => !p ? '' : /^https?:\/\//i.test(p) ? p : `${base}/${String(p).replace(/^\.?\//, '')}`;
function seoHead(C, base) {
  const S = C.seo || {}, P = C.profile || {}, H = C.hero || {};
  const title = S.title || `${P.name || 'Portfolio'}`, desc = S.description || '';
  const img = abs(base, S.ogImage || 'og-image.jpg');
  const same = (C.socials || []).map(x => x.url).filter(u => /^https?:/i.test(u || ''));
  const services = ((C.services || {}).items || []).map(x => x.title).filter(Boolean);
  const areas = S.areaServed && S.areaServed.length ? S.areaServed : ['United States', 'Canada', 'United Kingdom', 'European Union', 'Australia', 'United Arab Emirates', 'Saudi Arabia', 'Qatar'];
  const person = { '@type': 'Person', '@id': base + '/#person', name: P.name, jobTitle: P.role, image: abs(base, P.photo), url: base + '/', sameAs: same,
    address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' }, knowsAbout: services, email: (C.contact || {}).email ? 'mailto:' + C.contact.email : undefined };
  const graph = [
    { '@type': 'WebSite', '@id': base + '/#website', url: base + '/', name: S.siteName || 'tanjid the artist', inLanguage: 'en', publisher: { '@id': base + '/#person' } },
    person,
    { '@type': 'ProfessionalService', '@id': base + '/#service', name: S.siteName || 'tanjid the artist', url: base + '/', image: img, description: desc, founder: { '@id': base + '/#person' },
      areaServed: areas.map(n => ({ '@type': 'Place', name: n })), serviceType: services, priceRange: '$$', sameAs: same,
      address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' } },
  ];
  if (H.video) graph.push({ '@type': 'VideoObject', name: `${P.name || ''} Showreel`.trim(), description: S.showreelDescription || `Showreel of video editing, motion graphics and design work by ${P.name || ''}.`,
    thumbnailUrl: abs(base, H.poster), contentUrl: abs(base, H.video), uploadDate: S.showreelDate || '2026-12-01', creator: { '@id': base + '/#person' } });
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return [
    `<title>${escT(title)}</title>`,
    `<meta name="description" content="${escA(desc)}">`,
    `<link rel="canonical" href="${escA(base + '/')}">`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1">`,
    `<meta name="author" content="${escA(P.name)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${escA(S.siteName || 'tanjid the artist')}">`,
    `<meta property="og:title" content="${escA(S.ogTitle || title)}">`,
    `<meta property="og:description" content="${escA(desc)}">`,
    `<meta property="og:url" content="${escA(base + '/')}">`,
    `<meta property="og:image" content="${escA(img)}">`,
    `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${escA((P.name || '') + ' — ' + (P.role || ''))}">`,
    `<meta property="og:locale" content="en_US">`,
    H.video ? `<meta property="og:video" content="${escA(abs(base, H.video))}">` : '',
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escA(S.ogTitle || title)}">`,
    `<meta name="twitter:description" content="${escA(desc)}">`,
    `<meta name="twitter:image" content="${escA(img)}">`,
    `<script type="application/ld+json">${ld}</script>`,
  ].filter(Boolean).join('\n');
}
function fillById(html, id, fn) {
  const re = new RegExp(`<([a-zA-Z0-9]+)([^>]*\\bid="${id}"[^>]*)>`);
  const m = re.exec(html); if (!m) return html;
  return fn(html, m);
}
async function renderHome(req) {
  const [tpl, raw] = await Promise.all([fsp.readFile(TEMPLATE, 'utf8'), fsp.readFile(CONTENT, 'utf8')]);
  const C = JSON.parse(raw), base = siteUrl(C, req);
  let html = tpl.replace(/<title>[\s\S]*?<\/title>\s*/, '').replace(/<meta name="description"[^>]*>\s*/, '');
  html = html.replace('</head>', seoHead(C, base) + '\n</head>');
  let p; try { p = core.parts(C); } catch (e) { return html; }
  const insertAfterOpen = (h, m, inner) => { const at = m.index + m[0].length; return h.slice(at, at + 2) === '</' ? h.slice(0, at) + inner + h.slice(at) : h; };
  for (const [id, inner] of Object.entries(p.h)) if (!id.startsWith('__')) html = fillById(html, id, (h, m) => insertAfterOpen(h, m, inner));
  for (const [id, v] of Object.entries(p.t)) html = fillById(html, id, (h, m) => insertAfterOpen(h, m, escT(v)));
  for (const [id, attrs] of Object.entries(p.a)) html = fillById(html, id, (h, m) => {
    let open = m[0];
    for (const [k, v] of Object.entries(attrs)) {
      open = open.replace(new RegExp(`\\s${k}(="[^"]*")?(?=[\\s>/])`), '');
      if (v === true) open = open.replace(/>$/, ` ${k}>`); else if (v !== false) open = open.replace(/>$/, ` ${k}="${escA(v)}">`);
    }
    return h.slice(0, m.index) + open + h.slice(m.index + m[0].length);
  });
  if ((C.intro || {}).enabled === false) html = html.replace('<body class="locked">', '<body>');
  html = html.split('<div data-socials></div>').join(`<div data-socials>${p.h.__socials || ''}</div>`);
  html = html.replace(/(<a [^>]*id="cta2"[^>]*>[\s\S]*?<span>)(<\/span>)/, `$1${escT(p.h.__cta2)}$2`);
  return html;
}
async function robotsTxt(req) {
  const C = JSON.parse(await fsp.readFile(CONTENT, 'utf8'));
  return `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${siteUrl(C, req)}/sitemap.xml\n`;
}
async function sitemapXml(req) {
  const [raw, st] = await Promise.all([fsp.readFile(CONTENT, 'utf8'), fsp.stat(CONTENT)]);
  const C = JSON.parse(raw), base = siteUrl(C, req), x = s => escT(s).replace(/"/g, '&quot;');
  const imgs = [];
  for (const s of (C.portfolio || {}).sections || []) for (const it of s.items || []) {
    const src = it.type === 'video' ? it.poster : it.src; if (src) imgs.push({ loc: abs(base, src), title: [it.title, it.subtitle].filter(Boolean).join(' — ') });
  }
  if ((C.profile || {}).photo) imgs.push({ loc: abs(base, C.profile.photo), title: C.profile.name });
  const H = C.hero || {};
  const video = H.video ? `<video:video><video:thumbnail_loc>${x(abs(base, H.poster))}</video:thumbnail_loc><video:title>${x(((C.profile || {}).name || '') + ' Showreel')}</video:title><video:description>${x((C.seo || {}).description || '')}</video:description><video:content_loc>${x(abs(base, H.video))}</video:content_loc></video:video>` : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n<url><loc>${x(base + '/')}</loc><lastmod>${st.mtime.toISOString().slice(0, 10)}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority>${imgs.map(i => `<image:image><image:loc>${x(i.loc)}</image:loc><image:title>${x(i.title)}</image:title></image:image>`).join('')}${video}</url>\n</urlset>\n`;
}

/* ---------- router ---------- */
async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', 'text/plain');
    if (url.pathname === '/content.json') { const buf = await fsp.readFile(CONTENT); return send(res, 200, buf, TYPES['.json'], { 'Cache-Control': 'no-cache' }); }
    if (url.pathname === '/admin' || url.pathname === '/admin/') return serveStatic(req, res, 'admin.html');
    if (url.pathname === '/' || url.pathname === '/index.html') return send(res, 200, await renderHome(req), TYPES['.html'], { 'Cache-Control': 'no-cache' });
    if (url.pathname === '/robots.txt') return send(res, 200, await robotsTxt(req), TYPES['.txt'], { 'Cache-Control': 'no-cache' });
    if (url.pathname === '/sitemap.xml') return send(res, 200, await sitemapXml(req), 'application/xml; charset=utf-8', { 'Cache-Control': 'no-cache' });
    if (url.pathname === '/favicon.ico') return serveStatic(req, res, 'favicon.ico');
    return await serveStatic(req, res, url.pathname);
  } catch (e) {
    if (!res.headersSent) json(res, e.code === 413 ? 413 : 500, { error: e.code === 413 ? e.message : 'Server error: ' + e.message });
    else res.destroy();
  }
}

module.exports = handler;

if (require.main === module) {
const server = http.createServer(handler);
server.requestTimeout = 0; // allow long video uploads
server.listen(PORT, () => {
  console.log(`\n  tanjidtheartist is running\n  Website:  http://localhost:${PORT}\n  Admin:    http://localhost:${PORT}/admin\n  ${hasPassword() ? 'Log in with your admin password.' : 'Open the admin page to set your password.'}\n  Stop with Ctrl+C\n`);
});
}
