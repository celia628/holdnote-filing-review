import {Wllama} from './vendor/wllama.mjs';
import {facts, validPlan, retrieve} from './review.mjs';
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
async function identifyMetric(phrase){
 const ids=Object.keys(facts);
 const labels=ids.map((id,i)=>String.fromCharCode(65+i)+'='+facts[id].title).join('，');
 const candidates=retrieve(phrase).map(id=>facts[id].title).join('、');
 const prompt='<|im_start|>system\n将中文经营观点归到一个指标。'+labels+'。只输出选项字母。例：研发开支比去年多，选D。<|im_end|>\n<|im_start|>user\n'+phrase.replace(/[<>|]/g,'')+'。可参考检索候选：'+candidates+'<|im_end|>\n<|im_start|>assistant\n';
 const raw=await engine.createCompletion(prompt,{nPredict:2,sampling:{grammar:'root ::= [A-H]',temp:0},abortSignal:AbortSignal.timeout(90000)});
 const selected=String(raw).trim().match(/^[A-H]/)?.[0];
 if(!selected)throw Error('模型未返回有效指标。');
 const explicit={research:/研发/,software:/软件销售|软件维护/,ad:/广告/,cash:/经营现金流|经营活动现金/,profit:/归母净利/,revenue:/营业收入|公司营收/,leadership:/市场份额|市场占有率/};
 const named=Object.keys(explicit).filter(id=>explicit[id].test(phrase));
 return named.length===1?named[0]:ids[selected.charCodeAt(0)-65];
}
function direction(text){
 if(/是否|不一定|未必|放缓|加速|不再|没有|未来|预计|领先|份额|[0-9%]/.test(text))return 'unknown';
 if(/下降|下滑|收缩|减少|变少|变差/.test(text))return 'down';
 if(/增长|上升|增加|提高|变多|改善|增多/.test(text))return 'up';
 return 'unknown';
}
export async function browserPlan(text){
 const clauses=text.split(/[，。；！？,;]|并且|而且/).map(s=>s.trim()).filter(Boolean).slice(0,4);
 const plan=[];
 for(const clause of clauses){
  const comp=/超过|快于|高于|落后于|慢于|低于/.exec(clause);
  if(comp&&/增速/.test(clause)&&!/不|可能|是否/.test(clause)){
   const id=await identifyMetric(clause.slice(0,comp.index));
   const other=await identifyMetric(clause.slice(comp.index+comp[0].length));
   if(id!==other){plan.push({id,op:/慢|落后|低/.test(comp[0])?'slower':'faster',other});continue;}
   plan.push({id,op:'unknown'});continue;
  }
  const id=await identifyMetric(clause);
  plan.push({id,op:['leadership','uncovered'].includes(id)?'unknown':direction(clause)});
 }
 if(!validPlan(plan))throw Error('模型输出未通过校验。');
 return plan;
}
