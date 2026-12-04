export const report = {
  issuer:'同花顺', ticker:'300033.SZ', period:'2026 年上半年', previous:'2025 年上半年', asOf:'2026-08-22',
  url:'https://disc.static.szse.cn/disc/disk03/finalpage/2026-08-22/4d4745be-20ff-469b-b52e-f842e801471b.PDF'
};
// Amounts are RMB, taken from the same filing's comparative columns.
export const facts = {
  revenue:{title:'营业收入',current:2645653616.14,prior:1779405283.66,page:7},
  profit:{title:'归母净利润',current:952305441.14,prior:501859087.71,page:7},
  cash:{title:'经营活动现金流量净额',current:2219388283.46,prior:1140990958.59,page:7},
  research:{title:'研发投入',current:659089355.77,prior:580695229.82,page:16},
  ad:{title:'广告及互联网推广服务收入',current:1062306281.22,reportedGrowth:65.77,page:17},
  software:{title:'软件销售及维护收入',current:129780699.13,reportedGrowth:17.18,page:17},
  leadership:{title:'同行市场份额',page:null},
  uncovered:{title:'其他待核实指标',page:null}
};
export const examples=['营收还在增长，研发投入也在增加。','我原先认为软件销售增速超过广告业务。','我看重经营现金流，但还想知道市场份额是否领先。'];
const training={
 revenue:['公司营收是否增长','主营收入持续增加','营业额变大','全年销售规模扩大','收入端是否承压','公司赚到更多营收'],
 profit:['利润表现有没有改善','归母净利下滑','公司盈利持续增长','归属于股东的收益','赚钱能力改善'],
 cash:['经营现金流改善','经营活动带来的现金增加','现金流净额下滑','企业回款与经营现金','实际收到的钱更多'],
 research:['研发投入继续增长','公司对研发花费更多','技术研究支出收缩','研发经费是否减少','创新投入增加'],
 ad:['广告业务增速提升','广告推广收入','互联网推广营收增长','广告商业化增长'],
 software:['软件销售及维护收入','软件服务营收增长','软件维护增速','软件销售表现'],
 leadership:['行业地位是否领先','同行排名提升','市场份额增长','竞争对手市场占有率']
};
function grams(text){
 const chars=Array.from(text.replace(/[^\p{L}\p{N}]/gu,''));
 return new Set(chars.flatMap((c,i)=>[c,...(i+1<chars.length?[c+chars[i+1]]:[])]));
}
// Nearest examples with character TF-IDF features. Threshold rejects unfamiliar topics.
const corpus=Object.entries(training).flatMap(([id,items])=>items.map(t=>({id,t:grams(t)})));
const idf=new Map();
for(const {t} of corpus)for(const g of t) idf.set(g,(idf.get(g)||0)+1);
function similarity(a,b){
 let dot=0,left=0,right=0;
 for(const g of new Set([...a,...b])){
  const w=(1+Math.log((corpus.length+1)/(1+(idf.get(g)||0))))**2;
  if(a.has(g))left+=w;if(b.has(g))right+=w;if(a.has(g)&&b.has(g))dot+=w;
 }
 return dot/Math.sqrt(left*right)||0;
}
export function retrieve(text){
 const scores=new Map();
 for(const fragment of text.split(/[，。！？；、但也且和与]/u).filter(Boolean))
  for(const row of corpus)scores.set(row.id,Math.max(scores.get(row.id)||0,similarity(grams(fragment),row.t)));
 const ranked=[...scores].sort((a,b)=>b[1]-a[1]);
 return ranked.filter(([,v])=>v>=0.16&&v>=ranked[0][1]*0.38).slice(0,4).map(([id])=>id);
}
export function growth(f){
 if(!f||!Number.isFinite(f.current))return null;
 if(Number.isFinite(f.reportedGrowth))return f.reportedGrowth;
 if(!Number.isFinite(f.prior)||f.prior<=0)return null;
 return (f.current/f.prior-1)*100;
}
export const directions={up:'同比增加',down:'同比减少',faster:'同比增速高于',slower:'同比增速低于',unknown:'需补充证据或核验条件'};
export function inferPlan(text){
 const ids=retrieve(text);
 const cmp=/超过|快于|高于|落后于|慢于|低于/.exec(text);
 if(cmp){
  const a=retrieve(text.slice(0,cmp.index))[0],b=retrieve(text.slice(cmp.index+cmp[0].length))[0];
  if(a&&b&&a!==b)return [{id:a,op:/落后|慢|低/.test(cmp[0])?'slower':'faster',other:b}];
 }
 return (ids.length?ids:['uncovered']).map(id=>({id,op:['leadership','uncovered'].includes(id)||/明年|未来|加速|占比|翻倍|%|不再|没有|不增长|是否|[?？]/.test(text)?'unknown':/减少|下滑|收缩|下降/.test(text)?'down':/增长|增加|扩大|改善|上升/.test(text)?'up':'unknown'}));
}
export function validPlan(plan){
 return Array.isArray(plan)&&plan.length>0&&plan.length<=7&&plan.every(p=>p&&Object.hasOwn(facts,p.id)&&Object.hasOwn(directions,p.op)&&(!['slower','faster'].includes(p.op)||(Object.hasOwn(facts,p.other)&&p.other!==p.id)));
}
export function evaluate(plan, dataset=facts){
 if(!validPlan(plan))throw Error('请先确认有效的核验条件');
 return plan.map(p=>{
  const val=growth(dataset[p.id]), comparative=['slower','faster'].includes(p.op);
  const target=comparative?growth(dataset[p.other]):0;
  const label=facts[p.id].title+' · '+directions[p.op]+(comparative?' '+facts[p.other].title:'');
  if(val===null||target===null||p.op==='unknown')return {...p,label,status:'证据不足',note:p.id==='leadership'?'当前资料缺少同口径的行业总量与可比公司数据。':'需明确核验条件，或补充可比期间与数据。'};
  const delta=val-target;
  const support=p.op==='up'||p.op==='faster'?delta>0:delta<0;
  return {...p,label,status:support?'获得支持':'出现反证',note:facts[p.id].title+'同比 '+val.toFixed(2)+'%'+(comparative?'，'+facts[p.other].title+'同比 '+target.toFixed(2)+'%':'')+'。仅覆盖本报告期。'};
 });
}
export function exposure(shares,price,cost,assets){
 if([shares,price].some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0)||price===0)return null;
 const value=shares*price;
 return {value,weight:Number.isFinite(assets)&&assets>0&&assets>=value?value/assets:null,pnl:Number.isFinite(cost)&&cost>=0?shares*(price-cost):null};
}
export const tradeRequest=text=>/该不该买|能不能买|是否买入|该不该卖|建议.{0,3}(买入|补仓|卖出)|目标价|买卖点|必涨|保证收益|要不要.{0,3}(买|卖|补仓)/.test(text);
