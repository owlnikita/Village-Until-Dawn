/* ====================== ЗЕМЛЯ, ВОДА, РАСТИТЕЛЬНОСТЬ ====================== */
const HSUB=4,HM=LM_M,HW=LM_W*HSUB+1,HH=LM_H*HSUB+1,HILL_H=.95;   /* сетка высот: 4 узла на клетку, с полями вокруг карты */
const hgt=new Float32Array(HW*HH);
function heightAt(x,z){   /* в клетках */
  let u=(x+HM)*HSUB,v=(z+HM)*HSUB;u=u<0?0:u>HW-1.001?HW-1.001:u;v=v<0?0:v>HH-1.001?HH-1.001:v;
  const i=u|0,j=v|0,a=u-i,b=v-j,o=j*HW+i;return (hgt[o]*(1-a)+hgt[o+1]*a)*(1-b)+(hgt[o+HW]*(1-a)+hgt[o+HW+1]*a)*b;
}
const hPx=(x,y)=>heightAt(x*U,y*U);
function groundPx(x,y){const h=hPx(x,y);return h<-.13?-.13:h;}   /* ходят по дну брода, но не ниже воды */
const TN=(()=>{const r=mulberry(91),n=64,a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=r();return (x,y)=>{x=((x%n)+n)%n;y=((y%n)+n)%n;const i=x|0,j=y|0,u=x-i,v=y-j,q=(p,k)=>a[(k%n)*n+p%n],uu=u*u*(3-2*u),vv=v*v*(3-2*v);return (q(i,j)*(1-uu)+q(i+1,j)*uu)*(1-vv)+(q(i,j+1)*(1-uu)+q(i+1,j+1)*uu)*vv;};})();
function buildHeights(){
  const raw=new Float32Array(HW*HH),cl=(v,a,b)=>v<a?a:v>b?b:v;
  /* расстояние от точки до ближайшей клетки данного вида среди соседей */
  const near=(x,z,test)=>{let best=9;const c0=Math.floor(x),r0=Math.floor(z);for(let r=r0-1;r<=r0+1;r++)for(let c=c0-1;c<=c0+1;c++){const cc=cl(c,0,COLS-1),rr=cl(r,0,ROWS-1);if(!test(rr,cc))continue;/* река продолжается за край карты */const dx=Math.max(c-x,0,x-c-1),dz=Math.max(r-z,0,z-r-1),d=Math.sqrt(dx*dx+dz*dz);if(d<best)best=d;}return best;};
  for(let j=0;j<HH;j++)for(let i=0;i<HW;i++){
    const x=i/HSUB-HM,z=j/HSUB-HM,out=x<-1||z<-1||x>COLS+1||z>ROWS+1;
    let h=(TN(x*.23,z*.23)-.5)*.10+(TN(x*.7+9,z*.7)-.5)*.03;
    const n=TN(x*1.6+20,z*1.6);
    if(!out||true){
      const dh=out?9:near(x,z,(r,c)=>hill[r][c]&&!ramp[r][c]);
      if(dh<.08+.2*n)h=HILL_H+(TN(x*.5,z*.5+40)-.5)*.08;
      const c=Math.floor(x),r=Math.floor(z);
      if(c>=0&&r>=0&&c<COLS&&r<ROWS&&ramp[r][c]){const d=rdir[r][c],t=(x-c-.5)*d[0]+(z-r-.5)*d[1];h=HILL_H*cl(.5-t*1.0,0,1);}
      const dw=near(x,z,(r2,c2)=>waterT[r2][c2]>0);
      if(dw<.02){   /* внутри русла: глубина растёт от берега */
        const deep=near(x,z,(r2,c2)=>waterT[r2][c2]===0),ford=near(x,z,(r2,c2)=>waterT[r2][c2]===2)<.3;
        h=ford?-.20+.05*n:-(.14+.34*cl(deep*1.15+n*.12,0,1));
      }
    }
    raw[j*HW+i]=h;
  }
  /* сглаживание: органичные склоны вместо ступенек сетки */
  let a=raw,b=hgt;
  for(let k=0;k<2;k++){
    for(let j=0;j<HH;j++)for(let i=0;i<HW;i++){const l=i?i-1:0,r=i<HW-1?i+1:i,u=(j?j-1:0)*HW,d=(j<HH-1?j+1:j)*HW,m=j*HW;b[m+i]=(a[m+i]*4+(a[m+l]+a[m+r]+a[u+i]+a[d+i])*2+a[u+l]+a[u+r]+a[d+l]+a[d+r])/16;}
    if(k===0)raw.set(b);
  }
}
let zoneTex=null,zone2Tex=null,dirtTex=null;
const ZS=4,ZW=LM_W*ZS,ZH=LM_H*ZS,zone=new Uint8Array(ZW*ZH*4),zone2=new Uint8Array(ZW*ZH*4),dirt=new Uint8Array(ZW*ZH);
function blurZ(src,st,off,n){const t=new Float32Array(ZW*ZH);for(let k=0;k<n;k++){for(let y=0;y<ZH;y++)for(let x=0;x<ZW;x++){let s=0,c=0;for(let q=-2;q<=2;q++){const xx=x+q;if(xx<0||xx>=ZW)continue;s+=src[(y*ZW+xx)*st+off];c++;}t[y*ZW+x]=s/c;}for(let y=0;y<ZH;y++)for(let x=0;x<ZW;x++){let s=0,c=0;for(let q=-2;q<=2;q++){const yy=y+q;if(yy<0||yy>=ZH)continue;s+=t[yy*ZW+x];c++;}src[(y*ZW+x)*st+off]=s/c;}}}
function buildZone(){
  for(let y=0;y<ZH;y++)for(let x=0;x<ZW;x++){
    const c=clamp(Math.floor((x+.5)/ZS-LM_M),0,COLS-1),r=clamp(Math.floor((y+.5)/ZS-LM_M),0,ROWS-1),o=(y*ZW+x)*4;
    zone[o]=taiga[r][c]?255:0;zone[o+1]=forestB[r][c]?255:0;zone[o+2]=ramp[r][c]?255:0;zone[o+3]=biome[r][c]===1?255:biome[r][c]===2?0:128;zone2[o]=biome[r][c]===4?255:0;zone2[o+1]=biome[r][c]===5?255:0;zone2[o+2]=biome[r][c]===6?255:0;
  }
  blurZ(zone,4,0,2);blurZ(zone,4,1,3);blurZ(zone,4,2,1);if(biomeSAT[1]||biomeSAT[2])blurZ(zone,4,3,2);for(let k=0;k<3;k++)if(biomeSAT[4+k])blurZ(zone2,4,k,2);
  if(!zone2Tex)zone2Tex=tex2(TEX_UNIT.uZone2,ZW,ZH,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,zone2,1);
  else{gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uZone2);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,ZW,ZH,gl.RGBA,gl.UNSIGNED_BYTE,zone2);}
  if(!zoneTex)zoneTex=tex2(TEX_UNIT.uZone,ZW,ZH,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,zone,1);
  else{gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uZone);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,ZW,ZH,gl.RGBA,gl.UNSIGNED_BYTE,zone);}
}
/* утоптанная земля вокруг построек и тропинки к колоколу */
let dirtSig='';
function buildDirt(){
  const sig=mapVer+':'+navVer+':'+G.buildings.length+':'+G.buildings.reduce((a,b)=>a+b.c*31+b.r*17,0);if(sig===dirtSig)return;dirtSig=sig;
  dirt.fill(0);
  const spot=(x,z,rad,v)=>{const x0=Math.max(0,Math.floor((x-rad+LM_M)*ZS)),x1=Math.min(ZW-1,Math.ceil((x+rad+LM_M)*ZS)),y0=Math.max(0,Math.floor((z-rad+LM_M)*ZS)),y1=Math.min(ZH-1,Math.ceil((z+rad+LM_M)*ZS));
    for(let y=y0;y<=y1;y++)for(let q=x0;q<=x1;q++){const d=Math.hypot((q+.5)/ZS-LM_M-x,(y+.5)/ZS-LM_M-z)/rad;if(d<1){const w=v*Math.min(1,(1-d)*2.2),o=y*ZW+q;if(w>dirt[o])dirt[o]=w;}}};
  const bx=BELL.c+.5,bz=BELL.r+.5;
  spot(bx,bz,2.3,200);
  G.buildings.forEach(b=>{
    const n=bs(b),x=b.c+n/2,z=b.r+n/2;
    if(b.type==='wall'){spot(x,z,.5,120);return;}
    spot(x,z+.1,n*.5+.35,b.type==='farm'?235:215);
    if(b.type==='bell'||Math.hypot(x-bx,z-bz)>11)return;
    let px=x,pz=z+n*.5;const len=Math.hypot(px-bx,pz-bz),st=Math.ceil(len*4),ph=b.id*1.7;
    for(let i=0;i<=st;i++){const t=i/st,k=Math.sin(t*3.14)*.28*Math.sin(t*5+ph),qx=px+(bx-px)*t+k*(pz-bz)/Math.max(1,len),qz=pz+(bz-pz)*t-k*(px-bx)/Math.max(1,len);if(waterDepthAt(qx,qz)<.02)spot(qx,qz,.34,190);}
  });
  if(!dirtTex)dirtTex=tex2(TEX_UNIT.uDirt,ZW,ZH,gl.R8,gl.RED,gl.UNSIGNED_BYTE,dirt,1);
  else{gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uDirt);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,ZW,ZH,gl.RED,gl.UNSIGNED_BYTE,dirt);}
}
const WATER_Y=-.12;
function waterDepthAt(x,z){return Math.max(0,WATER_Y-heightAt(x,z));}
/* ---------- куски земли ---------- */
const CK=8,CX=LM_W/CK,CZ=Math.ceil(LM_H/CK),chunks=[];
let terrVB=null,terrIB=null,terrLOD=null,waterG=null;
function buildTerrainMesh(){
  const vs=new ArrayBuffer(HW*HH*16),f=new Float32Array(vs),b=new Int8Array(vs);
  for(let j=0;j<HH;j++)for(let i=0;i<HW;i++){
    const o=j*HW+i,l=hgt[i?o-1:o],r=hgt[i<HW-1?o+1:o],u=hgt[j?o-HW:o],d=hgt[j<HH-1?o+HW:o],n=v3norm([(l-r)*HSUB/2,1,(u-d)*HSUB/2]);
    f[o*4]=i/HSUB-HM;f[o*4+1]=hgt[o];f[o*4+2]=j/HSUB-HM;for(let k=0;k<3;k++)b[o*16+12+k]=n[k]*127;
  }
  if(!terrVB){terrVB=gl.createBuffer();terrIB=gl.createBuffer();}
  gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,terrVB);gl.bufferData(gl.ARRAY_BUFFER,vs,gl.STATIC_DRAW);
  if(!chunks.length){
    /* индексы одного куска, вершины сдвигаем указателем */
    const mk=st=>{const a=[],n=CK*HSUB;for(let y=0;y<n;y+=st)for(let x=0;x<n;x+=st){const p=y*HW+x,q=p+st,r=p+st*HW,s=r+st;if((x/st+y/st)%2)a.push(p,r,q,q,r,s);else a.push(p,r,s,p,s,q);}return a;};
    const A=mk(1),B2=mk(2);terrLOD=[{o:0,n:A.length},{o:A.length*2,n:B2.length}];
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,terrIB);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(A.concat(B2)),gl.STATIC_DRAW);
    for(let z=0;z<CZ;z++)for(let x=0;x<CX;x++){
      if((z+1)*CK>LM_H)continue;
      const v=gl.createVertexArray(),s=(z*CK*HSUB*HW+x*CK*HSUB)*16;gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,terrVB);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,terrIB);
      gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,s);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,16,s+12);
      chunks.push({vao:v,x:x*CK-HM,z:z*CK-HM,vis:false,dec:null});
    }
    gl.bindVertexArray(null);
  }
  /* вода: треугольники той же сетки там, где дно ниже уровня воды */
  const wv=[],wi=[],id=new Int32Array(HW*HH).fill(-1),vtx=o=>{if(id[o]<0){id[o]=wv.length/4;wv.push((o%HW)/HSUB-HM,WATER_Y,((o/HW)|0)/HSUB-HM,WATER_Y-hgt[o]);}return id[o];};
  for(let j=0;j<HH-1;j++)for(let i=0;i<HW-1;i++){const o=j*HW+i;if(Math.min(hgt[o],hgt[o+1],hgt[o+HW],hgt[o+HW+1])<WATER_Y+.02){const a=vtx(o),b2=vtx(o+1),c=vtx(o+HW),d=vtx(o+HW+1);wi.push(a,c,b2,b2,c,d);}}
  if(!waterG){waterG={vao:gl.createVertexArray(),v:gl.createBuffer(),i:gl.createBuffer(),n:0};}
  gl.bindVertexArray(waterG.vao);gl.bindBuffer(gl.ARRAY_BUFFER,waterG.v);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(wv),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,waterG.i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(wi),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);waterG.n=wi.length;gl.bindVertexArray(null);
}
/* ---------- растительность: готовые экземпляры лежат по кускам, в кадр копируются блоками ----------
   dec — деревья и камни (меняются при рубке), gx — трава и мелочи биомов (один раз на карту), fx — цветы (по ходу сезона).
   det = gx + fx без занятых постройками клеток: при стройке и разрушении пересобираются только задетые куски. */
