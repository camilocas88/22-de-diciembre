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
    startSong();
    return;
  }
  if(link.id==='begin'||link.closest('nav'))dock();
  scrollToEl(anchor);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!toc.hidden){setMenu(false);menu.focus()}
});

// El reproductor pide sonido en cuanto se carga. Una pausa siempre se respeta.
const song=$('#song'), music=$('.music'), listen=$('.listen');
const songText=$('#song-message'), invitation=songText.textContent;
const playerFrame=document.createElement('iframe');
let isPlaying=false, musicTouched=false, ready=false, playRequested=false, pausedByUser=false;
const playerCommands=action=>playerFrame.contentWindow?.postMessage(action,location.origin);
function updatePlayer(playing,blocked=false){
  isPlaying=playing;
  music.setAttribute('aria-pressed',String(playing));
  music.setAttribute('aria-label',playing?'Pausar Ella de Rata Blanca':'Escuchar Ella de Rata Blanca');
  $('.music .action').textContent=blocked?'Activar ':'';
  $('.listen span').textContent=playing?'Pausar nuestra canción':'Escuchar nuestra canción';
  $('#begin span').textContent=blocked?'Recorrer con música':'Recorrer nuestra historia';
}
function dock(){
  song.classList.remove('floating');
}
function startSong(){
  musicTouched=true;
  pausedByUser=false;
  playRequested=true;
  song.hidden=false;
  dock();
  if($('#external-song').hidden)songText.textContent=invitation;
  // Mover el reproductor a la vista en el propio toque conserva el gesto del usuario.
  scrollToEl(song,true);
  if(ready)playerCommands('play');
}
function stopSong(){
  pausedByUser=musicTouched=true;
  playRequested=false;
  playerCommands('pause');
  updatePlayer(false);
  if(song.classList.contains('floating'))song.hidden=true;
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
  if(e.origin!==location.origin||e.source!==playerFrame.contentWindow)return;
  switch(e.data){
    case 'ready':
      ready=true;
      if(pausedByUser)playerCommands('pause');
      else if(playRequested)playerCommands('play');
      break;
    case 'playing':
      if(pausedByUser&&song.hidden){playerCommands('pause');break}
      pausedByUser=false;
      playRequested=false;
      $('#external-song').hidden=true;
      songText.textContent=invitation;
      updatePlayer(true);
      break;
    case 'blocked':
      if(pausedByUser)break;
      playRequested=false;
      updatePlayer(false,true);
      songText.textContent='Toca el botón de reproducción para escuchar nuestra canción.';
      if(!musicTouched)dock();
      break;
    case 'paused':
    case 'finished':
      if(isPlaying)musicTouched=true;
      if(isPlaying||pausedByUser)updatePlayer(false);
      if(song.classList.contains('floating')&&!playRequested)dock();
      break;
    case 'error':
      playRequested=false;
      updatePlayer(false);
      $('#external-song').hidden=false;
      songText.textContent='El reproductor no pudo cargar nuestra canción.';
      dock();
      break;
  }
});
playerFrame.title='Ella de Rata Blanca en YouTube';
playerFrame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
playerFrame.src='musica.html?v=2';
song.classList.add('floating');
song.hidden=false;
$('#player').append(playerFrame);
window.addEventListener('scroll',()=>{
  if(scrollY>80&&song.classList.contains('floating'))dock();
},{passive:true});
setTimeout(()=>{
  if(!ready&&!isPlaying){
    dock();
    $('#external-song').hidden=false;
  }
},8000);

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
    const cache=name==='recuerdos-v2'||name===20||name===25?'no-cache':'default';
    const response=await fetch('assets/album/'+name+'.bin',{cache});
    if(!response.ok)throw Error('Foto no disponible');
    const bytes=await response.arrayBuffer();
    return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
  }
  const {captions,order,stops,animated,places={}}=JSON.parse(new TextDecoder().decode(await read('recuerdos-v2')));
  function placePhoto(id,place){
    const card=tag('details',null,'place'),toggle=tag('summary',place.label);
    const frame=tag('figure'),credit=tag('a',place.credit+' ↗','link');
    credit.href=place.url;
    credit.target='_blank';
    credit.rel='noopener noreferrer';
    card.append(toggle,frame,credit);
    card.ontoggle=async()=>{
      if(!card.open||frame.querySelector('img')||frame.hasAttribute('aria-busy'))return;
      frame.setAttribute('aria-busy','true');
      frame.textContent='Cargando la foto…';
      try{
        const img=tag('img');
        img.alt=place.alt;
        img.src=URL.createObjectURL(new Blob([await read(id+'-lugar')],{type:'image/png'}));
        await img.decode();
        frame.replaceChildren(img);
      }catch{
        frame.textContent='No se pudo cargar la foto. Cierra y vuelve a abrir para intentarlo de nuevo.';
      }finally{
        frame.removeAttribute('aria-busy');
      }
    };
    return card;
  }
  album=await Promise.all(order.map(async id=>{
    const asset=id===animated&&!still.matches?id+'a':id;
    const data=await read(asset).catch(()=>read(id));
    return {caption:captions[id-1],url:URL.createObjectURL(new Blob([data],{type:'image/webp'}))};
  }));
  const after=$('#viajes');
  after.querySelector('h3').textContent='De la montaña al mar';
  const paras=after.querySelectorAll('p');
  paras[1].textContent='Si extiendo nuestras fotos sobre la mesa, puedo ir de Sopó a Sesquilé y de Guatavita a Cartagena sin levantarme de la silla.';
  paras[2].textContent='En algunas ya casi no se ve el paisaje porque arrimamos demasiado la cara a la cámara. Son de mis favoritas.';
  const spouses=$('#esposos');
  for(const [id,date,title,...copy] of stops){
    const row=tag('article'),body=tag('div');
    body.append(tag('p',date,'label'),tag('h3',title),...copy.map(p=>tag('p',p)));
    const photo=snapshot(order.indexOf(id)+1);
    if([4,20,25,26,28].includes(id))photo.classList.add('full-frame');
    if(id===28){
      row.id='boda';
      const pictures=tag('figure');
      pictures.append(spouses.querySelector('img'),photo);
      row.append(pictures);
      body.lastElementChild.classList.add('script');
      const link=tag('a','Nuestra boda');
      link.href='#boda';
      $('#toc a[href="#viajes"]').before(link);
    }else row.append(photo);
    if(places[id])body.append(placePhoto(id,places[id]));
    row.append(body);
    spouses.before(row);
    watch(row);
  }
  if($('#boda')){
    reveal.unobserve(spouses);
    spouses.remove();
  }
  $('#album-title span').textContent=album.length;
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
