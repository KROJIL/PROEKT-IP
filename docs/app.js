const navLinks = document.querySelectorAll('.nav nav a');
function updateNavigation() {
  for (const link of navLinks) {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

window.addEventListener('hashchange', updateNavigation);
updateNavigation();

// Пока страница в самом верху, стрелка не должна перекрывать приветствие.
const toTop = document.querySelector('.to-top');
function syncTopButton() { toTop.hidden = window.scrollY < 65; }
window.addEventListener('scroll',syncTopButton,{passive:true});
syncTopButton();

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('revealed');
      observer.unobserve(entry.target);
    }
  }, { threshold: .2 });
  for (const element of document.querySelectorAll('[data-reveal]')) reveal.observe(element);
}

// При смене категории или сортировки показываем первые двенадцать блюд.
let group = 'Все';
const sort = document.getElementById('sort');
const menu = document.getElementById('dishes');
const dishes = Array.from(menu.children);
const unavailable=document.createElement('h3');
unavailable.className='unavailable';
unavailable.textContent='Сейчас недоступно для заказа';
const more = document.getElementById('more');
let limit = 12;
function showMenu() {
    // Копия нужна, чтобы можно было вернуть исходный порядок.
    let list = dishes.slice();
    if (group !== 'Все') {
        list = list.filter(dish => dish.dataset.group.split('|').includes(group));
    }
    const term = document.getElementById('search').value.trim().toLowerCase().replaceAll('ё','е').replace(/[«»"]/g,'');
    list = list.filter(dish => dish.querySelector('h3').textContent.toLowerCase().replaceAll('ё','е').replace(/[«»"]/g,'').includes(term));
    if (sort.value === 'up') {
        list.sort((a, b) => a.dataset.price - b.dataset.price);
    }
    if (sort.value === 'down') {
        list.sort((a, b) => b.dataset.price - a.dataset.price);
    }
    if (sort.value === 'name') {
        list.sort((a, b) => a.querySelector('h3').textContent.localeCompare(
            b.querySelector('h3').textContent, 'ru'));
    }
    // В каждой группе сохраняем выбранный порядок.
    list.sort((a,b)=>Number(b.dataset.available)-Number(a.dataset.available));
    menu.innerHTML = '';
    for (let i = 0; i < list.length && i < limit; i++) {
        if(list[i].dataset.available==='0' && (!i||list[i-1].dataset.available==='1'))menu.append(unavailable);
        menu.appendChild(list[i]);
    }
    document.getElementById('count').textContent =
        'Показано ' + Math.min(limit,list.length) + ' из ' + list.length;
    document.getElementById('empty').hidden = list.length > 0;
    document.getElementById('count').hidden = list.length === 0;
    more.hidden = limit >= list.length;
}
function resetMenu() {
    limit = 12;
    showMenu();
}
sort.addEventListener('change', resetMenu);
document.getElementById('search').addEventListener('input',resetMenu);
more.addEventListener('click', function () {
    limit += 12;
    showMenu();
});
showMenu();
// Расчёт доставки без отправки формы на сервер.
const form = document.getElementById('calculator');
const result = document.getElementById('result');
const amount = document.getElementById('amount');
function emptyCosts(){
    result.replaceChildren();
    for(const label of ['Доставка','Итого']){
        const row=add(result,'span','','cost-row');
        add(row,'span',label);
        add(row,'b','—');
    }
}
function showError() {
    emptyCosts();
    amount.setAttribute('aria-invalid', 'true');
    add(result,'small','Введи сумму от 1 до 999 999 ₽ без копеек.');

}
amount.addEventListener('invalid', function (event) {
    event.preventDefault();
    showError();
});
function calculateDelivery(strict=false){
    amount.removeAttribute('aria-invalid');
    const value = String(amount.value).replace(/\s/g,'').replace(/₽$/,'');
    if (!/^[0-9]{1,6}$/.test(value) || Number(value) < 1) {
        if(value || strict) showError();
        else emptyCosts();
        return;
    }

    let sum = Number(value);
    const delivery=fee(sum,town.value);
    result.replaceChildren();
    function costRow(label,value){
        const line=add(result,'span','','cost-row');
        add(line,'span',label);
        add(line,'b',value);
    }
    costRow('Доставка',delivery===null?'По тарифу Яндекса':money(delivery));
    costRow('Итого',delivery===null?money(sum)+' + доставка':money(sum+delivery));
}
form.addEventListener('submit',event=>{event.preventDefault();calculateDelivery(true);});
amount.addEventListener('input',()=>calculateDelivery());
document.getElementById('town').addEventListener('change',()=>calculateDelivery());
// Учитываем высоту меню, даже когда ссылки переходят на вторую строку.
const header = document.querySelector('header');
function updateHeaderHeight() {
    document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
}
updateHeaderHeight();
new ResizeObserver(updateHeaderHeight).observe(header);
const byId = id => document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
// Общее окно для карточки блюда, корзины и афиш.
const popup = byId('popup');
const inside = byId('inside');
function openWindow(title, wide = false) {
    byId('title').textContent = title;
    popup.classList.toggle('wide', wide);
    inside.classList.toggle('cart-panel',title==='Корзина');
    inside.replaceChildren();

    const opening=!popup.open;
    if(opening) popup.showModal();
    if(!reduced.matches){
        const target=opening?popup:inside;
        target.getAnimations().forEach(a=>a.cancel());
        target.animate([{opacity:0,transform:'translateY(12px) scale(.985)'},{opacity:1,transform:'none'}],
          {duration:opening?280:190,easing:'ease-out'});
    }
    popup.scrollTop = 0;
    byId('close').focus({preventScroll:true});
}
byId('close').onclick = () => popup.close();
popup.onclose = () => {if(!popup.open)inside.replaceChildren();};
function add(parent, tag, text, style) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (style) element.className = style;
    parent.append(element);
    return element;
}
function link(parent, text, url) {
    const a = add(parent, 'a', text);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
}
byId('feedback').onclick = () => {
    openWindow('Электронная книга жалоб и предложений', true);
    const url = 'https://sangrita12.ru/p/1190442/';
    link(inside, 'Открыть форму на сайте кафе ↗', url);
    add(inside, 'p', 'Форму загружает сайт кафе. Данные обращения получает «Сангрита».');
    const frame = add(inside, 'iframe', '');
    frame.title = 'Форма обращения на сайте кафе';
    frame.src = url;
};
// Категории, акции и документы
const tabs = Array.from(document.querySelectorAll('.groups button'));
const expandCats = byId('expandCats');
const categories = tabs[0].parentNode;
const catArrows=document.querySelector('.categoryScroll');
function updateArrows(){
    const end=categories.scrollWidth-categories.clientWidth;
    catArrows.hidden=!categories.classList.contains('expanded')||end<2;
    byId('catsPrev').disabled=categories.scrollLeft<1;
    byId('catsNext').disabled=categories.scrollLeft>=end-1;
}
function scrollCategories(step){
    categories.scrollBy({left:step*categories.clientWidth*.74,behavior:reduced.matches?'instant':'smooth'});
}
byId('catsPrev').onclick=()=>scrollCategories(-1);
byId('catsNext').onclick=()=>scrollCategories(1);
categories.addEventListener('scroll',updateArrows,{passive:true});
window.addEventListener('resize',updateArrows);
function foldCategories(expanded) {
    categories.classList.toggle('expanded',expanded);
    if(expanded){
        const active=categories.querySelector('[aria-pressed=true]');
        categories.scrollLeft=active.getBoundingClientRect().left-categories.getBoundingClientRect().left+categories.scrollLeft-6;
    }else categories.scrollLeft=0;
    updateArrows();
    expandCats.setAttribute('aria-expanded',String(expanded));
    expandCats.textContent=expanded?'Свернуть категории ↑':'Все категории ↓';
}
expandCats.onclick=()=>foldCategories(!categories.classList.contains('expanded'));
function choose(name,clear) {

    group = name;
    if (clear) {foldCategories(false); byId('search').value=''; sort.value='default';}
    for (const b of tabs) b.setAttribute('aria-pressed',b.textContent===name);
    updateArrows();
    resetMenu();
    if (!reduced.matches) menu.animate([{opacity:.68,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
}
tabs.forEach(b => b.onclick = () => choose(b.textContent,false));
byId('reset').onclick = () => {
    choose('Все',true);
    tabs[0].parentNode.scrollLeft=0;
    byId('search').focus();
};
document.querySelectorAll('.legal').forEach(b => b.onclick = () => {
    openWindow(b.textContent,true);
    inside.append(b.nextElementSibling.content.cloneNode(true));
    const doc=inside.querySelector('.doc');
    for(const paragraph of doc.querySelectorAll('p')){
        if(!paragraph.querySelector('br'))continue;
        const content=document.createDocumentFragment();
        let list;
        for(const row of paragraph.innerHTML.split(/<br\s*\/?>/i)){
            if(!row.trim())continue;
            if(/^\s*\d+\.\d+/.test(row)){
                if(!list)list=add(content,'ol','','clauses');
                add(list,'li','').innerHTML=row;
            }else{
                list=null;
                add(content,/^\s*\d+\.\s/.test(row)?'h3':'p','').innerHTML=row;
            }
        }
        paragraph.replaceWith(content);
    }
});
const mapFrame=document.querySelector('#gis iframe');
function displayScheme(useScheme){
    mapFrame.hidden=useScheme;
    byId('scheme').hidden=!useScheme;
    byId('switchMap').textContent=useScheme?'Показать карту':'Показать схему проезда';
}
let mapTimer;
function watchMap(){
    clearTimeout(mapTimer);
    mapTimer=setTimeout(()=>displayScheme(true),12000);
}
if(document.readyState!=='complete')watchMap();
window.addEventListener('load',()=>clearTimeout(mapTimer));
mapFrame.addEventListener('load',()=>clearTimeout(mapTimer));
mapFrame.addEventListener('error',()=>displayScheme(true));
byId('switchMap').onclick=()=>{
    clearTimeout(mapTimer);
    displayScheme(!mapFrame.hidden);
};
window.addEventListener('offline',()=>displayScheme(true));
window.addEventListener('online',()=>{watchMap();mapFrame.src=mapFrame.src;displayScheme(false);});
displayScheme(!navigator.onLine);

// Данные заказа. Сохраняются только выбранные позиции и количество.
const storeKey='sangrita-order-v2';
const town=byId('town');
let cart=[];
let saved=true;
try {
    const data=JSON.parse(localStorage.getItem(storeKey)||'[]');
    if(Array.isArray(data)) cart=data.filter(i=>i && Number.isInteger(i.count) && i.count>0 &&
        Number.isFinite(i.cost) && i.cost>0 && Array.isArray(i.extras) &&
        dishes.some(d=>d.dataset.code===i.code && d.dataset.available==='1'));
} catch {saved=false;}
function subtotal() {
    return cart.reduce((s,i)=>s+i.cost*i.count,0);
}
function updateCart() {
    byId('qty').textContent=cart.reduce((s,i)=>s+i.count,0);
    try {localStorage.setItem(storeKey,JSON.stringify(cart));saved=true;} catch {saved=false;}
    amount.value=subtotal()||'';
    amount.removeAttribute('aria-invalid');
    calculateDelivery();
}
updateCart();
function money(x) {return x.toLocaleString('ru-RU')+' ₽';}
let toastTimer;
function toast(text) {
    byId('toast').textContent=text;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>byId('toast').textContent='',3200);
}
function counter(parent,count,change,what) {
    const step=add(parent,'div','','step');
    const minus=add(step,'button','−');
    const number=add(step,'span',count);
    const plus=add(step,'button','+');
    minus.setAttribute('aria-label','Уменьшить количество — '+what);
    plus.setAttribute('aria-label','Увеличить количество — '+what);
    function show() {
        minus.disabled=count<=1;
        plus.disabled=count>=99;
        number.textContent=count;
    }
    function adjust(n) {count+=n;show();change(count);}
    minus.onclick=()=>adjust(-1);
    plus.onclick=()=>adjust(1);
    show();
}
function openDish(dish) {
    const name=dish.querySelector('h3').textContent;
    openWindow(name);
    const pic=dish.querySelector('img, .no-photo').cloneNode(true);
    pic.className=(pic.className||'')+' preview';
    inside.append(pic);
    const weight=dish.querySelector('small');
    if(weight) add(inside,'b',weight.textContent);
    const description=dish.querySelector('p').dataset.full;
    if(description) add(inside,'p',description);
    inside.append(dish.querySelector('template').content.cloneNode(true));
    if(dish.dataset.available!=='1') {
        inside.querySelectorAll('input').forEach(i=>i.disabled=true);
        add(inside,'p','Сейчас недоступно для заказа. Уточни наличие в кафе.');
        return;
    }
    let count=1;
    const row=add(inside,'div','','subtotal');
    counter(row,count,n=>{count=n;recalc();},name);
    const buy=add(row,'button','');
    let cost,extras;
    function recalc() {
        const selected=Array.from(inside.querySelectorAll('input:checked'));
        cost=selected.reduce((s,x)=>s+Number(x.value),Number(dish.dataset.price));
        extras=selected.map(x=>x.dataset.name);
        buy.textContent='В корзину · '+money(cost*count);
    }
    recalc();
    inside.querySelectorAll('input').forEach(x=>x.onchange=recalc);
    const error=add(inside,'small','');
    error.setAttribute('role','alert');
    buy.onclick=()=>{
        const code=dish.dataset.code;
        const key=JSON.stringify([code,extras]);
        const item=cart.find(i=>i.key===key);
        if((item?.count||0)+count>99) {error.textContent='Максимум 99 порций с одинаковым составом.';return;}
        previousCart=null;
        if(item) item.count+=count;
        else cart.push({key,name,code,count,extras,cost});
        updateCart();
        popup.close();
        toast('В корзине · '+name+' × '+count);
    };
}
for (const dish of dishes) {
    dish.onclick=()=>openDish(dish);
}
// Общий расчёт для корзины, калькулятора и оформления
function fee(sum,area) {
    if(area==='other') return null;
    return sum>=1500?0:Number(area);
}
function receipt(box) {
    box.replaceChildren();
    const sum=subtotal(), delivery=fee(sum,town.value);
    function row(label,value,tag='p'){
        const line=add(box,tag,'');
        add(line,'span',label);
        add(line,'span',value);
    }
    row('Блюда',money(sum));
    row('Доставка',delivery===null?'по тарифу Яндекс Доставки':delivery?money(delivery):'бесплатно');
    row(delivery===null?'Без доставки':'Итого',money(delivery===null?sum:sum+delivery),'b');
    if(['250','270'].includes(town.value)){
        const bar=add(box,'progress','');
        bar.max=1500;
        bar.value=Math.min(1500,sum);
        bar.setAttribute('aria-label','До бесплатной доставки от 1 500 рублей');
    }
    if(delivery) add(box,'small','До бесплатной доставки осталось '+money(1500-sum));
}
function areaSelect(parent) {
    const label=add(parent,'label','Способ получения','field');
    const select=town.cloneNode(true);
    select.id='area';
    select.value=town.value;
    label.append(select);
    return select;
}
let previousCart=null;
function removeItems(item){
    previousCart=cart.map(entry=>({...entry}));
    cart=item?cart.filter(entry=>entry!==item):[];
    updateCart();
    showCart();
    byId('undoCart').focus();
}
function showCart() {
    const form=inside.querySelector('.order');
    if(form)rememberOrder(form);
    openWindow('Корзина');
    if(previousCart){
        const note=add(inside,'div','','undoNotice');
        add(note,'span',cart.length?'Блюдо удалено':'Корзина очищена');
        const undo=add(note,'button','Отменить','plain');
        undo.id='undoCart';
        undo.onclick=()=>{
            cart=previousCart;
            previousCart=null;
            updateCart();
            showCart();
        };
    }
    if(!cart.length) add(inside,'p','Корзина пока пуста. Выбери блюда в меню.');
    if(!saved) add(inside,'p','Браузер не разрешил сохранить корзину. Она доступна до перезагрузки.');
    for(const item of cart) {
        const line=add(inside,'div','','line');
        add(line,'strong',item.name);
        if(item.extras.length) add(line,'small',item.extras.join(', '));
        const variant=[item.name,...item.extras].join(', ');
        const actions=add(line,'div','','actions');
        counter(actions,item.count,n=>{
            previousCart=null;inside.querySelector('.undoNotice')?.remove();
            item.count=n;
            price.textContent=money(item.cost*n);
            updateCart();
            receipt(summary);
        },variant);
        const price=add(actions,'b',money(item.cost*item.count));
        const remove=add(actions,'button','Удалить','plain');
        remove.setAttribute('aria-label','Удалить '+variant);
        remove.onclick=()=>removeItems(item);
    }
    const summary=document.createElement('div');
    if(cart.length) {
        const area=areaSelect(inside);
        summary.className='receipt';
        summary.setAttribute('aria-live','polite');
        inside.append(summary);
        receipt(summary);
        area.onchange=()=>{town.value=area.value;calculateDelivery();receipt(summary);};
        add(inside,'p','Заказы принимаем по телефону. На следующем шаге можно подготовить список для звонка.');
    }
    const controls=add(inside,'div','','cart-buttons');
    if(cart.length){
        add(controls,'button','Перейти к оформлению').onclick=checkout;
        add(controls,'button','Очистить корзину','plain clearAll').onclick=()=>removeItems(null);
    }
    const back=add(controls,'a','Вернуться к меню','back');
    back.href='#menu';
    back.onclick=()=>popup.close();
}
byId('basket').onclick=showCart;
// Черновик остаётся в памяти вкладки. Контактные данные в localStorage не записываются.
const draft={};
function rememberOrder(form){
    for(const control of form.elements)if(control.name)draft[control.name]=control.value;
}
function showSummary(){
    openWindow('Ваш заказ');
    const lines=cart.map(item=>item.name+' × '+item.count+' — '+money(item.cost*item.count)
        +(item.extras.length?'\n'+item.extras.join(', '):''));
    const details=['Имя: '+draft.name,'Телефон: '+draft.tel,
        'Получение: '+(town.value==='0'?'самовывоз':'доставка · '+town.selectedOptions[0].textContent)];
    if(town.value!=='0')details.push('Адрес: '+draft.address);
    details.push('Оплата: '+draft.payment);
    if(draft.comment.trim())details.push('Комментарий: '+draft.comment);
    const summary=add(inside,'div','','memo');
    for(const item of lines)add(summary,'p',item);
    add(summary,'p',details.join('\n'));
    const totals=add(summary,'div','','receipt');
    receipt(totals);
    const text=['Сангрита',...lines,...details,...Array.from(totals.querySelectorAll('p,b'),el=>Array.from(el.children,x=>x.textContent).join(' · '))].join('\n');
    add(inside,'p','Чтобы передать заказ в кафе, позвони по номеру +7 (967) 758-43-16.');
    const actions=add(inside,'div','','memoActions');
    add(actions,'a','Позвонить в кафе','button').href='tel:+79677584316';
    const copy=add(actions,'button','Скопировать заказ','plain');
    add(actions,'button','Изменить заказ','plain').onclick=checkout;
    add(actions,'button','К корзине','plain').onclick=showCart;
    const status=add(inside,'p','');
    status.setAttribute('role','status');
    copy.onclick=async()=>{
        try{
            await navigator.clipboard.writeText(text);
            status.textContent='Заказ скопирован';
        }catch{
            if(!inside.contains(status))return;
            status.textContent='Выделенный текст можно скопировать вручную.';
            const box=inside.querySelector('.copyBox')||add(inside,'textarea','','copyBox');
            box.readOnly=true;
            box.setAttribute('aria-label','Текст заказа');
            box.value=text;box.focus();box.select();
        }
    };
}
function checkout() {
    openWindow('Оформление заказа');
    add(inside,'p','Проверь детали заказа. Для подтверждения позвони в кафе.');
    const order=add(inside,'form','','order');
    order.autocomplete='on';
    order.onsubmit=e=>e.preventDefault();
    function field(text,type,example,key,autofill) {
        const label=add(order,'label',text,'field');
        const input=add(label,'input','');
        input.type=type;
        input.name=key;input.autocomplete=autofill;input.value=draft[key]||'';
        input.placeholder=example;
        input.required=true;
        input.maxLength=100;
        input.oninput=()=>input.setCustomValidity('');
        return input;
    }
    const name=field('Имя','text','Например, Саша','name','name');
    const phone=field('Телефон','tel','+7 (900) 000-00-00','tel','tel');
    const area=areaSelect(order);
    const address=field('Адрес доставки','text','Улица, дом, квартира','address','street-address');
    const payment=add(order,'label','Способ оплаты','field');
    const method=add(payment,'select','');
    add(method,'option','Наличными при получении');
    add(method,'option','Картой при получении');
    method.name='payment';if(draft.payment)method.value=draft.payment;
    const note=add(order,'label','Комментарий (по желанию)','field');
    const comment=add(note,'textarea','');
    comment.name='comment';comment.maxLength=400;comment.placeholder='До 400 символов';comment.value=draft.comment||'';
    order.oninput=order.onchange=()=>rememberOrder(order);
    const box=add(order,'div','','receipt');
    box.setAttribute('aria-live','polite');
    area.onchange=()=>{
        town.value=area.value;
        calculateDelivery();
        address.setCustomValidity('');
        address.disabled=area.value==='0';
        address.parentNode.hidden=address.disabled;
        receipt(box);
    };
    area.onchange();
    add(order,'button','Проверить заказ').type='submit';
    const back=add(order,'button','К корзине','plain');
    back.type='button';
    back.onclick=showCart;
    order.onsubmit=e=>{
        e.preventDefault();
        name.setCustomValidity((name.value.match(/\p{L}/gu)||[]).length>=2?'':'Введи имя, в котором есть хотя бы две буквы.');
        phone.setCustomValidity(/^(?:\+7|7|8)\d{10}$/.test(phone.value.replace(/[\s()-]/g,''))?'':'Введи номер из 11 цифр, начиная с +7 или 8.');
        address.setCustomValidity(address.disabled || (address.value.trim().length>=4 && /\p{L}/u.test(address.value))?'':'Укажи улицу и дом.');
        if(!order.reportValidity())return;
        rememberOrder(order);
        showSummary();

    };
}
popup.addEventListener('click', e=>{
 if(e.target!==popup)return;
 const rect=popup.getBoundingClientRect();
 if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)popup.close();
});