let GSINK=0,GKEY=0,OCC=new Set();
let terrVer=-1,decVer=-1,decSig='';
const TREE_TINT=[[.40,.66,.24],[.34,.60,.24],[.46,.70,.26],[.38,.62,.30]],PINE_TINT=[[.24,.50,.30],[.21,.45,.29],[.27,.53,.29]];
function chunkOf(x,z){const i=clamp(Math.floor((x+HM)/CK),0,CX-1),j=clamp(Math.floor((z+HM)/CK),0,CZ-1);return chunks[j*CX+i]||chunks[chunks.length-1];}
const SANDR_=[.93,.70,.45],ASHR=[.36,.31,.32],CRYR=[.80,.78,1.0],ROCKT={1:SANDR_,4:ASHR,6:CRYR},SHT=[[.92,.36,.52],[.42,.62,.95],[.78,.48,.95],[.30,.80,.72]],CRT=[[.80,.62,1],[.60,.86,1],[1,.70,.92]],SANDR=SANDR_,SWT=[[.42,.52,.26],[.36,.47,.26],[.47,.52,.24]],PALMT=[[.46,.72,.28],[.40,.66,.26]];
function decPut(ch,mesh,x,y,z,ry,s,tint,sy,sway,small,ov){
  let g=ch.dec;if(small){g=GSINK?ch.fx:ch.gx;(ch[GSINK?'fk':'gk'][mesh]||(ch[GSINK?'fk':'gk'][mesh]=[])).push(GKEY);}
  let a=g[mesh];if(!a)a=g[mesh]=[];
  a.push(x,y,z,ry,s,0,0,0,tint[0],tint[1],tint[2],0,ov||0,0,sy,sway);
}
const WHITE=[1,1,1];
/* мелочи биомов: кости и сухие кусты на песке, камыш, кувшинки и светящиеся грибы в болоте */
function biomeDecor(c,r,occ){
  if(occ.has(r*COLS+c)||ramp[r][c])return;const q=mulberry(r*613+c*97+5),v=q(),x=c+.2+q()*.6,z=r+.2+q()*.6,a=q()*6.28,w=waterT[r][c],b=biome[r][c],ch=chunkOf(x,z);
  if(b===2&&w===2){if(v<.5)decPut(ch,'lilypad',x,WATER_Y+.015,z,a,.9+q()*.5,WHITE,1,0,true);else if(v<.72)decPut(ch,'reed',x,WATER_Y-.06,z,a,1.1,WHITE,1,.5,true);return;}
  if(w||decor[r][c]===2)return;const y=heightAt(x,z)-.01;
  if(b===2){let nw=false;for(const d of [[1,0],[-1,0],[0,1],[0,-1]])if(r+d[1]>=0&&r+d[1]<ROWS&&waterT[r+d[1]][c+d[0]])nw=true;
    if(nw&&v<.65)decPut(ch,'reed',x,y,z,a,1+q()*.4,WHITE,1,.5,true);else if(v>.86)decPut(ch,'glowshroom',x,y,z,a,.9+q()*.5,WHITE,1,0,true);}
  else if(b===4){if(v<.05&&!decor[r][c])decPut(ch,'vent',x,y,z,a,.9+q()*.4,WHITE,1,0,true);else if(v>.93)decPut(ch,'rockC',x,y,z,a,.5+q()*.4,ASHR,1,0,true,.75);}
  else if(b===5){if(v<.16)decPut(ch,'glowshroom',x,y,z,a,.9+q()*.7,WHITE,1,0,true);else if(v>.93)decPut(ch,'bigshroom2',x,y,z,a,.26+q()*.14,SHT[Math.floor(q()*4)],1,0,true);}
  else if(b===6){if(v<.10)decPut(ch,'gem2',x,y,z,a,.28+q()*.22,CRT[Math.floor(q()*3)],1,0,true);}
  else if(oasis[r][c]){if(v<.35)decPut(ch,'reed',x,y,z,a,1.1,WHITE,1,.5,true);}
  else if(v<.022&&!decor[r][c])decPut(ch,'bones',x,y,z,a,1.1,WHITE,1,0,true);
}
const DECREF=new Map();   /* клетка -> место в массиве куска, чтобы дерево могло вздрогнуть от удара */
function buildDecor(){
  chunks.forEach(c=>{c.dec={};});DECREF.clear();
  DECOR.forEach(o=>{
    const r=mulberry(o.r*977+o.c*131+7),rk=o.rock;
    if(o.d===2){
      if(rk&&rk.gem)return;   /* кристалл-исполин рисует drawGiants */
      const w=rk?rk.w:1,h=rk?rk.h:1,x=o.c+w/2,z=o.r+h/2,ch=chunkOf(x,z),y=heightAt(x,z)-.03,key=o.r*COLS+o.c;
      let m,s;if(w*h>=4){m='mount'+'ABC'[Math.floor(r()*3)];s=Math.min(w,h)*.5+.05;if(w!==h)s+=.12;}else if(w*h===2){m='rock'+'DE'[Math.floor(r()*2)];s=1.75;}else{m='rock'+'ABCDE'[Math.floor(r()*5)];s=1.05+r()*.35;}
      const sd=ROCKT[biome[o.r][o.c]],ov=sd?.75:0;decPut(ch,m,x,y,z,r()*6.28,s,sd?sd:m[0]==='m'?[.55,.62,.45]:WHITE,1,0,false,ov);DECREF.set(key,[ch,m,ch.dec[m].length-16]);
      const extra=w*h>=2?2+Math.floor(r()*3):(r()<.4?1:0);for(let i=0;i<extra;i++){const a=r()*6.28,qx=x+Math.cos(a)*w*.46,qz=z+Math.sin(a)*h*.46;decPut(ch,'rock'+'ABC'[Math.floor(r()*3)],qx,heightAt(qx,qz)-.02,qz,r()*6.28,.45+r()*.4,sd||WHITE,1,0,false,ov);}
      return;
    }
    const x=o.c+.5+(r()-.5)*.3,z=o.r+.55+(r()-.5)*.25,ch=chunkOf(x,z),y=heightAt(x,z)-.02;let m,s,t,sw;
    if(o.d===3){const v=r();m='pine';s=.95+r()*.45;t=PINE_TINT[Math.floor(v*3)];sw=-.05;}
    else if(o.d===4){m=o.v<.6?'cactus':'cactus2';s=.8+r()*.4;t=WHITE;sw=0;}
    else if(o.d===5){m='palm';s=.95+r()*.35;t=PALMT[Math.floor(r()*2)];sw=-.05;}
    else if(o.d===6){m=o.v<.8?'swamptree':'deadtree';s=.9+r()*.35;t=SWT[Math.floor(r()*3)];sw=-.03;}
    else if(o.d===7){m=o.v<.7?'ashtree':'ashtree2';s=.95+r()*.4;t=WHITE;sw=0;}
    else if(o.d===8){m=o.v<.6?'bigshroom':'bigshroom2';s=.85+r()*.5;t=SHT[Math.floor(r()*4)];sw=-.02;}
    else if(o.d===9){m=o.v<.6?'gem':'gem2';s=.8+r()*.5;t=CRT[Math.floor(r()*3)];sw=0;}
    else{const v=o.v;m=v<.34?'oak':v<.6?'oak2':v<.76?'birch':v<.9?'oakk':'pine';s=(m==='pine'?1:m==='oakk'?1.05:.95)+r()*.3;t=m==='pine'?PINE_TINT[1]:m==='birch'?[.55,.74,.30]:TREE_TINT[Math.floor(r()*4)];sw=m==='pine'?-.05:.05;}
    decPut(ch,m,x,y,z,r()*6.28,s,t,.92+r()*.2,sw);DECREF.set(o.r*COLS+o.c,[ch,m,ch.dec[m].length-16]);
    if(forestB[o.r][o.c]&&r()<.35){const a=r()*6.28,qx=o.c+.5+Math.cos(a)*.42,qz=o.r+.5+Math.sin(a)*.42;decPut(ch,o.d===3?'pine':'bush',qx,heightAt(qx,qz)-.01,qz,r()*6.28,o.d===3?.45:.75+r()*.3,o.d===3?PINE_TINT[2]:TREE_TINT[1],1,o.d===3?-.05:.05);}
  });
  decEdge();chunks.forEach(c=>{for(const k in c.dec)c.dec[k]=new Float32Array(c.dec[k]);});
}
function buildGrass(){
  chunks.forEach(c=>{c.gx={};c.gk={};});GSINK=0;const occ=NOOCC;
  /* трава: пучки по лугу, без пучков в воде и на площади */
  const gr=mulberry(G.seed^0x51f1);
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    GKEY=r*COLS+c;const n=1+Math.floor(gr()*3);
    for(let i=0;i<n;i++){const x=c+gr(),z=r+gr(),a=gr(),b=gr();if(waterT[r][c]||occ.has(r*COLS+c)||hyp(x-BELL.c-.5,z-BELL.r-.5)<2||ramp[r][c]||(taiga[r][c]&&a>.35))continue;const bm=biome[r][c];if(bm===1&&a>(oasis[r][c]?.8:.16)||bm===4&&a>.10||bm===6&&a>.30)continue;const y=heightAt(x,z);if(y<-.05)continue;decPut(chunkOf(x,z),'grass',x,y-.01,z,a*6.28,(.8+b*.6)*(bm===2?1.25:1),bm===1&&!oasis[r][c]?[.78,.66,.36]:bm===2?(b<.5?[.36,.46,.20]:[.46,.52,.24]):bm===4?[.40,.32,.28]:bm===5?(b<.5?[.24,.52,.46]:[.46,.36,.62]):bm===6?[.66,.72,.92]:b<.5?[.42,.66,.25]:[.52,.74,.30],1,.9,true);}
    if(biome[r][c])biomeDecor(c,r,occ);
  }
}
const NOOCC=new Set();
function decEdge(){
  /* прибрежные камни брода */
  waterCells.forEach(w=>{if(waterT[w[1]][w[0]]!==2||biome[w[1]][w[0]])return;const r=mulberry(w[1]*71+w[0]*13);for(let i=0;i<3;i++){const x=w[0]+.15+r()*.7,z=w[1]+.15+r()*.7;decPut(chunkOf(x,z),'rock'+'ABD'[i],x,WATER_Y-.05,z,r()*6.28,.7+r()*.4,WHITE,.5,0);}});
  /* за краем карты: лесная стена, тонущая в тумане */
  const er=mulberry(G.seed^0x7711);
  for(let i=0,n=COLS>40?640:420;i<n;i++){const sd=er(),x=-LM_M+er()*(COLS+LM_M*2),z=-LM_M+er()*(ROWS+LM_M*2);void sd;if(x>-.4&&z>-.4&&x<COLS+.4&&z<ROWS+.4)continue;const d=Math.max(-x,x-COLS,-z,z-ROWS);if(d>1.2||heightAt(x,z)<-.05)continue;const cc=clamp(Math.floor(x),0,COLS-1),rr=clamp(Math.floor(z),0,ROWS-1),tg=inTaiga(cc,rr),bm=biome[rr][cc];
    if(bm){const k=er(),a=er()*6.28;if(bm>3){const n=bm===4?(k<.35?'ashtree':k<.6?'rockD':''):bm===5?'bigshroom':k<.5?'gem':'';if(n)decPut(chunkOf(x,z),n,x,heightAt(x,z)-.02,z,a,1+k*.5,n==='rockD'?ASHR:bm===5?SHT[Math.floor(a)%4]:bm===6?CRT[Math.floor(a)%3]:WHITE,1,0,false,n==='rockD'?.75:0);continue;}if(bm===1){if(k<.3)decPut(chunkOf(x,z),k<.2?'cactus':'rockC',x,heightAt(x,z)-.02,z,a,k<.2?1:1.6,k<.2?WHITE:SANDR,1,0,false,k<.2?0:.75);}else decPut(chunkOf(x,z),k<.85?'swamptree':'deadtree',x,heightAt(x,z)-.02,z,a,1.1+k*.4,SWT[Math.floor(a)%3],1,-.03);continue;}decPut(chunkOf(x,z),tg||er()<.4?'pine':'oak',x,heightAt(x,z)-.02,z,er()*6.28,1+er()*.5,tg?PINE_TINT[0]:TREE_TINT[1],1,tg?-.05:.05);}
}
function occNow(){const o=new Set();G.buildings.forEach(b=>{const n=bs(b);for(let y=0;y<n;y++)for(let x=0;x<n;x++)o.add((b.r+y)*COLS+b.c+x);});return o;}
function fillDet(ch){
  const D=ch.det={},add=(g,ks)=>{for(const m in g){const a=g[m],k=ks[m],n=k.length;let w=0;const o=new Float32Array(a.length);
    for(let i=0;i<n;i++)if(!OCC.has(k[i])){const p=i*16;for(let j=0;j<16;j++)o[w++]=a[p+j];}
    if(!w)continue;const q=o.subarray(0,w);if(D[m]){const z=new Float32Array(D[m].length+w);z.set(D[m]);z.set(q,D[m].length);D[m]=z;}else D[m]=q;}};
  add(ch.gx,ch.gk);add(ch.fx,ch.fk);
}
/* клетки, где постройка появилась или исчезла: обновить только куски вокруг них */
function syncOcc(){
  const o=occNow(),d=new Set(),mark=k=>{const c=k%COLS,r=(k-c)/COLS;for(const x of [0,1])for(const z of [0,1])d.add(chunkOf(c+x,r+z));};
  o.forEach(k=>{if(!OCC.has(k))mark(k);});OCC.forEach(k=>{if(!o.has(k))mark(k);});OCC=o;d.forEach(fillDet);
}
const FL_MODEL={star:'fl_star',cup:'fl_cup',spike:'fl_spike',bells:'fl_spike',blob:'fl_cup',sun:'fl_sun'};
const hexf=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
let flKey='';
function flowerKey(){const s=floraState();return s?s.season+Math.floor(s.p*14):'-';}
function buildFlowers(){
  chunks.forEach(c=>{c.fx={};c.fk={};});GSINK=1;
  flKey=flowerKey();const st=floraState();if(!st)return;
  FLOWERS.forEach(f=>{
    GKEY=f.r*COLS+f.c;
    /* летом цветы раскрываются волнами, осенью вянут и ложатся */
    let g=st.season==='summer'?clamp((st.p*1.35-f.b*.35)*5+.25,0,1):clamp(1-(st.p*1.5-f.w*.6),0,1),dry=st.season==='autumn'?clamp(st.p*1.6-f.w*.4,0,1):0;
    if(g<.08)return;
    const T_=FL_TYPES[f.t],c=hexf(T_.c),k=dry*.8,x=f.x*U,z=f.y*U,y=heightAt(x,z);if(y<-.04)return;
    decPut(chunkOf(x,z),FL_MODEL[T_.head],x,y-.01,z,f.s*6.28*(T_.head==='sun'?.12:1),(T_.head==='sun'?1.15:1.25)*(.75+.4*f.s)*(.35+.65*g),[c[0]*(1-k)+.6*k,c[1]*(1-k)+.48*k,c[2]*(1-k)+.3*k],1-dry*.4,.35,true);
  });
}
function syncTerrain(){
  if(terrVer!==mapVer){terrVer=mapVer;buildHeights();buildTerrainMesh();buildZone();decVer=-1;dirtSig='';buildGrass();flKey='?';}
  const sig=navVer+':'+G.buildings.length;
  if(decVer!==decorVer){decVer=decorVer;buildDecor();}
  if(flKey!==flowerKey()){buildFlowers();OCC=occNow();chunks.forEach(fillDet);decSig=sig;}
  else if(decSig!==sig){decSig=sig;syncOcc();}
  buildDirt();
}
