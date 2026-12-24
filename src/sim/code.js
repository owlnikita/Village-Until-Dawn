/* ====================== КОД ДЕРЕВНИ ======================
   Деревня целиком в строке: зерно карты, постройки, вырубка, улучшения, дары, герои, запасы, знамя и характер защитника.
   Сервера нет, всё лежит в самом коде. Чужой код — чужие данные: при чтении каждое поле проверяется и ограничивается. */
const CODE_V=3,CT=['bell','house','wood','stone','farm','market','tower','ballista','frost','trap','barracks','roost','academy','wall','statue','kennel','lookout','fisher','hearth','den','rare','totem','forge','lantern','obelisk'],CUP=['fire','armor','sight','stonewall','tools','rapid','fishing','elixir','lilyburn','edge','lens','mend','ward','vacc'],
  CBOON=['keen','sharp','chain','cold','thorn','hero','sky','bell','mason','hands','larder','trade','folk','swift','bounty','phoenix','greed','blood'],CHERO=['paladin','mage','healer','hawk','griff','drake','wolf'],CBOOK=['med','hawk','bolt','rune','griff','drake'],CDIFF=['easy','normal','hard'],CPERS=['wise','guard','mason','sage','wild'],CRES=['wood','stone','food','coin','amber','obsid','glow','cryst'];   /* v1: первые 9 улучшений и 4 ресурса */
