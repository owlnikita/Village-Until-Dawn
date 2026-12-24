/* ---------- огонь на постройках, след скарабея, щит стража, болотник, который ещё встанет ---------- */
Object.assign(MOBV,{hound:{r:'hound',s:1.05},spore:{r:'spore',s:1},facet:{r:'golem',k:'facet',s:.72},scarab:{r:'para',k:'scarab',s:1.35},drown:{r:'golem',k:'drown',s:.80},frostb:{r:'wraith',k:'frostb',s:.80},
  reaper:{r:'wraith',k:'reaper',s:2.15,big:1},pyre:{r:'titan',k:'pyre',s:2.45,big:1},myco:{r:'spore',k:'myco',s:3.1,big:1},prism:{r:'golem',k:'prism',s:2.35,big:1}});
Object.assign(HUMV,{hound:{m:'thief',s:.31,t:[.95,.45,.15]},spore:{m:'healer',s:.31,t:[.45,.85,.70]},facet:{m:'soldier',s:.33,t:[.72,.62,.98]},scarab:{m:'thief',s:.31,t:[.88,.70,.30]},drown:{m:'raider',s:.33,t:[.42,.60,.36]},frostb:{m:'mage',s:.31,t:[.55,.82,1],atk:'hum.cast'}});
function drawUnder(m,s){put(MODELS.mound,s.x,groundPx(m.x,m.y)-.02+.02*Math.sin(NOW*13+s.x*4),s.z,s.ry,.46,[.95,.80,.55],po({}));if(Math.random()<FDT*12)part(s.x+rnd(-.12,.12),groundPx(m.x,m.y)+.06,s.z+rnd(-.12,.12),rnd(-.3,.3),rnd(.4,.8),rnd(-.2,.2),.5,.06,[.80,.66,.42],.9,3,false);}
function drawFoesFx(){
  G.buildings.forEach(b=>{if(!(b.fireT>0))return;const n=bs(b),x=b.c+n/2,z=b.r+n/2;if(!onView(x,z,2))return;const y=heightAt(x,z),k=clamp(b.fireT/1.5,.3,1);flame(x-.22,y+.34,z+.20,1.5*k);flame(x+.24,y+.42,z+.02,1.2*k);flame(x+.02,y+.60,z-.12,1.3*k);light(x,z,2.2,WARM,.9*k);if(Math.random()<FDT*9)part(x+rnd(-.3,.3),y+.8,z+rnd(-.2,.2),rnd(-.1,.1),rnd(.5,1),0,1.4,rnd(.14,.26),[.25,.22,.22],.45,-.05,false,.3);});
  (G.rise||[]).forEach(q=>{const x=q.x*U,z=q.y*U,k=clamp(1-q.t/2.6,0,1);if(!onView(x,z,1))return;ring(x,z,.34,[.18,.26,.14],.85,.30,TRIS);ring(x,z,.42*k+.06,[.55,.95,.45],.9,.05,TRIA);if(Math.random()<FDT*14)part(x+rnd(-.25,.25),groundPx(q.x,q.y)+.05,z+rnd(-.2,.2),0,rnd(.2,.5),0,.7,.08,[.50,.72,.40],.9,.2,false);});
  G.mobs.forEach(m=>{if(m.dead)return;const x=m.x*U,z=m.y*U;
    if(m.type==='prism'&&m.shd>0&&onView(x,z,2)){for(let i=0;i<m.shd;i++){const a=NOW*1.1+i*6.283/6,X=x+Math.cos(a)*1.25,Z=z+Math.sin(a)*1.1;put(MODELS.gem2,X,groundPx(m.x,m.y)+.75+.15*Math.sin(NOW*2+i),Z,a,.62,[.84,.72,1],po({sw:-2,gl:1.3}));}light(x,z,2.6,[.75,.62,1],.8);ring(x,z,1.35,[.82,.70,1],.6,.06,TRIA);}
    else if(m.type==='pyre'&&onView(x,z,2)){light(x,z,3.4,WARM,1);ring(x,z,58*U,[1,.42,.12],.45+.12*Math.sin(NOW*5),.08,TRIA);if(Math.random()<FDT*26)part(x+rnd(-.6,.6),groundPx(m.x,m.y)+rnd(.4,2),z+rnd(-.4,.4),0,rnd(.6,1.4),0,.9,rnd(.05,.11),[1,rnd(.4,.7),.15],.95,-.2,true);}
    else if(m.type==='hound'&&onView(x,z,1)){light(x,z,1,WARM,.45);if(Math.random()<FDT*5)part(x,groundPx(m.x,m.y)+.3,z,0,.6,0,.5,.05,[1,.5,.15],.9,0,true);}
    else if(m.type==='myco'&&onView(x,z,2)){light(x,z,2.4,[.35,.95,.80],.6);if(Math.random()<FDT*8)part(x+rnd(-.9,.9),groundPx(m.x,m.y)+rnd(.6,2.2),z+rnd(-.6,.6),rnd(-.1,.1),-.12,0,1.8,.07,[.5,1,.86],.8,0,true);}
    else if(m.type==='reaper'&&onView(x,z,2))light(x,z,2,VIO,.7);
    else if(m.def.face&&m.fc!==0&&onView(x,z,1))ring(x,z,.30,[.82,.70,1],.55,.04,TRIA);});
}
