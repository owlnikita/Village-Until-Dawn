/* тык по тыкве: 3 тыка и она лопается (+1 еды); потыканная убегает от места тыка */
function pokePumpkin(w){
  if(!G.fauna)return false;
  const hr=Math.max(12,14/cam.z);
  let best=null,bd=1e9;
  G.fauna.animals.forEach(a=>{
    if(a.sp!=='pumpkin'||a.away||(!ADM.reveal&&inFog(a.x,a.y)))return;
    const d=dist(w.x,w.y,a.x,a.y-9);if(d<=8+hr&&d<bd){bd=d;best=a;}
  });
  if(!best)return false;
  const a=best;
  a.hp-=1;a.flash=0.12;AUD.play('tick');
  if(a.hp<=0){
    killAnimal(a,'poke');G.res.food+=1;
    popText(a.x,a.y-22,'+1 еда','#9be04a');
    dust(a.x,a.y-8,'#e8812a',10);dust(a.x,a.y-8,'#6a9a38',4);
    return true;
  }
  popText(a.x,a.y-20,'-1','#ffd24a');
  const dx=a.x-w.x,dy=a.y-w.y,d=Math.max(1,Math.hypot(dx,dy)),ang=Math.atan2(dy,dx)+rnd(-0.8,0.8);
  a.fleeT=0.9;a.fx=a.x+Math.cos(ang)*34;a.fy=a.y+Math.sin(ang)*34;
  dust(a.x,a.y-8,'#e8812a',4);
  return true;
}
/* удар по мимику: без «Топора и кирки» всё как у обычного дерева (подсказка); с улучшением первый удар раскрывает, он бежит в туман */
function pokeMimic(w){
  if(!G.fauna)return false;
  let best=null,bd=1e9;
  G.fauna.animals.forEach(a=>{
    if(a.sp!=='mimic'||a.away||(!ADM.reveal&&inFog(a.x,a.y)))return;
    const d=dist(w.x,w.y,a.x,a.y-18);if(d<=22&&d<bd){bd=d;best=a;}
  });
  if(!best)return false;
  if(upLv('tools')<1){
    if(!G.seen.tools){G.seen.tools=true;toast('Деревья и камни можно рубить после улучшения «Топор и кирка» в Академии.','warn',3400);}
    return true;
  }
  const a=best;
  a.hp-=1;a.flash=0.12;AUD.play('chop');dust(a.x,a.y-8,'#8a6238',5);
  if(a.hp<=0){killAnimal(a,'hit');return true;}
  if(!a.rev){a.rev=true;popText(a.x,a.y-46,'Мимик!','#ffb36b');}
  a.fleeing=true;a.fleeT=25;a.hostile=3;a.dirT=0;
  return true;
}
function tryBuild(c,r){
  const k=G.mode,d=TYPES[k],sz=d.size||1;
  if(lockedType(k)){G.mode=null;refreshUi(true);return;}
  if(fogCells(c,r,sz)){AUD.play('deny');toast('Здесь туман: стройте ближе к деревне или поставьте вышку','warn',1600);return;}
  if(!canPlace(c,r,sz,k)){AUD.play('deny');toast(campBan(c,r,sz)?'Слишком близко к лагерю людей: рядом строить нельзя':k==='rare'&&canPlace(c,r,sz)?'Промысел ставят на особой земле. '+bioTip('rare'):d.needWater&&canPlace(c,r,sz)?'Рыбацкий дом ставят рядом с рекой':sz>1?'Нужно ровное место 2×2: целиком на холме или целиком внизу':'Клетка занята','warn',1400);return;}
  if(!canAfford(d.cost)){AUD.play('deny');toast('Не хватает: '+missingList(d.cost),'warn',1800);return;}
  pay(d.cost);addB(k,c,r);taskEv('build',k);
  dust((c+sz/2)*S,(r+sz)*S-6,'#c9b78a',8);
  AUD.play('build');
  assignJobs();refreshUi(true);
}
