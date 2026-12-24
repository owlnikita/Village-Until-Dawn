/* звук в точке карты: громче у центра кадра, панорама по экрану, за кадром и в тумане почти не слышно */
function sfxAt(name,x,y,v){
  if(!VIEW_OK||!running||(!ADM.reveal&&inFog(x,y)))return;
  const p=project(x*U,.3,y*U),dx=p.x/vw*2-1,dy=p.y/vh*2-1,o=Math.max(0,Math.max(Math.abs(dx),Math.abs(dy))-1),k=(v||1)*clamp(1-o*1.2,0,1)*clamp(.55+.35*cam.z,.55,1);
  if(k>.05)AUD.play(name,{v:k,pan:clamp(dx*.6,-.7,.7)});
}
/* местность в кадре для музыки: своя пьеса, когда биом занимает почти половину экрана дольше 4 секунд; уходит она позже, чем приходит */
const biMus={now:'',cand:'',t:0};
function musicBiome(){
  const f={desert:desertFrac(),swamp:swampFrac(),taiga:taigaFrac(),ash:bioFrac(4),shroom:bioFrac(5),crystal:bioFrac(6)};let c=biMus.now&&f[biMus.now]>.25?biMus.now:'';
  if(!c)for(const k in f)if(f[k]>.45)c=k;
  const n=performance.now();if(c!==biMus.cand){biMus.cand=c;biMus.t=n;}
  if(c!==biMus.now&&n-biMus.t>4000)biMus.now=c;
  return biMus.now;
}
/* что должна играть музыка */
function musicState(){
  if(!running||!G||G.over)return {theme:'off',menu:!running&&!(G&&G.over),level:G&&G.over?0:.8};
  if(G.dark)return {theme:'demon',night:false,biome:'',level:G.paused?.35:1};
  const theme=G.demon?'demon':(G.blessed?'light':'human');
  const hush=G.cine&&G.cine.kind==='transform'&&!G.cine.flipped;   /* перед обрядом музыка стихает, звонят только колокола */
  return {theme:theme,night:isEvening(G.t),biome:musicBiome(),level:hush?0:(G.paused?.35:1),winter:(G.sv&&G.sv.winter||0)>0.5,autumn:(G.sv&&G.sv.autumn||0)>0.5};
}
/* птицы поют короткими фразами, а между ними тишина: чем дольше идёт игра, тем реже. Первая фраза на рассвете */
const birdS={on:false,t:0,day:-1};
function birdGate(){
  const n=performance.now()/1000,w=G.day>7?2:G.day>3?1.5:1;
  if(birdS.day!==G.day){birdS.day=G.day;birdS.on=G.day<8||G.day%2===0;birdS.t=n+(birdS.on?rnd(6,9):rnd(40,70)*w);}
  else if(n>birdS.t){birdS.on=!birdS.on;birdS.t=n+(birdS.on?rnd(6,11):rnd(45,80)*w);}
  return birdS.on?1:0;
}
function ambLevels(){
  AUD.music(musicState());
  if(G&&G.season!==ambLevels._s){   /* смена сезона: на входе в осень и зиму играет отдельный звук */
    const prev=ambLevels._s;ambLevels._s=G.season;
    if(prev!==undefined&&G.season==='winter'&&running)AUD.play('winter');
    else if(prev!==undefined&&G.season==='autumn'&&running)AUD.play('autumn');
  }
  if(!running||!G||G.paused||G.over){AUD.ambient({});return;}
  const tf=taigaFrac(),df=desertFrac(),sf=swampFrac(),storm=(G.event&&G.event.id==='storm')?1:0;   /* звук идёт от доли экрана в тайге, без скачков при движении карты */
  const rain=clamp(G.rain*(1-tf)*(1-df)*(1+0.3*storm),0,1),snow=clamp(Math.max(G.snow*(1-df),0.8*tf),0,1),na=clamp(nightAlpha(G.t)/.6,0,1),dry=(1-Math.min(1,rain*2))*(1-Math.min(1,snow*1.5)),au=G.sv.autumn||0;
  AUD.ambient({rain:rain,blizzard:snow,wind:(0.5+0.5*storm+.3*au+.5*df)*(1-snow),birds:birdGate()*dry*(1-na)*(G.demon?.25:1)*(1-.55*au),crickets:dry*Math.max(na,.45*sf)*(1-.6*au)});
}
