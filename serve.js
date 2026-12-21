import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const routes = new Set([
  '/example/sky/app.js', '/example/sky/hills.js',
  ...['sky.js','mist.js','banks.png','accents.png'].map(file=>'/skills/threejs-sky/assets/'+file),
  '/example/app.js', '/skills/threejs-trees/assets/trees.js',
  '/node_modules/three/build/three.module.js', '/node_modules/three/build/three.core.js',
  '/node_modules/three/examples/jsm/controls/OrbitControls.js'
]);

export function start(port = 0) {
  return new Promise((resolve, reject) => {
    const server = createServer(async (req,res) => {
      const path = req.url.split('?')[0];
      const html = path === '/' || path === '/sky/' || path === '/sky';
      if (!html && !routes.has(path)) return res.writeHead(404).end();
      try {
        const data = await readFile(new URL(html ? (path === '/' ? './example/index.html' : './example/sky/index.html') : '.'+path, import.meta.url));
        res.writeHead(200, {'Content-Type':path.endsWith('.png') ? 'image/png' : (html ? 'text/html' : 'text/javascript')+'; charset=utf-8'});
        res.end(data);
      } catch {
        res.writeHead(404).end('Missing file. Run npm ci first.');
      }
    });
    server.once('error', reject);
    server.listen(port,'127.0.0.1', () => resolve(server));
  });
}

if (pathToFileURL(process.argv[1]).href === import.meta.url) {
  const server = await start(Number(process.env.PORT || 4173));
  console.log('Sky  http://127.0.0.1:' + server.address().port + '/sky/');
  console.log('http://127.0.0.1:' + server.address().port + '/');
}
