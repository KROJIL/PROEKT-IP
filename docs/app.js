'use strict';
const $ = selector => document.querySelector(selector);
const byId = id => menu.find(p => p.id === id);
const rub = n => n.toLocaleString('ru-RU') + ' ₽';
const html = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const query = $('#query'), cart = $('#cart'), detail = $('#detail');
const key = 'sangrita-basket-v1';
const bag = {};
try {
  const saved = JSON.parse(localStorage.getItem(key));
  for (const {id} of menu) {
    if (Number.isInteger(saved?.[id]) && saved[id]>0 && saved[id]<=99) bag[id]=saved[id];
  }
} catch { /* При отключённом хранилище корзина живёт до перезагрузки. */ }
let group='Всё', limit=8, orderText='';
const groups=['Всё','Тако','Буррито','Кесадильи','Закуски','Горячие блюда','Супы','Салаты','Десерты','Напитки','Соусы'];
function filter(name) {
  group=name;
  limit=8;
  for (const b of $('.filters').children) b.setAttribute('aria-pressed',b.textContent===name);
  dishes();
}
for (const name of groups) {
  const button=document.createElement('button');
  button.textContent=name;
  button.onclick=()=>filter(name);
  $('.filters').append(button);
}
function counter(p) {
  const name=html(p.name), n=bag[p.id];
  return n ? `<div class="step"><button aria-label="Убрать одну порцию: ${name}" data-minus="${p.id}">−</button><span>${n}</span><button aria-label="Ещё порция: ${name}" data-add="${p.id}" ${n>=99?'disabled':''}>+</button></div>`
    : `<button class="plus" aria-label="Добавить: ${name}" data-add="${p.id}">+</button>`;
}
const photo=p=>`<img src="${p.image}" alt="${html(p.name)}" loading="lazy" width="620" height="459">`;
function dishes(){
  const result=menu.filter(p=>matches(p,group,query.value));
  $('.cards').innerHTML=result.slice(0,limit).map(p=>`<article class="card">
  <button class="look" data-view="${p.id}" aria-label="Состав: ${html(p.name)}">${photo(p)}${html(p.name)}</button>
  <div class="line">${rub(p.price)}${counter(p)}</div></article>`).join('');
  $('.empty').hidden=result.length!==0;
  $('#more').hidden=result.length<=limit;
  $('#more').textContent='Показать ещё ('+Math.max(0,result.length-limit)+')';
}
query.oninput=()=>filter(group);
$('#reset').onclick=()=>{query.value='';filter('Всё');query.focus()};
$('#more').onclick=()=>{limit+=8;dishes()};
$('#seeTacos').onclick=()=>{query.value='';filter('Тако');$('.filters').scrollLeft=0};
function showDish(p) {
  $('#info').innerHTML=photo(p)+`<h3 id="itemName">${html(p.name)}</h3><p>${html(p.description || 'Объём уточняйте в кафе.')}</p>
  <button class="btn red" data-add="${p.id}" ${bag[p.id]===99?'disabled':''}>${bag[p.id]===99?'Максимум 99 порций':'В корзину · '+rub(p.price)}</button>`;
  detail.showModal();
}
function update(){
  const purchases=menu.filter(p=>bag[p.id]);
  $('#count').textContent=Object.values(bag).reduce((a,b)=>a+b,0);
  $('#openCart').setAttribute('aria-label','Корзина '+$('#count').textContent);
  $('#notice').textContent='';
  $('#payment').hidden=!purchases.length;
  $('#items').innerHTML=purchases.map(p=>`<div class="line"><div>${html(p.name)}<small>${rub(p.price*bag[p.id])}</small></div>${counter(p)}</div>`).join('') || '<p>Здесь пока пусто. Выберите блюда в меню.</p>';
  const sum=purchases.reduce((a,p)=>a+p.price*bag[p.id],0);
  const area=$('#area'), fee=delivery(sum,area.selectedIndex);
  $('#total').innerHTML=`<div class="line">Блюда <b>${rub(sum)}</b></div><div class="line">Доставка <b>${rub(fee)}</b></div><div class="line">Итого <b>${rub(sum+fee)}</b></div>`;
  orderText=purchases.map(p=>p.name+' × '+bag[p.id]).join('\n')+'\n'+area.value+' · доставка '+rub(fee)+'\nИтого '+rub(sum+fee);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if (e.target===cart||e.target===detail) {
    const r=e.target.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
  }
  if(!e.target.closest('#burger')) toggleNav(false);
  if(!b)return;
  if(b.matches('.close'))return b.closest('dialog').close();
  if(b.dataset.view)return showDish(byId(b.dataset.view));
  const id=b.dataset.add || b.dataset.minus;
  if(!id || !byId(id))return;
  const focus=e.detail===0, modal=cart.open;
  if(detail.open)detail.close();
  bag[id]=Math.min(99,(bag[id]||0)+(b.dataset.add?1:-1));
  if(bag[id]<=0)delete bag[id];
  try{localStorage.setItem(key,JSON.stringify(bag))}catch{}
  dishes();update();
  if(focus){
    const target=modal?cart:$('.cards');
    (target.querySelector('[data-'+(b.dataset.minus?'minus':'add')+'="'+id+'"]') || target.querySelector('[data-add="'+id+'"]') || $('#resume')).focus({preventScroll:true});
  }
});
$('#area').onchange=update;
$('#openCart').onclick=()=>{update();cart.showModal()};
$('#resume').onclick=()=>{cart.close();location.hash='menu';$('#menu').scrollIntoView()};
$('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(orderText);$('#notice').textContent='Список скопирован'}
  catch{$('#notice').textContent='Выделите и скопируйте текст вручную.\n'+orderText}
};
$('#calc').onsubmit=e=>{
  e.preventDefault();
  const amount=parseAmount($('#amount').value);
  $('#amount').setAttribute('aria-invalid',!amount);
  if(!amount){$('#quote').textContent='Введите целую сумму от 1 до 999 999 ₽.';$('#amount').focus();return}
  const fee=delivery(amount,$('#town').selectedIndex);
  $('#quote').textContent='Доставка '+rub(fee)+' · всего '+rub(amount+fee);
};
$('#calc').oninput=()=>{$('#quote').textContent='';$('#amount').removeAttribute('aria-invalid')};
function toggleNav(show){
  $('#links').classList.toggle('open',show);
  $('#burger').setAttribute('aria-expanded',show);
}
$('#burger').onclick=()=>toggleNav(!$('#links').classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleNav(false)});
const slides=[...$('#slides').children];
slides.forEach((b,i)=>b.onclick=()=>{
  slides.forEach(c=>c.setAttribute('aria-pressed',c===b));
  $('#hall').src='img/interior-'+(i+1)+'.webp';
  $('#hall').alt=b.getAttribute('aria-label')+' такерии «Сангрита»';
});
function clock(){
  const now=new Date(Date.now()+3*3600000);
  $('#status').textContent=hours(now.getUTCDay(),now.getUTCHours());
}
clock();setInterval(clock,60000);
filter('Всё');update();
if ('IntersectionObserver' in window) {
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      entry.target.classList.add('seen');observer.unobserve(entry.target);
    }
  },{threshold:.08});
  document.querySelectorAll('.appear').forEach(el=>observer.observe(el));
}
