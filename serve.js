import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const chapters = ['meadow','river','coast','night','wildlife'];
const routes = new Set([
  '/example/flowers/app.js', '/example/flowers/lawn.js',
  ...['flowers','flower-geometry','blooming'].map(name=>'/skills/threejs-flowers/assets/'+name+'.js'),
  '/example/lab.js', ...chapters.map(id=>'/skills/threejs-'+id+'/assets/'+id+'.js'),
  '/example/sky/app.js', '/example/sky/hills.js',
  ...['sky.js','mist.js','banks.png','accents.png'].map(file=>'/skills/threejs-sky/assets/'+file),
  '/example/app.js',
  ...['trees','species','architecture','foliage','seasonal','grove'].map(name=>'/skills/threejs-trees/assets/'+name+'.js'),
  '/node_modules/three/build/three.module.js', '/node_modules/three/build/three.core.js',
  '/node_modules/three/examples/jsm/controls/OrbitControls.js'
]);

export function start(port = 0) {
  return new Promise((resolve, reject) => {
    const server = createServer(async (req,res) => {
      const path = req.url.split('?')[0];
      const section = path.replace(/\/$/,'');
      const html = section==='' ? 'index' : section==='/sky' ? 'sky/index' :
        section==='/flowers' ? 'flowers/index' : section==='/review' ? 'review' : chapters.some(id=>section==='/'+id) ? 'lab' : null;
      const preview = /^\/previews\/(?:[a-z]+\/)?[a-z0-9-]+\.(jpg|gif)$/.exec(path);
      if (!html && !preview && !routes.has(path)) return res.writeHead(404).end();
      try {
        const data = await readFile(new URL(html ? './example/'+html+'.html' : '.'+path, import.meta.url));
        res.writeHead(200, {'Content-Type':preview ? 'image/'+(preview[1]==='jpg'?'jpeg':'gif') : path.endsWith('.png') ? 'image/png' : (html ? 'text/html' : 'text/javascript')+'; charset=utf-8'});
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
  console.log('Review  http://127.0.0.1:' + server.address().port + '/review/');
  console.log('Flowers  http://127.0.0.1:' + server.address().port + '/flowers/');
  console.log('Sky  http://127.0.0.1:' + server.address().port + '/sky/');
  console.log('http://127.0.0.1:' + server.address().port + '/');
}
