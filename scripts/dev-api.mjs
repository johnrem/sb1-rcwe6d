// Local stand-in for Netlify Functions: serves /api/pickem/* and /api/yt-channel
// on http://localhost:8788 so `npm run dev` (which proxies /api here) works offline.
// Pick'em data is kept as JSON files in .pickem-data/.
import { createServer } from 'node:http';

process.env.PICKEM_LOCAL_STORE ??= '.pickem-data';
process.env.PICKEM_SESSION_SECRET ??= 'local-dev-secret';
process.env.PICKEM_ADMIN_KEY ??= 'dev';
process.env.PICKEM_TEST_SIGNIN ??= '1';

const routes = [
  ['/api/pickem', (await import('../netlify/functions/pickem.mjs')).default],
  ['/api/yt-channel', (await import('../netlify/functions/yt-channel.mjs')).default],
];
const port = Number(process.env.PORT ?? 8788);

createServer(async (req, res) => {
  const handler = routes.find(([prefix]) => req.url.startsWith(prefix))?.[1];
  if (!handler) {
    res.writeHead(404).end();
    return;
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const request = new Request(`http://localhost:${port}${req.url}`, {
    method: req.method,
    headers: req.headers,
    body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
  });
  const response = await handler(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, () => console.log(`Pick'em dev API on http://localhost:${port} (producer key: ${process.env.PICKEM_ADMIN_KEY})`));
