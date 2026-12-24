// Быстрая проверка в браузере: запуск, стройка, ночь, зима, сохранение на трёх экранах. node tools/smoke.mjs
import {createRequire} from 'module';import {execFileSync} from 'child_process';import os from 'os';import path from 'path';import {fileURLToPath,pathToFileURL} from 'url';
const {chromium}=createRequire(import.meta.url)('playwright'),D=path.dirname(fileURLToPath(import.meta.url)),out=path.join(os.tmpdir(),'village-test.html');
execFileSync('node',[path.join(D,'build.mjs'),'--test',out],{stdio:'inherit'});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
await Promise.all([[390,844],[844,390],[820,1180]].map(async([w,h])=>{
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
  await p.addInitScript(()=>{window.HOLD=1;});await p.goto(pathToFileURL(out).href);
  await p.waitForFunction(()=>window.T_&&(!document.getElementById('boot')||document.getElementById('boot').className),null,{timeout:40000});
  const r=await p.evaluate(()=>{
    const run=n=>{for(let i=0;i<n;i++)T_.frame1(33);},ok={},$=i=>document.getElementById(i);
    $('bNew').click();document.querySelector('[data-d=normal]').click();ok.flag=!$('flag').hidden&&document.querySelectorAll('#flR .fth').length>25;$('flRnd').click();$('flGo').click();run(3);ok.start=T_.running;
    /* постройка касанием */
    document.querySelector('.bb[data-k=house]').click();ok.mode=T_.G.mode==='house';run(1);
    let cell=null;const B=T_.BELL;for(let r=B.r-2;r<B.r+4&&!cell;r++)for(let c=B.c-3;c<B.c+4;c++)if(T_.canPlace(c,r,1,'house')){const q=T_.project(c+.5,T_.heightAt(c+.5,r+.5),r+.5);if(document.elementFromPoint(q.x,q.y)===$('c')){cell=q;break;}}
    const ev=t=>$('c').dispatchEvent(new PointerEvent(t,{pointerId:1,clientX:cell.x,clientY:cell.y,bubbles:true,pointerType:'touch'}));
    const n=T_.G.buildings.length;ev('pointerdown');ev('pointerup');run(2);ok.build=T_.G.buildings.length===n+1;
    document.querySelector('.bb[data-k=house]').click();if(T_.G.mode)document.querySelector('.bb[data-k=house]').click();
    T_.setNA(130);T_.forceStep(60);['rot','skel','gnaw','shade','brute','golem','slime','para'].forEach(t=>T_.spawnMob(t));T_.ADM.reveal=true;run(4);ok.mobs=T_.G.mobs.length>=8;
    T_.G.sv={summer:0,autumn:0,winter:1};T_.G.snow=1;run(2);T_.G.demon=true;run(2);T_.G.demon=false;
    T_.saveGame();const s=JSON.parse(localStorage.getItem('derevnya-save-v1.1'));ok.save=s.buildings.length===T_.G.buildings.length&&!JSON.stringify(s).includes('"_');
    ok.fit=document.documentElement.scrollWidth<=innerWidth;
    /* мир на каждой из семи земель: колокол на месте, земля своя, кадр рисуется */
    ok.worlds=[0,1,2,3,4,5,6].every(k=>{T_.setWorld({home:k});T_.newGame('normal');T_.setWorld(null);run(1);const b=T_.G.buildings[0];return T_.WORLD.home===k&&b.type==='bell'&&b.c===T_.BELL.c&&b.r===T_.BELL.r&&!T_.isWaterPx(b.c*40+20,b.r*40+20);});return ok;
  });
  const f=Object.keys(r).filter(k=>!r[k]);if(f.length||err.length)bad++;console.log(w+'×'+h,f.length?'НЕ ПРОШЛО: '+f:'ок',err.join(' | '));
}));
await b.close();process.exit(bad?1:0);
