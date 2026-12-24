/* ====================== ЧАСТИЦЫ, ПОДПИСИ, СНАРЯДЫ ======================
   Логика зовёт dust, popText, fxShot и fxDeath; здесь это превращается в объёмные эффекты. */
const PCAP=700,PARTS=[],LABELS=[],SHOTS=[],CORPSES=[],WAVES=[],HEXC={};
function hexc(h){return HEXC[h]||(HEXC[h]=hexf(h));}
function onView(x,z,m){return x>CV.x0-m&&x<CV.x1+m&&z>CV.z0-m&&z<CV.z1+m;}
function part(x,y,z,vx,vy,vz,life,size,col,a,g,add,drag){if(PARTS.length<PCAP)PARTS.push({x:x,y:y,z:z,vx:vx,vy:vy,vz:vz,life:life,T:life,s:size,c:col,a:a,g:g,add:add,d:drag||0});}
const GLOWC={'#f2c94c':1,'#fff6a8':1,'#ff8a2a':1,'#ff9a3a':1,'#7cf0a0':1,'#b58cff':1,'#7db7ff':1,'#8be04e':1,'#9be04a':1};
function dust(x,y,col,n,fly){
  const X=x*U,Z=y*U;if(!VIEW_OK||!onView(X,Z,2))return;const c=hexc(col),add=!!GLOWC[col],h=Math.max(WATER_Y,heightAt(X,Z))+.16+(fly||0);
  n=Math.min(n,PCAP-PARTS.length);
  for(let i=0;i<n;i++)part(X+rnd(-.12,.12),h+rnd(0,.25),Z+.15+rnd(-.12,.12),rnd(-.9,.9),rnd(.7,2.1),rnd(-.9,.9),rnd(.4,.85),add?rnd(.05,.09):rnd(.06,.13),c,add?1:.95,add?3.2:5,add,1);
}
function popText(x,y,txt,col,fly){if(LABELS.length>60)LABELS.shift();LABELS.push({x:x*U,z:y*U+.35,y:.35+(fly||0),txt:txt,col:hexc(col),life:.95});}
function fxShot(s){
  const x1=s.x1*U,z1=s.y1*U,x2=s.x2*U,z2=s.y2*U;if(!onView(x1,z1,3)&&!onView(x2,z2,3))return;
  if(s.life<=.1){part(x2,hPx(s.x2,s.y2)+.35+(s.a2||0),z2,0,0,0,.14,.34,hexc(s.col),.9,0,true);return;}   /* ближний бой: вспышка удара */
  const kind=s.col==='#ffe9a0'||s.col==='#ff8a2a'?'arrow':'orb',d=Math.hypot(x2-x1,z2-z1);
  const h1=s.h1>40?towerTop(s.x1,s.y1):hPx(s.x1,s.y1)+s.h1*.021+(s.a1||0);
  sfxAt(kind,s.x1,s.y1);
  SHOTS.push({x1:x1,z1:z1,y1:h1,x2:x2,z2:z2,y2:hPx(s.x2,s.y2)+.3+(s.a2||0),big:!!s.big,t:0,T:clamp(d/(kind==='arrow'?13:9),.1,.5),k:kind,c:hexc(s.col),arc:d*.06});
}
function towerTop(x,y){const b=buildingAt(tcol(x),trow(y));return hPx(x,y)+(b&&b.type==='tower'?TOWER_H[b.lvl]+.4:b&&b.type==='ballista'?.62:1.8);}
function fxPulse(x,y,r,col){if(onView(x*U,y*U,r*U))WAVES.push({x:x*U,z:y*U,r:r*U,t:0,T:.6,c:hexc(col)});}
const TOWER_H={1:1.36,2:1.5,3:1.68};
function fxDeath(k,o){if(!o._v||!onView(o.x*U,o.y*U,1.5)||CORPSES.length>40)return;if(k!=='a'&&k!=='v'&&!ADM.reveal&&inFog(o.x,o.y))return;CORPSES.push({k:k,o:o,t:0,v:o._v,x:o._v.x,z:o._v.z});}
/* шаг логических таймеров, которые раньше жили вместе с частицами */
function updateFX(dt){
  G.buildings.forEach(b=>{if(b.flash>0&&b.type!=='tower')b.flash-=dt;if(b.stun>0)b.stun-=dt;else if(b.iced)b.iced=false;});
  for(let i=0;i<G.booms.length;i++){const o=G.booms[i];if(!o._w){o._w=1;WAVES.push({x:o.x*U,z:o.y*U,r:o.r*U,t:0,T:.45,c:[.62,.95,.35]});fireBurst(o.x*U,o.y*U,o.r*U);}o.life-=dt;}
  {let j=0;const a=G.booms;for(let i=0;i<a.length;i++)if(a[i].life>0)a[j++]=a[i];a.length=j;}
  G.parts.length=0;G.pops.length=0;G.shots.length=0;
}
function fireBurst(x,z,r){
  const h=heightAt(x,z)+.2;CV.shake=Math.max(CV.shake,.6);
  for(let i=0;i<34;i++){const a=Math.random()*6.28,v=rnd(.6,2.6)*r;part(x,h,z,Math.cos(a)*v,rnd(.6,2.8),Math.sin(a)*v,rnd(.3,.65),rnd(.10,.22),i%3?[.6,.95,.35]:[1,.75,.3],.9,2.5,true,2);}
  for(let i=0;i<10;i++){const a=Math.random()*6.28;part(x+Math.cos(a)*.2,h,z+Math.sin(a)*.2,Math.cos(a)*r*.7,rnd(.4,1),Math.sin(a)*r*.7,rnd(.7,1.2),rnd(.2,.36),[.35,.38,.32],.5,-.4,false,1.6);}
}
function stepFx(dt){
  for(let i=PARTS.length-1;i>=0;i--){const p=PARTS[i];p.life-=dt;if(p.life<=0){PARTS[i]=PARTS[PARTS.length-1];PARTS.pop();continue;}
    if(p.d){const k=Math.max(0,1-p.d*dt);p.vx*=k;p.vz*=k;}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.g>0){const h=heightAt(p.x,p.z)+.02;if(p.y<h){p.y=h;p.vy*=-.3;p.vx*=.6;p.vz*=.6;}}}
  for(let i=LABELS.length-1;i>=0;i--){const l=LABELS[i];l.life-=dt;l.y+=dt*.55;if(l.life<=0)LABELS.splice(i,1);}
  for(let i=SHOTS.length-1;i>=0;i--){const s=SHOTS[i];s.t+=dt;if(s.t>=s.T){if(s.k==='orb')for(let q=0;q<9;q++)part(s.x2,s.y2,s.z2,rnd(-1,1),rnd(-.2,1.4),rnd(-1,1),rnd(.2,.4),rnd(.06,.13),s.c,.9,2,true,2);SHOTS.splice(i,1);}
    else if(s.k==='orb'&&Math.random()<dt*70){const q=shotPos(s);part(q[0],q[1],q[2],rnd(-.2,.2),rnd(0,.3),rnd(-.2,.2),.28,.09,s.c,.7,0,true);}}
  for(let i=CORPSES.length-1;i>=0;i--){CORPSES[i].t+=dt;if(CORPSES[i].t>2.2)CORPSES.splice(i,1);}
  for(let i=WAVES.length-1;i>=0;i--){WAVES[i].t+=dt;if(WAVES[i].t>WAVES[i].T)WAVES.splice(i,1);}
  CV.shake=Math.max(0,CV.shake-dt*2.2);
}
function shotPos(s){const k=s.t/s.T;return [s.x1+(s.x2-s.x1)*k,s.y1+(s.y2-s.y1)*k+Math.sin(k*3.1416)*s.arc,s.z1+(s.z2-s.z1)*k];}
/* дым труб, искры очагов, пар в мороз */
let ambT=0;
function ambientFx(dt){
  ambT-=dt;if(ambT>0||!G)return;ambT=.11;
  const w=WIND.w,cold=G.snow>.25,night=nightAlpha(G.t)>.25;
  for(let i=0;i<G.buildings.length;i++){
    const b=G.buildings[i],x=ex(b)*U,z=bcy(b)*U;if(!onView(x,z,1))continue;const y=heightAt(x,z);
    if(b.type==='house'&&(cold||night)&&Math.random()<.35)part(x+(b.lvl>1?.22:.0),y+(b.lvl>1?1.15:.95),z-.22,rnd(.02,.1)+w*.5,rnd(.25,.4),rnd(-.04,.04),rnd(1.4,2.2),rnd(.12,.2),[.78,.80,.84],.3,-.06,false,.2);
    else if(b.type==='hearth'&&G.snow>.05&&b.lit!==false){part(x+rnd(-.1,.1),y+.25,z+rnd(-.1,.1),rnd(-.1,.1)+w*.3,rnd(.6,1.2),rnd(-.1,.1),rnd(.3,.8),rnd(.05,.12),Math.random()<.5?[1,.6,.2]:[1,.85,.4],.9,-.3,true,.4);if(Math.random()<.4)part(x,y+.7,z,w*.5,.35,0,1.8,.24,[.6,.6,.64],.22,-.05,false,.2);}
    else if(b.type==='wood'&&!night&&Math.random()<.1)part(x+.25,y+.3,z+.3,rnd(-.3,.3),.5,rnd(-.2,.2),.5,.05,[.85,.65,.4],1,3,false,1);
    if(b.stun>0&&!b.iced&&Math.random()<.4)part(x+rnd(-.4,.4),y+rnd(.3,1),z+.4,0,.2,0,.7,.08,[.6,.9,.3],.8,-.2,true);
  }
  G.camps.forEach(c=>{if(c.dead)return;const x=c.x*U,z=c.y*U;if(!onView(x,z,1)||(!ADM.reveal&&inFog(c.x,c.y)))return;const v=c.dark?[.7,.35,1]:[1,.6,.22];for(let k=0;k<2;k++)part(x+rnd(-.08,.08),heightAt(x,z)+.12,z+rnd(-.08,.08),rnd(-.1,.1)+w*.2,rnd(.5,1),rnd(-.1,.1),rnd(.3,.7),rnd(.05,.12),v,.9,-.3,true,.4);});
}
/* ---------- атлас букв ---------- */
let GLYPH=null,atTex=null;
const GPX=34,GCELL=48;
function buildGlyphs(){
  const ch=' 0123456789+-−−.,:×!?%/⚡«»()абвгдеёжзийклмнопрстуфхцчшщъыьэюяАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ♥',N=16,c=document.createElement('canvas');c.width=1024;c.height=512;const NX=Math.floor(1024/GCELL);
  const g=c.getContext('2d',{willReadFrequently:true});g.font='800 '+GPX+'px Manrope,system-ui,sans-serif';g.textBaseline='middle';g.lineJoin='round';GLYPH={};void N;
  let i=0;for(const s of ch){if(GLYPH[s])continue;const x=(i%NX)*GCELL,y=Math.floor(i/NX)*GCELL,ht=s==='♥',w=ht?GPX*.95:g.measureText(s).width;g.lineWidth=9;g.strokeStyle='#000';g.fillStyle='#fff';
    if(ht){const X=x+7+w/2,Y=y+GCELL/2-GPX*.02,q=w/2;g.beginPath();g.moveTo(X,Y+q*.85);g.bezierCurveTo(X-q*1.5,Y-q*.1,X-q*.75,Y-q*1.15,X,Y-q*.35);g.bezierCurveTo(X+q*.75,Y-q*1.15,X+q*1.5,Y-q*.1,X,Y+q*.85);g.closePath();g.stroke();g.fill();}   /* сердечко рисуем сами: системные шрифты подменяют его цветным значком */
    else{g.strokeText(s,x+7,y+GCELL/2);g.fillText(s,x+7,y+GCELL/2);}GLYPH[s]={u:x/1024,v:y/512,w:Math.min(w,GCELL-14)};i++;}
  g.fillStyle='#fff';g.fillRect(1024-24,512-24,24,24);
  const d=g.getImageData(0,0,1024,512).data,o=new Uint8Array(1024*512*2);for(let k=0;k<o.length/2;k++){o[k*2]=d[k*4];o[k*2+1]=d[k*4+3];}
  atTex=tex2(TEX_UNIT.uAt,1024,512,gl.RG8,gl.RG,gl.UNSIGNED_BYTE,o,1);
}
