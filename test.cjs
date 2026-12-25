// Запуск из корня репозитория: node test.cjs. Нужен Playwright (см. README).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

async function check(browser,width,height) {
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5000);
  const snap=async name=>{
    if(process.env.SHOTS) await p.screenshot({path:path.join(process.env.SHOTS,name+width+'.jpg'),quality:92});
  };
  const text=async sel=>(await p.innerText(sel)).replace(/\s/g,'');
  const click=sel=>p.locator(sel).first().click();
  await p.route('https://**',route=>route.abort());
  await p.goto(pathToFileURL(path.join(__dirname,'docs/index.html')).href);
  await p.waitForTimeout(920);
  const info=await p.evaluate(()=>({
    width: document.documentElement.scrollWidth,
    load:Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),
    anchors:[...document.querySelectorAll('a[href^="#"]')].every(a=>!!document.querySelector(a.hash)),
    hero:getComputedStyle(document.querySelector('.hero-copy')).animationName,
    count:document.querySelectorAll('.dish').length,
    title:document.title,seo:JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@type']
  }));
  console.log(width,height,info);
  assert.equal(info.width,width);assert(info.anchors);assert.equal(info.hero,'hero-enter');
  assert.equal(info.count,12);assert.equal(info.seo,'Restaurant');
  await snap('hero');
  await p.evaluate(()=>document.querySelector('#menu').scrollIntoView({behavior:'instant'}));
  await p.waitForTimeout(1000);await snap('menu');
  await click('#more');assert.equal(await p.locator('.dish').count(),24);
  await p.fill('#search','zzzz');assert(await p.isVisible('#empty'));await click('#reset');
  await click('.groups button:nth-child(2)');
  assert(await p.locator('.dish').evaluateAll(a=>a.length>0&&a.every(x=>x.dataset.group.includes('Тако'))));
  await click('.groups button:first-child');
  await p.selectOption('#sort','up');assert.equal(await p.locator('.dish').first().getAttribute('data-price'),'50');
  await p.selectOption('#sort','default');
  await p.fill('#search','тако');const dish='[data-code="2957ac"] .buy button';
  const buy='.subtotal>button';
  await click(dish);await p.waitForTimeout(320);await snap('dish');await click(buy);
  assert.equal(await text('#qty'),'1');
  await click(dish);await click('#inside input[type=checkbox]');await click(buy);
  await click('#basket');assert.equal(await p.locator('.line').count(),2);
  await click('.line:last-of-type .plain, .line .plain');
  assert.equal(await p.locator('.line').count(),1);
  await click('#undoCart');assert.equal(await p.locator('.line').count(),2);
  await click('.clearAll');assert.equal(await text('#qty'),'0');await click('#undoCart');
  await p.locator('.line .plain').last().click();
  await click('#close');await p.reload();assert.equal(await text('#qty'),'1');
  await click('#basket');await click('.step button:last-child');assert.equal(await text('#qty'),'2');
  await click('.step button:first-child');assert((await text('.receipt')).includes('600₽'));
  await p.waitForTimeout(400);await snap('cart');
  await click('.cart-buttons button:first-child');
  const submit='.order button[type=submit]';
  await click(submit);assert(await p.locator('.order :invalid').count()>0);
  await p.fill('[name=name]','12');await p.fill('[name=tel]','123');await p.fill('[name=address]','    ');
  await click(submit);assert.equal(await p.locator('.order input:invalid').count(),3);
  await p.fill('[name=name]','Анна');await p.fill('[name=tel]','+7 900 000 00 00');
  await p.selectOption('#area','0');assert(await p.isHidden('[name=address]'));
  await p.fill('[name=comment]','а'.repeat(405));assert.equal((await p.inputValue('[name=comment]')).length,400);
  await p.fill('[name=comment]','');await click(submit);assert(await p.isVisible('.memo'));
  assert(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes('Анна'));
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
  await click('.memoActions button');assert((await p.inputValue('.copyBox')).includes('350'));
  await click('#close');
  for(const [zone,sum,total] of [['250','1499','1749'],['250','1500','1500'],['270','700','970'],['0','312','312'],['other','312','доставка'],['250','312','562']]){
    await p.selectOption('#town',zone);await p.fill('#amount',sum);

    assert((await text('#result .cost-row:last-child b')).includes(total));
  }
  await p.evaluate(()=>document.querySelector('#delivery').scrollIntoView({behavior:'instant'}));await p.waitForTimeout(1000);await snap('delivery');
  for(const x of ['0','-3','abc']){await p.fill('#amount',x);assert.equal(await p.getAttribute('#amount','aria-invalid'),'true')}
  await p.fill('#amount','');assert.equal(await text('#result'),'Доставка—Итого—');
  if(!await p.isVisible('#scheme'))await click('#switchMap');assert(await p.isVisible('#scheme'));
  await p.evaluate(()=>document.querySelector('#visit').scrollIntoView({behavior:'instant'}));await p.waitForTimeout(1000);await snap('visit');
  for(const button of await p.locator('.legal').all()){await button.click();assert(await p.isVisible('.doc'));await click('#close')}
  await click('#feedback');assert.equal(await p.getAttribute('#inside a','href'),'https://sangrita12.ru/p/1190442/');await click('#close');
  assert.deepEqual(errors,[]);await p.close();
}
(async()=>{
  const html=fs.readFileSync(path.join(__dirname,'docs/index.html'),'utf8');
  assert.equal(new Set([...html.matchAll(/data-code="([^"]+)"/g)].map(m=>m[1])).size,56);
  for(const [,file] of html.matchAll(/(?:href|src)="((?:images|shop)\/[^"]+)"/g))
    assert(fs.existsSync(path.join(__dirname,'docs',file)),file);
  const browser=await chromium.launch();
  try {for(const [w,h] of [[1440,900],[768,1024],[375,812],[320,720],[812,375]])await check(browser,w,h)}
  finally {await browser.close()}
  console.log('OK');
})().catch(e=>{console.error(e);process.exitCode=1});
