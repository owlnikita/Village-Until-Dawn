/* ---------- бродячий караван ----------
   Если построен хотя бы один рынок, днём время от времени к деревне приезжает торговец с повозкой: въезжает с края карты,
   встаёт рядом с рынком и ненадолго остаётся. Касание повозки открывает торговлю: пока окно открыто, время мира стоит (G.trade).
   Состояния G.caravan.state: 'in' (едет к деревне), 'stay' (стоит, с ним можно торговать), 'out' (уезжает).
   Караван хранится в сохранении, окно торговли нет. */
const CV_SP=36,CV_STAY=45,CV_NAMES=['Мирон','Савва','Фома','Тихон','Кузьма','Евсей','Назар','Прохор'];
/* книги: у каравана бывают книги, каждая навсегда открывает новое умение. G.books[id]=true — книга прочитана */
const BOOKS={
  med:{name:'Медицина для чайников',price:70,desc:'Открывает лекаря в казарме: он понемногу лечит раненых героев, но себя лечить не может. К рассвету его здоровье восстанавливается.'},
  hawk:{name:'Соколиное дело',price:55,desc:'Открывает гнездовье и сокола: быстрый охотник на летунов, перелетает через стены и реки.'},
  bolt:{name:'Баллиста своими руками',price:75,desc:'Открывает баллисту: бьёт дальше башни, сначала по летунам, и пробивает щиты.'},
  rune:{name:'Руны севера',price:85,desc:'Открывает ледяной шпиль: он замедляет и ранит всех врагов вокруг, работник не нужен.'},
  griff:{name:'Грифон: уход и кормление',price:110,need:'hawk',desc:'Открывает грифона в гнездовье: крепкий летающий боец для земли и неба.'},
  drake:{name:'Как воспитать дракона',price:150,need:'hawk',desc:'Открывает дракончика в гнездовье: поливает врагов огнём с воздуха.'}
};
const BOOKS_AT_ONCE=3;
/* у одного купца не больше трёх книг; первыми он везёт то, что помогает против летунов */
function cvBooks(){
  const l=Object.keys(BOOKS).filter(k=>!hasBook(k)&&hasBook(BOOKS[k].need));
  const w=k=>Math.random()+((k==='hawk'||k==='bolt')?0.7:0);
  return l.map(k=>[k,w(k)]).sort((a,b)=>b[1]-a[1]).slice(0,BOOKS_AT_ONCE).map(q=>q[0]);
}
let tradeCam0=null,trTab='buy';
function cvDay(){return phaseOf(G.t)==='day';}
function ucf(s){return s.charAt(0).toUpperCase()+s.slice(1);}
/* товары: цены у купца «с наценкой», скупает он дешевле, так что перепродажей разбогатеть нельзя */
function cvOffers(){
  const pm=rnd(0.9,1.25),ps=rnd(0.9,1.15),o=[];
  const buy=(name,give,coin,left)=>o.push({kind:'buy',name:name,give:give,take:{coin:Math.max(1,Math.round(coin*pm))},left:left});
  const sell=(name,res,qty,coin,left)=>{const t={};t[res]=qty;o.push({kind:'sell',name:name,give:{coin:Math.max(1,Math.round(coin*ps))},take:t,left:left});};
  buy('Вязанка брёвен',{wood:30},18,3);
  buy('Телега камня',{stone:20},18,3);
  if(!G.demon)buy('Мешки с зерном',{food:25},17,3);
  buy('Набор строителя',{wood:20,stone:12},20,1);
  sell('Скупает дерево','wood',20,8,4);
  sell('Скупает камень','stone',10,6,4);
  if(!G.demon)sell('Скупает еду','food',20,8,4);
  cvBooks().forEach(k=>{
    o.push({kind:'book',book:k,name:'📖 «'+BOOKS[k].name+'»',desc:BOOKS[k].desc,give:{},take:{coin:Math.max(1,Math.round(BOOKS[k].price*rnd(0.9,1.15)))},left:1});
  });
  return o;
}
/* место стоянки: свободный ровный пятачок 3×2 клетки рядом с рынком (иначе у колокола) */
function cvSpot(){
  let anchors=G.buildings.filter(b=>b.type==='market');
  if(!anchors.length)anchors=G.buildings.filter(b=>b.type==='bell');
  anchors=anchors.slice().sort(()=>Math.random()-0.5);
  for(let ai=0;ai<anchors.length;ai++){
    const b=anchors[ai],bc=b.c,br=b.r;let best=null,bd=1e9;
    for(let dr=-5;dr<=6;dr++)for(let dc=-6;dc<=6;dc++){
      const c=bc+dc,r=br+dr;
      if(c<2||c>COLS-3||r<3||r>ROWS-3)continue;
      let ok=true;
      for(let j=-1;j<=0&&ok;j++)for(let i=-1;i<=1&&ok;i++){
        const cc=c+i,rr=r+j;
        if(!isFree(cc,rr)||isHill(cc,rr)||ramp[rr][cc]||waterT[rr][cc])ok=false;
      }
      if(!ok)continue;
      if(!ADM.reveal&&(inFog((c+0.5)*S,(r+0.5)*S)||inFog((c-0.5)*S,r*S)||inFog((c+1.5)*S,r*S)))continue;   /* только на открытом месте, не в тумане */
      const d=Math.hypot(dc,dr);if(d<2)continue;
      const sc=d+rnd(0,1.6);
      if(sc<bd){bd=sc;best={c:c,r:r};}
    }
    if(best)return best;
  }
  return null;
}
/* вход с края карты: берём клетку, откуда реально есть дорога до стоянки */
function cvEntry(sc,sr){
  const sides=[0,1,2,3].sort(()=>Math.random()-0.5);
  for(let n=0;n<16;n++){
    const side=sides[n%4];let c,r;
    if(side===0){c=0;r=2+Math.floor(Math.random()*(ROWS-4));}
    else if(side===1){c=COLS-1;r=2+Math.floor(Math.random()*(ROWS-4));}
    else if(side===2){r=ROWS-1;c=2+Math.floor(Math.random()*(COLS-4));}
    else{r=0;c=2+Math.floor(Math.random()*(COLS-4));}
    if(waterT[r][c]||isHill(c,r))continue;
    if(n<10&&decor[r][c]!==0)continue;
    const p=navPath(c,r,sc,sr,false);
    if(p&&p.length&&p[p.length-1]===sr*COLS+sc){if(p.length>30){const k=p[p.length-30],kc=k%COLS,kr=(k/COLS)|0;if(inFog(kc*S+20,kr*S+20)&&waterT[kr][kc]!==1)return {c:kc,r:kr,len:30};}return {c:c,r:r,len:p.length};}   /* издалека: появляется из тумана в получасе пути */
  }
  return null;
}
function spawnCaravan(force){
  const sp=cvSpot();if(!sp)return false;
  const en=cvEntry(sp.c,sp.r);if(!en)return false;
  const travel=en.len*S/CV_SP*1.1;
  if(!force&&G.t+travel+16>DUSK-4)return false;   /* не успеет постоять до темноты: приедет в другой день */
  const x=en.c*S+S/2,y=en.r*S+S/2;
  G.caravan={x:x,y:y,d:(sp.c*S>x)?1:-1,ph:0,state:'in',tx:(sp.c+0.5)*S,ty:sp.r*S+S*0.75,ex:x,ey:y,left:0,age:0,
    name:'Купец '+CV_NAMES[Math.floor(Math.random()*CV_NAMES.length)],offers:cvOffers()};
  AUD.play('caravan');
  return true;
}
function updateCaravan(dt){
  const cv=G.caravan;
  if(!cv){
    if(!apCnt('market'))return;   /* без рынка караваны не едут, таймер стоит */
    if(G.caravanT>0){G.caravanT-=dt;return;}
    if(G.cine||!cvDay()||G.t>DUSK-Math.min(70,DUSK*0.55))return;
    if(!spawnCaravan())G.caravanT=rnd(25,40);
    return;
  }
  cv.age+=dt;
  const px=cv.x;
  if(cv.state==='in'){
    if(moveTo(cv,cv.tx,cv.ty,CV_SP,dt)||cv.age>160){
      cv.x=cv.tx;cv.y=cv.ty;cv.state='stay';cv.age=0;
      cv.left=Math.min(CV_STAY,Math.max(14,DUSK-G.t-5));
      toast('Караван прибыл. Коснитесь повозки, чтобы поторговать','good',3800);AUD.play('caravan');
    }else if(Math.abs(cv.x-px)>0.02)cv.d=cv.x>px?1:-1;
  }else if(cv.state==='stay'){
    cv.left-=dt;
    if(cv.left<=0||!cvDay()){cv.state='out';cv.age=0;}
  }else{
    if(moveTo(cv,cv.ex,cv.ey,CV_SP,dt)||cv.age>160){G.caravan=null;G.caravanT=rnd(170,300);G.caravanN++;}
    else if(Math.abs(cv.x-px)>0.02)cv.d=cv.x>px?1:-1;
  }
}
/* ---------- касание и торговля ---------- */
function tapCaravan(p){
  const cv=G.caravan;if(!cv)return false;
  const pad=Math.max(0,10/cam.z);
  if(p.x<cv.x-34-pad||p.x>cv.x+44+pad||p.y<cv.y-38-pad||p.y>cv.y+14+pad)return false;
  if(cv.state!=='stay'){AUD.play('deny');toast('Караван в пути: дождитесь, пока он остановится','warn',1800);return true;}
  openTrade();return true;
}
function openTrade(){
  const cv=G.caravan;if(!cv||cv.state!=='stay'||G.cine||G.over||G.trade)return;
  G.trade=true;G.sel=null;G.selCamp=0;G.mode=null;trTab='buy';
  tradeCam0={x:cam.x,y:cam.y,z:cam.z};const o=scr2map(0,vh*.23);
  /* камера на повозку: она в верхней части экрана, окно торговли закрывает нижнюю половину */
  const tz=Math.min(cam.maxZ,Math.max(2.2,cam.z));
  camAnim={z:tz,x:cv.x+8+o[0]/tz-vw/2/tz,y:cv.y-16+PAD+o[1]/tz-vh/2/tz,t:0};
  $('trMsg').textContent='';
  $('trade').hidden=false;trRender();refreshUi(true);hideToast();AUD.play('select');
}
function closeTrade(quick){
  if(!G||!G.trade)return;
  G.trade=false;$('trade').hidden=true;
  if(tradeCam0&&!quick)camAnim={x:tradeCam0.x,y:tradeCam0.y,z:tradeCam0.z,t:0};
  tradeCam0=null;
  if(!quick)refreshUi(true);
}
const TR_RES=['wood','stone','food','coin'];
function trRender(){
  const cv=G.caravan;if(!cv)return;
  $('trName').textContent=cv.name;
  $('trLeft').textContent='Время остановлено · караван уедет через '+Math.ceil(cv.left)+' с';
  setHtml($('trRes'),TR_RES.filter(k=>!(k==='food'&&G.demon)).map(k=>'<span><i class="ico s" style="background-image:url(&quot;'+ICON[k]+'&quot;)"></i>'+Math.floor(G.res[k])+'</span>').join(''));
  document.querySelectorAll('#trade .trtabs .ab').forEach(b=>b.classList.toggle('on',b.dataset.t===trTab));
  let h='';
  cv.offers.forEach((o,i)=>{
    if(o.kind!==trTab)return;
    const isBook=o.kind==='book',owned=isBook&&G.books&&G.books[o.book],left=owned?0:o.left;
    const can=left>0&&Object.keys(o.take).every(k=>G.res[k]>=o.take[k]);
    const sub=isBook?'<span>'+o.desc+'</span>':'<span class="bc">'+(o.kind==='buy'?'Вы получите ':'Вам заплатят ')+costHtml(o.give)+'</span><span>'+(left>0?'осталось '+left:'распродано')+'</span>';
    h+='<div class="trrow'+(left<=0?' out':'')+'"><div class="nm"><span>'+o.name+'</span><small>'+sub+'</small></div>'
      +'<button class="ab" type="button" data-i="'+i+'"'+(can?'':' disabled')+'><span>'+(owned?'Изучено':(o.kind==='sell'?'Продать':'Купить'))+'</span>'+(owned?'':'<span class="bc">'+costHtml(o.take)+'</span>')+'</button></div>';
  });
  setHtml($('trRows'),h||'<p>'+(trTab==='book'?'Книг больше нет: вы прочли все.':'Сегодня нечего предложить.')+'</p>');
}
function cvDeal(i){
  const cv=G.caravan,o=cv&&cv.offers[i];
  if(!o||o.left<=0)return;
  const lack=Object.keys(o.take).filter(k=>G.res[k]<o.take[k]);
  if(lack.length){AUD.play('deny');$('trMsg').textContent='Не хватает: '+lack.map(k=>RES_RU[k]).join(', ');return;}
  Object.keys(o.take).forEach(k=>{G.res[k]-=o.take[k];});
  Object.keys(o.give).forEach(k=>{G.res[k]+=o.give[k];});
  o.left--;
  if(o.kind==='book'){
    if(!G.books)G.books={};
    G.books[o.book]=true;AUD.play('upgrade');
    $('trMsg').textContent='Книга прочитана: '+BOOKS[o.book].name+'. Новое умение открыто.';
    syncLocks();refreshUi(true);
  }else{
    AUD.play('coins');
    $('trMsg').textContent=(o.kind==='buy'?'Куплено: ':'Продано: ')+o.name.replace('Скупает ','').toLowerCase();
  }
  trRender();updateHud();
}
$('trRows').addEventListener('click',e=>{
  const b=e.target.closest('button[data-i]');
  if(!b||!G||!G.trade||!G.caravan)return;
  cvDeal(+b.dataset.i);
});
document.querySelectorAll('#trade .trtabs .ab').forEach(b=>b.addEventListener('click',()=>{
  if(!G||!G.trade)return;
  trTab=b.dataset.t;$('trMsg').textContent='';AUD.play('tick');trRender();
}));
$('trX').addEventListener('click',()=>closeTrade());
