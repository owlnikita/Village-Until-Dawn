/* ====================== ПОСТРОЙКИ ====================== */
function part3(b,m,dx,y,dz,ry,s,t,sc){put(MODELS[m],b._x+dx,y,b._z+dz,ry,s*sc,t,PO);}
let linkVer=-1,linkArr=null,linkLen=-1;
function syncLinks(){
  if(linkVer===navVer&&linkArr===G.buildings&&linkLen===G.buildings.length)return;linkVer=navVer;linkArr=G.buildings;linkLen=G.buildings.length;
  wallSet=new Set();linkSet=new Set();G.buildings.forEach(b=>{const k=b.c+','+b.r;if(b.type==='wall')wallSet.add(k);if(b.type==='wall'||isTw(b))linkSet.add(k);});
  G.buildings.forEach(b=>{b._mask=b.type==='wall'?wallMask(b):0;});
  /* соседние поля сливаются в одно: общая земля, забор только снаружи, хлеб растёт одновременно, пугало одно на всё поле */
  const F=new Map();G.buildings.forEach(b=>{if(b.type==='farm'){F.set(b.c+','+b.r,b);b._fg=0;}});const nb=(b,x,y)=>{const o=F.get((b.c+x)+','+(b.r+y));return o&&isHill(o.c,o.r)===isHill(b.c,b.r)?o:null;};
  F.forEach(b=>{b._fm=(nb(b,0,-1)?1:0)|(nb(b,1,0)?2:0)|(nb(b,0,1)?4:0)|(nb(b,-1,0)?8:0);if(b._fg)return;const q=[b];b._fg=b.id;while(q.length){const a=q.pop();[[0,-1],[1,0],[0,1],[-1,0]].forEach(d=>{const o=nb(a,d[0],d[1]);if(o&&!o._fg){o._fg=b.id;q.push(o);}});}});
  G.buildings.forEach(b=>{if(b.type==='fisher'){let w=null,bd=9;for(let y=-2;y<3;y++)for(let x=-2;x<3;x++){const c=b.c+x,r=b.r+y;if(c<0||r<0||c>=COLS||r>=ROWS||!waterT[r][c])continue;const d=Math.abs(x)+Math.abs(y)+(x&&y?.5:0);if(d<bd){bd=d;w=[x,y];}}b._fr=w?Math.atan2(-Math.sign(Math.abs(w[0])>=Math.abs(w[1])?w[0]:0),-Math.sign(Math.abs(w[0])>=Math.abs(w[1])?0:w[1])):2.4;}});
}
const HOUSE_ROT=[0,.12,-.10,.05,-.06];
/* раскладка одной постройки; используется и в игре, и для иконок */
/* биом постройки: 0 луга, 1 пустыня, 2 болото, 3 тайга. У домов, вышек и частокола свои модели, остальным меняем материал, крышу и добавляем украшение */
const GROW={wood:[[-.42,-.18,1.1],[.40,-.34,.8]],stone:[[-.42,-.20,1.2],[.42,-.30,.9]],market:[[-.44,-.16,1.1],[.44,-.30,.9]],barracks:[[-.45,-.10,1.3],[.45,-.28,1]],academy:[[-.90,-.10,1.9],[.92,-.35,1.5],[-.88,.62,1]],roost:[[.42,-.20,1.1]],kennel:[[.42,-.26,.9]],fisher:[[-.42,-.22,.9]],lookout:[[-.36,-.20,1.1]],rare:[[.44,-.20,1.2]],ballista:[[-.40,-.10,.8]],hearth:[[.40,-.22,.8]],frost:[[-.38,.24,.7]],statue:[[-.36,-.20,.8]]};   /* что выросло у стен: x, z, размер */
const BSFX=['','_d','_s','_t','_d','_m','_c'],BORN=['','_d','_s','_t','_a','_m','_c'],BROOF=[null,[[.16,.60,.62],[.90,.42,.20],[.93,.72,.26],[.30,.42,.74]],[[.36,.58,.26],[.52,.40,.62],[.26,.50,.46],[.62,.56,.22]],[[.20,.42,.34],[.52,.18,.18],[.24,.36,.54],[.50,.34,.20]],[[.62,.18,.10],[.80,.36,.10],[.34,.14,.16],[.46,.22,.12]],[[.62,.30,.72],[.20,.58,.56],[.78,.36,.50],[.36,.34,.70]],[[.46,.40,.86],[.30,.60,.84],[.74,.46,.80],[.36,.44,.70]]];
const BMAT={wood:1,stone:1,market:1,barracks:1,church:1,fisher:1,fisher_part:1,mill:1,lookout:1,roost:1,plinth:1,stn_post:1,stn_arm:1,ball_base:1,scarecrow:1};
const BNEW=/^(house\d|tower\d|w[dst]_)/;
function biomeOf(b){if(b._bmv!==terrVer||b._bm===undefined){b._bmv=terrVer;b._bm=biomeAt(b.c,b.r)||(inTaiga(b.c,b.r)?3:0);}return b._bm;}
function buildingParts(b,put1,o){
  const t=b.type,l=b.lvl,dm=o.demon,bm=o.bm||0,Bs=BSFX[bm],roof=dm?DROOF:(o.roof||(bm?BROOF[bm]:ROOF)[(b.id*7)%4]);
  const orn=bm?(x,z,s)=>put1('orn'+BORN[bm],x,0,z,(b.id%5)*.4,s||1,STEEL):()=>{};
  const fc=flagRgb(flagOf().a);
  switch(t){
    case 'bell':{const rf=dm?DROOF:[STEEL,[.84,.30,.25],[.25,.46,.78],[.17,.52,.50],STEEL,STEEL][l]||STEEL;put1(l>1?'bell'+l:'bell',0,0,0,0,1,rf);put1('bell_swing',0,[0,1.1,1.24,1.56,1.62,1.92][l]||1.1,0,0,[0,1,1.05,.95,.9,.95][l]||1,l===3?[.80,.90,1]:STEEL,l===3?{ov:.75}:l===5?{gl:1.35}:null);
      if(l>4)put1('bellsun',0,2.86+.05*Math.sin(NOW*1.6),0,NOW*.7,1,STEEL,{gl:1.5});break;}
    case 'house':put1((l>1?'house2':'house1')+Bs,0,0,-.04,HOUSE_ROT[b.id%5],l>2?1.06:1,roof);if(bm)orn(.40,.42);else if(l>1)put1('p_barrel',.36,0,.40,1,1.1,STEEL);if(l>2){put1('flag',-.38,0,.34,.3,.62,fc);put1('p_crates',-.36,0,.42,.4,.8,STEEL);}break;
    case 'wood':put1('wood',0,0,-.04,0,.92+l*.03,roof);if(l>1)put1('p_lumber',.38,0,.36,.5,1.2,STEEL);if(l>2)put1('p_lumber',-.40,0,.34,-.3,1.25,STEEL);else orn(-.40,.40);break;
    case 'stone':put1('stone',0,0,-.06,0,.96+l*.03,roof);if(l>1)put1('p_stones',.36,0,.38,.5,1.15,STEEL);if(l>2)put1('p_wheelbarrow',-.36,0,.40,2.4,1.2,STEEL);else orn(-.40,.40);break;
    case 'farm':{const f=o.fm|0;put1('fieldb',0,0,0,0,1,STEEL);[[1,0],[8,1.5708],[2,-1.5708]].forEach(q=>{if(!(f&q[0]))put1('fieldf',0,0,0,q[1],1,STEEL);});const g=o.grow===undefined?1:o.grow;if(g>.05)put1('crop',0,.05,0,0,1,g>.72?[.95,.78,.28]:[.50,.72,.26],{sy:.25+.8*g,sw:.35});if(l>1&&o.fg!==0)put1('scarecrow',.0,0,-.12,.2,.95,STEEL);if(l>2){put1('mill',.30,0,-.34,.3,.78,roof);put1('mill_part',.30+Math.sin(.3)*MODELS.mill_part_at[2]*.78,MODELS.mill_part_at[1]*.78,-.34+Math.cos(.3)*MODELS.mill_part_at[2]*.78,.3,.78,STEEL);}break;}
    case 'market':put1('market',0,0,-.05,0,.9+l*.04,roof);if(l>1)put1('p_sack',.40,0,.40,0,1.4,STEEL);if(l>2)put1('flag',-.42,0,.32,.2,.8,fc);else orn(-.42,.40);break;
    case 'rare':{const k=o.rare||'obsid';put1('rarehut',0,0,-.06,0,.96+l*.03,dm?DROOF:roof);put1('heap_'+k,.34,0,.34,.4,.85+l*.12,STEEL);if(l>1)put1('heap_'+k,-.36,0,.38,2,.75,STEEL);if(l>2)put1('flag',-.42,0,-.30,.2,.75,fc);break;}
    case 'totem':put1('totem',0,0,0,0,.98+l*.06,STEEL);break;
    case 'forge':put1('forge',0,0,0,0,.94+l*.04,STEEL);if(l>2)put1('flag',.36,0,-.36,.2,.75,fc);break;
    case 'lantern':put1('lantern',0,0,0,0,.95+l*.07,STEEL);break;
    case 'obelisk':put1('obelisk',0,0,0,0,.95+l*.07,STEEL);break;
    case 'tower':put1('tower1'+Bs,0,0,0,0,1,roof,{sy:TOWER_H[l]/1.36});if(l>1)put1('flag',-.30,TOWER_H[l]+.0,-.22,.2,.55,fc);if(l>2){put1('p_target',.40,0,.42,.3,1,STEEL);put1('flag',.30,TOWER_H[l],-.22,-.2,.55,fc);}else orn(.42,.42,.9);break;
    case 'barracks':put1('barracks',0,0,-.05,0,1,dm?DROOF:[.26,.44,.80]);put1('p_rack',.42,0,.42,-.3,1.1,STEEL);orn(-.42,.42);break;
    case 'ballista':put1('ball_base',0,0,0,0,1,STEEL);put1('ball_head',0,.43,0,o.aim===undefined?.5:o.aim,1+l*.04,STEEL);if(l>1)put1('flag',-.36,0,-.34,.2,.75,fc);if(l>2){put1('flag',.36,0,-.34,-.2,.75,fc);put1('p_crate',.34,0,.36,.4,1,STEEL);}break;
    case 'frost':{const g=.98+l*.05;put1('frost',0,0,0,0,1,STEEL,{sy:.94+l*.06});put1('frost_gem',0,1.18+l*.06+.04*Math.sin(NOW*1.7+b.id),0,NOW*.8,.85+l*.16,STEEL,{gl:1.6});void g;break;}
    case 'trap':put1('trap',0,0,0,(b.id%4)*1.5708,1,STEEL,{sy:(o.bite?1.5:.95)+l*.12});break;
    case 'roost':put1('roost',0,0,0,0,1,roof);orn(-.38,.40);break;
    case 'kennel':put1('kennel',0,0,0,0,1,roof);if(l>1)put1('p_barrel',.38,0,.40,1,.9,STEEL);if(l>2)put1('flag',-.40,0,-.38,.2,.8,fc);if(bm)orn(-.42,.10,.8);break;
    case 'academy':put1('church',0,0,-.15,0,1,dm?DROOF:[.26,.42,.74]);put1('p_crate',.75,0,.72,.3,1.4,STEEL);orn(.4,.86,1.3);break;
    case 'wall':{const st=o.stone,P=st?'stn_post':bm?'w'+Bs[1]+'_post':'pal_post',A=st?'stn_arm':bm?'w'+Bs[1]+'_arm':'pal_arm',sy=1+(l-1)*.14,mk=o.mask||0;put1(P,0,0,0,0,1,STEEL,{sy:sy});[[2,0],[1,1.5708],[8,3.1416],[4,-1.5708]].forEach(q=>{if(mk&q[0])put1(A,0,0,0,q[1],1,STEEL,{sy:sy});});if(l>2)put1('flag',0,st?.72*sy:.66*sy,0,.3,.4,fc);break;}
    case 'statue':put1('plinth',0,0,0,0,1,STEEL);put1('statue',0,.34,0,0,.36,STEEL,{fa:CLIPS['hum.pose'][0],fb:CLIPS['hum.pose'][0]});break;
    case 'lookout':put1('lookout',0,0,0,.0,.96,roof);orn(.42,.42);break;
    case 'fisher':{const ry=o.fr===undefined?2.4:o.fr,c=Math.cos(ry),n=Math.sin(ry),A=MODELS.fisher_part_at,P=(m,x,y,z,r,s,t)=>put1(m,x*c+z*n,y,-x*n+z*c,r+ry,s,t);   /* колесо смотрит на воду */
      P('fisher',0,0,-.02,0,.98,roof);P('fisher_part',A[0]*.98,A[1]*.98,A[2]*.98-.02,0,.98,STEEL);if(l>1)P('shelffish',-.32,0,.44,.2,1.2,STEEL);if(l>2)P('boat',.38,0,.46,.6,1.1,STEEL);break;}
    case 'hearth':put1('hearth',0,0,0,0,1.12,STEEL);break;
    case 'den':put1('den',0,0,-.04,0,1.02,STEEL);put1('crystal',.42,0,.30,1,.75,STEEL);break;
  }
  if(bm>4&&GROW[t]&&!dm)GROW[t].forEach((q,i)=>put1(bm===5?'grow_m':'grow_c',q[0],0,q[1],b.id+i*2,q[2],roof));
}
let bellT=9;
function drawWolfFood(){   /* мясо у кормящейся стаи; кольца и сердца доверия у выбранной */
  if(!G.fauna)return;
  G.fauna.groups.forEach(g=>{
    if(g.sp!=='wolf')return;
    if(g.state==='feast'&&g.fed){const x=g.fxx*U,z=g.fyy*U,k=clamp(g.feastT/5.5,0,1);if(onView(x,z,1)){const y=groundPx(g.fxx,g.fyy)+Math.max(0,k-.92)*9;for(let i=0;i<3;i++)if(k>i*.28)put(MODELS.meat,x+Math.cos(i*2.1)*.13,y,z+Math.sin(i*2.1)*.1,i*2,1.05,STEEL,po({sw:-2}));}}
    if(G.selWolf===g.id||g.lured||g.trust>0){const nd=WOLF_NEED[g.temper]||4;let a0=null;
      G.fauna.animals.forEach(a=>{if(a.gid!==g.id||a.away||(!ADM.reveal&&inFog(a.x,a.y)))return;const s=vst(a);if(!a0)a0=a;if(G.selWolf===g.id)ring(s.x,s.z,.26,[1,.72,.5],.75,.05);});
      if(a0&&onView(a0.x*U,a0.y*U,1))LABELQ.push([a0.x*U,groundPx(a0.x,a0.y)+.72+.04*Math.sin(NOW*3),a0.y*U,'♥ '+(g.trust||0)+'/'+nd,[1,.62,.68],14,.95]);}
  });
}
function drawBuildings(){
  drawWolfFood();
  syncLinks();
  const night=nightAlpha(G.t),nk=clamp(night*2.2,0,1),dm=demonSkin(),stone=wallStone(),snow=G.snow;WCNT.clear();
  if(bellT<6)bellT+=FDT||.016;
  const arch=new Map();G.villagers.forEach(v=>{if(v.state==='tower')arch.set(v.job,v);});
  G.buildings.forEach(b=>{
    const n=bs(b);b._x=b.c+n/2;b._z=b.r+n/2;
    if(b._y===undefined||b._yv!==terrVer){b._y=heightAt(b._x,b._z);b._yv=terrVer;}
    if(b._age===undefined){b._age=SCENE_FRESH?9:0;b._lv=b.lvl;b._vr=SCENE_FRESH?1:0;}
    b._age+=FDT;if(b._lv!==b.lvl){b._lv=b.lvl;b._age=Math.min(b._age,.35);}
    const R=visR(b)*U;b._vr+=(1-b._vr)*Math.min(1,FDT*2.2);const rr=R*(.35+.65*b._vr);
    VISQ.push(b._x,b._z,rr*1.12,0,0,0,1);
    if(!onView(b._x,b._z,n+1))return;
    const a=b._age,pop=a<.55?1+Math.sin(a/.55*9)*.10*(1-a/.55):1,rise=a<.45?.25+.75*(1-Math.pow(1-a/.45,3)):1,sh=(b.flash>0||b.iced)?1:0,wob=b.flash>0&&b.type!=='tower'?Math.sin(NOW*70)*.018:0;
    const lit=b.type==='totem'||b.type==='forge'||b.type==='lantern'||b.type==='obelisk'||b.type==='ballista'||b.type==='frost'||b.type==='roost'||b.type==='bell'||b.type==='hearth'||b.type==='tower'||b.type==='barracks'||b.type==='academy'||b.type==='market'||G.villagers.some(v=>v.shelter===b.id&&v.state==='hide');
    const fl=b.flash>0&&b.type!=='tower'?.55:0;void sh;
    const bmt=biomeOf(b);
    const p1=(m,dx,y,dz,ry,s,t,o)=>{po(o);PO.sy*=rise*(2-pop);PO.fl=fl;PO.gl=lit?1:.25;if(b.iced){PO.ov=2;PO.gl=1.16+.10*Math.sin(NOW*3+b.id);}else if(b.stun>0){PO.ov=b.web?.55:.35;t=b.web?[.88,.86,.95]:b.spr?[.40,.92,.80]:[.55,.85,.35];}else if(bmt&&(BMAT[m]||bmt===4&&BNEW.test(m)))PO.ov=-bmt;
      let r=ry;if(m==='bell_swing'&&b.rang>0){SPINS.push({m:MODELS[m],x:b._x,y:b._y+y*PO.sy/(o&&o.sy?o.sy:1),z:b._z,ry:0,s:s*pop,t:t,a:Math.sin(b.rang*7)*.62*Math.min(1,b.rang/1.6),ax:2});return;}
      if(m==='mill_part'||m==='fisher_part'){spinPart(MODELS[m],b,dx,y,dz,ry,s*pop,t);return;}
      put(MODELS[m],b._x+dx+wob,b._y+y*PO.sy/(o&&o.sy?o.sy:1),b._z+dz,r,s*pop,t,PO);};
    buildingParts(b,p1,{bm:bmt,rare:b.type==='rare'?rareAt(b.c,b.r):'',demon:dm,stone:stone,mask:b._mask,fm:b._fm,fg:b._fg===undefined||b._fg===b.id?1:0,fr:b._fr,grow:b.type==='farm'?farmGrow(b):1,aim:b._aim||0,bite:b.type==='trap'&&b.cd>TYPES.trap.rate-.3});
    const w=WARM,x=b._x,z=b._z;
    if(b.type==='bell'){bellGlow(b,x,z,nk);flagPole(x+.43,b._y,z-.43,(1.05+.16*b.lvl)*rise,.86+.07*b.lvl);}
    else if(b.type==='barracks')flagPole(x+.42,b._y,z-.40,.88*rise,.56);
    else if(b.type==='academy')flagPole(x-.80,b._y,z+.72,1.02*rise,.62);
    else if(b.type==='tower'&&b.lvl>2)addFlag(x+.30,b._y+TOWER_H[3]+.62,z-.22,.40,.29,b.id);
    if(b.type==='bell'){}
    else if(b.type==='house'){if(lit)light(x,z+.35,2.1,w,.85*nk);else light(x,z+.35,1.4,w,.25*nk);}
    else if(b.type==='tower'){light(x,z+.1,2.3,w,.85*nk);const v=arch.get(b.id);if(v){const s=v._av||(v._av={ry:0,clip:null,t:0,bt:0,lcd:0,sp:0,x:x,z:z});s.x=x;s.z=z;
        if(struck(b,s))act(s,'hum.shoot',.5);let m2=null,bd=towerRange(b)*U*1.1;G.mobs.forEach(m=>{if(m.dead)return;const d=Math.hypot(m.x*U-x,m.y*U-z);if(d<bd){bd=d;m2=m;}});if(m2)turn(s,Math.atan2(m2.x*U-x,m2.y*U-z),FDT*10);else turn(s,Math.sin(NOW*.3+b.id)*1.4,FDT*2);
        po();s.sp=0;humAnim(s,m2?'hum.aim':'hum.idle');PO.sw=-2;put(MODELS[dm?'darcher':'archer'],x,b._y+TOWER_H[b.lvl]*rise,z,s.ry,CHS*1.02,dm?DCLOTH[1]:[.30,.62,.36],PO);}}
    else if(b.type==='ballista'){
      light(x,z+.1,1.9,w,.7*nk);if(b._aim===undefined)b._aim=b.id%6;const v=arch.get(b.id),A={ry:b._aim};
      if(b.ax!==undefined&&b.cd>0)turn(A,Math.atan2(b.ax,b.ay),FDT*9);else if(v)turn(A,Math.sin(NOW*.22+b.id)*1.8+b.id,FDT*1.2);b._aim=A.ry;
      if(v){const s=v._av||(v._av={ry:0,clip:null,t:0,bt:0,lcd:0,sp:0,x:x,z:z});s.x=x;s.z=z;s.sp=0;s.ry=b._aim;if(struck(b,s))act(s,'hum.work',.6);po();humAnim(s,'hum.idle');PO.sw=-2;
        const ax=x-Math.sin(b._aim)*.42,az=z-Math.cos(b._aim)*.42;put(MODELS[dm?'demonv':'villB'],ax,b._y+.1,az,b._aim,CHS*.96,dm?DCLOTH[0]:[.30,.55,.70],PO);}}
    else if(b.type==='frost')light(x,z,2.4,[.45,.8,1],.35+.6*nk+(b.cd>TYPES.frost.rate-.3?.6:0));
    else if(b.type==='totem'){light(x,z,2.4,[1,.68,.22],.4+.6*nk);if(Math.random()<FDT*2)part(x+rnd(-.3,.3),b._y+rnd(.4,1),z+rnd(-.3,.3),0,.25,0,1.6,.06,[1,.72,.25],.8,-.02,true);}
    else if(b.type==='forge'){light(x-.1,z+.3,2.2,WARM,.6+.5*nk);if(Math.random()<FDT*4)part(x-.14,b._y+1.05,z-.08,rnd(-.08,.08)+WIND.w*.3,rnd(.4,.8),0,1.6,rnd(.12,.22),[.24,.22,.24],.45,-.06,false,.2);}
    else if(b.type==='lantern'){light(x,z,3.6,[.35,.95,.80],.35+.8*nk);if(Math.random()<FDT*3)part(x+rnd(-.5,.5),b._y+rnd(.3,1),z+rnd(-.5,.5),0,.08,0,2.2,.06,[.5,1,.86],.8,0,true);}
    else if(b.type==='obelisk')light(x,z,2.4,[.72,.55,1],.45+.6*nk);
    else if(b.type==='hearth'){if(snow>.05&&b.lit!==false){flame(x,b._y+.08,z,1.35);flame(x+.1,b._y+.06,z+.06,.9);light(x,z,4.2,w,.55+.55*nk);}}
    else if(b.type==='den')light(x,z+.4,2.4,VIO,.5+.6*nk);
    else if(b.type==='academy')light(x,z+.6,3,dm?VIO:[1,.75,.42],.85*nk);
    else if(b.type==='market'||b.type==='barracks'||b.type==='kennel'||b.type==='roost'||b.type==='fisher'||b.type==='lookout')light(x,z+.35,2,w,.7*nk);
    if(b.iced){   /* лёд виден издали: панцирь с кристаллами, пульсирующее кольцо, отсчёт и искры */
      const q=.5+.5*Math.sin(NOW*3.4+b.id);put(MODELS.ice,x,b._y,z,b.id,(n>1?1.75:1.12)*Math.min(1,a+.4),STEEL,po({gl:1.12,sw:-2}));
      ring(x,z,n*.62+.05*q,[.35,.85,1],.55+.4*q,.07);light(x,z,n+1.5,[.3,.75,1],.8+.3*q);
      if(cam.z>.55&&(b.type!=='wall'||cam.z>1.1))LABELQ.push([x,b._y+pickH(b)+.42,z,'Лёд '+Math.ceil(b.stun),[.62,.93,1],15,1]);
      if(Math.random()<FDT*5)part(x+rnd(-.5,.5)*n,b._y+rnd(.2,pickH(b)+.2),z+rnd(0,.5)*n,0,.12,0,.9,rnd(.04,.08),[.8,.96,1],1,0,true);
    }
    if(b.hp<b.maxHp*.995&&((b.type!=='wall'&&b.type!=='trap')||b.hp<b.maxHp*.8||G.sel===b.id))bar3(x,b._y+pickH(b)+.28,z,n>1?46:30,b.hp/b.maxHp,b.hp/b.maxHp>.5?[.48,.80,.37]:b.hp/b.maxHp>.25?[.95,.66,.22]:[.90,.33,.28]);
    if(b.hp<b.maxHp*.35&&Math.random()<FDT*7)part(x+rnd(-.25,.25),b._y+rnd(.4,.8),z,rnd(-.1,.1)+WIND.w*.4,rnd(.4,.7),0,1.4,rnd(.16,.28),[.18,.17,.18],.5,-.1,false,.2);
    if((b.type==='barracks'||b.type==='roost')&&b.heroLost>0)LABELQ.push([x,b._y+1.35,z,'!',[1,.45,.38],20,1]);
    if(b.type==='barracks'&&cam.z>.8){let q=0;G.heroes.forEach(h=>{if(h.home===b.id&&h.in)q++;});if(q)LABELQ.push([x,b._y+1.42,z,'×'+q,[1,.88,.52],15,1]);}
    if(b.type==='den'){const hn=hideTime()?legionHidden(b):0;if(hn>0)LABELQ.push([x,b._y+1.1,z,'×'+hn,[.85,.72,1],15,1]);}
  });
  /* звон колокола */
  const bell=G.buildings.find(b=>b.type==='bell');if(bell)BELLB=bell;
}
let BELLB=null,bellSpin=false;
/* мельничные крылья и колесо: вращение вокруг своей оси считаем на процессоре через кости не нужно — крутим парой поворотов */
function spinPart(m,b,dx,y,dz,ry,s,t){
  const f=m===MODELS.mill_part?NOW*(.5+WIND.w*2.2):-NOW*.9;SPINS.push({m:m,x:b._x+dx,y:b._y+y,z:b._z+dz,ry:ry,s:s,t:t,a:f,ax:2});
}
const SPINS=[];
function farmGrow(b){const f=farmFactor(b);if(f<.05)return 0;const p=(G.tt*.012+(b._fg||b.id)*.37)%1;return clamp(.25+p*.95,0,1)*Math.min(1,f+.2);}
let SCENE_FRESH=true;

