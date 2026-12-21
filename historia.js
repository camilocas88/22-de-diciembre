'use strict';
const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const scrollToEl = (el,instant=false) => el.scrollIntoView({behavior: still.matches||instant?'instant':'smooth',block:'start'});
const menu=$('#menu'), toc=$('#toc');
function setMenu(open){
  toc.hidden=!open;
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Cerrar índice':'Abrir índice');
}
menu.onclick=()=>setMenu(toc.hidden);
document.addEventListener('click',e=>{
  if(!menu.contains(e.target)) setMenu(false);
  const link=e.target.closest('a[href^="#"]');
  if(!link)return;
  const anchor=$(link.getAttribute('href'));
  if(!anchor)return;
  e.preventDefault();
  if(link.id==='begin' && !musicTouched && !isPlaying){
    startSong(true);
    return;
  }
  scrollToEl(anchor);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!toc.hidden){setMenu(false);menu.focus()}
});

// Un reproductor de YouTube visible y una alternativa para navegadores que bloquean el sonido.
const song=$('#song'), music=$('.music'),listen=$('.listen');
let isPlaying=false,musicTouched=false,ready=false,wantsMusic=false,playerFrame=null,seen=false;
const playerCommands=action=>playerFrame?.contentWindow?.postMessage(action,location.origin);
function updatePlayer(playing){
  isPlaying=playing;
  music.setAttribute('aria-pressed',String(playing));
  music.setAttribute('aria-label',playing?'Pausar Ella de Rata Blanca':'Escuchar Ella de Rata Blanca');
  $('.listen span').textContent=playing?'Pausar nuestra canción':'Escuchar nuestra canción';
}
function playIfReady(){
  if(ready && wantsMusic && seen)playerCommands('play');
}
const inSight=new IntersectionObserver(([entry])=>{
  seen=entry.intersectionRatio>.5;
  if(seen && !isPlaying)playIfReady();
},{threshold:[0,.51]});
function startSong(fromCover=false,autoplay=false){
  musicTouched=!autoplay;
  wantsMusic=true;
  if(!playerFrame){
    playerFrame=document.createElement('iframe');
    playerFrame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
    playerFrame.title='Ella de Rata Blanca en YouTube';
    playerFrame.src='musica.html';
    $('#player').append(playerFrame);
    inSight.observe(playerFrame);
  }
  song.hidden=false;
  song.classList.toggle('floating',autoplay);
  if(!autoplay)scrollToEl(song,!fromCover);
  playIfReady();
}
function stopSong(){
  playerCommands('pause');
  wantsMusic=false;musicTouched=true;
  if(song.classList.contains('floating'))song.hidden=true;
  updatePlayer(false);
}
function toggleSong(){
  if(isPlaying)stopSong();else startSong();
}
music.onclick=listen.onclick=toggleSong;
$('#song .close').onclick=()=>{
  const popped=song.classList.contains('floating');
  stopSong();song.hidden=true;
  if(!popped)scrollToEl($('#historia'),true);
};
window.addEventListener('message',e=>{
  if(!playerFrame||e.origin!==location.origin||e.source!==playerFrame.contentWindow)return;
  if(e.data==='ready'){ready=true;playIfReady()}
  if(e.data==='playing'){wantsMusic=false;updatePlayer(true)}
  if(['paused','finished','blocked','error'].includes(e.data)){
    updatePlayer(false);
    wantsMusic=false;
    if(song.classList.contains('floating'))song.hidden=true;
  }
});
// Detectar el permiso de reproducción antes de mostrar un minirreproductor.
async function tryAutomaticMusic(){
  try{
    const media=document.createElement('audio');
    const bytes=new Uint8Array(844);
    bytes.set([82,73,70,70,68,3,0,0,87,65,86,69,102,109,116,32,16,0,0,0,1,0,1,0,64,31,0,0,64,31,0,0,1,0,8,0,100,97,116,97,32,3,0,0]);
    bytes.fill(128,44);
    media.src=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));
    try{await media.play()}finally{URL.revokeObjectURL(media.src)}
    if(!musicTouched && !scrollY)startSong(false,true);
  }catch{ /* El botón de entrada ofrece la reproducción al primer toque. */ }
}
tryAutomaticMusic();

