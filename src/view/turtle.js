/* ---------- черепаха: щитки панциря вокруг карты, голова, лапы; дыхание и шаг качают всю землю (uWk), туман плывёт навстречу (uDr) ---------- */
const WK=[0,0,0,0],DR=[0,0,0,0];let turV=null,turRise=0,turTurn=0,turPh=0;
/* как выглядит мир на каждой стороне света: свет, небо, туман, острова; лес и трава меняются в шейдере (uDr.zw) */
const TVIEW={
  south:{i:1,isl:'isl_palm',sc:[1.0,.93,.68],sk:[.44,.68,.74],fg:[.055,.235,.255]},
  north:{i:2,isl:'isl_ice',sc:[.78,.90,1.05],sk:[.40,.58,.95],fg:[.055,.115,.275]},
  east:{i:3,isl:'isl_bloom',sc:[1.0,.80,.74],sk:[.78,.56,.68],fg:[.340,.170,.225]},
  west:{i:4,isl:'isl_mesa',sc:[1.0,.58,.32],sk:[.58,.36,.54],fg:[.235,.080,.115]}};
let turVk=0,turVd='south';
function turSky(o,na){if(turVk<.01)return;const v=TVIEW[turVd],k=turVk*(1-.72*na);o.sc=mix3(o.sc,v.sc,k*.8);o.sk=mix3(o.sk,v.sk,k*.75);o.fg=mix3(o.fg,v.fg,turVk*(1-.82*na)*.95);}
function turAir(){   /* то, что летает в воздухе */
  if(turVk<.2||FDT<=0)return;const n=FDT*turVk,X=()=>rnd(CV.x0,CV.x1),Z=()=>rnd(CV.z0,CV.z1),na=nightAlpha(G.t)>.3;
  if(turVd==='east'){if(Math.random()<n*16)part(X(),rnd(2,3.6),Z(),rnd(-.7,-.2),rnd(-.55,-.3),rnd(-.2,.3),rnd(4,6),rnd(.05,.085),Math.random()<.5?[.98,.72,.82]:[1,.88,.92],.95,0,false);}
  else if(turVd==='south'){if(Math.random()<n*7)part(X(),rnd(.3,1.2),Z(),rnd(-.2,.2),rnd(.03,.16),rnd(-.2,.2),rnd(3,5),.05,[1,.90,.45],.8,0,true);
    for(let i=0;i<7;i++){const a=NOW*.35+i*2.1,x=CV.tx+Math.sin(a+i)*(2+i*.9),z=CV.tz+Math.cos(a*.8+i*1.7)*(2+i*.8),f=.05+.05*Math.abs(Math.sin(NOW*13+i*2));if(!na)for(const s of [-1,1])wpart(x+s*f,.75+.25*Math.sin(NOW*2.3+i*3)+heightAt(x,z),z,.075,[[1,.55,.2],[.35,.65,1],[1,.85,.3]][i%3],turVk*.95,false);}}
  else if(turVd==='north'){if(Math.random()<n*14)part(X(),rnd(.4,2.6),Z(),rnd(-.1,.1),-.1,rnd(-.1,.1),rnd(1,2),.05,[.80,.94,1],.95,0,true);}
  else if(Math.random()<n*11)part(X(),rnd(.05,.4),Z(),rnd(-.25,.1),rnd(.25,.6),rnd(-.1,.1),rnd(2.4,4),.055,Math.random()<.6?[1,.55,.18]:[1,.78,.3],.9,-.03,true);
}
const SCUTES=[];(function(){let i=0;const add=(x,z,a)=>{SCUTES.push([x+Math.sin(i*7.3)*.7,z+Math.cos(i*5.1)*.7,a,.85+.3*Math.abs(Math.sin(i*3.7)),i++]);};
  for(let x=2;x<COLS;x+=6.2){if(Math.abs(x-COLS/2)>5.5)add(x,-4.6,Math.PI);add(x,ROWS+4.4,0);}for(let z=3;z<ROWS;z+=6.2){add(-4.6,z,-1.57);add(COLS+4.6,z,1.57);}})();
