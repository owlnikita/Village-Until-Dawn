/* уровни фонового шума погоды по тому, что сейчас видно на экране */
function musicState(){
  if(!running||!G||G.paused||G.over)return {theme:'off',night:false,level:0};
  const theme=G.demon?'demon':(G.blessed?'light':'human');
  const hush=G.cine&&G.cine.kind==='transform'&&!G.cine.flipped;   /* перед обрядом музыка стихает, звонят только колокола */
  return {theme:theme,night:isEvening(G.t),level:hush?0:1,winter:(G.sv&&G.sv.winter||0)>0.5,autumn:(G.sv&&G.sv.autumn||0)>0.5};   /* зимой играет отдельная тема */
}
function ambLevels(){
  AUD.music(musicState());
  if(G&&G.season!==ambLevels._s){   /* смена сезона: на входе в зиму играет отдельный звук */
    const prev=ambLevels._s;ambLevels._s=G.season;
    if(prev!==undefined&&G.season==='winter'&&running)AUD.play('winter');
    else if(prev!==undefined&&G.season==='autumn'&&running)AUD.play('autumn');
  }
  if(!running||!G||G.paused||G.over){AUD.ambient(0,0,0);return;}
  const tf=taigaFrac(),storm=(G.event&&G.event.id==='storm')?1:0;   /* звук идёт от доли экрана в тайге, без скачков при панорамировании */
  const rain=G.rain*(1-tf)*(1+0.3*storm);
  const snowy=clamp(Math.max(G.snow,0.8*tf),0,1);   /* зимний ветер: зима и тайга */
  const breeze=(0.55+0.45*storm)*(1-snowy);                           /* обычный бриз: только вне снега */
  AUD.ambient(clamp(rain,0,1),clamp(breeze,0,1),snowy);
}
