/* ====================== ЗВУК ======================
   Эффекты — короткие записи, лежат внутри index.html (SFX_DATA, см. tools/sound/sfx.py).
   Музыка и фон природы — готовые дорожки в папке audio/ (tools/sound/music.py), подгружаются по мере надобности;
   если папки рядом нет, игра просто остаётся без музыки. В памяти держим только ту дорожку, что звучит. */
const AUD=(function(){
  const KEY='derevnya-audio';
  const CATS=[['ui','Интерфейс'],['build','Стройка'],['combat','Бой'],['world','Погода и события'],['life','Жители и атмосфера'],['music','Музыка']];
  const cfg={mute:false,master:0.7,ui:0.8,build:0.8,combat:0.8,world:0.8,life:0.7,music:0.6};
  try{Object.assign(cfg,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){}
  let ctx=null,master=null,duck=null;const bus={},buf={},last={};let voices=0;
  function save(){try{localStorage.setItem(KEY,JSON.stringify(cfg));}catch(e){}}
  function apply(){
    if(!ctx)return;const t=ctx.currentTime;
    master.gain.setTargetAtTime(cfg.mute?0:cfg.master*2,t,0.03);
    CATS.forEach(c=>bus[c[0]].gain.setTargetAtTime(cfg[c[0]],t,0.03));
  }
  function bytes(s){const b=atob(s),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o.buffer;}
  function init(){
    if(ctx)return true;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
    try{ctx=new AC();}catch(e){ctx=null;return false;}
    /* на выходе ограничитель: только ловит пики, музыку не «качает» */
    master=ctx.createGain();const lim=ctx.createDynamicsCompressor();lim.threshold.value=-7;lim.knee.value=6;lim.ratio.value=12;lim.attack.value=.003;lim.release.value=.2;
    master.connect(lim);lim.connect(ctx.destination);
    CATS.forEach(c=>{const g=ctx.createGain();bus[c[0]]=g;if(c[0]!=='music')g.connect(master);});
    duck=ctx.createGain();bus.music.connect(duck);duck.connect(master);
    /* декодируем по одному, чтобы первое касание не подвисало */
    const L=Object.keys(SFX_DATA);let i=0;
    const next=()=>{if(i>=L.length)return;const k=L[i++];ctx.decodeAudioData(bytes(SFX_DATA[k])).then(b=>{buf[k]={b:b,at:onset(b)};},()=>{}).then(next);};next();next();
    apply();return true;
  }
  /* mp3 добавляет в начало несколько миллисекунд тишины: пропускаем её */
  function onset(b){const d=b.getChannelData(0),n=Math.min(d.length,4000);let m=0;for(let i=0;i<d.length;i+=7)m=Math.max(m,Math.abs(d[i]));for(let i=0;i<n;i++)if(Math.abs(d[i])>m*.02)return Math.max(0,i-40)/b.sampleRate;return 0;}
  let hidden=false;
  function unlock(){if(hidden||!init())return;if(ctx.state!=='running'&&ctx.resume){try{ctx.resume().then(()=>apply()).catch(()=>{});}catch(e){}}}
  /* игра свёрнута — звук замолкает и не тратит батарею */
  document.addEventListener('visibilitychange',()=>{hidden=document.hidden;if(!ctx)return;try{(hidden?ctx.suspend():ctx.resume()).catch(()=>{});}catch(e){}});
  function state(){return !ctx?'wait':(ctx.state==='running'?'ok':'blocked');}

  /* имя: [шина, варианты записи, громкость, разброс высоты, пауза между повторами мс, приглушить музыку] */
  const SND={
    tick:['ui',['tick'],1,.03],select:['ui',['select'],1,.03],mode:['ui',['mode'],1,.02],deny:['ui',['deny'],1,0],pause:['ui',['pause'],1,0],resume:['ui',['resume'],1,0],
    coins:['ui',['coins'],1,.04],achievement:['ui',['achievement'],1,0,60,1],
    build:['build',['build1','build2'],1,.05],demolish:['build',['demolish'],1,.05],repair:['build',['repair'],1,.03],upgrade:['build',['upgrade'],1,0],
    chop:['build',['chop1','chop2','chop3'],1,.05],mine:['build',['mine1','mine2','mine3'],1,.05],felled:['build',['felled'],1,.05],hero:['build',['hero'],1,0,400,1],howl:['life',['howl'],1,.05,1200],pet:['life',['pet'],1,.08,250],
    caravan:['world',['caravan'],1,0],autumn:['world',['autumn'],1,0,60,1],winter:['world',['winter'],1,0,60,1],thunder:['world',['thunder1','thunder2'],1,.08],
    nightfall:['world',['nightfall'],1,0,2000,1],bless:['world',['bless'],1,0,60,1],lost:['world',['lost'],1,0,2000,1],
    bellToll:['world',['bell'],1,0,60,1],riteSwell:['world',['rite'],1,0,60,1],morphBurst:['world',['morphburst'],1,0,60,1],morph:['world',['morph'],1,.08],dawnChime:['world',['dawn'],1,0,60,1],
    arrow:['combat',['arrow1','arrow2','arrow3'],.9,.07,70],orb:['combat',['orb'],.9,.08,90],hit:['combat',['hit1','hit2','hit3'],.9,.08,80],mobdie:['combat',['mobdie1','mobdie2','mobdie3'],.9,.07,90],
    bhit:['combat',['bhit1','bhit2'],1,.07,160],boom:['combat',['boom'],1,.06,120],collapse:['combat',['collapse'],1,.05,120,1]
  };
  /* a: {v: громкость, pan: -1..1, delay: с} */
  function run(name,a){
    const s=SND[name];if(!s)return;const now=performance.now();if(last[name]&&now-last[name]<(s[4]||60))return;
    const combat=s[0]==='combat';if(voices>(combat?14:24))return;
    let v=s[1][Math.floor(Math.random()*s[1].length)];if(s[1].length>1&&v===s.prev)v=s[1][(s[1].indexOf(v)+1)%s[1].length];s.prev=v;
    const q=buf[v];if(!q)return;last[name]=now;
    const t=ctx.currentTime+((a&&a.delay)||0),src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=q.b;src.playbackRate.value=((a&&a.rate)||1)*(1+(Math.random()*2-1)*s[3]);
    g.gain.value=s[2]*(a&&a.v!==undefined?a.v:1);src.connect(g);
    if(a&&a.pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=a.pan;g.connect(p);p.connect(bus[s[0]]);}else g.connect(bus[s[0]]);
    voices++;src.onended=()=>{voices--;g.disconnect();};src.start(t,q.at);
    if(s[5]){const d=duck.gain,L=Math.min(3.5,q.b.duration*.6);d.cancelScheduledValues(t);d.setTargetAtTime(.4,t,.08);d.setTargetAtTime(1,t+L,.9);}
  }
  /* звук могли усыпить: play вызывается из касания, так что будим его здесь и играем после пробуждения */
  function play(name,a){
    if(cfg.mute||!SND[name])return;
    if(!ctx&&!init())return;
    if(ctx.state==='running'){try{run(name,a);}catch(e){console.warn('sound',name,e);}return;}
    if(hidden)return;
    try{ctx.resume().then(()=>{if(ctx.state==='running'){apply();run(name,a);}}).catch(()=>{});}catch(e){}
  }

  /* ---------- дорожки из папки audio/ ---------- */
  const wait={},failT={};
  function track(name,cb){   /* загрузка по требованию; после неудачи пробуем снова через минуту */
    if(wait[name]||(failT[name]&&performance.now()-failT[name]<60000))return;wait[name]=true;
    fetch('audio/'+name+'.mp3').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).then(b=>{wait[name]=false;cb(b);},()=>{wait[name]=false;failT[name]=performance.now();});
  }
  /* фон природы: в файле четверть секунды запаса с каждой стороны, петля идёт по внутренней части без щелчка */
  const AMB={rain:['world',.85],wind:['world',.34],blizzard:['world',.8],birds:['life',.2],crickets:['life',.34]},amb={};let ambT=0;
  function ambient(lv){
    if(!ctx||ctx.state!=='running')return;
    const now=performance.now();if(now-ambT<150)return;ambT=now;const t=ctx.currentTime;
    for(const k in AMB){
      const c=AMB[k],v=cfg.mute||!cfg[c[0]]?0:(lv[k]||0);let a=amb[k];
      if(!a){if(v<.02)continue;track('amb-'+k,b=>{
        const s=ctx.createBufferSource(),g=ctx.createGain(),P={rain:9,wind:16,blizzard:16,birds:24,crickets:8}[k];
        s.buffer=b;s.loop=true;s.loopStart=Math.min(.2,b.duration-P);s.loopEnd=s.loopStart+P;g.gain.value=0;s.connect(g);g.connect(bus[c[0]]);s.start(0,s.loopStart+Math.random()*P);amb[k]={s:s,g:g,off:0};});continue;}
      a.g.gain.setTargetAtTime(v*c[1],t,v>0?1.2:.7);
      if(v>.005)a.off=0;else if(!a.off)a.off=now;else if(now-a.off>(k==='birds'?240000:45000)){a.s.stop();a.g.disconnect();delete amb[k];}   /* давно молчит — освобождаем память */
    }
  }

  /* ---------- музыка ----------
     Пьесы сменяют друг друга с тишиной между ними; при смене времени суток, сезона или пути текущая плавно уходит. */
  const SETS={menu:['svet'],summer:['leto1','leto2'],light:['svet','leto1','leto2'],autumn:['osen'],winter:['zima','lunnaya'],night:['noch'],demon:['demon'],desert:['pustynya'],swamp:['boloto'],taiga:['taiga'],ash:['pustynya'],shroom:['boloto'],crystal:['taiga']};
  let cur=null,want='',idx={},gapT=0,muT=0,lvl=-1;
  function moodOf(st){
    if(st.theme==='off')return st.menu?'menu':'';
    if(st.theme==='demon')return 'demon';
    if(st.night)return 'night';
    if(st.biome)return st.biome;   /* днём у пустыни, болот и тайги своя музыка */
    if(st.winter)return 'winter';if(st.autumn)return 'autumn';
    return st.theme==='light'?'light':'summer';
  }
  /* длинная пьеса лежит частями: следующая вступает поверх затихающих хвостов прежней через SEQ секунд. Так в памяти не больше двух частей */
  const SEQ={lunnaya:[63.103,58.634,61.841,62.613]};
  function drop(sec){if(!cur)return;const c=cur,t=ctx.currentTime;cur=null;c.g.gain.cancelScheduledValues(t);c.g.gain.setTargetAtTime(0,t,sec/4);c.ss.forEach(s=>{try{s.stop(t+sec*1.3);}catch(e){}});}
  function ended(me){me.g.disconnect();if(cur===me){cur=null;gapT=performance.now()+(want==='night'||want==='demon'?1500:5000+Math.random()*7000);}}
  function part(me,b,at){
    const s=ctx.createBufferSource(),q=SEQ[me.name];s.buffer=b;s.connect(me.g);s.start(at);me.ss.push(s);me.next=q&&me.i<q.length?at+q[me.i]:0;me.i++;const last=!me.next;
    s.onended=()=>{me.ss=me.ss.filter(x=>x!==s);if(last)ended(me);};
  }
  function start(name,b){
    const g=ctx.createGain(),t=ctx.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+(SEQ[name]?.05:.6));g.connect(muLv);
    cur={g:g,name:name,ss:[],i:0,next:0,ld:0};part(cur,b,t+.05);
  }
  /* за 25 с до стыка подгружаем следующую часть; не пришла вовремя — пьеса заканчивается */
  function follow(){
    const me=cur;if(!me||!me.next)return;const t=ctx.currentTime;
    if(t>me.next+6){me.next=0;const k=me;drop(.4);void k;gapT=performance.now()+6000;return;}
    if(me.ld===me.i||t<me.next-25)return;
    track(me.name+(me.i+1),b=>{if(cur!==me||!me.next)return;me.ld=me.i;part(me,b,Math.max(me.next,ctx.currentTime+.02));});
  }
  let muLv=null;
  /* st: {theme:'human'|'light'|'demon'|'off', menu, night, biome:''|'desert'|'swamp'|'taiga', winter, autumn, level:0..1}; вызывается каждый кадр */
  function music(st){
    if(!ctx||ctx.state!=='running')return;const now=performance.now();if(now-muT<100)return;muT=now;
    if(!muLv){muLv=ctx.createGain();muLv.gain.value=1;muLv.connect(bus.music);}
    if(st.level!==lvl){lvl=st.level;muLv.gain.setTargetAtTime(lvl,ctx.currentTime,lvl<.05?.5:.8);}
    const silent=cfg.mute||!cfg.music||!cfg.master,m=silent?'':moodOf(st);
    /* соната длиннее дня: начавшись зимой, она доигрывает и ночью */
    const stay=cur&&SEQ[cur.name]&&st.winter&&(m==='night'||m==='winter');
    if(m!==want){want=m;gapT=now+(m==='night'?1800:900);}
    if(cur&&!stay&&!(SETS[m]||[]).includes(cur.name))drop(m?3:1.2);
    follow();
    if(!want||cur||now<gapT)return;
    const set=SETS[want];if(idx[want]===undefined)idx[want]=Math.floor(Math.random()*set.length);
    const name=set[idx[want]%set.length],w=want;
    track(SEQ[name]?name+'1':name,b=>{if(cur||want!==w)return;idx[w]++;start(name,b);});
  }
  function set(k,v){cfg[k]=v;save();apply();}
  return {cats:CATS,cfg:cfg,play:play,unlock:unlock,set:set,state:state,ambient:ambient,music:music,dbg:()=>({parts:cur?cur.i+':'+cur.ss.length:'',ctx:ctx,buf:buf,amb:amb,cur:cur&&cur.name,want:want,master:master,voices:voices,names:Object.keys(SND),files:SND})};
})();