let lastTurG=null;
function drawTurtle(){
  const t=G.tur;WK[0]=WK[1]=WK[2]=0;if(lastTurG!==G){lastTurG=G;const d=turOn();turVk=d?1:0;if(d)turVd=t.dir;}if(!t){DR[3]=0;return;}
  const calm=QCALM?.35:1,walk=!!turOn()&&!(G.demon?false:isEvening(G.t)),aw=t.w===2?1:t.w===1?smo(clamp((t.wt-1.6)/4,0,1)):0;turRise=aw;
  /* вздох во сне, дрожь пробуждения, мерный шаг, топот */
  if(t.br>0)WK[0]=.16*Math.sin(clamp(1-t.br/6,0,1)*3.1416)*calm;
  if(t.w===1&&FDT>0){const k=Math.min(1,t.wt)*clamp((7-t.wt)/2,0,1);WK[0]=.10*k*Math.sin(t.wt*2.3)*calm;CV.shake=Math.max(CV.shake,.28*k*calm);}
  if(walk){turPh+=FDT*1.02;WK[0]=.045*Math.abs(Math.sin(turPh))*calm;WK[1]=.0034*Math.sin(turPh)*calm;WK[2]=.0016*Math.cos(turPh*2)*calm;DR[1]-=FDT*1.05;}
  if(t.stomp>0){const k=t.stomp/3;WK[0]+=.22*k*Math.abs(Math.sin((3-t.stomp)*9))*calm;if(t.stomp>2.4)CV.shake=Math.max(CV.shake,.8*calm);}
  {const d=turOn();if(d&&turVk<.03)turVd=t.dir;const same=d&&turVd===t.dir;turVk=clamp(turVk+(same?FDT/7:-FDT/5),0,1);DR[2]=TVIEW[turVd].i;DR[3]=smo(turVk);turAir();}
  const up=.55+.45*aw;
  SCUTES.forEach(q=>{if(!onView(q[0],q[1],3))return;put(MODELS.scute,q[0],-.95+.75*up,q[1],q[2],q[3]*1.35,STEEL,po({sw:-3}));});
  if(aw<=0)return;
  /* лапы гребут по бокам */
  [[-6.6,12,-1],[COLS+6.6,12,1],[-6.6,ROWS-11,-1],[COLS+6.6,ROWS-11,1]].forEach((q,i)=>{if(!onView(q[0],q[1],5))return;const a=walk?Math.sin(turPh+(i===0||i===3?0:3.14)):0;put(MODELS.turleg,q[0],-1.1+.75*aw+.35*Math.max(0,a),q[1]+a*1.6,q[2]*1.2+a*.35,2.3,STEEL,po({sw:-3}));});
  /* мир, мимо которого она идёт */
  if(turVk>.02){const m=MODELS[TVIEW[turVd].isl];for(let i=0;i<12;i++){const sd=i&1,z0=((i*8.3+sd*3-DR[1])%100+100)%100-24,far=8.4+(i*37%5)*1.0,X=sd?COLS+far:-far,k=1.15+.5*Math.abs(Math.sin(i*2.7));if(onView(X,z0,4))put(m,X,-.2-(1-turVk)*3.4+.06*Math.sin(NOW*.8+i),z0,i*1.3,k,STEEL,po({sw:-3}));}}
  const x=turX()*U,z=TUR_Z;if(!onView(x,z,9))return;
  const v=turV||(turV={clip:null,t:0,bt:0}),look=!walk||t.look>0||G.ask==='turtle'||cam.y+vh/2/cam.z<3*S;turTurn+=((look?0:Math.PI)-turTurn)*Math.min(1,FDT*1.1);
  po();const ev=!G.demon&&isEvening(G.t);play(v,t.blink>0?'turtle.blink':ev?'turtle.sleep':t.w===1&&t.wt<4.4?'turtle.sleep':walk?'turtle.walk':'turtle.idle',1);PO.sw=-3;
  const hy=-4.6+4.7*aw+(ev?-.22:0)+(walk?.16*Math.sin(turPh*2):.10*Math.sin(NOW*.9));put(MODELS.rig_turtle,x,hy,z,turTurn,3.05,STEEL,PO);
  put(MODELS.turneck,x,hy,z,0,3.05,STEEL,po({sw:-3}));put(MODELS.turcollar,x,-1.2+1.3*aw,z,0,3.05,STEEL,po({sw:-3}));
  if(t.w===1&&FDT>0)for(let i=0;i<2;i++)part(x+rnd(-4,4),rnd(0,1),z+rnd(-1,3),rnd(-.6,.6),rnd(.5,1.4),rnd(0,.8),1.8,rnd(.35,.7),[.55,.62,.66],.32,-.05,false,.4);
  if(t.w===2&&!turOn()&&!ev&&!G.ask&&cam.z>.4)LABELQ.push([x,5.9,z+1,'Коснитесь её',[1,.92,.6],17,.8+.2*Math.sin(NOW*3)]);
}
