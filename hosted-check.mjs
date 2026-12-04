import {chromium} from './.runtime/node_modules/playwright-core/index.mjs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const origin=process.argv[2];
if(!origin)throw Error('Pass the published URL as the first argument.');
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const resp=await page.goto(origin,{waitUntil:'domcontentloaded',timeout:50000});assert.equal(resp.status(),200);
 await page.getByRole('button',{name:'业务增速对比'}).click();
 await page.getByRole('button',{name:'拆解观点'}).click();
 await page.getByRole('button',{name:'确认条件并核验证据'}).click();
 assert.equal(await page.locator('#results .badge').first().innerText(),'出现反证');
 await page.getByText('核对原始字段').click();
 assert.match(await page.locator('#results').innerText(),/65.77/);
 await page.locator('#note').fill('继续对照软件与广告业务的同期增速。');
 await page.locator('#save').click();await page.reload();
 assert.match(await page.locator('#records').innerText(),/软件销售/);
 await page.selectOption('#period','2025');await page.getByRole('button',{name:'带回原观点复核'}).click();await page.locator('#run').click();
 assert.equal(await page.locator('#results .badge').first().innerText(),'证据不足');
 console.log('Public workflow PASS',origin);
 if(process.argv.includes('--model')){
 await page.getByText('启用浏览器大模型',{exact:true}).click();
 await page.locator('#localWeights').setInputFiles(fileURLToPath(new URL('./.runtime/model.gguf',import.meta.url)));
 await page.waitForFunction(()=>document.querySelector('#modelState').textContent.includes('已就绪'),null,{timeout:180000});
 await page.selectOption('#period','2026');await page.locator('#thesis').fill('研发开支比去年有所增加');
 await page.locator('#plan').click();await page.locator('#run').waitFor({timeout:150000});
 const condition=await page.locator('#planner [data-k=id]').first().inputValue();
 assert.equal(condition,'research');console.log('Browser model PASS',condition);assert.match(await page.locator('#planner').innerText(),/浏览器推理/);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
