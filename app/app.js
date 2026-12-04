'use strict';
const FEED='../news.json';
const SITE='../';
const $=id=>document.getElementById(id);
let news=[],cat='الكل',fromCache=false;

function parseT(t){ // feed times are Morocco local time (UTC+1)
  return new Date(t.length<=16?t+':00+01:00':t);
}
function ago(t){
  const m=Math.round((Date.now()-parseT(t))/60000);
  if(m<1)return 'الآن';
  if(m<60)return 'قبل '+(m===1?'دقيقة':m===2?'دقيقتين':m<=10?m+' دقائق':m+' دقيقة');
  const h=Math.round(m/60);
  if(h<24)return 'قبل '+(h===1?'ساعة':h===2?'ساعتين':h<=10?h+' ساعات':h+' ساعة');
  return parseT(t).toLocaleDateString('ar-MA',{day:'numeric',month:'long',timeZone:'Africa/Casablanca'});
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

async function load(){
  if(!news.length)$('feed').innerHTML='<div class="skeleton"></div>'.repeat(5);
  try{
    const r=await fetch(FEED+'?v='+Date.now(),{cache:'no-store'});
    if(!r.ok)throw 0;
    news=await r.json();fromCache=false;
    localStorage.setItem('cn-feed',JSON.stringify(news));
  }catch(_){
    const saved=localStorage.getItem('cn-feed');
    if(saved){news=JSON.parse(saved);fromCache=true}
  }
  news.sort((a,b)=>parseT(b.t)-parseT(a.t));
  $('status').hidden=!fromCache;
  $('status').textContent='أنت غير متصل بالإنترنت. تُعرض آخر أخبار محفوظة.';
  drawChips();route();
}

function drawChips(){
  const cats=['الكل',...new Set(news.map(n=>n.c).filter(Boolean))];
  if(!cats.includes(cat))cat='الكل';
  $('chips').innerHTML=cats.map(c=>`<button class="chip${c===cat?' on':''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
}

function drawFeed(){
  const list=news.filter(n=>cat==='الكل'||n.c===cat);
  if(!list.length){$('feed').innerHTML='<div class="empty">لا توجد أخبار حالياً.</div>';return}
  let lead=cat==='الكل'?(list.find(n=>n.top)||list[0]):null;
  const rest=list.filter(n=>n!==lead);
  const card=(n,hero)=>`<button class="item${hero?' hero':''}" data-id="${esc(n.id)}">
    <div class="meta"><span class="cat">${esc(n.c)}</span><span>${ago(n.t)}</span>${n.op?'<span class="op-tag">💬 موقف</span>':''}</div>
    <h2>${esc(n.h)}</h2>${n.s?`<p>${esc(n.s)}</p>`:''}</button>`;
  $('feed').innerHTML=(lead?card(lead,true):'')+rest.map(n=>card(n)).join('');
}

function openArticle(id){
  const n=news.find(x=>x.id===id);
  if(!n){closeArticle();return}
  const date=parseT(n.t).toLocaleString('ar-MA',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'Africa/Casablanca'});
  $('articleBody').innerHTML=`<div class="meta"><span class="cat">${esc(n.c)}</span><span>${esc(date)}</span></div>
    <h1>${esc(n.h)}</h1><div class="rule"></div>
    ${n.s?`<p class="lead">${esc(n.s)}</p>`:''}
    ${n.op?`<div class="opinion"><b>💬 موقف كليك نيوز</b>${esc(n.op)}</div>`:''}
    <div class="foot">كليك نيوز · CLICK NEWS</div>`;
  $('article').hidden=false;$('article').scrollTop=0;
  document.body.style.overflow='hidden';
}
function closeArticle(){$('article').hidden=true;document.body.style.overflow=''}
function route(){const h=location.hash.slice(1);if(/^n\d+$/.test(h)&&news.length)openArticle(h);else{closeArticle();drawFeed()}}

$('chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;cat=b.dataset.c;drawChips();drawFeed();window.scrollTo({top:0})});
$('feed').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)location.hash=b.dataset.id});
$('backBtn').addEventListener('click',()=>{location.hash=''});
$('refreshBtn').addEventListener('click',load);
$('shareBtn').addEventListener('click',async()=>{
  const n=news.find(x=>'#'+x.id===location.hash);if(!n)return;
  const url=new URL(SITE+'#'+n.id,location.href).href;
  try{if(navigator.share)await navigator.share({title:n.h,text:n.h+'\n\nكليك نيوز',url});
      else{await navigator.clipboard.writeText(n.h+'\n'+url);$('shareBtn').textContent='✓';setTimeout(()=>$('shareBtn').textContent='⤴',1500)}}catch(_){}
});
window.addEventListener('hashchange',route);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
setInterval(()=>{if(!document.hidden)load()},5*60*1000);

// install prompt (Android/desktop Chrome) and iPhone hint
let deferred=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('installBtn').hidden=false});
$('installBtn').addEventListener('click',async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$('installBtn').hidden=true});
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(/iphone|ipad|ipod/i.test(navigator.userAgent)&&!standalone&&!localStorage.getItem('cn-ios-hint')){$('iosHint').hidden=false}
$('iosClose').addEventListener('click',()=>{$('iosHint').hidden=true;localStorage.setItem('cn-ios-hint','1')});

if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
load();