// El sendero pasa por cada sello, también si el texto cambia de tamaño.
const route=$('.pathway'),road=$('.road'),trace=$('.trace');
let pathLength=0,queued=false,previousY=0;
function measure(){
  const w=route.clientWidth,h=route.clientHeight;
  const mobile=matchMedia('(max-width:760px)').matches;
  const x=w*(mobile ? .03 : .5), turn=mobile ? w*.041 : Math.min(w*.072,72);
  const points=[0,...$$('.pathway article').map(a=>a.offsetTop+a.offsetHeight/2),h];
  let path='M '+x+' 0';
  for(let i=1;i<points.length;i++){
    const y0=points[i-1],y1=points[i],off=x+turn*(i%2?1:-1);
    path+=' C '+off+' '+(y0+(y1-y0)*.33)+' '+off+' '+(y0+(y1-y0)*.67)+' '+x+' '+y1;
  }
  road.setAttribute('viewBox','0 0 '+w+' '+h);
  $$('.road path').forEach(e=>e.setAttribute('d',path));
  pathLength=trace.getTotalLength();trace.style.strokeDasharray=String(pathLength);
  paint();
}
function paint(){
  queued=false;
  if(Math.abs(scrollY-previousY)>6||scrollY<90){
    $('header').classList.toggle('stowed',scrollY>100&&scrollY>previousY&&toc.hidden);
    previousY=scrollY;
  }
  const h=innerHeight,b=route.getBoundingClientRect();
  const progress= Math.min(1,Math.max(0,(h*.6-b.top)/b.height));
  trace.style.strokeDashoffset=String(still.matches?0:(1-progress)*pathLength);
  $('.progress').style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-h)))+')';
}
window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(paint)}},{passive:true});
const resize=new ResizeObserver(measure);resize.observe(route);
const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(e.isIntersecting){e.target.classList.remove('waiting');reveal.unobserve(e.target)}
}),{rootMargin:'0px 0px 5% 0px'});
function watch(article){
  if(still.matches||article.getBoundingClientRect().top<innerHeight)return;
  article.classList.add('waiting');reveal.observe(article);
}
$$('article').forEach(watch);
function petals(){
  const field=$('.petals');
  field.replaceChildren();
  if(still.matches)return;
  for(let n=0;n<14;n++){
    const leaf=document.createElement('i');
    field.append(leaf);
    leaf.style.left=(n%2?73+Math.random()*24:Math.random()*22)+'%';
    const dx=(n%2?-1:1)*(25+65*Math.random());
    const t=13000+Math.random()*11000;
    const frames=Array.from({length:17},(_,i)=>{
      const x=i/16;
      return {transform:'translate('+(dx*(x+Math.sin(x*9+n)*.55))+'px,'+x*110+'svh) rotate('+(n*37+435*x)+'deg) scale('+(.48+n%4*.18)+') rotateY('+(540*x)+'deg)'};
    });
    leaf.animate(frames,{duration:t,iterations:Infinity,delay:-Math.random()*t});
  }
}
petals();still.addEventListener('change',()=>{petals();measure();if(still.matches)$$('.waiting').forEach(el=>el.classList.remove('waiting'))});
const coverObserver=new IntersectionObserver(([entry])=>{
  $('.petals').getAnimations({subtree:true}).forEach(a=>entry.isIntersecting?a.play():a.pause());
});coverObserver.observe($('#portada'));

