/* ====================== СЦЕНА: что стоит в кадре ====================== */
const CHS=.31;   /* рост персонажа относительно моделей KayKit */
let NOW=0,FDT=0,LODC=0,LODB=0,detailOn=true;
const LIGHTS=[],VISQ=[],TRIS=[],TRIA=[];   /* источники света, круги обзора, прозрачная и светящаяся геометрия */
function put(m,x,y,z,ry,s,t,o){
  let d=m.data,i=m.count*16;if(i+16>d.length){const n=new Float32Array(d.length*2);n.set(d);d=m.data=n;}m.count++;
  d[i]=x;d[i+1]=y;d[i+2]=z;d[i+3]=ry;d[i+4]=s;
  if(o){d[i+5]=o.fa||0;d[i+6]=o.fb||0;d[i+7]=o.k||0;d[i+11]=o.fl||0;d[i+12]=o.ov||0;d[i+13]=o.gl===undefined?1:o.gl;d[i+14]=o.sy||1;d[i+15]=o.sw||0;}
  else{d[i+5]=d[i+6]=d[i+7]=0;d[i+11]=0;d[i+12]=0;d[i+13]=1;d[i+14]=1;d[i+15]=0;}
  d[i+8]=t[0];d[i+9]=t[1];d[i+10]=t[2];
}
function putArr(m,a){const n=m.count*16+a.length;if(n>m.data.length){let c=m.data.length;while(c<n)c*=2;const q=new Float32Array(c);q.set(m.data.subarray(0,m.count*16));m.data=q;}m.data.set(a,m.count*16);m.count+=a.length/16;}
const PO={fa:0,fb:0,k:0,fl:0,ov:0,gl:1,sy:1,sw:0};
function po(o){PO.fa=PO.fb=PO.k=PO.fl=PO.ov=PO.sw=0;PO.gl=PO.sy=1;if(o)Object.assign(PO,o);return PO;}
function light(x,z,r,c,k){if(x+r>CV.x0-1&&x-r<CV.x1+1&&z+r>CV.z0-1&&z-r<CV.z1+1)LIGHTS.push(x,z,r,c[0]*k,c[1]*k,c[2]*k,0);}
const WARM=[1,.62,.26],COLD=[.35,.55,1],VIO=[.62,.32,1],GREEN=[.4,1,.55];

