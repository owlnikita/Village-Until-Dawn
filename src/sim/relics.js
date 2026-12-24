/* ====================== ПОСТРОЙКИ ИЗ ОСОБЫХ РЕСУРСОВ ======================
   totem (янтарь) лечит и усиливает героев и волков, forge (обсидиан) — стрелков, lantern (светогриб) замедляет врагов и бережёт от скверны,
   obelisk (хрусталь) сам бьёт молнией по нескольким целям. Рабочие им не нужны, каждый уровень расширяет круг. */
const AURA={totem:130,forge:140,lantern:135};
function auraR(b){return AURA[b.type]*(1+.15*(b.lvl-1));}
function auraAt(t,x,y){let l=0;for(let i=0;i<G.buildings.length;i++){const b=G.buildings[i];if(b.type===t&&!(b.stun>0)&&b.lvl>l&&dist(ex(b),bcy(b),x,y)<=auraR(b))l=b.lvl;}return l;}
function forgeMul(b){const l=auraAt('forge',ex(b),bcy(b));return l?1.14+.06*l:1;}
function totemMul(h){return h.tot>0?1.10+.05*h.tot:1;}
function updateRelics(dt){
  G.relT=(G.relT||0)-dt;if(G.relT>0)return;G.relT=.4;if(!G.buildings.some(b=>AURA[b.type]))return;
  G.heroes.forEach(h=>{h.tot=h.dead||h.in&&!h.down?0:auraAt('totem',h.x,h.y);if(h.tot&&h.hp<h.maxHp&&!h.down){h.hp=Math.min(h.maxHp,h.hp+h.maxHp*(.006+.003*h.tot));if(Math.random()<.25)dust(h.x,h.y-14,'#ffc65a',2,flyH(h));}});
  G.mobs.forEach(m=>{if(!m.dead)m.lan=auraAt('lantern',m.x,m.y);});
}
function lanSp(m){return m.lan>0?.86-.05*m.lan:1;}
/* молния обелиска: самая близкая цель и ещё две-четыре рядом с ней */
function obeliskHit(b){
  const R=towerRange(b),x=ex(b),y=bcy(b);let m=null,bd=R;G.mobs.forEach(o=>{if(o.dead||o.guard)return;const d=dist(x,y,o.x,o.y);if(d<bd){bd=d;m=o;}});if(!m){b.cd=.3;return;}
  b.cd=TYPES.obelisk.rate;let px=x,py=y,h=78,d=lvlDmg(b)*dmgOut();const hit=new Set();
  for(let i=0;i<2+b.lvl&&m;i++){hit.add(m);fxShot({x1:px,y1:py,h1:h,x2:m.x,y2:m.y,h2:12,life:.22,col:'#d9c2ff',a2:flyH(m),big:i===0});px=m.x;py=m.y;h=14;const c=m;hitMob(c,d,'magic');d*=.8;m=null;bd=82;G.mobs.forEach(o=>{if(o.dead||o.guard||hit.has(o))return;const q=dist(px,py,o.x,o.y);if(q<bd){bd=q;m=o;}});}
  sfxAt('orb',x,y,.6);
}
