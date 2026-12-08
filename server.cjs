const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const files = {'/':'index.html','/index.html':'index.html','/style.css':'style.css','/core.js':'core.js','/app.js':'app.js','/README.md':'README.md'};
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.md':'text/plain; charset=utf-8'};
http.createServer((req,res)=>{
  const file = files[new URL(req.url,'http://localhost').pathname];
  if (!file) { res.writeHead(404); res.end('Not found'); return; }
  fs.readFile(path.join(__dirname,file),(error,data)=>{
    if(error){res.writeHead(500);res.end('Could not read file');return;}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]});res.end(data);
  });
}).listen(4173,'127.0.0.1',()=>console.log('Memoraic: http://127.0.0.1:4173'));
