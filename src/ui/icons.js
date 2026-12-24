/* ---------- векторные иконки 32×32: один набор на весь интерфейс ---------- */
const svgI=(b,vb)=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+(vb||'0 0 32 32')+'">'+b+'</svg>');
const pt=(d,f,x)=>'<path d="'+d+'" fill="'+f+'"'+(x||'')+'/>',ln=(d,c,w)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>',ci=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>',el_=(x,y,a,b,f,t)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'"'+(t?' transform="rotate('+t+' '+x+' '+y+')"':'')+'/>';
const person=(a,b,s)=>ci(16,10,6,s)+pt('M4 29c0-7 5-11 12-11s12 4 12 11z',a)+pt('M16 18c7 0 12 4 12 11H16z',b);
const lilyS=(c,d)=>ln('M16 30V14',"#5fae5a",2.4)+ln('M16 15C10 15 5 12 3 6M16 15c6 0 11-3 13-9M16 15C12 12 9 8 10 3M16 15c4-3 7-7 6-12',c,3)+ln('M16 15V4M16 15C8 18 4 17 2 14M16 15c8 3 12 2 14-1',d,1.6)+ci(16,15,2.4,'#eaf4ff');
const ICON={
  wood:svgI(pt('M3 13l19-7 7 5-19 8z','#c58a50')+pt('M3 13v8l7 6v-8z','#8a5630')+pt('M10 19l19-8v8l-19 8z','#a86c3c')+el_(6.5,20,3.4,5,'#eec88f',-28)+el_(6.5,20,1.6,2.6,'#c58a50',-28)),
  stone:svgI(pt('M4 21l5-12 10-4 9 9 1 9-9 5H8z','#97a4b1')+pt('M9 9l10-4 9 9-9 2z','#cdd6de')+pt('M4 21l5-12 10 7 1 12H8z','#aeb9c4')+pt('M19 16l9-2 1 9-9 5z','#76838f')),
  food:svgI(ln('M16 30V10',"#c98d2b",2.4)+[[16,6,0],[11,11,-32],[21,11,32],[11,17,-32],[21,17,32],[11,23,-32],[21,23,32]].map(q=>el_(q[0],q[1],3,5,q[0]===16?'#ffdc7a':q[0]<16?'#f6c24d':'#e5a332',q[2])).join('')),
  coin:svgI(ci(16,17,12.5,'#b9791b')+ci(16,15,12.5,'#ffcb47')+ci(16,15,9,'#f0ab2c')+pt('M16 8.5l2 4.2 4.6.6-3.4 3.2.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.4-3.2 4.6-.6z','#fff0b4')),
  lily:svgI(lilyS('#5a9bf5','#a9d0ff')),
  amber:svgI(pt('M16 3l9 7 3 10-8 9H11l-7-8 3-11z','#ff9d1e')+pt('M16 3l9 7-6 8-10-4z','#ffd071')+pt('M19 18l9 2-8 9z','#c96f0c')+ln('M13 19l4 3M15 18v5M13 23l4-2','#6b3606',1.4)),
  obsid:svgI(pt('M14 2l10 9 3 14-12 5L4 21l3-12z','#2f2747')+pt('M14 2l10 9-9 7-8-9z','#6f5bd0')+pt('M15 18l12 7-12 5z','#1b1530')+pt('M14 2l3 9-2 7-8-9z','#a797ff')),
  glow:svgI('<rect x="13" y="15" width="6" height="14" rx="3" fill="#e6efdf"/>'+pt('M3 17C4 8 10 3 16 3s12 5 13 14c-6 3-20 3-26 0z','#3fd0b4')+pt('M6 12c2-5 6-8 10-8-3 3-5 7-5 13-3 0-6 0-8-1z','#8ff6df')+ci(20,10,2,'#eafff8')+ci(24,14,1.500,'#eafff8')+ci(15,8,1.500,'#eafff8')),
  cryst:svgI(pt('M12 3l6 5v18l-6 4-6-4V8z','#b79bff')+pt('M12 3l6 5-6 5-6-5z','#efe8ff')+pt('M12 13l6-5v18l-6 4z','#8f70e6')+pt('M22 13l5 4v9l-5 3-4-3v-9z','#8fd6ff')+pt('M22 13l5 4-5 3-4-3z','#e0f6ff')),
  pop:svgI(person('#4f8fd8','#3b73b8','#f6cfa6')),
  popd:svgI(pt('M8 8L5 1l8 4zM24 8l3-7-8 4z','#d9c7ff')+person('#7a49c2','#5d34a0','#b79be6')+ci(13.6,10,1.3,'#ffe45c')+ci(18.4,10,1.3,'#ffe45c')),
  soul:svgI(pt('M16 2c8 0 11 6 11 13v14l-4-3-3.500 3-3.500-3-3.500 3-3.500-3-4 3V15C5 8 8 2 16 2z','#b79be6')+pt('M16 2c8 0 11 6 11 13v14l-4-3-3.500 3-3.500-3z','#9474cf')+ci(12,13,2.2,'#2a1840')+ci(20,13,2.2,'#2a1840')+el_(16,19,2,2.800,'#2a1840'))
};
const flameS=pt('M16 2c2 6 9 9 9 17a9 9 0 01-18 0c0-4 2-6 4-8 0 3 1 4 2 4 2-4 0-8 3-13z','#ff8a2a')+pt('M16 14c1 4 5 5 5 9a5 5 0 01-10 0c0-3 3-4 5-9z','#ffd65c');
const UICON={
  vacc:svgI(ln('M6 26l8-8','#dfe6ee',2.4)+pt('M12 14l6 6 8-8-6-6z','#d9f2ff')+pt('M12 14l6 6 4-4-6-6z','#a06ae0')+ln('M21 5l6 6M24 8l4-4M9 17l6 6','#97a4b1',2.6)+ci(7,25,1.6,'#c69bff')),
  edge:svgI(ln('M4 28L18 14','#c58a50',3)+pt('M15 11L29 3l-7 15-3-1-3-3z','#6f5bd0')+pt('M29 3l-7 15-3-1z','#2f2747')+ln('M3 23l6 6','#dfe6ee',2.4)),
  lens:svgI(ln('M20 20l9 9','#c58a50',4)+ci(13,13,10.5,'#8f70e6')+ci(13,13,8,'#d9f2ff')+ln('M8 13a5 5 0 015-5','#fff',2.2)),
  mend:svgI(pt('M11 3h10v3h-2v6l7 11c2 3 0 6-3 6H9c-3 0-5-3-3-6l7-11V6h-2z','#dfe6ee')+pt('M10 19h12l4 6c1 2 0 3-2 3H8c-2 0-3-1-2-3z','#3fd0b4')+ci(14,24,1.600,'#eafff8')+ci(19,22.500,1.200,'#eafff8')),
  ward:svgI(ln('M8 3c0 7 3 9 8 9s8-2 8-9','#d9c9a0',2.2)+pt('M16 11l8 6-3 11H11L8 17z','#ff9d1e')+pt('M16 11l8 6-8 4-8-4z','#ffd071')+ci(16,22,2,'#6b3606')),
  fire:svgI(ln('M5 27L21 11','#c58a50',3)+ln('M4 23v5h5','#dfe6ee',2.500)+'<g transform="translate(13 0) scale(.6)">'+flameS+'</g>'),
  armor:svgI(pt('M16 2l12 4v9c0 8-5 13-12 15C9 28 4 23 4 15V6z','#5b8fd0')+pt('M16 2l12 4v9c0 8-5 13-12 15z','#3f6fae')+pt('M16 8v16M9 14h14','none',' stroke="#e8f1fb" stroke-width="3.500" stroke-linecap="round"')),
  sight:svgI(pt('M2 16C6 9 11 6 16 6s10 3 14 10c-4 7-9 10-14 10S6 23 2 16z','#f3ead6')+ci(16,16,6.500,'#e29a2e')+ci(16,16,3.200,'#1c222b')+ci(18,14,1.300,'#fff')),
  stonewall:svgI('<rect x="2" y="9" width="28" height="19" rx="2" fill="#6f7c88"/><g fill="#b3bec8"><rect x="4" y="11" width="11" height="4.500" rx="1"/><rect x="17" y="11" width="11" height="4.500" rx="1"/><rect x="4" y="17" width="6" height="4.500" rx="1"/><rect x="12" y="17" width="9" height="4.500" rx="1"/><rect x="23" y="17" width="5" height="4.500" rx="1"/><rect x="4" y="23" width="11" height="3.500" rx="1"/><rect x="17" y="23" width="11" height="3.500" rx="1"/><rect x="2" y="4" width="6" height="6" rx="1"/><rect x="13" y="4" width="6" height="6" rx="1"/><rect x="24" y="4" width="6" height="6" rx="1"/></g>'),
  tools:svgI(ln('M7 28L22 9','#b07a45',3.400)+ln('M25 28L10 9','#94623a',3.400)+pt('M4 13C5 7 10 4 15 5l-2 5c-3 0-5 1-9 3z','#cdd6de')+pt('M17 4c6-1 10 2 12 8-3 0-6 0-9-3z','#aeb9c4')),
  rapid:svgI([0,8,16].map((y,i)=>ln('M'+(3+i*2)+' '+(8+y)+'h19','#c58a50',2.400)+pt('M'+(22+i*2)+' '+(4+y)+'l7 4-7 4z','#dfe6ee')).join('')),
  fishing:svgI(pt('M2 16c5-8 14-9 20-3l7-5v16l-7-5c-6 6-15 5-20-3z','#4fa3d8')+pt('M2 16c5 8 14 9 20 3l7 5V16z','#3882b5')+ci(9,14.500,1.800,'#10202c')+ln('M14 11c2 3 2 7 0 10','#bfe3f7',1.600)),
  elixir:svgI(pt('M12 3h8v3h-1v7l8 12c1 2 0 4-2 4H7c-2 0-3-2-2-4l8-12V6h-1z','#dfe6ee')+pt('M9.500 20h13l3.500 5.500c.6 1.200 0 2-1.200 2H7.200c-1.200 0-1.800-.8-1.200-2z','#8a4fe0')+ci(13,24,1.500,'#d5b8ff')+ci(18,22.500,1.100,'#d5b8ff')),
  lilyburn:svgI(flameS+'<g transform="translate(8 9) scale(.5)">'+lilyS('#5a9bf5','#d3e7ff')+'</g>')
};
const APICON=svgI(ln('M16 3v5','#cdd6de',2.400)+ci(16,3.500,2,'#ffb63d')+'<rect x="5" y="8" width="22" height="17" rx="5" fill="#aeb9c4"/><rect x="8.500" y="12" width="15" height="7" rx="3.500" fill="#18222b"/>'+ci(12.800,15.500,1.800,'#7df0a8')+ci(19.200,15.500,1.800,'#7df0a8'));
const sunS=ci(16,16,7,'#ffcb47')+ln('M16 2v4M16 26v4M2 16h4M26 16h4M6 6l3 3M23 23l3 3M26 6l-3 3M9 23l-3 3','#ffcb47',2.600);
const snowS=ln('M16 3v26M5 9.500l22 13M27 9.500l-22 13M12 5l4 4 4-4M12 27l4-4 4 4','#bfe0ff',2.400);
const HOWI={
  day:svgI(sunS),night:svgI(pt('M21 3a13 13 0 108 21A14 14 0 0121 3z','#cfd9ff')+ci(26,9,1.200,'#fff')+ci(22,15,.900,'#fff')),
  fog:svgI(ln('M4 10h17M9 16h19M4 22h20M12 28h14M25 10h2','#a9bccb',3.200)),
  hill:svgI(pt('M1 24C5 14 9 11 14 11s8 5 10 9 4 5 7 5v3H1z','#6fae4a')+pt('M9 9a5 5 0 019-3 4 4 0 016 4 3 3 0 01-1 6H10a4 4 0 01-1-7z','#dbe6ef')+ln('M12 19l-1 3M17 19l-1 3M22 19l-1 3','#59a6e0',2)),
  autumn:svgI(pt('M16 2l3 6 5-2-1 6 6 1-4 5 2 4-7 1-3 1v6h-2v-6l-3-1-7-1 2-4-4-5 6-1-1-6 5 2z','#e07a28')+ln('M16 28V10M16 19l6-5M16 19l-6-5','#a84c16',1.500)),
  winter:svgI(snowS),fish:UICON.fishing,axe:UICON.tools,
  touch:svgI(pt('M13 4a2.500 2.500 0 015 0v10l7 2c2 .6 3 2 2.600 4L26 29H14L6 19c-1-1.600.8-3.600 2.600-2.600L13 19z','#f6cfa6')+ln('M9 9a7 7 0 0113 0','#ffb63d',2.200))
};
const ACH_SVG={first_dawn:svgI('<path d="M2 22h28" stroke="#c58a50" stroke-width="3"/>'+pt('M7 21a9 9 0 0118 0z','#ffcb47')+ln('M16 5v4M5 10l3 3M27 10l-3 3','#ffcb47',2.600)+pt('M2 24h28v5H2z','#6fae4a')),winter_is_coming:HOWI.winter,
  monster_storm:svgI(ln('M6 5l17 18M26 5L9 23','#dfe6ee',3.400)+ln('M5 21l6 6M27 21l-6 6','#c58a50',3.200)),
  knowledge_power:svgI(pt('M3 6c5-2 9-1 13 2v20c-4-3-8-4-13-2z','#f3ead6')+pt('M29 6c-5-2-9-1-13 2v20c4-3 8-4 13-2z','#d8ccb0')+ln('M6 11c3-.8 5-.5 7 .5M6 16c3-.8 5-.5 7 .5M26 11c-3-.8-5-.5-7 .5M26 16c-3-.8-5-.5-7 .5','#8d7f63',1.500)),
  insight:svgI(pt('M16 2a10 10 0 016 18v4H10v-4a10 10 0 016-18z','#ffe08a')+'<rect x="10.500" y="24" width="11" height="6" rx="2" fill="#97a4b1"/>'+ln('M13 14l3 3 3-3M16 17v6','#c98d2b',1.800))};