// El QR guarda la clave en el fragmento de la URL. La página pública funciona sin ella.
let album=[],index=0;
const viewer=$('#photo'),letter=$('#letter');
function openPhoto(n){
  index=(n+album.length)%album.length;
  const current=album[index];
  const pic=$('#photo img');
  pic.src=current.url;pic.alt=current.caption[1];
  $('.caption').textContent=current.caption[0]+'  ·  '+(index+1)+' / '+album.length;
  if(!viewer.open)viewer.showModal();
}
$('.prev').onclick=()=>openPhoto(index-1);
$('.next').onclick=()=>openPhoto(index+1);
viewer.onkeydown=e=>{if(e.key==='ArrowLeft')openPhoto(index-1);if(e.key==='ArrowRight')openPhoto(index+1)};
let startX=0;
viewer.ontouchstart=e=>{startX=e.touches.length===1?e.touches[0].clientX:null};
viewer.ontouchend=e=>{
  if(startX===null||e.touches.length)return;
  const delta=e.changedTouches[0].clientX-startX;
  if(Math.abs(delta)>50)openPhoto(index+(delta<0?1:-1));
};
function tag(name,txt,cls){
  const el=document.createElement(name);
  if(cls)el.className=cls;
  if(txt)el.textContent=txt;
  return el;
}
function snapshot(n){
  const btn=tag('button','','snapshot'),img=tag('img'),file=album[n-1];
  img.loading='eager';img.alt=file.caption[1];img.src=file.url;
  btn.append(img,tag('span',file.caption[0]));
  btn.onclick=()=>openPhoto(n-1);
  return btn;
}
async function loadMemories(){
  const code=location.hash.slice(1);
  if(!/^[a-zA-Z0-9_-]{43}$/.test(code))return;
  const keyBytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')+'='),s=>s.charCodeAt(0));
  const key=await crypto.subtle.importKey('raw',keyBytes,'AES-GCM',false,['decrypt']);
  async function read(name){
    const response=await fetch('assets/album/'+name+'.bin');
    if(!response.ok)throw Error('Foto no disponible');
    const bytes=await response.arrayBuffer();
    return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
  }
  const {captions,stops}=JSON.parse(new TextDecoder().decode(await read('recuerdos')));
  album=await Promise.all(captions.map(async(caption,i)=>{
    const data=await read(i+1);
    return {caption,url:URL.createObjectURL(new Blob([data],{type:'image/webp'}))};
  }));
  const after=$('#viajes');
  after.querySelector('h3').textContent='De la montaña al mar';
  const paras=after.querySelectorAll('p');
  paras[1].textContent='Si extiendo nuestras fotos sobre la mesa, puedo ir de Sopó a Sesquilé y de Guatavita a Cartagena sin levantarme de la silla.';
  paras[2].textContent='En algunas ya casi no se ve el paisaje porque arrimamos demasiado la cara a la cámara. Son de mis favoritas.';
  for(const [n,date,title,copy] of stops){
    const row=tag('article'),body=tag('div');
    body.append(tag('p',date,'label'),tag('h3',title),tag('p',copy));
    row.append(snapshot(n),body);
    after.before(row);
    watch(row);
  }
  album.forEach((_,i)=>$('.gallery').append(snapshot(i+1)));
  $$('.only-album,#album').forEach(el=>el.hidden=false);
  measure();
}
loadMemories().catch(()=>{
  const retry=tag('button','No se cargó el álbum. Volver a intentar','link');
  retry.onclick=()=>location.reload();
  $('#viajes div').append(retry);
});

// Una carta con un sello que se abre al tocarlo.
const envelope=$('#envelope');
envelope.onclick=()=>{
  envelope.classList.add('unsealed');
  setTimeout(()=>{
    letter.showModal();letter.scrollTop=0;
    envelope.classList.remove('unsealed');
  },still.matches?0:760);
};
for(const d of [letter,viewer]){
  d.querySelector('.close').onclick=()=>d.close();
  d.addEventListener('click',e=>{
    const r=d.getBoundingClientRect();
    if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
  });
}
$('.answer').onclick=()=>{
  $('.answer').hidden=true;$('.response').hidden=false;
  $('.response').scrollIntoView({block:'nearest'});
  if(still.matches)return;
  for(let n=0;n<30;n++){
    const heart=tag('span','♥','burst');
    heart.style.left='50%';heart.style.top=(letter.scrollTop+letter.clientHeight-66)+'px';
    letter.append(heart);
    const dx=(Math.random()-.5)*letter.clientWidth*.85,dy=100+Math.random()*letter.clientHeight*.78;
    const a=heart.animate([{transform:'translate(0,0)',opacity:0},{opacity:1,offset:.2},{transform:'translate('+dx+'px,-'+dy+'px) rotate('+(dx*.3)+'deg)',opacity:0}],{duration:1550+Math.random()*1400,delay:n*20,fill:'both',easing:'ease-out'});
    a.onfinish=()=>heart.remove();
  }
};