/* ---------- движение: сглаживаем положение между шагами логики ---------- */
function snapUnits(){
  const f=o=>{o._px=o.x;o._py=o.y;};
  G.villagers.forEach(f);G.mobs.forEach(f);G.heroes.forEach(f);G.legion.forEach(f);if(G.fauna)G.fauna.animals.forEach(f);if(G.caravan)f(G.caravan);
}
let ALPHA=1;
function vst(o){
  let v=o._v;const px=o._px===undefined?o.x:o._px,py=o._py===undefined?o.y:o._py;let x=o.x,y=o.y;
  if(Math.abs(px-x)+Math.abs(py-y)<30){x=px+(x-px)*ALPHA;y=py+(y-py)*ALPHA;}
  if(!v){v=o._v={x:x*U,z:y*U,ry:Math.random()*6.28,sp:0,clip:null,t:Math.random()*2,pf:0,bt:0,act:null,lcd:o.cd||0,lat:0};v.f=0;}
  else if(FDT>0){
    const nx=x*U,nz=y*U,dx=nx-v.x,dz=nz-v.z,d=Math.hypot(dx,dz),sp=d/FDT;
    if(d>1.5)v.sp=0;else v.sp+=(sp-v.sp)*Math.min(1,FDT*12);
    if(sp>.06&&d<1.5)turn(v,Math.atan2(dx,dz),FDT*11);
    v.x=nx;v.z=nz;
  }
  return v;
}
function turn(v,a,k){let d=(a-v.ry)%6.2832;if(d>3.1416)d-=6.2832;if(d<-3.1416)d+=6.2832;v.ry+=d*Math.min(1,k);}
function face(v,x,z){if(Math.hypot(x-v.x,z-v.z)>.05)turn(v,Math.atan2(x-v.x,z-v.z),FDT*14);}
/* ---------- анимация: кадр текущего ролика + короткое смешивание при смене ---------- */
function play(v,name,rate){
  const c=CLIPS[name];if(!c)return;
  if(v.clip!==name){if(v.clip){v.pf=v.lf||c[0];v.bt=.14;}v.clip=name;v.t=c[3]?v.t%c[2]:0;}
  v.t+=FDT*rate;let p=v.t/c[2];p=c[3]?p-Math.floor(p):Math.min(p,.9999);
  const f=p*(c[3]?c[1]:c[1]-1),i=Math.floor(f),a=c[0]+i,b=c[0]+(c[3]?(i+1)%c[1]:Math.min(i+1,c[1]-1));
  v.bt-=FDT;
  if(v.bt>0){PO.fa=v.pf;PO.fb=a;PO.k=1-v.bt/.14;}else{PO.fa=a;PO.fb=b;PO.k=f-i;}
  v.lf=a;
}
function act(v,name,dur){v.act=name;v.actT=0;v.actD=dur;v.clip=null;}
function struck(o,v){const c=o.cd||0,j=c>v.lcd+.12;v.lcd=c;return j;}   /* перезарядка скакнула вверх: существо только что ударило */
/* общий выбор ролика для людей и нежити */
function humAnim(v,idle,walk,run){
  if(v.act){v.actT+=FDT;if(v.actT<v.actD){play(v,v.act,CLIPS[v.act][2]/v.actD);return;}v.act=null;}
  if(v.sp>1.25)play(v,run||'hum.run',clamp(v.sp*1.05,.8,1.9));else if(v.sp>.08)play(v,walk||'hum.walk',clamp(v.sp*2,.7,2.2));else play(v,idle||'hum.idle',1);
}
function rigAnim(v,r,o){
  if(v.act){v.actT+=FDT;if(v.actT<v.actD){play(v,v.act,CLIPS[v.act][2]/v.actD);return;}v.act=null;}
  if(v.sp>1&&CLIPS[r+'.run'])play(v,r+'.run',clamp(v.sp*.9,.7,1.8));else if(v.sp>.06)play(v,r+'.walk',clamp(v.sp*1.5,.7,2));else play(v,r+'.'+(o||'idle'),1);
}
/* ---------- палитры ---------- */
const CLOTH=[[.86,.33,.27],[.29,.50,.80],[.93,.74,.28],[.42,.64,.33],[.65,.42,.72],[.90,.55,.28],[.30,.63,.62],[.78,.74,.66]],DCLOTH=[[.42,.22,.60],[.58,.18,.34],[.26,.24,.46],[.36,.16,.44],[.24,.30,.42]];
const ROOF=[[.86,.28,.24],[.88,.46,.22],[.76,.24,.30],[.84,.36,.20]],DROOF=[.36,.20,.52],STEEL=[1,1,1];
const demonTint=()=>demonSkin();
/* ---------- жители ---------- */
const WCNT=new Map();
const JOBTOOL={wood:'_axe',stone:'_pick',farm:'_hoe'};
function drawVillager(v){
  if(v.state==='hide'||v.state==='tower')return;
  const s=vst(v),raid=v.state==='raid'||v.state==='ret';
  if(!onView(s.x,s.z,1))return;if(raid&&!ADM.reveal&&inFog(v.x,v.y))return;
  let x=s.x,z=s.z;const demon=demonTint()&&!v.tfw;po();
  let tool='';const b=v.job?getB(v.job):null;if(b&&(v.state==='work'||v.state==='walk'))tool=JOBTOOL[b.type]||'';if(raid)tool='_axe';
  if(raid&&struck(v,s))act(s,'hum.chop',.55);
  if(v.state==='work'&&b){
    const i=WCNT.get(b.id)||0;WCNT.set(b.id,i+1);const c=WORKPOS[b.type]||WORKPOS.def,q=c[i%c.length],bx=b.c+.5,bz=b.r+.5;
    s.wx=s.wx===undefined?x:s.wx;s.wz=s.wz===undefined?z:s.wz;let tx=bx+q[0],tz=bz+q[1];
    if(b.type==='farm'){const u=NOW*.11+i*.5+b.id;tx+=Math.sin(u)*.16;tz=bz+Math.sin(u*.7+i*2)*.3;}
    const k=1-Math.exp(-FDT*5),ox=s.wx,oz=s.wz;s.wx+=(tx-s.wx)*k;s.wz+=(tz-s.wz)*k;x=s.wx;z=s.wz;
    const mv=FDT>0?Math.hypot(x-ox,z-oz)/FDT:0;
    if(mv>.25){turn(s,Math.atan2(x-ox,z-oz),FDT*10);play(s,'hum.walk',1.2);}
    else if(b.stun>0||(b.type==='farm'&&farmFactor(b)<.05)){play(s,'hum.idle',1);}
    else{turn(s,q[2]+(b.type==='farm'?Math.sin(NOW*.2+i)*.6:0),FDT*8);const cl=q[3];if(cl==='chop'){const p=(NOW*.8+i*.37+b.id*.21)%1.5;play(s,p<1.05?'hum.chop':'hum.idle',1);if(p>=1.05)s.hit=0;else if(p>.5&&!s.hit){s.hit=1;const cc=b.type==='wood'?[.85,.65,.4]:b.type==='stone'?[.75,.78,.8]:[.55,.40,.26];const fx=x+Math.sin(s.ry)*.22,fz=z+Math.cos(s.ry)*.22;for(let n=0;n<3;n++)part(fx,heightAt(fx,fz)+.12,fz,rnd(-.5,.5),rnd(.5,1.2),rnd(-.5,.5),.4,.045,cc,1,4,false,1);}}else play(s,cl,1);}
  }else{
    s.wx=undefined;
    if(v.tfw)play(s,'hum.raise',.3);
    else if(v.state==='exposed')humAnim(s,'hum.sit');
    else humAnim(s,v.state==='idle'&&s.sp<.08&&(v.id*7+Math.floor(NOW/6))%5===0?'hum.sit':'hum.idle',null,'hum.run');
  }
  const y=groundPx(x*S,z*S),nm=demon?'demonv'+tool:(tool||v.id%5!==0?(v.id%2?'villA':'villB')+tool:'villC'),m=MODELS[nm],pal=demon?DCLOTH:CLOTH;
  if(v.plg>0){const w=clamp(1-v.plg/75,0,1),cf=Math.sin(NOW*1.3+v.id)>.55;light(x,z,1.1,[.62,.25,.95],.5+.4*w);if(Math.random()<FDT*(4+7*w))part(x+rnd(-.13,.13),y+rnd(.15,.65),z+rnd(-.08,.08),rnd(-.08,.08),rnd(.18,.42),0,1.4,rnd(.07,.13),[.34,.12,.46],.62,-.03,false);if(cf&&Math.random()<FDT*9)part(x+Math.sin(s.ry)*.14,y+.58,z+Math.cos(s.ry)*.14,Math.sin(s.ry)*.5,.08,Math.cos(s.ry)*.5,.7,.07,[.62,.35,.80],.7,-.02,false);if(w>.55)ring(x,z,.26+.02*Math.sin(NOW*6),[.70,.30,1],.55*w,.05,TRIA);}
  if(v.tfw){PO.ov=.35+.25*Math.sin(NOW*9);}
  PO.sw=-2;put(m,x,y,z,s.ry,(v.plg>0?(PO.ov=.25+.45*clamp(1-v.plg/75,0,1),CHS):CHS)*(.94+(v.id%7)*.018),v.plg>0?[.46,.24,.62]:v.tfw?[.8,.6,1]:pal[v.id%pal.length],PO);
}
/* место, поворот и занятие работника относительно центра клетки */
const WORKPOS={
  wood:[[.05,.62,-2.2,'chop'],[-.52,.50,-.6,'chop'],[.5,.62,2.4,'hum.work'],[-.2,.72,3,'chop']],
  stone:[[-.28,.62,2.6,'chop'],[.36,.62,3.5,'chop'],[.0,.74,3.1,'chop']],
  farm:[[-.22,0,0,'chop'],[.22,0,3.1,'chop'],[0,.1,1.5,'chop']],
  market:[[-.30,.66,.2,'hum.idle'],[.34,.64,-.3,'hum.work'],[0,.75,3,'hum.idle']],
  fisher:[[.42,.50,.6,'hum.idle'],[-.42,.52,-.6,'hum.sit'],[0,.68,0,'hum.idle']],
  def:[[0,.6,0,'hum.idle']]
};
function shadeOf(c,k){return [c[0]*k,c[1]*k,c[2]*k];}
/* ---------- монстры ---------- */
const MOBV={
  rot:{m:'zombie',s:.33,w:'hum.zwalk',atk:'hum.slice',t:[1,1,1]},skel:{m:'skel',s:.29,w:'hum.zwalk',atk:'hum.chop',t:[1,1,1]},
  shade:{r:'wraith',s:.86},brute:{m:'brute',s:.52,w:'hum.zwalk',atk:'hum.heavy',t:[1,1,1],big:1},
  shield:{m:'shieldm',s:.34,w:'hum.walk',atk:'hum.chop',t:[1,1,1]},necro:{m:'necro',s:.36,w:'hum.walk',atk:'hum.cast',t:[.24,.62,.34]},
  bat:{r:'bat',s:1.25},garg:{r:'garg',s:1.1},wyv:{r:'wyv',s:1.45,t:[.50,.62,.40],big:1},
  gnaw:{r:'gnaw',s:1.05},golem:{r:'golem',s:.98},slime:{r:'slime',s:.95},para:{r:'para',s:1}};
