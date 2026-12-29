import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const files = new Map([
  ['/', 'guide.html'],
  ['/guide.html', 'guide.html'],
  ['/game.html', 'game.html'],
]);
const port = Number(process.env.PORT || 4173);
const server = createServer(async (req, res) => {
  const file = files.get(req.url);
  if (!file) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(resolve('dist', file));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch {
    res.writeHead(503).end('Run npm run build first.');
  }
});
server.listen(port, '127.0.0.1', () => console.log('Guide and demo at http://127.0.0.1:' + port));
