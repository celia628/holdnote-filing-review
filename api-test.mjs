import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
test('接口异常、越界、模型输出校验和可恢复请求',async()=>{
 let responseMode='outage';
 const stub=http.createServer((req,res)=>{
  if(responseMode==='outage'){res.writeHead(503);res.end();return;}
  const plan=responseMode==='bad'?[{id:'made_up',op:'up'}]:[{id:'revenue',op:'unknown'}];
  res.end(JSON.stringify({choices:[{message:{content:JSON.stringify({plan})}}]}));
 });
 stub.listen(0,'127.0.0.1');await once(stub,'listening');
 process.env.MODEL_ENDPOINT='http://127.0.0.1:'+stub.address().port+'/chat';
 process.env.MODEL_NAME='controlled-test';process.env.PORT='0';process.env.HOST='127.0.0.1';
 const {server}=await import('./server.mjs');if(!server.listening)await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port+'/api/plan';
 const ask=thesis=>fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({thesis})});
 try{
  assert.equal((await ask('是否买入同花顺')).status,422);
  assert.equal((await ask('营业收入增长')).status,502);
  responseMode='bad';assert.equal((await ask('营业收入增长')).status,502);
  responseMode='ok';const result=await ask('营业收入增长');assert.equal(result.status,200);
  const data=await result.json();assert.deepEqual(data.plan,[{id:'revenue',op:'up'}]);assert.match(data.mode,/校正/);
 }finally{server.closeAllConnections();server.close();stub.closeAllConnections();stub.close();}
});
