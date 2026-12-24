$('cineShield').addEventListener('pointerdown',e=>{e.preventDefault();skipCine();});
function startCine(kind,wx,wy){
  if(!G||G.cine)return;
  G.cine={kind:kind,t:0,dur:kind==='transform'?9:6,flipped:false,sound:{},freeze:kind==='transform',wx:(wx!==undefined?wx:BELL.c*S+S/2),wy:(wy!==undefined?wy:BELL.r*S+S/2),cam:{x:cam.x,y:cam.y,z:cam.z},list:[]};
  if(kind==='transform'){G.tfPending=true;G.sel=null;G.selCamp=0;G.mode=null;const sh=$('cineShield');if(sh)sh.hidden=false;refreshUi(true);}
}
function cineFlip(c){
  c.flipped=true;
  const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;
  const us=G.villagers.map(v=>({o:v})).concat(G.heroes.map(h=>({o:h})));
  us.forEach(u=>{u.d=dist(u.o.x,u.o.y,bx,by);});us.sort((a,b)=>a.d-b.d);
  us.forEach((u,i)=>{u.o.tfw=true;u.o.tfAt=c.t+0.3+Math.min(i*0.2,3.2);});
  c.list=us.map(u=>u.o);
  transformAll();
  c.dur=Math.max(c.dur,c.t+0.3+Math.min(us.length*0.2,3.2)+2.2);
}
function updateCine(dt){
  const c=G.cine;if(!c)return;
  c.t+=dt;const t=c.t;
  const once=(k,at,fn)=>{if(!c.sound[k]&&t>=at){c.sound[k]=1;fn();}};
  if(c.kind==='transform'){
    once('b1',0.3,()=>AUD.play('bellToll'));once('sw',0.6,()=>AUD.play('riteSwell'));
    once('b2',1.9,()=>AUD.play('bellToll'));once('b3',3.3,()=>AUD.play('bellToll'));
    if(t>=3.8&&!c.flipped){cineFlip(c);AUD.play('morphBurst');}
    if(c.flipped)c.list.forEach(u=>{if(u.tfw&&t>=u.tfAt){u.tfw=false;dust(u.x,u.y-10,'#b58cff',16);dust(u.x,u.y-10,'#ffffff',6);AUD.play('morph');}});
    const back=c.dur-1.3,tz0=Math.min(cam.maxZ,Math.max(1.7,c.cam.z));
    let tz,tx,ty;
    if(t<back){tz=tz0;tx=c.wx-vw/2/tz;ty=c.wy+PAD-vh/2/tz;}else{tz=c.cam.z;tx=c.cam.x;ty=c.cam.y;}
    const k=1-Math.exp(-dt*(t<back?2.2:3));
    cam.z+=(tz-cam.z)*k;cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k;clampCam();
  }else{
    once('ch',0.05,()=>AUD.play('dawnChime'));
  }
  if(t>=c.dur)endCine();
}
function endCine(){
  const c=G.cine;if(!c)return;
  if(c.kind==='transform'&&!c.flipped)cineFlip(c);
  G.villagers.forEach(v=>{v.tfw=false;});G.heroes.forEach(h=>{h.tfw=false;});
  if(c.kind==='transform'){cam.x=c.cam.x;cam.y=c.cam.y;cam.z=c.cam.z;clampCam();}
  G.cine=null;const sh=$('cineShield');if(sh)sh.hidden=true;
  refreshUi(true);
  if(c.after)toast(c.after[0],c.after[1],c.after[2]);   /* отложенное уведомление (итог сожжения лилии) */
}
function skipCine(){const c=G.cine;if(!c||!c.freeze||c.t<1)return;endCine();}
