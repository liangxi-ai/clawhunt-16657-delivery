import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const types = {'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'};
const allowed = /^\/(?:index\.html|style\.css|src\/[a-z]+\.mjs|assets\/(?!cover\.png)[a-z]+\.(?:png|webp|mp3))$/;
export function server() {
  return createServer(async (req,res)=>{
    let path=req.url.split('?')[0];
    if(path==='/') path='/index.html';
    if(!allowed.test(path)) return res.writeHead(404).end();
    if(!['GET','HEAD'].includes(req.method)) return res.writeHead(405,{Allow:'GET, HEAD'}).end();
    try {
      const data=await readFile(new URL(`.${path}`,import.meta.url));
      res.writeHead(200,{'Content-Type':types[extname(path)],'Content-Length':data.length,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});
      res.end(req.method==='HEAD'?undefined:data);
    } catch { res.writeHead(404).end(); }
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const port=Number(process.argv[2] ?? 8080);
  server().listen(port,'127.0.0.1',()=>console.log(`风屿邮局 · http://127.0.0.1:${port}/`));
}
