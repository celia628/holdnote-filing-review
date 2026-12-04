import assert from 'node:assert/strict';
import {chromium} from './.runtime/node_modules/playwright-core/index.mjs';
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage();const issues=[];
 page.on('pageerror',e=>issues.push(e.message));
 await page.goto('http://127.0.0.1:'+(process.env.PORT||4821));
 await page.getByRole('button',{name:'业务增速对比'}).click();
 await page.getByRole('button',{name:'拆解观点'}).click();
 await page.getByRole('button',{name:'确认条件并核验证据'}).click({timeout:65000});
 await page.getByText('出现反证',{exact:true}).waitFor();
 await page.getByText('核对原始字段').click();
 assert.match(await page.locator('#results').innerText(),/65.77%/);
 await page.locator('#note').fill('广告业务增速较高。下期继续比较。');
 await page.locator('#save').click();
 await page.reload();
 assert.match(await page.locator('#records').innerText(),/软件销售/);
 await page.selectOption('#period','2025');
 await page.getByRole('button',{name:'带回原观点复核'}).click();
 await page.locator('#run').click();
 await page.getByText('证据不足',{exact:true}).waitFor();
 await page.locator('#thesis').fill('是否买入同花顺');
 await page.locator('#plan').click();
 assert.match(await page.locator('#msg').innerText(),/交易问题/);
 assert.deepEqual(issues,[]);
 console.log('Browser PASS: plan, evidence, correction, save, reload, next-period replay, missing evidence, decision boundary.');
}finally{await browser.close();}
