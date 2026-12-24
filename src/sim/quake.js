/* ====================== ЗЕМЛЕТРЯСЕНИЕ ======================
   Сила решает всё: f.m — магнитуда 3,0–7,2 (слабые чаще). Сначала дрожь-предвестник, потом главный толчок с волнами по земле,
   затем пара отголосков. Дома теряют часть прочности, но никогда не рушатся; сильный толчок открывает в трещинах руду.
   f: {id,t,m,x,y,cr — трещины [[x,y],…] в пикселях карты, ore — жилы}. Волну и трещины рисует src/view/quake.js. */
const QK_PRE=2.6,qkMain=m=>4+(m-3)*1.15,qkHurt=m=>clamp((m-4)/3.2,0,1)*.32;
const magText=m=>m.toFixed(1).replace('.',',');
function quakeStart(f){
  f.m=Math.round((3+4.2*Math.pow(Math.random(),1.45))*10)/10;const p=fateSpot(3,8);f.x=p[0];f.y=p[1];f.cr=[];f.ore=[];f.hit=0;f.tk=0;
  const n=f.m<4.2?0:Math.round(1+(f.m-4)*1.7),a0=rnd(0,6.283);
  for(let i=0;i<n;i++){let x=f.x,y=f.y,a=a0+i/n*6.283+rnd(-.35,.35);const l=[[x,y]],k=Math.round(4+(f.m-4)*3.2+rnd(0,3));for(let j=0;j<k;j++){a+=rnd(-.55,.55);const d=rnd(15,30);x+=Math.cos(a)*d;y+=Math.sin(a)*d;if(x<8||y<8||x>W-8||y>H-8)break;l.push([Math.round(x),Math.round(y)]);}if(l.length>2)f.cr.push(l);}
  toast(G.tur&&G.tur.w>1?'Она потянулась, и земля задрожала…':'Земля задрожала… Звери бегут, птицы сорвались с деревьев.','warn',3200);AUD.play('boom',{rate:.42,v:.5});for(let i=0;i<3;i++)spawnBirds();
}
/* сила волны сейчас: 0..1 */
function quakeAmp(f){
  const t=f.t,D=qkMain(f.m),k=clamp((f.m-2.2)/5,0,1);
  if(t<QK_PRE)return .16*k*clamp(t,0,1);
  if(t<QK_PRE+D){const u=(t-QK_PRE)/D;return k*Math.min(1,u*7)*Math.pow(1-u,.7);}
  const q=t-QK_PRE-D;for(const s of [6,13])if(q>s&&q<s+2.4)return .24*k*Math.sin((q-s)/2.4*3.1416);
  return 0;
}
function quakeStep(f,dt){
  f.t+=dt;const D=qkMain(f.m),u=(f.t-QK_PRE)/D;
  if(u>=0&&u<1){
    if(!f.hit){f.hit=1;AUD.play('boom',{rate:.38,v:1});AUD.play('thunder',{rate:.45,v:.8});}
    const n=Math.min(4,Math.floor(u*5));if(n>f.tk){f.tk=n;if(f.m>4.6)AUD.play('boom',{rate:.5+Math.random()*.15,v:.6});quakeHurt(f,.25);}
  }
  if(!f.told&&u>=1){f.told=1;const h=qkHurt(f.m);
    if(f.m>=4.6){const n=Math.min(5,Math.round((f.m-4)*1.7));f.cr.slice(0,n).forEach(l=>{const p=l[Math.min(l.length-1,2+Math.floor(Math.random()*(l.length-2)))];if(!buildingAt(tcol(p[0]),trow(p[1]))&&!waterT[trow(p[1])][tcol(p[0])])f.ore.push({x:p[0],y:p[1],hp:3});});}
    toast('Магнитуда '+magText(f.m)+'. '+(h<=0?'Всё цело, только посуда побилась.':'Постройки потеряли до '+Math.max(3,Math.round(h*100))+'% прочности, все устояли.')+(f.ore.length?' В трещинах блестит руда: коснитесь её!':''),h>.12?'bad':'warn',6200);}
  if(!f.ore.length&&f.told&&f.t>QK_PRE+D+60)G.fate=null;
}
function quakeHurt(f,part){
  if(ADM.god)return;const h=qkHurt(f.m)*part;if(h<=0)return;
  G.buildings.forEach(b=>{const d=dist(ex(b),bcy(b),f.x,f.y)/S,k=h*clamp(1.15-d*.045,.35,1.1)*(b.type==='bell'?.6:1),lo=b.maxHp*.2;if(inDome(b)||b.hp<=lo)return;b.hp=Math.max(lo,b.hp-b.maxHp*k);b.flash=.1;if(Math.random()<.5)dust(ex(b),bcy(b),'#b5a48a',5);});
}
/* руда в трещине: три касания */
function pickOre(cx,cy){
  const f=G.fate;if(!f||f.id!=='quake'||!f.ore.length)return false;const q=canvas.getBoundingClientRect();
  const o=f.ore.find(o=>{const p=project(o.x*U,hPx(o.x,o.y)+.2,o.y*U);return Math.hypot(p.x-cx+q.left,p.y-cy+q.top)<34*clamp(cam.z,.7,1.5);});if(!o)return false;oreHit(f,o);return true;
}
function oreHit(f,o){const s=6+G.day,c=2+Math.round(G.day*.5);o.hp--;G.res.stone+=s;G.res.coin+=c;popText(o.x+rnd(-8,8),o.y-18,'+'+s+' камня, +'+c+' монет','#ffe0a0');dust(o.x,o.y-6,'#ffd76a',8);AUD.play('mine');if(o.hp<=0)f.ore.splice(f.ore.indexOf(o),1);}
