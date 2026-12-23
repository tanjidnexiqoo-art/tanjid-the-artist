// Vercel entry: vercel.json rewrites "/", robots.txt, sitemap.xml, content.json and /api/* here.
// The original path arrives as ?__p=… and is handed to the same handler the local server uses.
const handler = require('../server.js');
module.exports = (req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = u.searchParams.get('__p');
  if (p) { u.searchParams.delete('__p'); const q = u.searchParams.toString(); req.url = p + (q ? '?' + q : ''); }
  return handler(req, res);
};
