/* звук в точке карты: громче у центра кадра, панорама по экрану, за кадром и в тумане почти не слышно */
function sfxAt(name,x,y,v){
  if(!VIEW_OK||!running||(!ADM.reveal&&inFog(x,y)))return;
  const p=project(x*U,.3,y*U),dx=p.x/vw*2-1,dy=p.y/vh*2-1,o=Math.max(0,Math.max(Math.abs(dx),Math.abs(dy))-1),k=(v||1)*clamp(1-o*1.2,0,1)*clamp(.55+.35*cam.z,.55,1);
  if(k>.05)AUD.play(name,{v:k,pan:clamp(dx*.6,-.7,.7)});
}
/* что должна играть музыка */
function musicState(){
  if(!running||!G||G.over)return {theme:'off',menu:!running&&!(G&&G.over),level:G&&G.over?0:.8};
  const theme=G.demon?'demon':(G.blessed?'light':'human');
  const hush=G.cine&&G.cine.kind==='transform'&&!G.cine.flipped;   /* перед обрядом музыка стихает, звонят только колокола */
  return {theme:theme,night:isEvening(G.t),level:hush?0:(G.paused?.35:1),winter:(G.sv&&G.sv.winter||0)>0.5,autumn:(G.sv&&G.sv.autumn||0)>0.5};
}
function ambLevels(){
  AUD.music(musicState());
  if(G&&G.season!==ambLevels._s){   /* смена сезона: на входе в осень и зиму играет отдельный звук */
    const prev=ambLevels._s;ambLevels._s=G.season;
    if(prev!==undefined&&G.season==='winter'&&running)AUD.play('winter');
    else if(prev!==undefined&&G.season==='autumn'&&running)AUD.play('autumn');
  }
  if(!running||!G||G.paused||G.over){AUD.ambient({});return;}
  const tf=taigaFrac(),df=desertFrac(),storm=(G.event&&G.event.id==='storm')?1:0;   /* звук идёт от доли экрана в тайге, без скачков при движении карты */
  const rain=clamp(G.rain*(1-tf)*(1-df)*(1+0.3*storm),0,1),snow=clamp(Math.max(G.snow*(1-df),0.8*tf),0,1),na=clamp(nightAlpha(G.t)/.6,0,1),dry=(1-Math.min(1,rain*2))*(1-Math.min(1,snow*1.5)),au=G.sv.autumn||0;
  AUD.ambient({rain:rain,blizzard:snow,wind:(0.5+0.5*storm+.3*au+.5*df)*(1-snow),birds:dry*(1-na)*(G.demon?.25:1)*(1-.55*au),crickets:dry*na*(1-.6*au)});
}
