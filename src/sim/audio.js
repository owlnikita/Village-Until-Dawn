/* ---------- рисование ---------- */
/* ---------- звук: синтез на Web Audio, без файлов ----------
   play('имя') запускает звук; у каждого звука есть источник (шина) со своей громкостью в меню ♪.
   Позже любой звук можно заменить сэмплом, поменяв только его функцию в SND. */
const AUD=(function(){
  const KEY='derevnya-audio';
  const CATS=[['ui','Интерфейс'],['build','Стройка'],['combat','Бой'],['world','Погода и события'],['life','Жители и атмосфера'],['music','Музыка']];
  const cfg={mute:false,master:0.7,ui:0.8,build:0.8,combat:0.8,world:0.8,life:0.7,music:0.6};
  try{Object.assign(cfg,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){}
  let ctx=null,master=null,noise=null;const bus={},last={};
  function save(){try{localStorage.setItem(KEY,JSON.stringify(cfg));}catch(e){}}
  function apply(){
    if(!ctx)return;const t=ctx.currentTime;
    master.gain.setTargetAtTime(cfg.mute?0:cfg.master,t,0.03);
    CATS.forEach(c=>bus[c[0]].gain.setTargetAtTime(cfg[c[0]],t,0.03));
  }
  function init(){
    if(ctx)return true;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
    try{ctx=new AC();}catch(e){ctx=null;return false;}
    master=ctx.createGain();const comp=ctx.createDynamicsCompressor();master.connect(comp);comp.connect(ctx.destination);
    CATS.forEach(c=>{const g=ctx.createGain();g.connect(master);bus[c[0]]=g;});
    const n=Math.floor(ctx.sampleRate*0.6),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=Math.random()*2-1;noise=b;
    apply();return true;
  }
  function unlock(){
    if(!init())return;
    if(ctx.state!=='running'&&ctx.resume){try{ctx.resume().then(()=>apply()).catch(()=>{});}catch(e){}}
  }
  function state(){return !ctx?'wait':(ctx.state==='running'?'ok':'blocked');}
  /* мягкий тон: медленная атака, срез верхов, плавное затухание */
  function tone(cat,o){
    const t=ctx.currentTime+(o.at||0),osc=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
    osc.type=o.type||'sine';osc.frequency.setValueAtTime(o.f,t);
    if(o.f2)osc.frequency.exponentialRampToValueAtTime(o.f2,t+o.dur);
    lp.type='lowpass';lp.frequency.value=o.lp||1500;
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(o.vol||0.12,t+(o.att||0.012));
    g.gain.exponentialRampToValueAtTime(0.0001,t+o.dur);
    osc.connect(lp);lp.connect(g);g.connect(bus[cat]);osc.start(t);osc.stop(t+o.dur+0.05);
  }
  /* приглушённый шум (глухой стук, шорох) */
  function puff(cat,o){
    const t=ctx.currentTime+(o.at||0),src=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
    src.buffer=noise;f.type='lowpass';f.frequency.setValueAtTime(o.lp||600,t);
    if(o.lp2)f.frequency.exponentialRampToValueAtTime(o.lp2,t+o.dur);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(o.vol||0.12,t+(o.att||0.012));
    g.gain.exponentialRampToValueAtTime(0.0001,t+o.dur);
    src.connect(f);f.connect(g);g.connect(bus[cat]);src.start(t);src.stop(t+o.dur+0.05);
  }
  let amb=null,ambT=0;
  function loop(buf,nodes,dest){
    const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
    let n=src;nodes.forEach(x=>{n.connect(x);n=x;});n.connect(dest);src.start();
  }
  function ambInit(){
    if(amb||!ctx)return;
    const N=Math.floor(ctx.sampleRate*3),white=ctx.createBuffer(1,N,ctx.sampleRate),brown=ctx.createBuffer(1,N,ctx.sampleRate);
    const dw=white.getChannelData(0),db=brown.getChannelData(0);let l=0;
    for(let i=0;i<N;i++){const w=Math.random()*2-1;dw[i]=w;l=(l+0.02*w)/1.02;db[i]=l*3.5;}
    const mkF=(t,f,q)=>{const x=ctx.createBiquadFilter();x.type=t;x.frequency.value=f;x.Q.value=q||0.7;return x;};
    const rh=ctx.createGain(),rb=ctx.createGain(),w=ctx.createGain(),sw=ctx.createGain();
    rh.gain.value=rb.gain.value=w.gain.value=sw.gain.value=0;
    loop(white,[mkF('highpass',900),mkF('lowpass',6500)],rh);rh.connect(bus.world);
    loop(white,[mkF('lowpass',520)],rb);rb.connect(bus.world);
    /* общая схема: шум → фильтр → «порыв» (медленные LFO качают усиление от нуля до единицы) → уровень → шина */
    const gust=(buf,filt,lfos)=>{
      const g=ctx.createGain();g.gain.value=0.5;
      lfos.forEach(l=>{const o=ctx.createOscillator(),k=ctx.createGain();o.frequency.value=l[0];k.gain.value=l[1];o.connect(k);k.connect(g.gain);o.start();});
      loop(buf,filt,g);return g;
    };
    /* обычный мир: тихий низкий бриз, больше половины времени почти не слышен */
    const bg=gust(brown,[mkF('lowpass',420,0.4)],[[0.045,0.36],[0.13,0.14]]);bg.connect(w);w.connect(bus.world);
    /* зима и тайга: свист снежного ветра, выше и «воздушнее», с плывущей частотой */
    const sf=mkF('bandpass',700,1.6),fl=ctx.createOscillator(),fk=ctx.createGain();fl.frequency.value=0.07;fk.gain.value=240;fl.connect(fk);fk.connect(sf.frequency);fl.start();
    const sg=gust(white,[sf,mkF('lowpass',2400,0.5)],[[0.09,0.38],[0.23,0.1]]);sg.connect(sw);sw.connect(bus.world);
    amb={rh:rh,rb:rb,w:w,s:sw};
  }
  /* rain, wind: 0..1; вызывается каждый кадр, реальная перенастройка 10 раз в секунду */
  function ambient(rain,breeze,snow){
    if(!ctx||ctx.state!=='running')return;
    const now=performance.now();if(now-ambT<100)return;ambT=now;
    ambInit();const t=ctx.currentTime;
    amb.rh.gain.setTargetAtTime(rain*0.085,t,0.5);amb.rb.gain.setTargetAtTime(rain*0.05,t,0.5);amb.w.gain.setTargetAtTime(breeze*0.03,t,1.5);amb.s.gain.setTargetAtTime(snow*0.075,t,1.2);
  }
  /* ---------- музыка: лейтмотивы двух путей ----------
     Людей ведёт тёплый пэд и пентатонический «мотив деревни» (щипок), на пути света добавляются колокольчики-искорки.
     Демонов ведёт низкий дрон, фригийский «колокольный мотив» (D–Es–D, A–B–A) и сердцебиение ночью.
     Всё синтезируется на лету и планируется чуть вперёд; тема плавно переходит в другую при смене пути. */
  const mtof=n=>440*Math.pow(2,(n-69)/12);
  let mu=null;
  function bell(cat,f,vol,dur,at){
    [[1,1],[2.76,0.45],[5.4,0.2],[8.93,0.1]].forEach(p=>tone(cat,{f:f*p[0],dur:dur/(p[0]>3?2:1),vol:vol*p[1],att:0.004,lp:5200,at:at||0}));
  }
  const HCH=[[50,57,66],[47,54,62],[43,50,59],[45,52,61]];                          /* D, Hm, G, A */
  const HA=[[0,66],[2,69],[3,71],[4,74],[6,71],[7,69],[8,66],[10,64],[12,62]];     /* вопрос */
  const HB=[[0,62],[2,64],[3,66],[4,69],[6,66],[7,64],[8,62]];                     /* ответ */
  const HC=[[0,81],[1,83],[2,86],[4,83],[5,81],[7,78]];                            /* искорки света */
  const DB=[[0,50],[3,51],[6,50],[10,45],[13,46],[16,45]];                         /* D Es D · A B A */
  /* зимняя тема: тихая и тревожная. Низкий мягкий пэд с гармонической неустойчивостью (A, Bb, Gdim, E), без звонких колокольчиков:
     редкие глухие ноты с медленным нарастанием, малая секунда (A–Bb) и тритон дают напряжение, но темп очень спокойный */
  const WCH=[[45,52,60],[46,53,62],[43,49,58],[40,47,57]];
  const WA=[[0,69],[5,70],[8,69],[13,64],[20,65],[24,64],[28,63]];
  /* осенняя тема: ре минор, тёплый и грустный. Мягкий пэд (Dm–B♭–F–C) и неспешная щипковая мелодия вполголоса */
  const AC=[[50,57,65],[46,53,62],[53,60,69],[48,55,64]];
  const AM=[[0,69],[2,65],[4,62],[6,65],[8,67],[10,65],[12,62],[16,69],[18,72],[20,69],[22,65],[24,67],[26,64],[28,60],[30,62]];
  /* вторые композиции: лето — соль мажор (G–Em–C–D), лёгкая «пастораль» с другим рисунком мелодии;
     осень — ля минор (Am–F–C–E), более светлая и тоскующая, заканчивается на доминанте E.
     Движок чередует их с первыми: после каждого полного круга (минимум два круга подряд) с шансом 50% берёт другой вариант. */
  const HCH2=[[43,50,59],[40,47,55],[48,55,64],[50,57,66]];
  const HA2=[[0,71],[1,74],[3,76],[4,74],[6,71],[8,69],[9,71],[11,67],[12,69],[14,64]];
  const HB2=[[0,67],[2,71],[3,69],[5,67],[6,64],[8,62],[10,64],[12,67]];
  const HC2=[[0,86],[1,91],[2,88],[4,86],[5,83],[7,79]];
  const AC2=[[45,52,60],[41,48,57],[48,55,64],[44,52,59]];
  const AM2=[[0,69],[3,72],[5,71],[6,69],[8,65],[11,69],[13,67],[14,65],[16,64],[19,67],[21,72],[22,71],[24,68],[26,71],[28,76],[30,71]];
  function muInit(){
    if(mu||!ctx)return;
    const mb=ctx.createGain();mb.gain.value=1;mb.connect(bus.music);
    const hg=ctx.createGain();hg.gain.value=0;hg.connect(mb);
    const hf=ctx.createBiquadFilter();hf.type='lowpass';hf.frequency.value=950;hf.connect(hg);
    const pads=[0,1,2].map(i=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=i===2?'triangle':'sine';o.frequency.value=mtof(HCH[0][i]);g.gain.value=0.33;o.connect(g);g.connect(hf);o.start();return o;});
    const dg=ctx.createGain();dg.gain.value=0;dg.connect(mb);
    const df=ctx.createBiquadFilter();df.type='lowpass';df.frequency.value=190;df.Q.value=2.2;df.connect(dg);
    [[38,-8],[38,7],[45,3]].forEach(a=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sawtooth';o.frequency.value=mtof(a[0]);o.detune.value=a[1];g.gain.value=a[0]===45?0.22:0.4;o.connect(g);g.connect(df);o.start();});
    const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=0.06;lg.gain.value=70;lfo.connect(lg);lg.connect(df.frequency);lfo.start();
    const wg=ctx.createGain();wg.gain.value=0;wg.connect(mb);
    const wf=ctx.createBiquadFilter();wf.type='lowpass';wf.frequency.value=480;wf.Q.value=0.7;wf.connect(wg);
    const wpads=[[0,0],[1,0],[2,0],[1,17]].map(a=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=mtof(WCH[0][a[0]]);o.detune.value=a[1];g.gain.value=a[1]?0.14:0.3;o.connect(g);g.connect(wf);o.start();return {o:o,i:a[0],up:0};});
    const wl=ctx.createOscillator(),wlg=ctx.createGain();wl.frequency.value=0.035;wlg.gain.value=130;wl.connect(wlg);wlg.connect(wf.frequency);wl.start();
    const ag=ctx.createGain();ag.gain.value=0;ag.connect(mb);
    const af=ctx.createBiquadFilter();af.type='lowpass';af.frequency.value=1100;af.Q.value=0.6;af.connect(ag);
    const apads=[[0,0,'sine',0.3],[1,0,'sine',0.28],[2,0,'triangle',0.2],[0,12,'sine',0.1]].map(a=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=a[2];o.frequency.value=mtof(AC[0][a[0]]+a[1]);g.gain.value=a[3];o.connect(g);g.connect(af);o.start();return {o:o,i:a[0],up:a[1]};});
    mu={mb:mb,hg:hg,pads:pads,dg:dg,wg:wg,wpads:wpads,ag:ag,apads:apads,next:0,step:0,vS:Math.random()<0.5?1:0,vA:Math.random()<0.5?1:0,cS:0,cA:0};
  }
  function pluck(n,when,v){
    const o=when-ctx.currentTime;
    tone('music',{f:mtof(n),dur:2.2,vol:v,type:'triangle',lp:2400,att:0.012,at:o});
    tone('music',{f:mtof(n)*2,dur:1.2,vol:v*0.35,lp:3000,att:0.01,at:o});
  }
  function thump(o,v){tone('music',{f:62,f2:36,dur:0.28,vol:v,lp:220,att:0.006,at:o});}
  function muStep(st,when){
    const o=when-ctx.currentTime,s=mu.step++,L=st.level;
    if(st.winter){
      const night=st.night;
      if(s%8===0){const ch=WCH[(s/8|0)%4];mu.wpads.forEach(p=>p.o.frequency.setTargetAtTime(mtof(ch[p.i]+p.up),when,2.4));}
      const cyc=s%32;
      WA.forEach(n=>{if(n[0]===cyc&&!(night&&Math.random()<0.35))tone('music',{f:mtof(n[1]+(night?-12:0)),dur:5.5,vol:(night?0.035:0.045)*L,type:'sine',lp:700,att:1.4,at:o});});
      if(Math.random()<0.04)puff('music',{lp:420,lp2:160,dur:4.5,vol:0.028*L,att:2.2,at:o});   /* редкий низкий вздох ветра */
      if(st.theme==='demon'){if(s%4===0)thump(o,(night?0.06:0.03)*L);}   /* демоны: в мороз всё ещё слышно сердцебиение */
      return;
    }
    if(st.autumn){
      const night=st.night;
      if(s%32===0){mu.cA++;if(mu.cA>=2&&Math.random()<0.5){mu.vA^=1;mu.cA=0;}}   /* смена композиции только на границе круга */
      const ACx=mu.vA?AC2:AC,AMx=mu.vA?AM2:AM;
      if(s%8===0){const ch=ACx[(s/8|0)%4];mu.apads.forEach(p=>p.o.frequency.setTargetAtTime(mtof(ch[p.i]+p.up),when,1.2));}
      const cyc=s%32,v=(night?0.028:0.045)*L;
      AMx.forEach(n=>{if(n[0]===cyc&&!(night&&Math.random()<0.4))pluck(n[1]+(night?-12:0),when,v);});
      if(st.theme==='demon'&&s%4===0)thump(o,(night?0.06:0.03)*L);
      return;
    }
    if(st.theme==='human'||st.theme==='light'){
      const night=st.night,lite=st.theme==='light';
      if(s%48===0){mu.cS++;if(mu.cS>=2&&Math.random()<0.5){mu.vS^=1;mu.cS=0;}}
      const v2=mu.vS,HCHx=v2?HCH2:HCH,HAx=v2?HA2:HA,HBx=v2?HB2:HB,HCx=v2?HC2:HC;
      if(s%10===0){const ch=HCHx[(s/10|0)%4];mu.pads.forEach((p,i)=>p.frequency.setTargetAtTime(mtof(ch[i]),when,0.9));}
      const cyc=s%48,v=(night?0.03:0.05)*L;
      [[0,HAx],[16,HBx],[32,night?HBx:HAx]].forEach(a=>{
        if(cyc<a[0])return;
        a[1].forEach(n=>{if(n[0]===cyc-a[0]&&!(night&&Math.random()<0.4))pluck(n[1]+(night?-12:0),when,v);});
      });
      if(lite){
        [[8,HCx],[40,HCx]].forEach(a=>{if(cyc<a[0])return;a[1].forEach(n=>{if(n[0]===cyc-a[0])bell('music',mtof(n[1]),0.03*L,2.6,o);});});
        if(Math.random()<0.1)bell('music',mtof((v2?[79,83,86,91]:[81,83,86,88])[Math.floor(Math.random()*4)]),0.022*L,2.2,o);
      }
    }else if(st.theme==='demon'){
      const cyc=s%36;
      DB.forEach(n=>{if(n[0]===cyc)bell('music',mtof(n[1]),(st.night?0.085:0.05)*L,6,o);});
      if(st.night){if(s%2===0){thump(o,0.1*L);thump(o+0.3,0.06*L);}}
      else if(s%4===0)thump(o,0.035*L);
      if(Math.random()<0.015)puff('music',{lp:2600,lp2:900,dur:2.2,vol:0.03*L,att:0.9,at:o});
    }
  }
  /* st: {theme:'human'|'light'|'demon'|'off', night:bool, level:0..1}; вызывается каждый кадр */
  function music(st){
    if(!ctx||ctx.state!=='running'||cfg.mute)return;
    muInit();const t=ctx.currentTime,L=st.level,win=!!st.winter&&st.theme!=='off',aut=!win&&!!st.autumn&&st.theme!=='off',hum=!win&&!aut&&(st.theme==='human'||st.theme==='light'),dem=st.theme==='demon';
    mu.hg.gain.setTargetAtTime(hum?(st.theme==='light'?0.10:0.085)*L*(st.night?0.6:1):0,t,2.2);
    mu.dg.gain.setTargetAtTime(dem?(st.night?0.15:0.08)*L*(win?0.55:(aut?0.7:1)):0,t,2.2);
    mu.ag.gain.setTargetAtTime(aut?0.085*L*(st.night?0.65:1):0,t,2.4);
    mu.wg.gain.setTargetAtTime(win?0.08*L*(st.night?0.7:1):0,t,2.6);
    if((!hum&&!dem&&!win&&!aut)||L<=0.01){mu.next=0;return;}
    if(mu.next<t-0.8)mu.next=t+0.1;
    const len=win?1.4:(aut?0.95:(dem?1.0:(st.theme==='light'?0.7:0.8)));
    while(mu.next<t+0.5){muStep(st,mu.next);mu.next+=len;}
  }
  const SND={
    bellToll:()=>{bell('music',mtof(33),0.26,7,0);bell('music',mtof(45),0.1,5,0.02);},
    riteSwell:()=>{puff('music',{lp:200,lp2:2600,dur:3.2,vol:0.16,att:1.6});tone('music',{f:55,f2:110,dur:3.2,vol:0.12,type:'sawtooth',lp:500,att:1.5});},
    morphBurst:()=>{puff('music',{lp:3000,lp2:200,dur:1.4,vol:0.3});tone('music',{f:40,f2:28,dur:1.8,vol:0.3,lp:160,att:0.02});[62,63,68].forEach((n,i)=>tone('music',{f:mtof(n),dur:2.2,vol:0.06,lp:1400,att:0.02,at:0.02*i}));},
    morph:()=>{tone('music',{f:200,f2:90,dur:0.35,vol:0.07,type:'triangle',lp:700});puff('music',{lp:1500,lp2:300,dur:0.25,vol:0.06});},
    dawnChime:()=>{[74,78,81,86,90].forEach((n,i)=>bell('music',mtof(n),0.07,3.2,i*0.16));tone('music',{f:mtof(50),dur:4,vol:0.07,lp:900,att:0.6});tone('music',{f:mtof(57),dur:4,vol:0.05,lp:900,att:0.6});},
    achievement:()=>{
      [392,494,587,784].forEach((f,i)=>tone('ui',{f:f,dur:0.7+i*0.15,vol:0.06,lp:1800,att:0.02,at:i*0.12}));
      tone('ui',{f:196,dur:1.4,vol:0.05,lp:600,att:0.15,at:0.05});
    },
    autumn:()=>{   /* вход в осень: нисходящий мотив (без шума: шум звучит как начинающийся дождь) */
      [[659,0.1],[587,0.55],[494,1.0],[440,1.5]].forEach(a=>tone('world',{f:a[0],dur:1.8,vol:0.05,type:'triangle',att:0.05,lp:1600,at:a[1]}));
    },
    winter:()=>{
      puff('world',{lp:380,lp2:1900,dur:3.4,vol:0.11,att:1.2});
      [[784,0.15],[659,0.55],[523,0.95],[392,1.4]].forEach(a=>tone('world',{f:a[0],dur:2.2,vol:0.045,att:0.25,lp:2000,at:a[1]}));
    },
    thunder:a=>{const d=(a&&a.delay)||0,v=(a&&a.v)||1;
      puff('world',{lp:2200,dur:0.14,vol:0.1*v,at:d});
      puff('world',{lp:260,lp2:70,dur:2.4,vol:0.38*v,at:d+0.05});
      tone('world',{f:60,f2:38,dur:2.0,vol:0.2*v,lp:200,att:0.15,at:d+0.1});},
    tick:()=>tone('ui',{f:420,f2:380,dur:0.08,vol:0.09,lp:1200}),
    mode:()=>{tone('ui',{f:330,dur:0.09,vol:0.09,lp:1200});tone('ui',{f:392,dur:0.1,vol:0.08,lp:1200,at:0.05});},
    select:()=>tone('ui',{f:392,f2:440,dur:0.1,vol:0.1,lp:1300}),
    deny:()=>tone('ui',{f:196,f2:165,dur:0.18,vol:0.13,type:'triangle',lp:650}),
    pause:()=>tone('ui',{f:392,f2:294,dur:0.2,vol:0.1,lp:1200}),
    resume:()=>tone('ui',{f:294,f2:392,dur:0.2,vol:0.1,lp:1200}),
    build:()=>{puff('build',{lp:520,dur:0.16,vol:0.2});tone('build',{f:150,f2:88,dur:0.18,vol:0.22,type:'triangle',lp:600});},
    demolish:()=>{puff('build',{lp:900,lp2:180,dur:0.3,vol:0.18});tone('build',{f:110,f2:60,dur:0.28,vol:0.16,lp:500});},
    repair:()=>{tone('build',{f:260,dur:0.07,vol:0.12,type:'triangle',lp:900});tone('build',{f:300,dur:0.08,vol:0.12,type:'triangle',lp:900,at:0.1});puff('build',{lp:700,dur:0.07,vol:0.06,at:0.1});},
    upgrade:()=>{[330,440,523].forEach((f,i)=>tone('build',{f:f,dur:0.24+i*0.05,vol:0.11,lp:1500,at:i*0.09}));},
    chop:()=>{puff('build',{lp:900,dur:0.08,vol:0.16});tone('build',{f:230,f2:140,dur:0.09,vol:0.13,type:'triangle',lp:800});},
    mine:()=>{puff('build',{lp:2000,dur:0.06,vol:0.14});tone('build',{f:600,f2:380,dur:0.08,vol:0.1,type:'triangle',lp:1400});},
    felled:()=>{puff('build',{lp:500,lp2:150,dur:0.3,vol:0.2});tone('build',{f:160,f2:70,dur:0.3,vol:0.15,lp:500});},
    hero:()=>{[262,330,392].forEach(f=>tone('build',{f:f,dur:0.65,vol:0.07,lp:1300,att:0.09}));},
    coins:()=>{[1319,1760,2093].forEach((f,i)=>tone('ui',{f:f,dur:0.14,vol:0.06,lp:3200,att:0.005,at:i*0.06}));puff('ui',{lp:5000,lp2:2500,dur:0.12,vol:0.03});},
    caravan:()=>{[330,392,440,392,523].forEach((f,i)=>tone('world',{f:f,dur:0.35,vol:0.05,type:'triangle',att:0.02,lp:1800,at:i*0.16}));}
  };
  function run(name,a){
    const f=SND[name];if(!f)return;
    const now=performance.now();if(last[name]&&now-last[name]<60)return;last[name]=now;
    try{f(a);}catch(e){console.warn('sound',name,e);}
  }
  /* Chrome может держать контекст «усыплённым»: play вызывается из клика, так что будим его здесь и играем после пробуждения */
  function play(name,a){
    if(cfg.mute||!SND[name])return;
    if(!ctx&&!init())return;
    if(ctx.state==='running'){run(name,a);return;}
    try{ctx.resume().then(()=>{if(ctx.state==='running'){apply();run(name,a);}}).catch(()=>{});}catch(e){}
  }
  function set(k,v){cfg[k]=v;save();apply();}
  return {cats:CATS,cfg:cfg,play:play,unlock:unlock,set:set,state:state,ambient:ambient,music:music};
})();