Object.assign(MOBV,{titan:{r:'titan',s:2.5,big:1},arach:{r:'arach',s:1.12,big:1},spid:{r:'para',s:.72}});
const HUMV={bat:{r:'hawk',s:1.4},garg:{r:'griff',s:1.05},wyv:{r:'griff',s:1.6,big:1},shield:{m:'paladin',s:.34,t:[.25,.42,.80]},necro:{m:'healer',s:.34,t:[.62,.36,.80],atk:'hum.cast'},rot:{m:'raider',s:.31},skel:{m:'thief',s:.29,t:[.55,.45,.35]},gnaw:{m:'thief',s:.31,t:[.62,.20,.20]},shade:{m:'archer',s:.31,t:[.72,.50,.28],atk:'hum.shoot'},brute:{m:'ogre',s:.52,atk:'hum.heavy',big:1},golem:{m:'soldier',s:.36},slime:{r:'slime',s:.95},para:{r:'para',s:1}};
const HEROV={hawk:{r:'hawk',s:1.35},griff:{r:'griff',s:1.05},drake:{r:'wyv',s:.72,t:[1,.46,.24]},wolf:{r:'wolf',s:1.08,k:'pwolf'}};   /* летающие защитники */
/* высота летуна: плавно взлетает и покачивается */
function flyY(s,h){s.fy=s.fy===undefined?h*.6:s.fy+(h-s.fy)*Math.min(1,FDT*2.5);return s.fy+.05*Math.sin(NOW*2.1+(s.ph||(s.ph=Math.random()*6)));}
function drawFoe(m,mode){
  if(m.und){drawUnder(m,vst(m));return;}
  if(m.type==='worm')return;   /* его рисует drawWorms */
  const s=vst(m);if(!onView(s.x,s.z,1.5))return;
  const human=mode!=='l'&&(ADM.skin==='human'||(G.demon&&!m.d)),d=(human&&HUMV[m.type])||MOBV[m.type]||MOBV.rot;po();
  let y=groundPx(s.x*S,s.z*S)+(m.jy||0)*U*(m.att?1.1:1);const g0=y;if(m.def.air)y+=flyY(s,m.def.air);
  if(struck(m,s)&&!m.def.para&&!m.def.boom){act(s,d.r?d.r+'.attack':(d.atk||'hum.chop'),Math.min(.75,(m.def.rate||1)*.8));
    const t=m.target,o=t?(t.k==='b'?getB(t.id):t.k==='h'?getH(t.id):t.k==='l'?getL(t.id):getV(t.id)):null;if(o)s.ft=o.x!==undefined&&t.k!=='b'?[o.x*U,o.y*U]:[ex(o)*U,bcy(o)*U];}
  if(s.act&&s.ft)face(s,s.ft[0],s.ft[1]);
  if(!d.r&&s.born===undefined){s.born=0;if(m.type==='skel'&&mode!=='g')act(s,'hum.spawn',1.1);}
  if(d.r)rigAnim(s,d.r,m.att?'attack':'idle');else humAnim(s,human&&d.m==='archer'?'hum.aim':'hum.idle',human?null:d.w);
  PO.fl=m.flash>0?1:0;PO.sw=-2;let t=d.t||STEEL;
  if(mode==='l'){t=[.72,.52,1];PO.ov=.28;}else if(m.d){t=[.95,.35,.45];PO.ov=.22;}
  if(m.drag){t=[.85,.26,.16];PO.ov=.35;}
  if(m.gold){t=[1.5,1.1,.25];PO.ov=.6;PO.gl=1.2;}
  if(m.slow>0){PO.ov=Math.max(PO.ov,.35);t=[t[0]*.55,t[1]*.85,Math.min(1.2,t[2]*1.1+.15)];}
  if(m.burn>0){PO.gl=1.6;if(Math.random()<FDT*14)part(s.x+rnd(-.1,.1),y+rnd(.1,.6),s.z,0,.7,0,.4,.1,[1,.55,.15],.9,-.4,true);light(s.x,s.z,.9,WARM,.7);}
  if(!G.demon&&mode!=='l'&&!m.guard&&(G.t>=BURN||G.t<NSTART)&&Math.random()<FDT*16)part(s.x+rnd(-.12,.12),y+rnd(.1,.6),s.z,0,.8,0,.45,.1,[1,.6,.2],.9,-.4,true);
  put(MODELS[d.r?'rig_'+(d.k||d.r):d.m],s.x,y,s.z,s.ry,d.s*(m.big||1),t,PO);
  if(m.cap){const q=CAPS[m.cap],c=q.c;light(s.x,s.z,1.7,c,1);ring(s.x,s.z,.34+.04*Math.sin(NOW*5),c,.95,.07,TRIA);if(cam.z>.5)LABELQ.push([s.x,y+1.02*(m.big||1),s.z,q.n,c,14,1]);}
  else if(m.nm){const c=m.gold?[1,.84,.3]:[1,.5,.36];light(s.x,s.z,m.gold?1.5:2.4,c,.9);if(m.gold||cam.z>.5)LABELQ.push([s.x,y+(m.gold?.9:{titan:2.75,pyre:2.75,reaper:2.5,myco:3.1,prism:2.5}[m.type]||1.95)*(m.big||1),s.z,m.nm,c,m.gold?13:16,1]);}
  if(m.cast>0){const k=1-m.cast/2.8;ring(s.x,s.z,2.35*k,[1,.45,.2],.9,.09,TRIA);ring(s.x,s.z,2.35,[1,.3,.15],.7,.05,TRIA);}
  if(m.fear>0||m.dizzy>0)LABELQ.push([s.x,y+.95*(m.big||1),s.z,m.fear>0?'!':'?',[1,.9,.5],17,1]);
  if(m.def.air&&mode!=='l'){ring(s.x,s.z,d.big?.5:.2,[1,.34,.28],.5,.045);void g0;}
  if(m.slow>0){PO.sw=-2;if(Math.random()<FDT*7)part(s.x+rnd(-.15,.15),y+rnd(.1,.5),s.z+rnd(-.15,.15),0,-.25,0,.6,.055,[.65,.9,1],.9,0,true);}
  if(m.type==='shade'&&!human)light(s.x,s.z,1.1,[1,.3,.85],.6);else if(m.type==='necro')light(s.x,s.z,1.2,GREEN,.6);else if(m.type==='wyv')light(s.x,s.z,2.2,WARM,.6);
  if(m.hp<m.maxHp)bar3(s.x,y+(d.big?({titan:2.5,pyre:2.5,reaper:2.25,myco:2.85,prism:2.25}[m.type]?{titan:2.5,pyre:2.5,reaper:2.25,myco:2.85,prism:2.25}[m.type]:d.r?1.7:1.5):d.r==='garg'||d.r==='griff'?.95:d.r==='bat'||d.r==='hawk'?.55:.82),s.z,d.big?34:18,m.hp/m.maxHp,mode==='l'?[.75,.55,1]:[.92,.32,.27]);
  if(mode==='l')ring(s.x,s.z,.24,[.7,.45,1],.55,.05);
}
/* ---------- герои ---------- */
/* облик героя: [модель, краска]. После обряда у каждого своя демоническая модель */
function heroSkin(k,dm){
  const hv=HEROV[k];if(hv)return ['rig_'+(dm?'d'+hv.r:hv.k||hv.r),dm?[.46,.17,.66]:hv.t||STEEL];
  return [(dm?'d':'')+k,k==='paladin'?(dm?[.62,.10,.26]:[.82,.20,.20]):k==='healer'?[.92,.95,.92]:STEEL];
}
function drawHero3(h){
  if(h.in)return;
  const s=vst(h);if(!onView(s.x,s.z,1))return;if(h.exp&&!ADM.reveal&&inFog(h.x,h.y))return;po();
  const dm=demonTint()&&!h.tfw,hv=HEROV[h.kind],hd=HERO[h.kind],y=groundPx(s.x*S,s.z*S)+(hd.air?flyY(s,hd.air):0);
  if(struck(h,s))act(s,hv?hv.r+'.attack':h.kind==='paladin'?(s.alt=!s.alt)?'hum.slice':'hum.chop':'hum.cast',.6);
  if(s.act&&FDT){let b=null,bd=16;const L=h.kind==='healer'?G.heroes:G.mobs;L.forEach(m=>{if(m===h||m.dead)return;const d=Math.hypot(m.x*U-s.x,m.y*U-s.z);if(d<bd){bd=d;b=m;}});if(b)face(s,b.x*U,b.y*U);}
  if(hv){
    rigAnim(s,hv.r);PO.fl=h.flash>0?.8:0;PO.sw=-2;const sk=heroSkin(h.kind,dm);if(!dm&&G.blessed)PO.gl=1.12;
    put(MODELS[sk[0]],s.x,y,s.z,s.ry,hv.s,sk[1],PO);if(h.kind==='drake')light(s.x,s.z,1.3,dm?VIO:WARM,.6);
    if(h.kind==='wolf'){if(dm)light(s.x,s.z,1,[1,.35,.2],.5);ring(s.x,s.z,.24,[1,.62,.42],.5,.04);if(cam.z>1.25&&h.name&&!hideTime())LABELQ.push([s.x,y+.62,s.z,h.name,[1,.9,.72],12,.85]);}
    else ring(s.x,s.z,.24,[.45,.80,1],.6,.045);if(h.hp<h.maxHp)bar3(s.x,y+(hd.air?.85:.5),s.z,22,h.hp/h.maxHp,[.48,.85,.40]);return;
  }
  if(h.tfw)play(s,'hum.raise',.3);else humAnim(s,'hum.idle');
  PO.fl=h.flash>0?.8:0;PO.sw=-2;const sk=heroSkin(h.kind,dm);if(!dm&&G.blessed)PO.gl=1.12;
  put(MODELS[sk[0]],s.x,y,s.z,s.ry,CHS*(h.kind==='paladin'?1.14:1.06),sk[1],PO);
  if(h.exp&&G.heroes.find(o=>o.exp===h.exp&&!HERO[o.kind].air)===h)flagPole(s.x-Math.sin(s.ry)*.16,y,s.z-Math.cos(s.ry)*.16,.62,.46);
  if(h.kind==='mage')light(s.x,s.z,1.5,dm?VIO:WARM,.75);else if(h.kind==='healer')light(s.x,s.z,1.1,GREEN,.4);
  ring(s.x,s.z,.27,h.kind==='paladin'?[1,.80,.35]:h.kind==='healer'?[.5,1,.65]:[1,.5,.2],.6,.045);
  if(h.hp<h.maxHp)bar3(s.x,y+.9,s.z,22,h.hp/h.maxHp,[.48,.85,.40]);
}
/* ---------- звери ---------- */
const FAV={deer:['deer',.92],wolf:['wolf',1.0],pumpkin:['pumpkin',1.1],mimic:['mimic',1.02],camel:['camel',1],croc:['croc',1.05]};
function drawAnimal3(a){
  if(a.away)return;const s=vst(a);if(!onView(s.x,s.z,1)||(!ADM.reveal&&inFog(a.x,a.y)))return;po();const d=FAV[a.sp];if(!d)return;
  if(a.sp==='wolf'&&struck({cd:a.cd||a.bcd||0},s))act(s,'wolf.attack',.4);
  if(a.sp==='croc'&&struck({cd:a.cd||0},s))act(s,'croc.attack',.5);
  const still=a.sp==='mimic'&&!a.rev&&s.sp<.05,eat=(a.sp==='deer'||a.sp==='camel')&&s.sp<.06&&((a.id*13+Math.floor(NOW/3))%3);
  if(still){put(MODELS.oak,s.x,groundPx(a.x,a.y)-.02,s.z,a.id,1.02,TREE_TINT[a.id%4],po({sw:.05}));return;}
  rigAnim(s,d[0],eat?'eat':'idle');PO.fl=a.flash>0?1:0;PO.sw=a.sp==='mimic'?.02:-2;
  const k=a.sp==='deer'?(a.id%4===0?.72:.92+(a.id%3)*.04):a.sp==='camel'?(a.id%3===0?.72:.98):1;
  put(MODELS['rig_'+d[0]],s.x,groundPx(s.x*S,s.z*S),s.z,s.ry,d[1]*k,a.sp==='mimic'?TREE_TINT[a.id%4]:STEEL,PO);
  if(a.sp==='pumpkin'&&nightAlpha(G.t)>.1)light(s.x,s.z,.8,WARM,.5);
  if(a.hostile>0&&(a.sp==='wolf'||a.sp==='croc'))ring(s.x,s.z,.22,[1,.3,.25],.5,.04);
}
function drawCorpse(c){
  const v=c.v,o=c.o,t=c.t;po();let name,s,tt=STEEL,rig='hum';
  if(c.k==='m'||c.k==='l'){const hu=c.k==='m'&&(ADM.skin==='human'||(G.demon&&!o.d)),d=(hu&&HUMV[o.type])||MOBV[o.type]||MOBV.rot;if(o.type==='worm')return;name=d.r?'rig_'+(d.k||d.r):d.m;rig=d.r||'hum';s=d.s;tt=d.t||STEEL;}
  else if(c.k==='h'){const q=HEROV[o.kind],k=heroSkin(o.kind,demonTint());name=k[0];tt=k[1];if(q){rig=q.r;s=q.s;}else s=CHS*1.1;}else if(c.k==='v'){name=demonTint()?'demonv':o.id%2?'villA':'villB';s=CHS;tt=(demonTint()?DCLOTH:CLOTH)[o.id%(demonTint()?5:8)];}
  else{const d=FAV[o.sp];if(!d)return;name='rig_'+d[0];rig=d[0];s=d[1];if(o.sp==='mimic')tt=TREE_TINT[o.id%4];}
  const cl=rig+'.death',C=CLIPS[cl];if(rig==='slime'&&t>.25)return;if(!C){if(t>.2)return;s*=1-t*4;}else play(v,cl,1);
  PO.sw=-2;put(MODELS[name],c.x,groundPx(c.x*S,c.z*S)-Math.max(0,t-1.4)*.5+(v.fy?Math.max(0,v.fy-t*t*4.5):0),c.z,v.ry,s,tt,PO);
}
/* ---------- геометрия без моделей: кольца, полоски, ленты ---------- */
function tri(A,x,y,z,c,a){A.push(x,y,z,c[0],c[1],c[2],a);}
function quad3(A,p,q,r,s,c,a){tri(A,p[0],p[1],p[2],c,a);tri(A,q[0],q[1],q[2],c,a);tri(A,r[0],r[1],r[2],c,a);tri(A,p[0],p[1],p[2],c,a);tri(A,r[0],r[1],r[2],c,a);tri(A,s[0],s[1],s[2],c,a);}
function ring(x,z,r,c,a,w,A,n){
  A=A||TRIS;n=n||(r>2?72:r>.6?28:14);w=w||.05;let p=null,p0=null;
  for(let i=0;i<=n;i++){const t=i/n*6.2832,cs=Math.cos(t),sn=Math.sin(t),ax=x+cs*(r-w),az=z+sn*(r-w),bx=x+cs*r,bz=z+sn*r,q=[[ax,Math.max(WATER_Y,heightAt(ax,az))+.035,az],[bx,Math.max(WATER_Y,heightAt(bx,bz))+.035,bz]];if(p)quad3(A,p[0],p[1],q[1],q[0],c,a);p=q;p0=p0||q;}
}
function cellQuad(c,r,n,m,col,a){for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x0=c+i+(i?0:m),x1=c+i+1-(i<n-1?0:m),z0=r+j+(j?0:m),z1=r+j+1-(j<n-1?0:m),h=(x,z)=>[x,Math.max(WATER_Y,heightAt(x,z))+.04,z],xm=(x0+x1)/2,zm=(z0+z1)/2;quad3(TRIS,h(x0,z0),h(x0,zm),h(xm,zm),h(xm,z0),col,a);quad3(TRIS,h(xm,z0),h(xm,zm),h(x1,zm),h(x1,z0),col,a);quad3(TRIS,h(x0,zm),h(x0,z1),h(xm,z1),h(xm,zm),col,a);quad3(TRIS,h(xm,zm),h(xm,z1),h(x1,z1),h(x1,zm),col,a);}}
function rectRing(x0,z0,x1,z1,w,c,a){const h=(x,z)=>[x,Math.max(WATER_Y,heightAt(x,z))+.045,z],seg=(ax,az,bx,bz,nx,nz)=>{const n=Math.max(2,Math.ceil(Math.hypot(bx-ax,bz-az)*3));for(let i=0;i<n;i++){const s=i/n,t=(i+1)/n,px=ax+(bx-ax)*s,pz=az+(bz-az)*s,qx=ax+(bx-ax)*t,qz=az+(bz-az)*t;quad3(TRIS,h(px,pz),h(qx,qz),h(qx+nx*w,qz+nz*w),h(px+nx*w,pz+nz*w),c,a);}};seg(x0,z0,x1,z0,0,1);seg(x0,z1,x1,z1,0,-1);seg(x0,z0,x0,z1,1,0);seg(x1,z0,x1,z1,-1,0);}
const BARS=[];
function bar3(x,y,z,w,p,c){BARS.push(x,y,z,w,clamp(p,0,1),c);}
/* ---------- лагеря, караван, лилия, птицы ---------- */
function drawCamp3(c){
  const x=c.x*U,z=c.y*U;if(c.dead||!onView(x,z,2))return;
  const near=!ADM.reveal&&inFog(c.x,c.y);
  if(near){ring(x,z,.5+.12*Math.sin(NOW*3),c.dark?[.75,.45,1]:[1,.62,.3],.8,.07,TRIA);LABELQ.push([x,.9,z,c.name,c.dark?[.86,.72,1]:[1,.84,.6],15,1]);return;}
  const y=heightAt(x,z),P=(m,dx,dz,ry,s,t,o)=>put(MODELS[m],x+dx,groundPx((x+dx)*S,(z+dz)*S)-.01,z+dz,ry,s,t||STEEL,o),fl=c.flash>0?{fl:.7}:null,T3=c.tier;
  if(c.dark){P('den',0,-.35,0,1.15+T3*.12,STEEL,fl);P('crystal',.75,.1,1,1+T3*.15);P('crystal',-.8,-.05,2,.9);P('skullpole',.55,.55,-.3,.95);P('skullpole',-.55,.5,.3,.9);P('campfire',0,.5,0,1);flame(x,y+.04,z+.5,1,[.7,.35,1]);light(x,z,2.6,VIO,1.1);if(T3>1)P('crystal',.25,-.95,.4,1.5);if(T3>2)P('mountB',-.2,-1.1,.7,.75,[.4,.36,.5],{ov:.35});}
  else{const tc=[.86,.50,.30];P('tent',-.72,-.1,.7,1.15,tc,fl);P('tent',.72,-.15,-.7,1.1,[.72,.60,.42],fl);if(T3>1)P('camptent',0,-.85,0,1.05,tc,fl);if(T3>2){P('tower1',-1.2,-.9,0,.62);P('p_rack',.95,.7,-.5,1.2);}P('campfire',0,.35,0,1);flame(x,y+.04,z+.35,1,null);P('flag',.35,-.35,.4,1.1,[.85,.25,.22]);P('p_barrel',1.0,.35,0,1.5);P('p_crate',-1.0,.5,.4,1.5);for(let i=0;i<T3+1;i++)P('spikes',-.9+i*1.8/(T3||1),1.05,0,1);light(x,z,2.8,WARM,1.1);}
  bar3(x,y+1.35,z,44,c.hp/c.maxHp,c.dark?[.72,.45,1]:[1,.62,.28]);
  if(G.selCamp===c.id)ring(x,z,1.35,[1,.8,.35],.85,.07);
}
function flame(x,y,z,s,c){const f=.85+.2*Math.sin(NOW*11+x*7)+.1*Math.sin(NOW*17+z*3);put(MODELS.flame,x,y,z,NOW*2+x,s,c||STEEL,po({sy:f,ov:c?.75:0,gl:1.6}));}
function drawCaravan3(cv){
  const s=vst(cv);if(!onView(s.x,s.z,1.5))return;const y=groundPx(cv.x,cv.y),ry=s.ry,c=Math.cos(ry),n=Math.sin(ry);
  if(cv.state==='stay')turn(s,cv.d>0?1.2:-1.2,FDT*3);
  const at=(dx,dz)=>[s.x+dx*c+dz*n,s.z-dx*n+dz*c];
  put(MODELS.cart,s.x-n*.25,y,s.z-c*.25,ry,1.05,[.93,.86,.70],null);
  const mv=cv.state!=='stay'?s.sp:0;s.wh=(s.wh||0)+mv*FDT*5;void s.wh;
  for(const q of [[.29,-.52],[-.29,-.52],[.29,.0],[-.29,.0]]){const p=at(q[0]*1.05,q[1]*1.05);put(MODELS.wheel,p[0],groundPx(p[0]*S,p[1]*S)+.17,p[1],ry,1,STEEL,null);}
  const h=at(0,.82);po();const hv=s.hv||(s.hv={clip:null,t:0,bt:0,sp:0});hv.sp=mv;if(mv>.05)play(hv,'horse.walk',1.2);else play(hv,(Math.floor(NOW/5)%2)?'horse.eat':'horse.idle',1);PO.sw=-2;put(MODELS.rig_horse,h[0],groundPx(h[0]*S,h[1]*S),h[1],ry,1.02,STEEL,PO);
  const mm=cv.state==='stay'?at(.55,.25):at(0,.28);po();const mv2=s.mv||(s.mv={clip:null,t:0,bt:0});play(mv2,cv.state==='stay'?((Math.floor(NOW/4)%3)?'hum.idle':'hum.cheer'):'hum.sit',1);PO.sw=-2;put(MODELS.villC,mm[0],cv.state==='stay'?groundPx(mm[0]*S,mm[1]*S):y+.30,mm[1],cv.state==='stay'?0:ry,CHS,[.85,.62,.22],PO);
  light(s.x,s.z,2,WARM,.8*clamp(nightAlpha(G.t)*3,0,1));
  if(cv.state==='stay'){ring(s.x,s.z,1.05,[1,.82,.38],.55+.25*Math.sin(NOW*4),.06);LABELQ.push([s.x,1.25,s.z,'Торговать',[1,.88,.5],15,1]);}
}
function drawBirds3(){
  const k=1-clamp(nightAlpha(G.t)*2,0,1);if(k<.05)return;
  birds.forEach(b=>{const x=b.x*U,z=b.y*U;if(!onView(x,z,3))return;po();const v=b._v||(b._v={clip:null,t:Math.random(),bt:0});play(v,'bird.idle',clamp(b.fs/12,.3,2.2));PO.sw=-2;const y=1.5+b.alt*.014+Math.sin(b.bob)*.03;put(MODELS.rig_bird,x,y,z,Math.atan2(b.vx,b.vy),.55+b.sp.wl*.055,hexf(b.sp.body),PO);});
}
const LABELQ=[];