/* ====================== КАДР ====================== */
const Q={dpr:2,shadow:1536,soft:true,lvl:2,ema:0,n:0,cool:0};   /* уровень качества подстраивается под устройство */
let PR=null,UBO=null,UB=new Float32Array(92),SMAP=null,LMAP=null,IBUF=null,IARR=new Float32Array(16*2048),DYN=null;
const SUN={d:[.4,.8,.4]},QK=[0,0,0,0];
function initView(bin){
  if(!VIEW_OK)return;
  PR={fogp:mkProg(VS_FOGP,FS_FOGP),model:mkProg(VS_MODEL,FS_MODEL,['SOFT']),skin:mkProg(VS_MODEL,FS_MODEL,['SKIN','SOFT']),gem:mkProg(VS_MODEL,FS_MODEL,['GEM']),depth:mkProg(VS_DEPTH,FS_NONE),depthS:mkProg(VS_DEPTH,FS_NONE,['SKIN']),terr:mkProg(VS_TERR,FS_TERR,['SOFT']),water:mkProg(VS_WATER,FS_WATER),lm:mkProg(VS_LM,FS_LM),pt:mkProg(VS_PT,FS_PT),tri:mkProg(VS_TRI,FS_TRI),lbl:mkProg(VS_LBL,FS_LBL),wx:mkProg(VS_WX,FS_WX),flag:mkProg(VS_FLAG,FS_FLAG,['SOFT']),tw:mkProg(VS_TW,FS_TW)};
  UBO=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,UBO);gl.bufferData(gl.UNIFORM_BUFFER,UB.byteLength,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,UBO);
  unpackModels(bin);['mill','fisher'].forEach(k=>{MODELS[k+'_part_at']=MODELS[k].at||MODELS[k+'_part'].at||[0,0,0];});
  mkNoise();buildGlyphs();
  IBUF=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,IBUF);gl.bufferData(gl.ARRAY_BUFFER,IARR.byteLength,gl.DYNAMIC_DRAW);
  /* карта света */
  LMAP={w:LM_W*4,h:LM_H*4,t:null,f:gl.createFramebuffer()};LMAP.t=tex2(TEX_UNIT.uLM,LMAP.w,LMAP.h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null,1);
  gl.bindFramebuffer(gl.FRAMEBUFFER,LMAP.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,LMAP.t,0);
  LMAP.vao=gl.createVertexArray();LMAP.q=gl.createBuffer();LMAP.b=gl.createBuffer();gl.bindVertexArray(LMAP.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,LMAP.q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,LMAP.b);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,0);gl.vertexAttribDivisor(1,1);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,28,12);gl.vertexAttribDivisor(2,1);
  mkShadow(Q.shadow);
  /* общие буферы динамической геометрии */
  const dyn=(at)=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);let o=0;const st=at.reduce((a,c)=>a+c,0)*4;at.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,st,o);o+=n*4;});return {v:v,b:b};};
  DYN={flag:dyn([3,3,2]),tri:dyn([3,4]),pt:dyn([4,4]),lbl:dyn([4,4,4]),none:gl.createVertexArray()};gl.bindVertexArray(null);
  gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);
}
function mkShadow(n){
  if(SMAP){gl.deleteTexture(SMAP.t);gl.deleteFramebuffer(SMAP.f);}
  SMAP={n:n,t:gl.createTexture(),f:gl.createFramebuffer()};gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uShadow);gl.bindTexture(gl.TEXTURE_2D,SMAP.t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT16,n,n,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_SHORT,null);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]].forEach(q=>gl.texParameteri(gl.TEXTURE_2D,q[0],q[1]));
  gl.bindFramebuffer(gl.FRAMEBUFFER,SMAP.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,SMAP.t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
const mix3=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
function skyState(){
  const t=G.t,na=clamp(nightAlpha(t)/.6,0,1),day=clamp(t/DUSK,0,1),az=(day-.5)*1.9;
  const dd=v3norm([-Math.sin(az)*.85,.92,.52]),md=v3norm([.42,.85,.42]);
  const s=v3norm(mix3(dd,md,na*na*(3-2*na)));SUN.d=s;
  const low=clamp(Math.abs(day-.5)*2.6-.75,0,1)*(1-na),rn=G.rain*(1-taigaFrac())*(1-desertFrac()),wi=G.sv.winter||0,au=G.sv.autumn||0;
  let sc=mix3([1.0,.94,.80],[1.0,.66,.36],low*.85);sc=mix3(sc,[.92,.95,1.0],wi*.55);sc=mix3(sc,[1.0,.86,.62],au*.35);sc=mix3(sc,[.42,.56,1.0],na);
  let ss=(1.18-.2*low-.12*wi)*(1-na)+.34*na;ss*=1-.62*rn;ss*=1-.35*stormK;
  let sk=mix3([.44,.55,.70],[.52,.42,.46],low*.7);sk=mix3(sk,[.50,.60,.76],wi*.5);sk=mix3(sk,[.095,.13,.29],na);sk=mix3(sk,mix3([.36,.42,.50],[.08,.11,.22],na),rn*.7);
  let gd=mix3([.30,.29,.22],[.30,.22,.18],low);gd=mix3(gd,[.040,.050,.105],na);
  let fg=mix3([.060,.110,.150],[.13,.09,.12],low*.6);fg=mix3(fg,[.14,.20,.28],wi*.6);fg=mix3(fg,[.0105,.0155,.040],na);
  if(G.demon){sc=mix3(sc,[.80,.42,.95],.28*na);sk=mix3(sk,[.17,.09,.28],.45*na);fg=mix3(fg,[.030,.012,.050],na*.8);}
  if(G.blessed)sc=mix3(sc,[1,.86,.56],.22*(1-na));
  const c=G.cine;if(c&&c.kind==='transform'){const d=clamp(c.t/1.6,0,1)*(c.t<3.8?1:clamp(1-(c.t-3.8)/3,0,1));ss*=1-.75*d;sk=mix3(sk,[.10,.05,.20],d*.8);}
  if(c&&c.kind!=='transform'){const d=clamp(1-c.t/c.dur,0,1);ss*=1+.5*d;sc=mix3(sc,[1,.85,.5],d*.6);}
  const ek=eclipseK();if(ek>0){ss*=1-.86*ek;sc=mix3(sc,[1,.62,.36],ek*.8);sk=mix3(sk,[.13,.13,.27],ek*.9);gd=mix3(gd,[.07,.06,.11],ek*.9);fg=mix3(fg,[.02,.02,.05],ek*.9);}
  if(flash>0){const f=flash*flash*2.2;sk=[sk[0]+f*.55,sk[1]+f*.6,sk[2]+f*.8];}
  const o={sc:sc,ss:ss,sk:sk,gd:gd,fg:fg,na:na};turSky(o,na);return o;
}
function shadowMatrix(){
  /* солнечный прямоугольник вокруг видимого куска земли, привязанный к текселям: тени не дрожат при движении */
  const x0=Math.max(CV.x0,-2),x1=Math.min(CV.x1,COLS+2),z0=Math.max(CV.z0,-2),z1=Math.min(CV.z1,ROWS+2),d=SUN.d;
  const V=m4look([d[0]*40,d[1]*40,d[2]*40],[0,0,0],[0,1,0]);let a=1e9,b=-1e9,c=1e9,e=-1e9,n=1e9,f=-1e9;
  for(const y of [-.4,2.6])for(const x of [x0,x1])for(const z of [z0,z1]){const u=V[0]*x+V[4]*y+V[8]*z+V[12],v=V[1]*x+V[5]*y+V[9]*z+V[13],w=V[2]*x+V[6]*y+V[10]*z+V[14];a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,v);e=Math.max(e,v);n=Math.min(n,w);f=Math.max(f,w);}
  const sz=Math.ceil(Math.max(b-a,e-c)*2)/2+.5,tx=sz/SMAP.n,cx=Math.round((a+b)/2/tx)*tx,cy=Math.round((c+e)/2/tx)*tx;
  const O=m4ortho(cx-sz/2,cx+sz/2,cy-sz/2,cy+sz/2,-f-2,-n+2),B=new Float32Array([.5,0,0,0,0,.5,0,0,0,0,.5,0,.5,.5,.5,1]);
  const M=m4mul(B,m4mul(O,V));M[14]-=.0016+.02*tx;return M;
}
function collect(){
  LODC=0;const ppu=cam.z*S*RDPR;/* чем больше построек и бойцов, тем раньше переходим на лёгкие модели */
  const cb=clamp((G.buildings.length-40)/70,0,1),cu=clamp((G.villagers.length+G.mobs.length+G.legion.length+G.heroes.length-45)/70,0,1);
  LODC=ppu<86+44*cu||Q.lvl<1?1:0;LODB=ppu<62+44*cb||Q.lvl<1?1:0;detailOn=cam.z>.62&&Q.lvl>0;
  for(const k in MODELS)if(MODELS[k].lod)MODELS[k].count=0;
  LIGHTS.length=VISQ.length=TRIS.length=TRIA.length=BARS.length=LABELQ.length=SPINS.length=FLAGS.length=0;QK[3]=0;
  const hits=[];
  for(let i=0;i<chunks.length;i++){const c=chunks[i];c.vis=inFrame(c.x+CK/2,.8,c.z+CK/2,CK*.71+1.2);if(!c.vis)continue;for(const k in c.dec)putArr(MODELS[k],c.dec[k]);if(detailOn)for(const k in c.det)putArr(MODELS[k],c.det[k]);}
  /* удар топором: дерево вздрагивает */
  const now=performance.now();for(const k in G.hitFx)if(G.hitFx[k]>now-140){const r=DECREF.get(+k);if(r&&r[0].vis)hits.push([r,(G.hitFx[k]+140-now)/300]);}
  hits.forEach(h=>{const r=h[0],m=MODELS[r[1]],src=r[0].dec[r[1]];if(!src)return;const X=src[r[2]],Z=src[r[2]+2];for(let i=0;i<m.count;i++)if(m.data[i*16]===X&&m.data[i*16+2]===Z){m.data[i*16]+=Math.sin(now*.06)*.05*h[1];m.data[i*16+11]=.5*h[1];}});
  drawBuildings();
  G.villagers.forEach(drawVillager);G.heroes.forEach(drawHero3);
  G.mobs.forEach(m=>{if(!m.dead&&(ADM.reveal||!m.guard||!inFog(m.x,m.y)))drawFoe(m,m.guard?'g':'m');});
  G.legion.forEach(u=>{if(u.dead||u.state==='hide')return;if((u.state==='raid'||u.state==='ret')&&!ADM.reveal&&inFog(u.x,u.y))return;drawFoe(u,'l');});
  if(G.fauna)G.fauna.animals.forEach(drawAnimal3);
  G.camps.forEach(drawCamp3);if(G.caravan)drawCaravan3(G.caravan);
  if(G.lily&&lilyVisible(G.lily)){const x=G.lily.x*U,z=G.lily.y*U;put(MODELS.lily,x,heightAt(x,z),z,NOW*.4,1.25,STEEL,po({sw:.05}));light(x,z,1.8,COLD,1.1);if(Math.random()<FDT*8)part(x+rnd(-.2,.2),heightAt(x,z)+.2,z+rnd(-.2,.2),0,.35,0,1.2,.05,[.6,.8,1],.9,-.05,true);ring(x,z,.4+.05*Math.sin(NOW*3),[.5,.7,1],.6,.04,TRIA);}
  CORPSES.forEach(drawCorpse);
  if(G.stars)G.stars.forEach(s=>{const x=s.x*U,z=s.y*U,g=heightAt(x,z),a=Math.min(1,s.t/1.5),f=Math.max(0,s.t-8.4)*9;put(MODELS.orb,x+f*.5,g+.3+.06*Math.sin(NOW*4+x)+f,z-f*.3,NOW*2,2.6*a,[1,.93,.6],po({ov:.9,gl:1.8}));light(x,z,1.7,[1,.88,.5],1.1*a);ring(x,z,.32+.05*Math.sin(NOW*5),[1,.9,.5],.8*a,.05,TRIA);if(Math.random()<FDT*7)part(x+rnd(-.2,.2),g+.2,z+rnd(-.2,.2),0,.5,0,.9,.06,[1,.93,.6],.9,-.05,true);});
  drawBirds3();
  SHOTS.forEach(s=>{const p=shotPos(s),q=shotPos({x1:s.x1,x2:s.x2,y1:s.y1,y2:s.y2,z1:s.z1,z2:s.z2,arc:s.arc,T:s.T,t:Math.min(s.T,s.t+.02)});if(s.k==='arrow'){put(MODELS.arrow,p[0],p[1],p[2],Math.atan2(s.x2-s.x1,s.z2-s.z1),s.big?2:1,STEEL,po({gl:s.c[1]<.6?1.8:1.15,sw:-2}));}else put(MODELS.orb,p[0],p[1],p[2],0,1.5,s.c,po({ov:.9,gl:1.5}));light(p[0],p[2],s.k==='arrow'?.7:1.6,s.c,.8);void q;});
  for(let i=0;i<FOGDYN.length;i+=3)VISQ.push(FOGDYN[i]*U,FOGDYN[i+1]*U,FOGDYN[i+2]*U*1.12,0,0,0,1);
  /* вихрь: столб кружащихся листьев */
  if(whirl.k>.01)drawWhirl();
  /* выделение и сетка стройки */
  if(G.msel)mselScene();
  const sb=G.sel&&!G.msel?getB(G.sel):null;
  if(sb){const n=bs(sb),k=.75+.25*Math.sin(NOW*5);rectRing(sb.c+.02,sb.r+.02,sb.c+n-.02,sb.r+n-.02,.07,[1,.80,.36],k);
    if(TYPES[sb.type].range)ring(sb._x,sb._z,towerRange(sb)*U,sb.type==='frost'?[.55,.85,1]:[1,.92,.62],.7,.05);if(AURA[sb.type])ring(sb._x,sb._z,auraR(sb)*U,sb.type==='totem'?[1,.75,.3]:sb.type==='forge'?[.65,.55,1]:[.4,1,.85],.75,.06);if(sb.type==='lookout')ring(sb._x,sb._z,LOOK_R*U,[.7,1,.6],.6,.05);if(sb.type==='barracks'||sb.type==='roost'||sb.type==='kennel')ring(sb._x,sb._z,PATROL_R*(sb.type==='roost'?1.25:1)*U,[.5,.72,1],.7,.05);if(sb.type==='hearth')ring(sb._x,sb._z,HEAT_R*U,[1,.62,.3],.7,.05);}
  if(G.mode)placeGrid();
  WAVES.forEach(w=>{const k=w.t/w.T;ring(w.x,w.z,w.r*(.25+.75*k),w.c,(1-k)*.9,.22*(1-k)+.04,TRIA);});
  bolts.forEach(boltGeo);
  if(FFS.k>.02){const n=Math.ceil(FF_N*.8);for(let i=0;i<n;i++){const f=FF[i];if(!f.init||!FFA[f.a].ok)continue;const b=Math.max(0,Math.sin(NOW*f.sp+f.ph));wpart(f.x*U,hPx(f.x,f.y)+.35+.18*Math.sin(f.ph),f.y*U,.045+.05*b,f.w?[1,.92,.45]:[.62,1,.45],FFS.k*(.25+.75*b),true);}}
  if(AUR.k>.01)auroraGeo();
  for(const k in G.env.hp){const c=(+k)%COLS,r=Math.floor((+k)/COLS),d=decor[r][c],df=CHOP[d],rk=d===2?rockOf(c,r):null;if(!df)continue;const x=c+(rk?rk.w:1)/2,z=r+(rk?rk.h:1)/2;if(onView(x,z,1))bar3(x,heightAt(x,z)+(d===2?.55:1.25),z,24,G.env.hp[k]/(rk?rk.hits:df.hits),d===2?[.78,.82,.86]:[.95,.68,.25]);}
  drawTurtle();drawBiomes();drawGiants();drawAir();drawWorms();drawFoesFx();drawCit();if(G.dark)drawDark();drawLegacy();if(G.wonder)drawWonder();if(G.fate)drawFate(G.fate);if(sickNow())drawSick();
  if(G.cine)cineScene();
}
const WPT=[];
/* вихрь: воронка рисуется шейдером (drawFunnel), здесь листья по спирали, пыльная юбка у земли и тень */
const LEAFC=WL_COL.map(hexc);
function whirlAx(h){const t=NOW,q=(h*h*.42+.05)*whirl.R*U*.45;return [Math.sin(t*1.15+h*2.6)*q,Math.cos(t*.92+h*2.1)*q];}
function drawWhirl(){
  const x=whirl.x*U,z=whirl.y*U,R=whirl.R*U,y=heightAt(x,z),k=whirl.k;if(!onView(x,z,R+3.4))return;
  const n=Q.lvl<1?34:64;
  for(let i=0;i<n;i++){const u=(i*.618+NOW*(.13+.02*(i%3)))%1,a=NOW*3.4-u*7+(i%3)*2.094+Math.sin(i*5.1)*.45,r=R*(.15+.22*u+.58*u*u)*(1.05+.16*Math.sin(i*7.3)),q=whirlAx(u),s=(.75+.6*((i*37%10)/10))*Math.min(1,u*8,(1-u)*5)*k;
    if(s>.05)put(MODELS.leafy,x+Math.cos(a)*r+q[0],y+.08+u*3.3,z+Math.sin(a)*r+q[1],-a*1.7+i,s*1.25,LEAFC[i%5],po({sw:-2,sy:.6+.9*Math.abs(Math.sin(NOW*5+i))}));}
  for(let i=0;i<14;i++){const u=(i/14+NOW*.45)%1,a=NOW*3.2+i*2.7,r=R*(.25+.85*u);wpart(x+Math.cos(a)*r,y+.1+.22*u,z+Math.sin(a)*r,.24+.34*u,[.72,.56,.36],.34*k*(1-u)*Math.min(1,u*6));}
  for(let i=0;i<5;i++)wpart(x+Math.sin(i*1.26)*R*.18,y+.03,z+Math.cos(i*1.26)*R*.18,R*.9,[.20,.14,.08],.13*k);
}
function drawFunnel(){
  if(whirl.k<=.01||!onView(whirl.x*U,whirl.y*U,4))return;
  const u=useProg(PR.tw),x=whirl.x*U,z=whirl.y*U;gl.uniform4f(u.uTw,x,heightAt(x,z),z,whirl.R*U);gl.uniform3f(u.uEye,CV.eye[0],CV.eye[1],CV.eye[2]);gl.uniform4f(u.uTz,NOW,whirl.k,3.5*(.35+.65*whirl.k),0);
  gl.bindVertexArray(DYN.none);const v=TW_N*TW_M*6,m=Q.lvl<1?2:3;gl.drawArraysInstanced(gl.TRIANGLES,0,v,m);STAT.dc++;STAT.tri+=v/3*m;
}
function wpart(x,y,z,s,c,a,add){WPT.push(x,y,z,s,c[0],c[1],c[2],a,add?1:0);}
/* режим улучшения: рамки на выбранном и доступном, номер уровня над каждым */
function mselScene(){
  const mt=G.msel.type;
  G.buildings.forEach(b=>{const on=!!G.msel.ids[b.id];if(!on&&(b.type!==mt||b.lvl>=3)||noUp(b))return;const n=bs(b),x=b.c+n/2,z=b.r+n/2;if(!onView(x,z,1))return;
    if(on){cellQuad(b.c,b.r,n,.03,[1,.80,.30],.30);rectRing(b.c+.02,b.r+.02,b.c+n-.02,b.r+n-.02,.07,[1,.84,.35],.95);}else rectRing(b.c+.08,b.r+.08,b.c+n-.08,b.r+n-.08,.04,[1,1,1],.45);
    if(cam.z>.55)LABELQ.push([x,heightAt(x,z)+pickH(b)+.22,z,String(b.lvl),on?[1,.86,.4]:[.85,.9,.95],on?16:13,on?1:.75]);});
}
/* где можно строить: свободные клетки рядом с деревней и в кадре */
function placeGrid(){
  const k=G.mode,n=TYPES[k].size||1,c0=Math.max(0,Math.floor(CV.x0)),c1=Math.min(COLS-1,Math.ceil(CV.x1)),r0=Math.max(0,Math.floor(CV.z0)),r1=Math.min(ROWS-1,Math.ceil(CV.z1));
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(fogCells(c,r,n)||!canPlace(c,r,n,k))continue;cellQuad(c,r,1,.07,[.85,1,.75],.13+.04*Math.sin(NOW*3+(c+r)*.5));}
  const h=G.hover;if(!h)return;const ok=!fogCells(h.c,h.r,n)&&canPlace(h.c,h.r,n,k);cellQuad(h.c,h.r,n,.03,ok?[.45,1,.5]:[1,.3,.25],.35);rectRing(h.c+.02,h.r+.02,h.c+n-.02,h.r+n-.02,.06,ok?[.6,1,.6]:[1,.45,.4],.95);
  /* призрак постройки */
  const g={id:3,type:k,lvl:1,c:h.c,r:h.r},x=h.c+n/2,z=h.r+n/2,y=heightAt(x,z);
  buildingParts(g,(m,dx,yy,dz,ry,s,t,o)=>{if(m==='mill_part'||m==='fisher_part')return;const P=po(o);P.ov=.5;P.gl=1.25;put(MODELS[m],x+dx,y+yy+.04+.03*Math.sin(NOW*4),z+dz,ry,s,ok?[.65,1,.7]:[1,.45,.4],P);},{bm:biomeOf(g),demon:demonSkin(),stone:wallStone(),mask:0});
  if(TYPES[k].range)ring(x,z,rangeAt(k,h.c,h.r,1)*U,k==='frost'?[.55,.85,1]:[1,.92,.62],.8,.05);if(k==='lookout')ring(x,z,LOOK_R*U,[.7,1,.6],.7,.05);if(k==='hearth')ring(x,z,HEAT_R*U,[1,.62,.3],.8,.05);
}
/* лента к камере: молния, полярное сияние */
function ribbon(A,p,q,w,c,a){const r=CV.right;quad3(A,[p[0]-r[0]*w,p[1],p[2]-r[2]*w],[q[0]-r[0]*w,q[1],q[2]-r[2]*w],[q[0]+r[0]*w,q[1],q[2]+r[2]*w],[p[0]+r[0]*w,p[1],p[2]+r[2]*w],c,a);}
function boltGeo(b){
  const e=b.pts[b.pts.length-1],X=e[0]*U,Z=e[1]*U,h=heightAt(X,Z),k=clamp(b.life/.28,0,1);let p=null;
  b.pts.forEach(q=>{const o=(q[0]-e[0])*U*1.3,c=[X+CV.right[0]*o,h+(e[1]-q[1])*U,Z+CV.right[2]*o];if(p){ribbon(TRIA,p,c,.13,[.45,.6,1],.35*k);ribbon(TRIA,p,c,.04,[1,1,1],k);}p=c;});
  light(X,Z,5,[.7,.8,1],1.2*k);if(!b._s){b._s=1;CV.shake=.8;}
}
function auroraGeo(){
  const L=AUR.L*U*1.6,ca=Math.cos(AUR.ang),sa=Math.sin(AUR.ang)*.4,n=40,X=AUR.x*U,Z=AUR.y*U,K=AUR.k*(1-.4*WIND.g)*.30;
  const P=i=>{const t=i/n-.5,w=Math.sin(i*.33+AUR.tm*.5)*.55+Math.sin(i*.12-AUR.tm*.3)*.7;const u=t*L*ca,v=t*L*sa+w;return [X+u*cr+v*sr,Z+v*cr-u*sr];},cr=Math.cos(cam.a),sr=Math.sin(cam.a);
  for(let i=0;i<n;i++){const a=P(i),b=P(i+1),f=Math.sin((i+.5)/n*3.14),v=f*(.55+.45*Math.sin(i*.8+AUR.tm*1.7)),c0=mix3([.27,1,.62],[.36,.55,1],.5+.5*Math.sin(i*.17+AUR.tm*.2)),h0=2.2,h1=4.6+Math.sin(i*.5+AUR.tm)*.4;
    const A=[a[0],h0,a[1]],B=[b[0],h0,b[1]],C=[b[0],h1,b[1]-.4],D=[a[0],h1,a[1]-.4],al=K*v;
    for(const q of [[A,al],[B,al],[C,0],[A,al],[C,0],[D,0]])tri(TRIA,q[0][0],q[0][1],q[0][2],c0,q[1]);}
}
function cineScene(){
  const c=G.cine,t=c.t,x=c.wx*U,z=c.wy*U,h=heightAt(x,z);
  if(c.kind==='transform'){
    const bl=clamp((t-1.4)/2.2,0,1),s=1-Math.pow(1-bl,3),a=clamp(bl*1.6,0,1)*(t<3.8?1:clamp(1-(t-3.8)/.6,0,1));
    if(a>.01){put(MODELS.lily,x,h+.9+.1*Math.sin(t*3),z+.6,t*.9,(.6+4.4*s)*a,STEEL,po({gl:1.6,sw:-2}));light(x,z+.6,3+4*s,COLD,1.3*a);for(let i=0;i<30;i++){const p=(t*.5+i*.173)%1;wpart(x+Math.sin(i*2.1+t)*2.2*s,h+.4+p*4,z+.6+Math.cos(i*1.7+t)*1.6*s,.10,i%2?[.7,.88,1]:[1,1,1],a*Math.sin(p*3.14),true);}}
    if(t>=3.8&&t<5.2){const k=(t-3.8)/1.4;ring(x,z,k*13,[.75,.5,1],(1-k),.8*(1-k)+.1,TRIA,90);light(x,z,9*k+1,VIO,1.6*(1-k));if(!c._sh){c._sh=1;CV.shake=1;}}
    if(c.flipped)c.list.forEach(u=>{if(u.tfw)light(u.x*U,u.y*U,1.2,VIO,.9);});
  }else{
    const k=1-t/c.dur;light(x,z,8,[1,.8,.4],1.3*k);for(let i=0;i<60;i++){const p=((t*.22+i*.137)%1),a=i*2.4;wpart(x+Math.cos(a+t*.3)*(1+i%7),h+p*4.5,z+Math.sin(a+t*.3)*(1+i%6),.09,[[1,.84,.32],[1,.95,.68],[.62,.78,1]][i%3],k*Math.sin(p*3.14),true);}
    if(t<1.2)ring(x,z,t*9,[1,.88,.5],1-t/1.2,.6,TRIA,90);
  }
}
/* вращающиеся части рисуем отдельным кадром костей: пишем матрицу прямо в свободные строки текстуры */
let SPIN_ROW=-1;
function flushSpins(){
  bellSpin=false;if(!SPINS.length)return;
  if(SPIN_ROW<0){   /* отдельная маленькая текстура костей не нужна: у статичных моделей кость 0, строка подменяется */
    SPIN_ROW=0;SPT=tex2(TEX_UNIT.uBones,3,64,gl.RGBA32F,gl.RGBA,gl.FLOAT,null,0);gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uBones);gl.bindTexture(gl.TEXTURE_2D,BONE_TEX);
  }
  bellSpin=SPINS.some(q=>q.m===MODELS.bell_swing);
  const n=Math.min(64,SPINS.length),d=new Float32Array(12*64);
  for(let i=0;i<n;i++){const q=SPINS[i],c=Math.cos(q.a),s=Math.sin(q.a);d.set(q.ax===2?[c,-s,0,0,s,c,0,0,0,0,1,0]:[1,0,0,0,0,c,-s,0,0,s,c,0],i*12);po();PO.fa=PO.fb=i;put(q.m,q.x,q.y,q.z,q.ry,q.s,q.t,PO);}
  gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uBones);gl.bindTexture(gl.TEXTURE_2D,SPT);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,3,64,gl.RGBA,gl.FLOAT,d);gl.bindTexture(gl.TEXTURE_2D,BONE_TEX);
}
let SPT=null;
const DL=[];
function uploadInst(){
  let n=0;DL.length=0;for(const k in MODELS){const m=MODELS[k];if(m.lod&&m.count){n+=m.count;DL.push(m);}}
  if(n*16>IARR.length){IARR=new Float32Array(Math.ceil(n*1.4)*16);gl.bindBuffer(gl.ARRAY_BUFFER,IBUF);gl.bufferData(gl.ARRAY_BUFFER,IARR.byteLength,gl.DYNAMIC_DRAW);}
  let o=0;DL.forEach(m=>{m.at0=o;IARR.set(m.data.subarray(0,m.count*16),o*16);o+=m.count;});
  gl.bindBuffer(gl.ARRAY_BUFFER,IBUF);gl.bufferData(gl.ARRAY_BUFFER,IARR.byteLength,gl.DYNAMIC_DRAW);gl.bufferSubData(gl.ARRAY_BUFFER,0,IARR,0,o*16);
}
const NOCAST={giant1:1,giant2:1,grass:1,fl_star:1,fl_cup:1,fl_spike:1,fl_sun:1,flame:1,orb:1,rig_bird:0,scute:1,turleg:1,rig_turtle:1,turneck:1,turcollar:1,isl_ice:1,isl_palm:1,isl_bloom:1,isl_mesa:1};
let STAT={dc:0,tri:0};
const isGem=m=>m.name==='giant1'||m.name==='giant2';
function drawModels(skin,shadow,gem){
  gl.bindBuffer(gl.ARRAY_BUFFER,IBUF);
  for(let i=0;i<DL.length;i++){
    const m=DL[i],sp=m===MODELS.mill_part||m===MODELS.fisher_part||(m===MODELS.bell_swing&&bellSpin);if((m.skin||sp)!==skin||(shadow&&NOCAST[m.name])||(!shadow&&isGem(m)!==!!gem))continue;
    const l=shadow?m.sh:m.lod[Math.min(m.skin?LODC:LODB,m.lod.length-1)],b=m.at0*64;
    if(sp){gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uBones);gl.bindTexture(gl.TEXTURE_2D,SPT);}
    gl.bindVertexArray(l.vao);for(let k=0;k<4;k++)gl.vertexAttribPointer(3+k,4,gl.FLOAT,false,64,b+k*16);
    gl.drawElementsInstanced(gl.TRIANGLES,l.n,gl.UNSIGNED_SHORT,l.off,m.count);STAT.dc++;STAT.tri+=l.n/3*m.count;
    if(sp){gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uBones);gl.bindTexture(gl.TEXTURE_2D,BONE_TEX);}
  }
}
function drawDyn(d,arr,n,mode){const f=arr instanceof Float32Array?arr:new Float32Array(arr);gl.bindVertexArray(d.v);gl.bindBuffer(gl.ARRAY_BUFFER,d.b);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STREAM_DRAW);gl.drawArrays(mode,0,n);STAT.dc++;}
let FOGR=null;
function drawFogRing(){
  if(!FOGR){const a=-LM_M+.05,x=MAXC+LM_M-.05,z=MAXR+LM_M-.05,B=110,q=(x0,z0,x1,z1)=>[x0,z0,x1,z0,x0,z1,x0,z1,x1,z0,x1,z1],d=new Float32Array([...q(-B,-B,MAXC+B,a),...q(-B,z,MAXC+B,MAXR+B),...q(-B,a,a,z),...q(x,a,MAXC+B,z)]);
    FOGR=gl.createVertexArray();gl.bindVertexArray(FOGR);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);}
  useProg(PR.fogp);gl.disable(gl.CULL_FACE);gl.bindVertexArray(FOGR);gl.drawArrays(gl.TRIANGLES,0,24);gl.enable(gl.CULL_FACE);STAT.dc++;STAT.tri+=8;
}
let lastG=null;
function render(){
  qApply();
  if(!VIEW_OK||!G||!G.buildings||!vw)return;
  if(gl.isContextLost())return;
  if(lastG!==G){lastG=G;SCENE_FRESH=true;PARTS.length=LABELS.length=SHOTS.length=CORPSES.length=WAVES.length=0;}
  STAT.dc=0;STAT.tri=0;
  updateCam();syncTerrain();WPT.length=0;
  collect();SCENE_FRESH=false;flushSpins();
  const sk=skyState(),SM=shadowMatrix();
  UB.set(CV.vp,0);UB.set(SM,16);
  UB.set([SUN.d[0],SUN.d[1],SUN.d[2],sk.ss, sk.sc[0],sk.sc[1],sk.sc[2],0, sk.sk[0],sk.sk[1],sk.sk[2],0, sk.gd[0],sk.gd[1],sk.gd[2],0, sk.fg[0],sk.fg[1],sk.fg[2],.94,
    G.sv.summer||0,G.sv.autumn||0,G.sv.winter||0,G.snow, NOW%3600,WIND.w,G.rain,sk.na, CV.eye[0],CV.eye[1],CV.eye[2],ADM.reveal||G.dark?1:0, .35,stormK,flash,RDPR*vh/2/Math.tan(FOV/2),QK[0],QK[1],QK[2],QK[3],WK[0],WK[1],WK[2],0,DR[0],DR[1]%900,DR[2],DR[3],BELL.c+.5,BELL.r+.5,COLS,ROWS,CTN[0],CTN[1],CTN[2],CTN[3]],32);
  gl.bindBuffer(gl.UNIFORM_BUFFER,UBO);gl.bufferSubData(gl.UNIFORM_BUFFER,0,UB);
  uploadInst();
  /* 1. свет и видимость */
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,LMAP.f);gl.viewport(0,0,LMAP.w,LMAP.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uLM);gl.bindTexture(gl.TEXTURE_2D,null);
  useProg(PR.lm);gl.blendEquationSeparate(gl.FUNC_ADD,gl.MAX);gl.blendFunc(gl.ONE,gl.ONE);
  {const n=(LIGHTS.length+VISQ.length)/7,a=new Float32Array(n*7);a.set(LIGHTS);a.set(VISQ,LIGHTS.length);const day=1-.75*(1-sk.na);for(let i=0;i<LIGHTS.length;i+=7)for(let k=3;k<6;k++)a[i+k]*=day*(.94+.06*Math.sin(NOW*9+i));
    gl.bindVertexArray(LMAP.vao);gl.bindBuffer(gl.ARRAY_BUFFER,LMAP.b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STREAM_DRAW);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);}
  gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,LMAP.t);
  /* 2. тени */
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.depthMask(true);
  gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uShadow);gl.bindTexture(gl.TEXTURE_2D,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,SMAP.f);gl.viewport(0,0,SMAP.n,SMAP.n);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);
  useProg(PR.depth);drawModels(false,true);useProg(PR.depthS);drawModels(true,true);gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uShadow);gl.bindTexture(gl.TEXTURE_2D,SMAP.t);
  /* 3. кадр */
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);
  gl.clearColor(Math.sqrt(sk.fg[0]),Math.sqrt(sk.fg[1]),Math.sqrt(sk.fg[2]),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  useProg(PR.model);drawModels(false,false);useProg(PR.skin);drawModels(true,false);drawFlags();
  useProg(PR.terr);const tl=terrLOD[cam.z*RDPR<.75?1:0];for(let i=0;i<chunks.length;i++)if(chunks[i].vis){gl.bindVertexArray(chunks[i].vao);gl.drawElements(gl.TRIANGLES,tl.n,gl.UNSIGNED_SHORT,tl.o);STAT.dc++;STAT.tri+=tl.n/3;}
  if(CV.x0<-7||CV.z0<-7||CV.x1>MAXC+7||CV.z1>MAXR+7)drawFogRing();
  gl.enable(gl.BLEND);gl.depthMask(false);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);useProg(PR.water);gl.bindVertexArray(waterG.vao);gl.drawElements(gl.TRIANGLES,waterG.n,gl.UNSIGNED_INT,0);STAT.dc++;
  if(MODELS.giant1.count+MODELS.giant2.count){gl.depthMask(true);useProg(PR.gem);drawModels(false,false,true);gl.depthMask(false);}   /* сквозь грани видно, кто внутри */
  gl.disable(gl.CULL_FACE);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(TRIS.length||TRIA.length){useProg(PR.tri);if(TRIS.length)drawDyn(DYN.tri,TRIS,TRIS.length/7,gl.TRIANGLES);if(TRIA.length){gl.blendFunc(gl.ONE,gl.ONE);drawDyn(DYN.tri,TRIA,TRIA.length/7,gl.TRIANGLES);}}
  drawFunnel();
  drawParts();
  drawWeather();
  drawLabels();
  gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.bindVertexArray(null);
}
const PBUF=new Float32Array(8*1100);
function drawParts(){
  const dim=1-.62*clamp(nightAlpha(G.t)/.6,0,1);let started=false;
  for(let pass=0;pass<2;pass++){
    let n=0;
    for(let i=0;i<PARTS.length;i++){const p=PARTS[i];if(!!p.add!==!!pass)continue;const k=p.life/p.T,q=n*8,l=pass?1:dim;PBUF[q]=p.x;PBUF[q+1]=p.y;PBUF[q+2]=p.z;PBUF[q+3]=p.g<0&&!pass?p.s*(2-k):p.s*(.5+.5*k);PBUF[q+4]=p.c[0]*l;PBUF[q+5]=p.c[1]*l;PBUF[q+6]=p.c[2]*l;PBUF[q+7]=p.a*Math.min(1,k*2);n++;}
    for(let i=0;i<WPT.length&&n<1090;i+=9){if(WPT[i+8]!==pass)continue;const q=n*8,l=pass?1:dim;for(let j=0;j<8;j++)PBUF[q+j]=WPT[i+j];PBUF[q+4]*=l;PBUF[q+5]*=l;PBUF[q+6]*=l;n++;}
    if(!n)continue;if(!started){useProg(PR.pt);started=true;}
    gl.blendFunc(gl.ONE,pass?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);drawDyn(DYN.pt,PBUF.subarray(0,n*8),n,gl.POINTS);
  }
}
function drawWeather(){
  const u=useProg(PR.wx),sz=Math.min(26,Math.max(CV.x1-CV.x0,CV.z1-CV.z0)+2),HH=Math.min(9,CV.D*.8);
  gl.bindVertexArray(DYN.none);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform4f(u.uBox,CV.tx,CV.tz,sz,HH);const q=Q.lvl<1?.5:1;
  if(G.rain>.01){gl.uniform4f(u.uKind,0,G.rain,0,0);gl.drawArrays(gl.LINES,0,Math.round(1500*q)*2);}
  if(G.snow>.01||taigaFrac()>0){gl.uniform4f(u.uKind,1,Math.max(G.snow,.7),G.snow,0);gl.drawArrays(gl.POINTS,0,Math.round(1500*q));}
  if(desertFrac()>0){gl.uniform4f(u.uKind,3,.35+.65*WIND.g,0,0);gl.drawArrays(gl.POINTS,0,Math.round(700*q));}
  const a=G.sv.autumn||0;if(a>.01){gl.uniform4f(u.uKind,2,a,0,0);gl.drawArrays(gl.POINTS,0,Math.round(190*q));}
}
const LBUF=[];
function text3(x,y,z,s,c,px,a,ox,oy){
  let w=0;const k=px/GPX;for(const ch of s)w+=(GLYPH[ch]||GLYPH[' ']).w*k;let cx=-w/2+(ox||0);const cy=oy||0,h=GCELL*k,v1=GCELL/512;
  for(const ch of s){const g=GLYPH[ch]||GLYPH[' '],gw=g.w*k,pw=gw+14*k,x0=cx-7*k,u1=(g.w+14)/1024;lq(x,y,z,x0,cy-h/2,pw,h,g.u,g.v,u1,v1,c,a);cx+=gw;}
}
function lq(x,y,z,x0,y0,w,h,u,v,du,dv,c,a){const P=(i,j)=>LBUF.push(x,y,z,1,x0+w*i,y0+h*j,u+du*i,v+dv*(1-j),c[0],c[1],c[2],a);P(0,0);P(1,0);P(1,1);P(0,0);P(1,1);P(0,1);}
function drawLabels(){
  LBUF.length=0;const W0=1014/1024,V0=502/512;
  for(let i=0;i<BARS.length;i+=6){const x=BARS[i],y=BARS[i+1],z=BARS[i+2],k=clamp(cam.z*.85,.6,1.6),w=BARS[i+3]*k,p=BARS[i+4],c=BARS[i+5];lq(x,y,z,-w/2-1.5,-3.5,w+3,7,W0,V0,0,0,[.04,.05,.08],.8);lq(x,y,z,-w/2,-2,w*p,4,W0,V0,0,0,c,1);}
  LABELS.forEach(l=>{const h=heightAt(l.x,l.z);if(!onView(l.x,l.z,1))return;const b=l.life>.8?1+(l.life-.8)*2:1;text3(l.x,h+l.y+.15,l.z,l.txt,l.col,(l.txt.length>4?13:15)*b,clamp(l.life*2.4,0,1));});
  LABELQ.forEach(l=>text3(l[0],l[1],l[2],l[3],l[4],l[5],l[6]));
  if(!LBUF.length)return;const u=useProg(PR.lbl);gl.uniform2f(u.uPx,2/vw,2/vh);gl.disable(gl.DEPTH_TEST);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);drawDyn(DYN.lbl,LBUF,LBUF.length/12,gl.TRIANGLES);gl.enable(gl.DEPTH_TEST);
}
/* ---------- размер холста и качество ---------- */
function resizeView(){
  const st=$('stage'),w=st.clientWidth,h=st.clientHeight;if(!w||!h)return;
  const cx=cam.x+vw/2/cam.z,cy=cam.y+vh/2/cam.z;
  RDPR=Math.min(window.devicePixelRatio||1,Q.dpr)*(Q.rs||1);vw=w;vh=h;if(w*h*RDPR*RDPR>3.4e6)RDPR=Math.max(.8,Math.sqrt(3.4e6/(w*h)));
  const nw=Math.round(w*RDPR),nh=Math.round(h*RDPR);if(canvas.width!==nw)canvas.width=nw;if(canvas.height!==nh)canvas.height=nh;
  cam.minZ=Math.max(.3,Math.min(vw/W,vh/H));cam.maxZ=2.8;
  if(!camReady){homeView();camReady=true;}else{cam.z=clamp(cam.z,cam.minZ,cam.maxZ);cam.x=cx-vw/2/cam.z;cam.y=cy-vh/2/cam.z;clampCam();}
}
const QLV=[{dpr:1.15,shadow:768},{dpr:1.5,shadow:1024},{dpr:2,shadow:1536}];
function setQuality(l){l=clamp(l,0,2);if(l===Q.lvl)return;Q.lvl=l;Q.dpr=QLV[l].dpr;if(Q.shadow!==QLV[l].shadow){Q.shadow=QLV[l].shadow;mkShadow(Q.shadow);}resizeView();try{localStorage.setItem('derevnya-gfx',String(l));}catch(e){}}
/* Подстройка под телефон: кадры дольше 19,5 мс больше 1,2 с подряд — сначала чуть мельче рендер (Q.rs), затем уровень ниже; когда запас есть, резкость
   возвращается, а если тут же снова тяжело, следующая попытка откладывается вдвое дольше. Если шаги вниз не помогают, а кадр держится
   ровно на 33 мс, это режим энергосбережения: возвращаем картинку (а если с ней хуже 33 мс, снова упрощаем). Размер холста меняем в начале кадра, иначе он мигнёт. */
