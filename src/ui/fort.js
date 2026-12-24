/* ====================== ТЕМА «КРЕПОСТЬ» ======================
   Каменная панель с мини-картой, командной сеткой и кругом дня и ночи. Вид задаёт src/fort.css (всё под body.wc),
   рамы рисует tools/ui-art.py. Прежний интерфейс остаётся как был: Настройки → Интерфейс → Прежний. */
const UITH={wc:true};
function uiTheme(t,keep){
  UITH.wc=t!=='old';document.body.classList.toggle('wc',UITH.wc);trackW=0;MM.t=0;MM.key='';
  document.querySelectorAll('#uiTh [data-th]').forEach(b=>b.classList.toggle('on',(b.dataset.th==='wc')===UITH.wc));
  if(!keep)try{localStorage.setItem('derevnya-ui',UITH.wc?'wc':'old');}catch(e){}
}
/* ---------- мини-карта ---------- */
const MM={c:$('mapC'),x:$('mapC').getContext('2d'),base:document.createElement('canvas'),fog:document.createElement('canvas'),key:'',fkey:'',t:0};
function mmSize(){if(MM.base.width!==COLS){MM.base.width=MM.fog.width=COLS;MM.base.height=MM.fog.height=ROWS;MM.key='';}}
function mmBase(){
  const x=MM.base.getContext('2d'),d=x.createImageData(COLS,ROWS),win=G.season==='winter';
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const b=biome[r][c],q=decor[r][c],o=(r*COLS+c)*4,n=((c*7+r*13)%5-2)*3;let p;
    if(waterT[r][c])p=b===2?[44,82,84]:b===4?[232,92,26]:[38,96,158];
    else if(q===2)p=rockOf(c,r)&&rockOf(c,r).gem?[236,214,255]:[128,128,132];
    else if(q)p=win&&b!==1&&b<4?[150,172,180]:taiga[r][c]?[38,86,66]:b===1?[104,128,56]:b===2?[58,74,38]:b===4?[36,28,28]:b===5?[96,60,140]:b===6?[214,196,255]:[36,88,34];
    else p=taiga[r][c]?[206,218,226]:b===1?[206,164,98]:b===2?[88,98,54]:b===4?[74,62,62]:b===5?[62,98,98]:b===6?[158,160,196]:win?[214,222,230]:G.season==='autumn'?[156,128,58]:[84,138,56];
    for(let k=0;k<3;k++)d.data[o+k]=p[k]+n;d.data[o+3]=255;
  }
  x.putImageData(d,0,0);
}
function mmFog(){
  const x=MM.fog.getContext('2d'),d=x.createImageData(COLS,ROWS);
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const o=(r*COLS+c)*4;d.data[o]=16;d.data[o+1]=20;d.data[o+2]=30;d.data[o+3]=!ADM.reveal&&inFog((c+.5)*S,(r+.5)*S)?205:0;}
  x.putImageData(d,0,0);
}
function mmDraw(){
  mmSize();const k=MM.c.width/COLS,x=MM.x,key=[mapVer,decorVer,G.season,G.seed].join();
  if(key!==MM.key){MM.key=key;mmBase();}
  mmFog();
  x.imageSmoothingEnabled=true;x.drawImage(MM.base,0,0,MM.c.width,MM.c.height);x.drawImage(MM.fog,0,0,MM.c.width,MM.c.height);
  const dot=(px,py,s,col)=>{x.fillStyle='#0a0d12';x.fillRect(px*k-s/2-1,py*k-s/2-1,s+2,s+2);x.fillStyle=col;x.fillRect(px*k-s/2,py*k-s/2,s,s);},own=G.demon?'#b06cff':'#3fd34a';
  G.buildings.forEach(b=>{const n=bs(b);if(b.type==='wall'){x.fillStyle=own;x.fillRect(b.c*k+1,b.r*k+1,k-2,k-2);}else dot(b.c+n/2,b.r+n/2,b.type==='bell'?8:n*k-1,b.type==='bell'?'#ffd23c':own);});
  G.camps.forEach(c=>{if(!c.dead&&(ADM.reveal||!inFog(c.x,c.y)))dot(c.x*U,c.y*U,7,'#ff8a2a');});
  x.fillStyle='#eafff0';G.villagers.forEach(v=>x.fillRect(v.x*U*k-1,v.y*U*k-1,2,2));
  G.heroes.forEach(h=>{if(!h.dead&&!h.in)dot(h.x*U,h.y*U,4,'#59c8ff');});
  G.mobs.forEach(m=>{if(!m.dead&&!m.guard&&(ADM.reveal||!inFog(m.x,m.y)))dot(m.x*U,m.y*U,3,'#ff3b30');});
  if(G.tur&&G.tur.w>1){dot(COLS/2,1.1,10,'#8fbf5a');x.fillStyle='#ffd24a';x.fillRect(COLS/2*k-3,1.1*k-1,2,2);x.fillRect(COLS/2*k+1,1.1*k-1,2,2);}
  (G.ruins||[]).forEach(q=>{if(q.s)dot(q.x*U,q.y*U,6,q.s>1?'#9fd8ff':'#8d98a3');});
  if(G.cit&&G.cit.st===1){const c=G.cit,cl=G.demon?'255,214,120':'150,70,220';x.fillStyle='rgba('+cl+',.34)';x.beginPath();x.arc((c.c+.5)*k,(c.r+.5)*k,c.R*k,0,7);x.fill();dot(c.c+.5,c.r+.5,11,'rgb('+cl+')');if(c.star)dot(c.star.x*U,c.star.y*U,5,'#ff7aff');}
  if(G.air&&G.air.k!=='c'){const a=G.air,u=(a.st?a.T-a.t:a.t)/AIRV;if(u<1){const d=airDock(),R=27*Math.pow(clamp(u,0,1),1.7);dot(clamp(d[0]+Math.cos(a.a)*R,1,COLS-1),clamp(d[1]+Math.sin(a.a)*R,1,ROWS-1),6,'#ffd27a');}}
  if(G.caravan)dot(G.caravan.x*U,G.caravan.y*U,5,'#ffe9a8');
  /* что сейчас на экране */
  x.beginPath();[[0,0],[vw,0],[vw,vh],[0,vh]].forEach((p,i)=>{const g=rayGround(p[0],p[1],0);x[i?'lineTo':'moveTo'](g[0]*k,g[1]*k);});x.closePath();
  x.lineWidth=4;x.strokeStyle='rgba(0,0,0,.55)';x.stroke();x.lineWidth=2;x.strokeStyle='#fff';x.stroke();
}
/* круг дня и ночи: днём сверху солнце, ночью луна */
function hudFort(){
  const t=G.t,a=t<DUSK?-60+120*t/DUSK:t<NSTART?60+60*(t-DUSK)/(NSTART-DUSK):t<BURN?120+120*(t-NSTART)/(BURN-NSTART):240+60*(t-BURN)/Math.max(1,T-BURN);
  $('orb').firstElementChild.style.transform='rotate('+a.toFixed(1)+'deg)';
  const n=performance.now();if(n-MM.t>230&&MM.c.offsetParent!==null){MM.t=n;updateCam();mmDraw();}
}
(function(){
  const el=$('mini');let on=false;
  const go=e=>{const r=MM.c.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width,0,1)*W,y=clamp((e.clientY-r.top)/r.height,0,1)*H;camAnim=null;fling=null;cam.x=x-vw/2/cam.z;cam.y=y-vh/2/cam.z;clampCam();updateCam();MM.t=0;};
  el.addEventListener('pointerdown',e=>{e.preventDefault();if(!running||G.cine)return;on=true;try{el.setPointerCapture(e.pointerId);}catch(_){}go(e);});
  el.addEventListener('pointermove',e=>{if(on)go(e);});['pointerup','pointercancel'].forEach(n=>el.addEventListener(n,()=>{on=false;}));
  $('uiTh').addEventListener('click',e=>{const b=e.target.closest('[data-th]');if(!b)return;uiTheme(b.dataset.th);AUD.play('select');});
  let t='wc';try{t=localStorage.getItem('derevnya-ui')||'wc';}catch(e){}uiTheme(t,true);
})();

/* сколько уведомлений показывать */
function tsSync(){document.querySelectorAll('#tsN [data-n]').forEach(b=>b.classList.toggle('on',(b.dataset.n==='few')===toastFew));}
$('tsN').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;toastFew=b.dataset.n==='few';try{localStorage.setItem('derevnya-toast',toastFew?'few':'all');}catch(x){}AUD.play('select');tsSync();});tsSync();
