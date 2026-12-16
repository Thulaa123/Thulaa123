import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const port = Number(process.env.PORT || 4177);
const server = createServer(async (request, response) => {
  if (request.url !== '/') return response.writeHead(404).end();
  const content = await readFile(new URL('data/preview.html', import.meta.url)).catch(() => null);
  if (!content) return response.writeHead(404).end('Run npm run render first.');
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  response.end(content);
});
server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