const RS=[1,.88,.77];let rsI=0,qPend=null,upT=12,upAt=0,qPrev=0,qFlat=0,qCap=0,qStart=-1,qBad=0;
function setRS(i){rsI=clamp(i,0,RS.length-1);Q.rs=RS[rsI];resizeView();}
function qApply(){if(qPend){const f=qPend;qPend=null;f();}}
function watchQuality(ms){
  if(document.hidden||ms>250||!running||G.paused||!GFX.auto){Q.n=0;return;}
  ms=Math.min(ms,60);Q.ema=Q.ema?Q.ema*.95+ms*.05:ms;Q.n++;if(qPend)return;const now=performance.now()/1000;
  if(qCap){if(qCap===1&&Q.n>120){qCap=2;if(Q.ema>37)qPend=()=>setQuality(0);}return;}
  qBad=Q.ema>19.5?qBad+ms/1000:0;
  if(Q.n>70&&qBad>1.2){
    qBad=0;
    if(qStart<0)qStart=Q.lvl;
    qFlat=qPrev&&Q.ema>qPrev*.96&&Math.abs(Q.ema-33.3)<1.3?qFlat+1:0;qPrev=Q.ema;
    if(qFlat>=2){qCap=1;Q.n=0;Q.ema=0;const l=qStart;qPend=()=>{setQuality(l);setRS(0);};return;}
    if(upAt&&now-upAt<10)upT=Math.min(240,upT*2);upAt=0;Q.n=0;Q.ema=0;Q.okT=now;
    if(rsI<(Q.lvl>0?1:2))qPend=()=>setRS(rsI+1);else if(Q.lvl>0){const l=Q.lvl-1;qPend=()=>{rsI=0;Q.rs=1;setQuality(l);};}
  }else if(Q.ema>17.6)Q.okT=now;
  else if(rsI>0&&now-(Q.okT||(Q.okT=now))>upT){upAt=now;Q.okT=now;Q.n=0;qPrev=0;qPend=()=>setRS(rsI-1);}
}
const GFX={auto:true};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();saveGame();$('gllost').hidden=false;});

