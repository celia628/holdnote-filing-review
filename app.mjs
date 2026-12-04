import { facts,examples, growth, directions, inferPlan, validPlan, evaluate, tradeRequest, exposure } from './review.mjs';
import {periods} from './archive.mjs';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const amount=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const rowsKey='holdnote.records.v1',draftKey='holdnote.draft.v1';
function read(key,base){try{return JSON.parse(localStorage.getItem(key))??base;}catch{return base;}}
let historyRows=read(rowsKey,[]);if(!Array.isArray(historyRows))historyRows=[];
let plan=[],results=[],mode='',available=false,parent=null,revision=0;
let webModel=null;
const selected=()=>periods[$('period').value];
function draft(){try{localStorage.setItem(draftKey,JSON.stringify({text:$('thesis').value,period:$('period').value,parent}));}catch{$('msg').textContent='浏览器无法保存草稿。';}}
function invalidate(){revision++;plan=[];results=[];$('planner').replaceChildren();$('results').hidden=true;$('msg').textContent='';$('plan').disabled=false;draft();}
function showSnapshot(){
 const data=selected();$('asof').textContent='披露资料日期 '+data.asOf;$('source').href=data.url+'#page=7';
 $('snapshot').innerHTML=['revenue','profit','cash'].map(id=>{
 const f=data.facts[id],max=Math.max(f.current,f.prior);
 return '<div class="metric row"><div><small>'+f.title+'</small><br><strong>'+amount(f.current/1e8)+'</strong><small> / '+amount(f.prior/1e8)+'</small></div><div class="bars" aria-hidden="true"><i style="width:'+f.current/max*100+'%"></i><i style="width:'+f.prior/max*100+'%"></i></div></div>';}).join('');
}
function opt(dict,sel){return Object.entries(dict).map(([v,s])=>'<option value="'+v+'" '+(v===sel?'selected':'')+'>'+esc(typeof s==='object'?s.title:s)+'</option>').join('');}
function showPlan(){
 const root=$('planner');
 root.innerHTML='<hr><h3>确认要核验的条件</h3><p class="minor">'+esc(mode)+' · 可以调整指标、方向和比较对象。</p>'+plan.map((p,i)=>'<fieldset><legend>条件 '+(i+1)+'</legend><div class="planline"><label>指标<select data-i="'+i+'" data-k="id">'+opt(facts,p.id)+'</select></label><label>判断条件<select data-i="'+i+'" data-k="op">'+opt(directions,p.op)+'</select></label></div>'+(['faster','slower'].includes(p.op)?'<label>比较对象<select data-i="'+i+'" data-k="other">'+opt(facts,p.other)+'</select></label>':'')+'<button class="light" data-drop="'+i+'">移除</button></fieldset>').join('')+'<div class="actions"><button id="run">确认条件并核验证据</button><button class="light" id="add">添加条件</button></div>';
 root.querySelectorAll('select').forEach(el=>el.onchange=()=>{const p=plan[+el.dataset.i];p[el.dataset.k]=el.value;if(['faster','slower'].includes(p.op)&&(!p.other||p.other===p.id))p.other=Object.keys(facts).find(id=>id!==p.id);showPlan();$('results').hidden=true;});
 root.querySelectorAll('[data-drop]').forEach(b=>b.onclick=()=>{plan.splice(+b.dataset.drop,1);showPlan();$('results').hidden=true;});
 $('add').disabled=plan.length>=7;$('add').onclick=()=>{plan.push({id:'revenue',op:'unknown'});showPlan();$('results').hidden=true;};
 $('run').disabled=!validPlan(plan);$('run').onclick=()=>{results=evaluate(plan,selected().facts);showResults();};
}
function sourceItem(id){
 const ds=selected(),f=ds.facts[id];
 if(!f||!f.page)return '<p class="minor">'+esc(facts[id].title)+' · 当前资料集没有可定位的数值。</p>';
 return '<p><b>'+esc(f.title)+'</b><br>'+ds.period+' '+amount(f.current)+' 元<br>'+(Number.isFinite(f.prior)?ds.previous+' '+amount(f.prior)+' 元':'报告直接披露同比 '+f.reportedGrowth+'%')+'<br><a href="'+ds.url+'#page='+f.page+'" target="_blank" rel="noopener">报告第 '+f.page+' 页 · '+(id==='ad'||id==='software'?'分产品与服务':'公司口径')+' ↗</a></p>';
}
function showResults(){
 const node=$('results');node.hidden=false;
 node.innerHTML='<h2>证据复核</h2><p class="minor">'+selected().period+' · 依据已确认的条件逐项比较</p>'+results.map(r=>'<article class="item"><span class="badge '+(r.status==='获得支持'?'':r.status==='出现反证'?'bad':'unknown')+'">'+r.status+'</span><h3>'+esc(r.label)+'</h3><p>'+esc(r.note)+'</p><details><summary>核对原始字段</summary>'+sourceItem(r.id)+(r.other&&['faster','slower'].includes(r.op)?sourceItem(r.other):'')+'</details></article>').join('')+'<label for="note">我的修订与下期观察点</label><textarea maxlength="1000" id="note" rows="2" placeholder="哪些判断需要保留或修订？"></textarea><button id="save">确认并保存记录</button><p id="saved" role="status"></p>';
 $('save').onclick=()=>{const row={id:crypto.randomUUID(),time:new Date().toISOString(),parent,thesis:$('thesis').value.trim(),period:$('period').value,mode,results,note:$('note').value.trim(),source:selected().url};try{const current=read(rowsKey,[]);const next=[row,...(Array.isArray(current)?current:[])];localStorage.setItem(rowsKey,JSON.stringify(next));historyRows=next;parent=row.id;draft();$('save').disabled=true;$('saved').textContent='已保存，可在「我的记录」中继续复核。';showHistory();}catch{$('saved').textContent='本地存储不可用，记录未保存。';}};
 node.scrollIntoView({behavior:'smooth',block:'start'});
}
function showHistory(){
 $('records').innerHTML=historyRows.length?historyRows.map((r,i)=>'<article><small>'+esc(periods[r.period]?.period)+' · '+esc(new Date(r.time).toLocaleString('zh-CN'))+(r.parent?' · 历史观点更新':'')+'</small><h3>'+esc(r.thesis)+'</h3><p>'+esc(r.results.map(x=>x.label+'（'+x.status+'）').join('、'))+'</p><details><summary>查看保存的证据与笔记</summary>'+r.results.map(x=>'<p>'+esc(x.note)+'</p>').join('')+'<p>'+esc(r.note||'未填写额外笔记')+'</p><a href="'+esc(periods[r.period]?.url)+'" target="_blank" rel="noopener">原报告 ↗</a></details><button class="light" data-resume="'+i+'">带回原观点复核</button></article>').join(''):'<p>尚无已确认的复核记录。</p>';
 $('records').querySelectorAll('button').forEach(b=>b.onclick=()=>{const r=historyRows[+b.dataset.resume];parent=r.id;$('thesis').value=r.thesis;invalidate();showSnapshot();plan=r.results.map(({id,op,other})=>({id,op,other}));mode='已恢复历史条件';showPlan();$('workspace').scrollIntoView();});
}
async function makePlan(useLocal=false){
 const text=$('thesis').value.trim();invalidate();
 if(text.length<2||tradeRequest(text)){ $('msg').textContent=text.length<2?'请写一句可核验的公司经营观点。':'请将交易问题改写为能用披露资料核验的经营观点，例如「营业收入同比增长」。';return;}
 const token=revision;$('plan').disabled=true;
 try{
 if(webModel&&!useLocal){
 $('msg').textContent='Qwen 正在浏览器中拆解观点…';
 const generated=await webModel.browserPlan(text);
 if(token!==revision)return;plan=generated;mode='Qwen2.5 · 浏览器推理';
 }else if(available&&!useLocal){
 $('msg').textContent='模型正在拆解这条观点…';
 const response=await fetch('/api/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({thesis:text}),signal:AbortSignal.timeout(65000)});
 if(!response.ok)throw Error();const data=await response.json();if(!validPlan(data.plan))throw Error();
 if(token!==revision)return;plan=data.plan;mode=data.mode;
 }else{plan=inferPlan(text);mode='本地文本检索草案';}
 $('msg').textContent='';showPlan();
 }catch{if(token!==revision)return;$('msg').textContent='模型调用失败，尚未生成条件。';const b=document.createElement('button');b.className='light';b.textContent='改用本地检索';b.onclick=()=>makePlan(true);$('msg').append(b);}
 finally{if(token===revision)$('plan').disabled=false;}
}
$('plan').onclick=()=>makePlan();
$('thesis').oninput=()=>{parent=null;invalidate();};
$('period').onchange=()=>{invalidate();showSnapshot();};
examples.forEach((t,i)=>{const b=document.createElement('button');b.textContent=['经营增长','业务增速对比','现金流与地位'][i];b.onclick=()=>{parent=null;$('thesis').value=t;invalidate();};$('examples').append(b);});
for(const id of ['shares','price','cost','assets'])$(id).oninput=()=>{
 const args=['shares','price','cost','assets'].map(k=>$(k).value===''?null:Number($(k).value));const p=exposure(...args);
 $('position').textContent=p?'参考市值 '+amount(p.value)+' 元 · 权重 '+(p.weight===null?'待补有效总资产':(100*p.weight).toFixed(1)+'%')+' · 浮动盈亏 '+(p.pnl===null?'待填成本':amount(p.pnl)+' 元')+'（未计税费和分红）':'请填有效股数与参考价。';};
const restored=read(draftKey,{});$('period').value=Object.hasOwn(periods,restored?.period)?restored.period:'2026';$('thesis').value=restored?.text??examples[1];parent=restored?.parent??null;
showSnapshot();showHistory();$('engine').textContent='本地文本检索可用';
if(location.protocol!=='file:')fetch('/api/health',{signal:AbortSignal.timeout(2000)}).then(r=>r.json()).then(s=>{available=s.llm===true;if(available)$('engine').textContent=s.label+' · 模型拆解';}).catch(()=>{});
if(location.protocol!=='file:'){
 const panel=document.createElement('details');panel.className='model-panel';
 panel.innerHTML='<summary>启用浏览器大模型</summary><p class="minor">Qwen2.5 在本机处理观点。首次使用下载约 491 MB，建议使用桌面版 Chrome 或 Edge。快速检索可立即体验。</p><div class="actions"><button class="light" id="downloadModel">下载并启用 Qwen</button><label>或选择 Q4_K_M 权重 <input type="file" id="localWeights" accept=".gguf"></label></div><p class="minor" id="modelState" role="status"></p>';
 $('planner').before(panel);
 async function activate(file){
  const controls=[$('downloadModel'),$('localWeights')];controls.forEach(x=>x.disabled=true);
  const notify=t=>$('modelState').textContent=t;
  try{notify('准备推理环境…');const mod=await import('./browser-model.mjs');await mod.prepare(file,notify);webModel=mod;
   notify('模型已就绪。点击「拆解观点」运行。');$('engine').textContent='Qwen2.5 · 浏览器推理';}
  catch(e){notify(e.message||'模型未能启动，可使用快速检索。');controls.forEach(x=>x.disabled=false);}
 }
 $('downloadModel').onclick=()=>activate();$('localWeights').onchange=e=>{if(e.target.files[0])activate(e.target.files[0]);};
}
