/* ---------- игра за тьму: черта, за которой можно призывать, выбранная цель, разломы, ярость и пелена ---------- */
let DKZ={k:'',seg:[]};
function darkZone(){   /* границу считаем заново, только когда меняются постройки */
  const k=G.buildings.length+':'+G.seed+':'+G.buildings.reduce((a,b)=>a+b.id,0);if(k===DKZ.k)return DKZ.seg;const Z=(c,r)=>darkFree((c+.5)*S,(r+.5)*S),M=[],seg=[];
  for(let r=-1;r<=ROWS;r++){M[r+1]=[];for(let c=-1;c<=COLS;c++)M[r+1][c+1]=c<0||r<0||c>=COLS||r>=ROWS?true:Z(c,r);}
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const a=M[r+1][c+1];if(a!==M[r+1][c+2])seg.push([c+1,r,c+1,r+1]);if(a!==M[r+2][c+1])seg.push([c,r+1,c+1,r+1]);}
  DKZ={k:k,seg:seg};return seg;
}
function drawDark(){
  const D=G.dark;if(!D||D.over)return;const p=.55+.25*Math.sin(NOW*3),col=G.demon?[1,.80,.35]:[1,.28,.22];
  darkZone().forEach(s=>{const a=onView(s[0],s[1],1);if(!a)return;const y1=Math.max(WATER_Y,heightAt(s[0],s[1]))+.06,y2=Math.max(WATER_Y,heightAt(s[2],s[3]))+.06,h=s[0]===s[2],w=.045;
    quad3(TRIA,[s[0]-(h?w:0),y1,s[1]-(h?0:w)],[s[2]-(h?w:0),y2,s[3]-(h?0:w)],[s[2]+(h?w:0),y2,s[3]+(h?0:w)],[s[0]+(h?w:0),y1,s[1]+(h?0:w)],col,p);
    quad3(TRIA,[s[0],y1,s[1]],[s[2],y2,s[3]],[s[2],y2+.45,s[3]],[s[0],y1+.45,s[1]],col,.10*p);});
  const b=D.tgt?getB(D.tgt):null;if(b){const n=bs(b),x=b.c+n/2,z=b.r+n/2;ring(x,z,n*.75+.06*Math.sin(NOW*6),[1,.35,.25],.95,.09,TRIA);LABELQ.push([x,heightAt(x,z)+pickH(b)+.6+.08*Math.sin(NOW*5),z,'▼',[1,.45,.3],24,1]);}
  (D.cracks||[]).forEach(c=>{const g=Math.min(1,c.t*3),k=clamp((14-c.t)/4,0,1),x=c.x*U,z=c.y*U;for(let i=0;i<7;i++){let a=c.s+i*.9,px=x,pz=z;for(let j=0;j<5*g;j++){a+=Math.sin(c.s*7+i*3+j*5)*.55;const nx=px+Math.cos(a)*.40,nz=pz+Math.sin(a)*.40,w=(.10-.018*j)*k,dx=Math.sin(a)*w,dz=-Math.cos(a)*w,y=heightAt(px,pz)+.035,y2=heightAt(nx,nz)+.035;quad3(TRIS,[px-dx,y,pz-dz],[nx-dx*.8,y2,nz-dz*.8],[nx+dx*.8,y2,nz+dz*.8],[px+dx,y,pz+dz],[.04,.02,.02],.95*k);if(c.t<7)quad3(TRIA,[px-dx*.5,y+.005,pz-dz*.5],[nx-dx*.4,y2+.005,nz-dz*.4],[nx+dx*.4,y2+.005,nz+dz*.4],[px+dx*.5,y+.005,pz+dz*.5],[1,.38,.10],(1-c.t/7));px=nx;pz=nz;}}if(c.t<7)light(x,z,2.6,[1,.4,.12],1-c.t/7);});
  if(D.rage>0)G.mobs.forEach(m=>{if(Math.random()<FDT*5)part(m.x*U,heightAt(m.x*U,m.y*U)+rnd(.2,.8),m.y*U,rnd(-.2,.2),.5,0,.6,.09,[1,.25,.15],.8,0,true);});
  if(D.veil>0)G.buildings.forEach(q=>{if(!isTw(q)||!onView(q._x||0,q._z||0,1))return;for(let i=0;i<3;i++){const a=NOW*1.3+i*2.1+q.id;wpart(q._x+Math.cos(a)*.42,q._y+1.35+.15*Math.sin(NOW*2+i),q._z+Math.sin(a)*.42,.62,[.12,.08,.20],.55,false);}});
}