/* ====================== ИКОНКИ ИЗ МОДЕЛЕЙ ====================== */
const BICON={};let iconFb=null;
function iconRender(list,o){
  o=o||{};const N=o.n||192;if(iconFb&&iconFb.n!==N)iconFb=null;
  if(!iconFb){iconFb={f:gl.createFramebuffer(),c:gl.createRenderbuffer(),d:gl.createRenderbuffer(),n:N};gl.bindRenderbuffer(gl.RENDERBUFFER,iconFb.c);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,N,N);gl.bindRenderbuffer(gl.RENDERBUFFER,iconFb.d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,N,N);gl.bindFramebuffer(gl.FRAMEBUFFER,iconFb.f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,iconFb.c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,iconFb.d);}
  for(const k in MODELS)if(MODELS[k].lod)MODELS[k].count=0;SPINS.length=0;
  const X=-90,Z=-90;let bb=[9,9,9,-9,-9,-9];
  list.forEach(q=>{const m=MODELS[q[0]],b=m.bb,s=q[5]*(o.k||1);for(const cx of [b[0],b[3]])for(const cy of [b[1],b[4]])for(const cz of [b[2],b[5]]){const c=Math.cos(q[4]),n=Math.sin(q[4]),p=[(cx*c+cz*n)*s+q[1],cy*s*((q[7]&&q[7].sy)||1)+q[2],(-cx*n+cz*c)*s+q[3]];for(let k=0;k<3;k++){bb[k]=Math.min(bb[k],p[k]);bb[k+3]=Math.max(bb[k+3],p[k]);}}});
  if(o.bb)bb=o.bb;
  const mill=q=>q[0]==='mill_part'||q[0]==='fisher_part';
  list.forEach(q=>{if(mill(q)){SPINS.push({m:MODELS[q[0]],x:X+q[1],y:q[2],z:Z+q[3],ry:q[4],s:q[5],t:q[6],a:.6,ax:2});return;}const P=po(q[7]);P.sw=-2;put(MODELS[q[0]],X+q[1],q[2],Z+q[3],q[4],q[5],q[6],P);});
  flushSpins();
  const cx=X+(bb[0]+bb[3])/2,cy=(bb[1]+bb[4])/2,cz=Z+(bb[2]+bb[5])/2,az=o.az===undefined?.5:o.az,el=o.el===undefined?.52:o.el,D=20,e=[cx+Math.sin(az)*Math.cos(el)*D,cy+Math.sin(el)*D,cz+Math.cos(az)*Math.cos(el)*D],V=m4look(e,[cx,cy,cz],[0,1,0]);
  let R=.1;for(const x of [bb[0],bb[3]])for(const y of [bb[1],bb[4]])for(const z of [bb[2],bb[5]]){const p=[x+X-cx,y-cy,z+Z-cz];R=Math.max(R,Math.abs(V[0]*p[0]+V[4]*p[1]+V[8]*p[2]),Math.abs(V[1]*p[0]+V[5]*p[1]+V[9]*p[2]));}
  R*=o.fit||.96;const vp=m4mul(m4ortho(-R,R,-R,R,1,60),V);
  UB.fill(0);UB.set(vp,0);UB[31]=1;UB[28]=5;UB[29]=5;const s=v3norm([-.35,.8,.75]);UB.set([s[0],s[1],s[2],1.25,1,.95,.84,0,.52,.58,.68,0,.34,.32,.28,0,0,0,0,1,1,0,0,0,0,0,0,0,e[0],e[1],e[2],2,.3,0,0,100],32);
  gl.bindBuffer(gl.UNIFORM_BUFFER,UBO);gl.bufferSubData(gl.UNIFORM_BUFFER,0,UB);uploadInst();
  gl.bindFramebuffer(gl.FRAMEBUFFER,iconFb.f);gl.viewport(0,0,N,N);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const L=LODB,L2=LODC;LODB=LODC=0;useProg(PR.model);drawModels(false,false);useProg(PR.skin);drawModels(true,false);LODB=L;LODC=L2;
  const px=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);
  const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N);for(let y=0;y<N;y++)im.data.set(px.subarray((N-1-y)*N*4,(N-y)*N*4),y*N*4);g.putImageData(im,0,0);
  const h=document.createElement('canvas');h.width=h.height=N/2;const g2=h.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(c,0,0,N/2,N/2);return h.toDataURL();
}
function iconOf(k,o){const L=[];buildingParts({id:o&&o.id||4,type:k,lvl:o&&o.lvl||1},(m,x,y,z,ry,s,t,q)=>L.push([m,x,y,z,ry,s,t,q?Object.assign({},q):null]),Object.assign({mask:k==='wall'?10:0},o));return iconRender(L);}
let iconSig='';
function refreshIcons(){
  if(!PR)return;const d=demonSkin(),st=wallStone(),sig=(d?1:0)+':'+(st?1:0);if(sig===iconSig)return;const all=iconSig===''||iconSig[0]!==sig[0];iconSig=sig;
  ORDER.forEach(k=>{if(!all&&k!=='wall')return;BICON[k]=iconOf(k,{demon:d,stone:st});const b=typeof btns!=='undefined'&&btns[k],im=b&&b.querySelector('.bi');if(im)im.src=BICON[k];});
  BICON.bell=iconOf('bell',{demon:d});for(let l=1;l<=5;l++)BICON['bell'+l]=l>1?iconOf('bell',{demon:d,lvl:l}):BICON.bell;
  if(all){const f=CLIPS['hum.idle'][0];
    document.querySelectorAll('img[data-mon]').forEach(im=>{const fa_=FAV[im.dataset.mon],v=fa_?{r:fa_[0],s:fa_[1]}:MOBV[im.dataset.mon];im.src=iconRender([[v.r?'rig_'+(v.k||v.r):v.m,0,0,0,.35,v.r?1:.4,v.t||STEEL,{fa:v.r?CLIPS[v.r+'.idle'][0]:f,fb:v.r?CLIPS[v.r+'.idle'][0]:f}]],{el:.25,az:.1,fit:v.r&&CLIPS[v.r+'.idle']&&/bat|garg|wyv/.test(v.r)?.62:.96,bb:v.r?null:[-.38,0,-.2,.38,.95,.3]});});
    document.querySelectorAll('img[data-hero]').forEach(im=>{const hv=HEROV[im.dataset.hero],sk=heroSkin(im.dataset.hero,d);if(hv){const q=CLIPS[hv.r+'.idle'][0]+(HERO[im.dataset.hero].air?3:0);im.src=iconRender([[sk[0],0,0,0,.6,1,sk[1],{fa:q,fb:q}]],{el:.3,az:.1,fit:.62});return;}im.src=iconRender([[sk[0],0,0,0,.35,.4,sk[1],{fa:f,fb:f}]],{el:.2,az:.1,bb:[-.42,0,-.2,.42,.98,.3]});});}
}
