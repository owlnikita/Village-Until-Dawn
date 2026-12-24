/* ---------- развалины, их огонь и защитники, гости под своим знаменем ---------- */
function ghostPO(k){po();PO.sw=-2;PO.ov=.86;PO.gl=1.22*k+.1;}
function drawLegacy(){
  (G.ruins||[]).forEach((q,i)=>{
    const x=q.x*U,z=q.y*U,nA=nightAlpha(G.t);
    if(!q.s&&G.day>2&&nA>.3&&onView(x,z,2)){const f=.5+.5*Math.sin(NOW*.9+i*2),h=heightAt(x,z)+.7;wpart(x+Math.sin(NOW*.5)*.25,h+.12*Math.sin(NOW*1.4),z,.10+.03*f,[.75,.92,1],nA*(.5+.5*f),true);wpart(x+Math.sin(NOW*.5)*.25,h,z,.75,[.28,.50,1],nA*.42*(.4+.6*f),true);}
    if((!q.s&&!ADM.reveal)||!onView(x,z,2.5))return;const y=heightAt(x,z),lit=q.s===2,ph=NOW+i*7;
    put(MODELS.ruin,x,y,z,(q.c*7%4)*1.5708,1,q.first?[.50,.52,.58]:[.62,.40,.34],po({}));
    const px=x+.78,pz=z-.72;put(MODELS.flagpole,px,y,pz,0,lit?1.15:.92,STEEL,po({sw:-2}));addFlag(px+.02,y+(lit?2.18:1.74),pz,lit?.92:.74,lit?.66:.50,i*3,q.flag,!lit);
    if(lit){flame(x,y+.16,z+.12,1.45);flame(x+.12,y+.12,z+.18,.9);light(x,z,4.4,mix3(WARM,[.5,.8,1],.35),.55+.6*nightAlpha(G.t));VISQ.push(x,z,3.4,0,0,0,1);if(Math.random()<FDT*7)part(x+rnd(-.2,.2),y+.5,z+rnd(-.1,.2),0,rnd(.5,1),0,1.7,.06,Math.random()<.5?[1,.75,.35]:[.6,.85,1],.95,-.06,true);
      if(nightAlpha(G.t)>.3)for(let j=0;j<5;j++){const a=ph*.25+j*1.257;wpart(x+Math.cos(a)*1.15,y+.45+.18*Math.sin(ph*1.3+j*2),z+Math.sin(a)*1.0,.07,[.6,.88,1],.75,true);}}
    else if(q.s===1){VISQ.push(x,z,2.1,0,0,0,1);if(cam.z>.6)LABELQ.push([x,y+1.5,z,'Коснитесь',[.78,.90,1],15,.75+.25*Math.sin(NOW*3)]);ring(x,z,1.35+.06*Math.sin(NOW*2.2),[.62,.80,1],.35+.15*Math.sin(NOW*2.2),.05,TRIA);if(Math.random()<FDT*1.5)part(x+rnd(-.7,.7),y+.2,z+rnd(-.6,.6),0,.22,0,2.4,.06,[.55,.75,1],.6,-.02,true);}
  });
  (G.souls||[]).forEach(o=>{
    const s=vst(o),k=clamp(o.age*1.2,0,1)*(o.bye?clamp(o.bye/1.5,0,1):1);if(!onView(s.x,s.z,1))return;const y=Math.max(WATER_Y,heightAt(s.x,s.z))+.10+.04*Math.sin(NOW*2+o.id);
    ghostPO(1);if(struck(o,s))act(s,'hum.slice',.5);humAnim(s,'hum.idle');PO.sw=-2;put(MODELS[o.i===0?'paladin':o.i%3===1?'villA':'villB'],s.x,y,s.z,s.ry,(o.i===0?.35:CHS)*k,o.host?[.55,.82,1]:[.42,.66,.86],PO);
    if(o.host||o.i===0)light(s.x,s.z,1.4,[.4,.75,1],.75*k);if(o.i===0){put(MODELS.flagpole,s.x-Math.sin(s.ry)*.15,y,s.z-Math.cos(s.ry)*.15,0,.62*k,[.6,.8,1],po({ov:.7,gl:1.3,sw:-2}));addFlag(s.x-Math.sin(s.ry)*.15,y+1.18*k,s.z-Math.cos(s.ry)*.15,.46*k,.33*k,o.id,o.q.flag);}
    if(Math.random()<FDT*2.5)part(s.x,y+.2,s.z,0,.18,0,1.4,.10,[.4,.68,1],.45*k,-.02,true);
  });
  const v=G.visit;if(v)v.w.forEach((o,i)=>{const s=vst(o);if(!onView(s.x,s.z,1))return;po();humAnim(s,v.st===1?'hum.cheer':'hum.idle');PO.sw=-2;const y=groundPx(o.x,o.y);put(MODELS[i===1?'villC':i?'villB':'villA'],s.x,y,s.z,v.st===1?0:s.ry,CHS,flagRgb(i%2?v.flag.b:v.flag.a),PO);VISQ.push(s.x,s.z,1.8,0,0,0,1);if(i===1)flagPole(s.x-Math.sin(s.ry)*.16,y,s.z-Math.cos(s.ry)*.16,.72,.56,v.flag);});
}