const PAGES_URL='https://owlnikita.github.io/Village-Until-Dawn/';
function codeMake(o,pers){
  const b=[],u=n=>{n=Math.max(0,Math.floor(+n||0));while(n>127){b.push(n%128|128);n=Math.floor(n/128);}b.push(n);},ix=(l,k)=>Math.max(0,l.indexOf(k)),f=flagOf(o),nm=new TextEncoder().encode(String(o.vname||'Деревня').slice(0,18));
  u(CODE_V);const seed=o.seed>>>0;for(let i=0;i<4;i++)b.push(seed>>>(8*i)&255);u(o.rv||3);u(o.day);b.push((o.demon?1:0)|(o.blessed?2:0));b.push(ix(CDIFF,o.diff)|ix(CPERS,pers||AP.p)<<4);u(o.seasonShift||0);
  b.push(ix(Object.keys(FEDGE),f.s),ix(Object.keys(FIELDS),f.f),f.a,f.b,ix(Object.keys(EMBL),f.e),f.c);u(nm.length);nm.forEach(x=>b.push(x));
  CUP.forEach(k=>u((o.up||{})[k]));CBOON.forEach(k=>b.push(Math.min(15,(o.boons||{})[k]|0)));let bk=0;CBOOK.forEach((k,i)=>{if(o.books&&o.books[k])bk|=1<<i;});b.push(bk);CRES.forEach(k=>u(Math.min(99999,o.res[k]||0)));
  const B=o.buildings.filter(x=>CT.indexOf(x.type)>=0).sort((p,q)=>(q.type==='bell')-(p.type==='bell'));u(B.length);B.forEach(x=>b.push(CT.indexOf(x.type)|x.lvl<<5,x.c,x.r));
  const H=(o.heroes||[]).filter(h=>!h.dead&&!h.till&&CHERO.indexOf(h.kind)>=0&&B.some(x=>x.id===h.home)).slice(0,120);u(H.length);H.forEach(h=>{u(B.findIndex(x=>x.id===h.home));b.push(CHERO.indexOf(h.kind));});
  u(Math.min(200,o.villagers.length));const cut=((o.env&&o.env.cut)||[]).slice().sort((p,q)=>p-q);u(cut.length);let p=0;cut.forEach(x=>{u(x-p);p=x;});
  const z=deflateSync(new Uint8Array(b),{level:9});let s=0;z.forEach(x=>{s=(s*31+x)%65521;});const a=new Uint8Array(z.length+2);a[0]=s>>8;a[1]=s&255;a.set(z,2);let t='';a.forEach(x=>{t+=String.fromCharCode(x);});
  return 'VUD'+btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
const codeLink=c=>PAGES_URL+'#v='+c;
/* null — это не код деревни или он повреждён */
function codeRead(txt){
  try{
    const m=/VUD([A-Za-z0-9_-]{40,24000})/.exec(String(txt).replace(/\s+/g,''));if(!m)return null;
    const t=atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),a=Uint8Array.from(t,c=>c.charCodeAt(0)),z=a.subarray(2);let s=0;z.forEach(x=>{s=(s*31+x)%65521;});if(a[0]!==s>>8||a[1]!==(s&255))return null;
    const d=inflateSync(z,{out:new Uint8Array(40000)});let i=0;const B1=()=>{if(i>=d.length)throw 0;return d[i++];},u=()=>{let n=0,k=1,x;do{x=B1();n+=(x&127)*k;k*=128;if(k>4e9)throw 0;}while(x&128);return n;},at=(l,k)=>{if(l[k]===undefined)throw 0;return l[k];};
    const ver=u();if(ver<1||ver>CODE_V)return null;const o={seed:(B1()|B1()<<8|B1()<<16|B1()<<24)>>>0};o.rv=clamp(u(),1,5);const dm=mapDim(o.rv),MC=dm[0],MR=dm[1],hm=o.rv>3?worldPlan(o.seed,o.rv):{c:20,r:26,home:0};o.home=hm.home;o.day=clamp(u(),1,999);const fl=B1();o.demon=!!(fl&1);o.blessed=!!(fl&2)&&!o.demon;const q=B1();o.diff=at(CDIFF,q&15);o.pers=at(CPERS,q>>4);o.seasonShift=u()%400;
    o.flag={s:at(Object.keys(FEDGE),B1()),f:at(Object.keys(FIELDS),B1()),a:B1(),b:B1(),e:at(Object.keys(EMBL),B1()),c:B1()};if(!flagOk(o.flag))return null;const nl=Math.min(80,u()),nb=[];for(let k=0;k<nl;k++)nb.push(B1());o.vname=new TextDecoder().decode(new Uint8Array(nb)).replace(/[\u0000-\u001f<>]/g,'').slice(0,18)||'Деревня';
    o.up={};(ver>2?CUP:CUP.slice(0,ver>1?13:9)).forEach(k=>{o.up[k]=Math.min(UPG[k].max,u());});o.boons={};CBOON.forEach(k=>{const n=Math.min(BOONS[k].max,B1());if(n)o.boons[k]=n;});const bk=B1();o.books={};CBOOK.forEach((k,j)=>{if(bk>>j&1)o.books[k]=1;});o.res={lily:0};(ver>1?CRES:CRES.slice(0,4)).forEach(k=>{o.res[k]=Math.min(99999,u());});
    const n=u();if(n<1||n>600)return null;const used=new Set();o.buildings=[];for(let k=0;k<n;k++){const x=B1(),ty=CT[x&31],c=B1(),r=B1(),sz=TYPES[ty]?TYPES[ty].size||1:0;if(!sz||c+sz>MC||r+sz>MR){o.buildings.push(null);continue;}let ok=true;for(let y=0;y<sz;y++)for(let v=0;v<sz;v++)if(used.has((r+y)*MC+c+v))ok=false;if(!ok||(k===0)!==(ty==='bell')||(k===0&&(c!==hm.c||r!==hm.r))){if(k===0)return null;o.buildings.push(null);continue;}for(let y=0;y<sz;y++)for(let v=0;v<sz;v++)used.add((r+y)*MC+c+v);o.buildings.push({type:ty,c:c,r:r,lvl:clamp(x>>5,1,ty==='bell'?BELL_MAX:3)});}
    const hn=Math.min(120,u());o.heroes=[];for(let k=0;k<hn;k++){const h=u(),kd=CHERO[B1()];if(o.buildings[h]&&HERO[kd]&&(HERO[kd].home||'barracks')===o.buildings[h].type)o.heroes.push([h,kd]);}
    o.pop=clamp(u(),0,200);const cn=Math.min(MC*MR,u());o.cut=[];let p=0;for(let k=0;k<cn;k++){p+=u();if(p<MC*MR)o.cut.push(p);}return o;
  }catch(e){return null;}
}
/* собрать партию из кода: G становится этой деревней */
function codeApply(o){
  newGame(o.diff);G.vname=o.vname;G.flag=o.flag;G.day=o.day;G.nights=o.day-1;G.seasonShift=o.seasonShift;G.seed=o.seed;G.rv=o.rv;G.demon=o.demon;G.blessed=o.blessed;
  Object.assign(G.up,o.up);G.boons=Object.assign({},o.boons);G.books=Object.assign({},o.books);Object.assign(G.res,o.res);G.buildings=[];G.villagers=[];G.heroes=[];G.mobs=[];G.camps=[];G.campsGen=false;
  genMap(G.seed,G.rv);spawnFauna();G.env.cut=o.cut.slice();o.cut.forEach(i=>cutDecor(i%COLS,Math.floor(i/COLS),true));syncWallName();G.season=seasonAt(G.day+G.seasonShift);G.sv={summer:0,autumn:0,winter:0};G.sv[G.season]=1;G.snow=G.season==='winter'?1:0;Object.assign(G.mods,SEASONS[G.season].mods);
  const made=o.buildings.map(q=>{if(!q)return null;const n=TYPES[q.type].size||1;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(decor[q.r+y][q.c+x])cutDecor(q.c+x,q.r+y);const b=addB(q.type,q.c,q.r);b.lvl=q.lvl;b.maxHp=calcMaxHp(b);b.hp=b.maxHp;return b;});
  o.heroes.forEach(h=>{const b=made[h[0]];if(b&&heroCount(b)<heroCap(b)){const k=addHero(b,h[1]);if(h[1]==='wolf')k.name=WOLF_NAMES[Math.floor(Math.random()*WOLF_NAMES.length)];}});
  for(let i=0;i<Math.max(3,Math.min(o.pop,popCap()));i++)spawnVillager(BELL.c*S+S/2+rnd(-60,60),BELL.r*S+S+rnd(0,70));
  G.ruins=[];G.bio=WORLD.home;G.tur=TUR0();fogGridSync();applyNight();syncLocks();refreshIcons();if(typeof lastTurG!=='undefined')lastTurG=null;
}
