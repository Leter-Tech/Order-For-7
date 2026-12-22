const {createServer} = require('node:http');
const {createReadStream} = require('node:fs');
const {stat} = require('node:fs/promises');
const {resolve, sep, extname} = require('node:path');
const {spawn} = require('node:child_process');

const root = __dirname;
const types = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.glb':'model/gltf-binary',
  '.png':'image/png', '.ttf':'font/ttf', '.jpg':'image/jpeg', '.wav':'audio/wav', '.mp3':'audio/mpeg', '.ogg':'audio/ogg',
};
const server = createServer(async (request,response)=>{
  try {
    const pathname = decodeURIComponent(new URL(request.url,'http://localhost').pathname);
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    const type = types[extname(file)];
    if (!file.startsWith(root+sep) || !type) throw new Error('Invalid asset');
    const {size} = await stat(file);
    const match = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
    const start = match ? Number(match[1]) : 0;
    const end = match?.[2] ? Math.min(size-1,Number(match[2])) : size-1;
    if (start > end) { response.writeHead(416,{'Content-Range':'bytes */'+size}).end();return; }
    const headers = {'Content-Type':type,'Content-Length':end-start+1,'Accept-Ranges':'bytes'};
    if(match) headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    response.writeHead(match ? 206 : 200, headers);
    if(request.method==='HEAD'){response.end();return;}
    const stream=createReadStream(file,{start,end});
    response.on('close',()=>stream.destroy());
    stream.on('error',()=>response.destroy());
    stream.pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});
server.listen(0,'127.0.0.1',()=>{
  const url=`http://127.0.0.1:${server.address().port}/`;
  console.log(`Order for Seven is running at ${url}\nKeep this window open while you play.`);
  if(process.argv.includes('--open')){
    const [program,args] = process.platform==='darwin' ? ['open',[url]] :
      process.platform==='win32' ? ['cmd',['/c','start','',url]] : ['xdg-open',[url]];
    spawn(program,args,{stdio:'ignore',detached:true}).on('error',()=>{}).unref();
  }
});