function achIconHtml(a){let k='';for(const q in ACH)if(ACH[q]===a)k=q;return ACH_SVG[k]?'<img class="ai" alt="" src="'+ACH_SVG[k]+'">':'<div class="ai">★</div>';}
document.querySelectorAll('[data-u]').forEach(e=>{e.src=({snd:svgI(pt('M4 12h6l8-7v22l-8-7H4z','#f4ead6')+ln('M22 11c2 3 2 7 0 10M26 8c3.500 5 3.500 11 0 16','#f4ead6',2.400)),north:svgI(pt('M16 3l5.500 13h-11z','#ff6a4d')+pt('M16 29l5.500-13h-11z','#f4ead6')),home:svgI(ci(16,16,4,'#ffb63d')+ln('M16 3v6M16 23v6M3 16h6M23 16h6','#f4ead6',2.600)+'<circle cx="16" cy="16" r="9.500" fill="none" stroke="#f4ead6" stroke-width="2.400"/>'),gear:svgI('<path d="M16 5.500l2 0 .8 3.200 2.300 1 2.800-1.700 2.400 2.400-1.700 2.800 1 2.300 3.200.8v3.400l-3.200.8-1 2.300 1.700 2.800-2.400 2.400-2.800-1.700-2.300 1-.8 3.200h-3.400l-.8-3.200-2.300-1-2.800 1.700-2.400-2.400 1.700-2.800-1-2.300-3.200-.8v-3.400l3.200-.8 1-2.300-1.700-2.800 2.400-2.400 2.800 1.700 2.300-1 .8-3.200z" fill="#f4ead6" transform="translate(-.8 -2)"/>'+ci(16,15.800,4.300,'#1b2630')),menu:svgI(ln('M6 9h20M6 16h20M6 23h20','#f4ead6',3.200))})[e.dataset.u];});
