const http=require("http");
const fs=require("fs");
const path=require("path");
const port=Number(process.env.PORT)||4173;
const root=__dirname;
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8"};
http.createServer((request,response)=>{
  const pathname=decodeURIComponent(new URL(request.url,"http://localhost").pathname);
  const relativePath=pathname=== "/"?"index.html":pathname.replace(/^\/+/,"");
  const filePath=path.resolve(root,relativePath);
  if(!filePath.startsWith(root+path.sep)){response.writeHead(403).end("Forbidden");return}
  fs.readFile(filePath,(error,data)=>{
    if(error){response.writeHead(error.code==="ENOENT"?404:500).end(error.code==="ENOENT"?"Not found":"Server error");return}
    response.writeHead(200,{"Content-Type":types[path.extname(filePath)]||"application/octet-stream"});response.end(data);
  });
}).listen(port,"0.0.0.0",()=>console.log(`FrameMotion running at http://localhost:${port}`));
