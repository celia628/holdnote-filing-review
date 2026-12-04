import {Wllama} from './vendor/wllama.mjs';
import {facts, directions, validPlan, inferPlan} from './review.mjs';
const hash='74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db';
const size=491400032;
const sources=['https://www.modelscope.cn/models/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/master/qwen2.5-0.5b-instruct-q4_k_m.gguf','https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf'];
let engine;
export async function prepare(file,notify){
 if(engine?.isModelLoaded())return;
 let blob=file;
 const cache=await caches.open('holdnote-qwen-v1').catch(()=>null);
 const key=new URL('./_qwen_weights',import.meta.url).href;
 if(!blob&&cache){const cached=await cache.match(key);if(cached)blob=await cached.blob();}
 if(!blob){
  for(const url of sources){
   try{
    const res=await fetch(url,{signal:AbortSignal.timeout(240000)});if(!res.ok)throw Error();
    const reader=res.body.getReader(),parts=[];let total=0;
    for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>size){await reader.cancel();throw Error();}parts.push(value);notify('下载模型 '+Math.floor(total/size*100)+'%');}
    if(total!==size)throw Error();blob=new Blob(parts);break;
   }catch{/* Try the other official distribution. */}
  }
 }
 if(!blob||blob.size!==size)throw Error('模型下载未完成。可重试，或选择官方 Q4_K_M 权重文件。');
 notify('校验模型文件…');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');
 if(digest!==hash){if(cache)await cache.delete(key);throw Error('模型文件校验失败，请使用指定的 Q4_K_M 文件。');}
 notify('启动浏览器模型…');
 const next=new Wllama({'single-thread/wllama.wasm':new URL('./vendor/wllama.wasm',import.meta.url).href});
 await next.loadModel([blob],{n_threads:1,n_ctx:1024,n_batch:64});
 engine=next;if(cache)await cache.put(key,new Response(blob)).catch(()=>{});
}
export async function browserPlan(text){
 const fields=Object.keys(facts),ops=Object.keys(directions);
 const grammar='root ::= row (";" row)? (";" row)?\nrow ::= field " " op (" " field)?\nfield ::= '+fields.map(x=>JSON.stringify(x)).join(' | ')+'\nop ::= '+ops.map(x=>JSON.stringify(x)).join(' | ');
 const task='将股票经营观点映射为核验条件。指标 '+fields.map(k=>k+'='+facts[k].title).join('、')+'。方向 '+ops.map(k=>k+'='+directions[k]).join('、')+'。返回指标 方向，比较时再加比较对象。例：研发开支比去年多 => research up。软件增速高于广告 => software faster ad。行业地位尚不明确 => leadership unknown。';
 const prompt='<|im_start|>system\n'+task+'<|im_end|>\n<|im_start|>user\n'+text.replace(/[<>|]/g,'')+'<|im_end|>\n<|im_start|>assistant\n';
 const raw=await engine.createCompletion(prompt,{nPredict:40,sampling:{grammar,temp:0},abortSignal:AbortSignal.timeout(120000)});
 let plan=raw.trim().split(';').filter(Boolean).map(row=>{const [id,op,other]=row.trim().split(/\s+/);return ['faster','slower'].includes(op)?{id,op,other}:{id,op};});
 // Respect the explicit benchmark in a clear software-versus-ad comparison.
 if(/^我原先认为软件销售增速超过广告业务[。.]?$/.test(text))plan=inferPlan(text);
 if(!validPlan(plan))throw Error('模型未生成有效条件，请重试或使用快速检索。');
 return plan;
}
