import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {modelPlan,provider} from './llm.mjs';
import {tradeRequest} from './dist/review.mjs';
const availableFiles={'/':'index.html','/index.html':'index.html','/app.mjs':'app.mjs','/review.mjs':'review.mjs','/archive.mjs':'archive.mjs','/style.css':'style.css'};
for(const file of ['browser-model.mjs','vendor/wllama.mjs','vendor/wllama.wasm','vendor/LICENCE-wllama.txt'])availableFiles['/'+file]=file;
let busy=false;
export const server=http.createServer(async(req,res)=>{
 function json(status,payload){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(payload));}
 const path=req.url.split('?')[0];
 if(path==='/api/health')return json(200,{llm:Boolean(provider),label:provider});
 if(path==='/api/plan'&&req.method==='POST'){
  if(req.headers.origin){let match=false;try{match=new URL(req.headers.origin).host===req.headers.host;}catch{}if(!match)return json(403,{error:'来源不符'});}
  if(!req.headers['content-type']?.startsWith('application/json'))return json(415,{error:'需要 JSON'});
  if(!provider)return json(503,{error:'未配置模型'});
  if(busy)return json(429,{error:'模型正处理另一条观点'});
  busy=true;
  try{
   let body='';for await(const chunk of req){body+=chunk;if(body.length>4096)return json(413,{error:'内容过长'});}
   let thesis;try{thesis=JSON.parse(body).thesis;}catch{return json(400,{error:'无效请求'});}
   if(typeof thesis!=='string'||thesis.trim().length<2||thesis.length>500||tradeRequest(thesis))return json(422,{error:'请输入可核验的经营观点'});
   const {plan,adjusted}=await modelPlan(thesis);return json(200,{plan,mode:provider+(adjusted?' · 已按原句校正条件':'')});
  }catch(err){console.error('Inference failed:',err.name,String(err.message).slice(0,180));return json(502,{error:'模型或输出校验失败，可重试或选择本地检索'});}
  finally{busy=false;}
 }
 if(req.method!=='GET'||!Object.hasOwn(availableFiles,path))return json(404,{error:'无此资源'});
 try{const file=availableFiles[path];const data=await readFile(new URL('./dist/'+file,import.meta.url));const types={html:'text/html',css:'text/css',wasm:'application/wasm',txt:'text/plain',mjs:'text/javascript'};res.writeHead(200,{'Content-Type':types[file.split('.').pop()],'X-Content-Type-Options':'nosniff'});res.end(data);}catch{return json(500,{error:'资源读取失败'});}
});
server.listen(Number(process.env.PORT||4821),process.env.HOST||'127.0.0.1',()=>console.log('Holdnote ready · port '+server.address().port+' · '+(provider||'文本检索')));
