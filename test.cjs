const assert = require("node:assert/strict");
const fs = require('node:fs');
const {delivery, hours, parseAmount, matches} = require('./docs/logic.js');
const products = JSON.parse(fs.readFileSync('./docs/menu.js','utf8').split(' = ')[1].trim().slice(0,-1));
assert.equal(products.length,56);
assert.equal(new Set(products.map(x=>x.id)).size,56);
for(const p of products) {
  assert.ok(fs.existsSync('docs/'+p.image),p.image);
  assert.ok(p.price>0);
}
assert.equal(products.filter(p=>matches(p,'Тако','АНаНас')).length,1);
assert.equal(products.filter(p=>matches(p,'Всё','ананас')).length,2);
assert.equal(products.filter(p=>matches(p,'Всё','ЗЗЗ000')).length,0);
for(const [sum,area,price] of [[1499,0,250],[1499,1,270],[1500,0,0],[1500,1,0],[1501,1,0],[1,2,0],[0,0,0]])assert.equal(delivery(sum,area),price);
for(const bad of ['','-10','0','1.2','1e5','x','1000000'])assert.equal(parseAmount(bad),null);
assert.equal(parseAmount('1500'),1500);
for (let day=0;day<7;day++) for(let h=0;h<24;h++){
 const isOpen=h>=12 || (h<2 && [0,6].includes(day));
 assert.equal(hours(day,h).startsWith('Открыто'),isOpen);
}
const source=fs.readFileSync('docs/index.html','utf8');
const targets=[...source.matchAll(/href="#([^"]+)"/g)];
for(const [,target] of targets)assert.ok(source.includes('id="'+target+'"'));
for(const [,local] of source.matchAll(/(?:src|href)="((?:img\/|fonts\/|[a-z]+\.)[^"]+)"/g))assert.ok(fs.existsSync('docs/'+local),local);
assert.equal(source.match(/<h1>/g).length,1);
assert.ok(source.includes('<title>') && source.includes('name="description"'));
for(const [tag] of source.matchAll(/<img[^>]+>/g))assert.ok(tag.includes('alt='));
assert.equal(JSON.parse(source.split('application/ld+json">')[1].split('</script>')[0])['@type'],'Restaurant');
console.log('OK: menu, photos, delivery, search, input, hours, SEO, anchors');
