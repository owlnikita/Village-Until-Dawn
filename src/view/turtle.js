/* ---------- черепаха: щитки панциря вокруг карты, голова, лапы; дыхание и шаг качают всю землю (uWk), туман плывёт навстречу (uDr) ---------- */
const WK=[0,0,0,0],DR=[0,0];let turV=null,turRise=0,turTurn=0,turPh=0;
const SCUTES=[];(function(){let i=0;const add=(x,z,a)=>{SCUTES.push([x+Math.sin(i*7.3)*.7,z+Math.cos(i*5.1)*.7,a,.85+.3*Math.abs(Math.sin(i*3.7)),i++]);};
  for(let x=2;x<COLS;x+=6.2){if(Math.abs(x-COLS/2)>5.5)add(x,-4.6,Math.PI);add(x,ROWS+4.4,0);}for(let z=3;z<ROWS;z+=6.2){add(-4.6,z,-1.57);add(COLS+4.6,z,1.57);}})();
function drawTurtle(){
  const t=G.tur;WK[0]=WK[1]=WK[2]=0;if(!t)return;
  const calm=QCALM?.35:1,walk=!!turOn()&&!(G.demon?false:isEvening(G.t)),aw=t.w===2?1:t.w===1?smo(clamp((t.wt-1.6)/4,0,1)):0;turRise=aw;
  /* вздох во сне, дрожь пробуждения, мерный шаг, топот */
  if(t.br>0)WK[0]=.16*Math.sin(clamp(1-t.br/6,0,1)*3.1416)*calm;
  if(t.w===1&&FDT>0){const k=Math.min(1,t.wt)*clamp((7-t.wt)/2,0,1);WK[0]=.10*k*Math.sin(t.wt*2.3)*calm;CV.shake=Math.max(CV.shake,.28*k*calm);}
  if(walk){turPh+=FDT*1.02;WK[0]=.045*Math.abs(Math.sin(turPh))*calm;WK[1]=.0034*Math.sin(turPh)*calm;WK[2]=.0016*Math.cos(turPh*2)*calm;DR[1]-=FDT*1.05;}
  if(t.stomp>0){const k=t.stomp/3;WK[0]+=.22*k*Math.abs(Math.sin((3-t.stomp)*9))*calm;if(t.stomp>2.4)CV.shake=Math.max(CV.shake,.8*calm);}
  const up=.55+.45*aw;
  SCUTES.forEach(q=>{if(!onView(q[0],q[1],3))return;put(MODELS.scute,q[0],-.95+.75*up,q[1],q[2],q[3]*1.35,STEEL,po({sw:-3}));});
  if(aw<=0)return;
  /* лапы гребут по бокам */
  [[-6.6,12,-1],[COLS+6.6,12,1],[-6.6,ROWS-11,-1],[COLS+6.6,ROWS-11,1]].forEach((q,i)=>{if(!onView(q[0],q[1],5))return;const a=walk?Math.sin(turPh+(i===0||i===3?0:3.14)):0;put(MODELS.turleg,q[0],-1.1+.75*aw+.35*Math.max(0,a),q[1]+a*1.6,q[2]*1.2+a*.35,2.3,STEEL,po({sw:-3}));});
  const x=TUR_X*U,z=TUR_Z;if(!onView(x,z,9))return;
  const v=turV||(turV={clip:null,t:0,bt:0}),look=!walk||t.look>0||G.ask==='turtle'||cam.y+vh/2/cam.z<3*S;turTurn+=((look?0:Math.PI)-turTurn)*Math.min(1,FDT*1.1);
  po();const ev=!G.demon&&isEvening(G.t);play(v,t.blink>0?'turtle.blink':ev?'turtle.sleep':t.w===1&&t.wt<4.4?'turtle.sleep':walk?'turtle.walk':'turtle.idle',1);PO.sw=-3;
  put(MODELS.rig_turtle,x,-4.6+4.7*aw,z,turTurn,3.05,STEEL,PO);
  if(t.w===1&&FDT>0)for(let i=0;i<2;i++)part(x+rnd(-4,4),rnd(0,1),z+rnd(-1,3),rnd(-.6,.6),rnd(.5,1.4),rnd(0,.8),1.8,rnd(.35,.7),[.55,.62,.66],.32,-.05,false,.4);
  if(t.w===2&&!turOn()&&!ev&&!G.ask&&cam.z>.4)LABELQ.push([x,5.9,z+1,'Коснитесь её',[1,.92,.6],17,.8+.2*Math.sin(NOW*3)]);
}
