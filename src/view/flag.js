/* ---------- знамёна в 3D: полотнище с настоящим рисунком игрока колышется на ветру ---------- */
const VS_FLAG=GLSL_HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aT;out vec3 vW;out vec3 vN;out vec4 vS;out vec2 vT;void main(){vW=quake(aP);vN=aN;vT=aT;vS=uSM*vec4(vW,1.);gl_Position=uVP*vec4(vW,1.);}`;
const FS_FLAG=GLSL_HEAD+GLSL_LIGHT+`uniform sampler2D uFlag;in vec2 vT;out vec4 o;void main(){vec4 t=texture(uFlag,vT);if(t.a<.5)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;n=normalize(n+vec3(0.,.55,0.));vec3 c=t.rgb/max(t.a,.01);o=vec4(finish(lit(c*c,n,.10,0.)),1.);}`;
const FLAGS=[],FQ=[];
/* x,y,z — верх древка у полотнища; w,h — размер; ry — куда смотрит древко при безветрии */
function addFlag(x,y,z,w,h,ph,o,old){if(onView(x,z,w+.5))FLAGS.push([x,y,z,w,h,ph||0,o||flagOf(),old?1:0]);}
/* у каждой деревни своё знамя: текстуры держим по подписи; old — истлевшее, с дырами */
const FTEX=new Map();
function flagTexture(o,old){
  const k=flagSig(o)+(old?'!':'');let t=FTEX.get(k);gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uFlag);if(t){gl.bindTexture(gl.TEXTURE_2D,t);return;}
  if(FTEX.size>7){const q=FTEX.keys().next().value;gl.deleteTexture(FTEX.get(q));FTEX.delete(q);}
  const c=document.createElement('canvas'),g=c.getContext('2d');c.width=256;c.height=184;drawFlag(g,o,256,184,true);
  if(old){g.globalCompositeOperation='source-atop';g.fillStyle='rgba(74,70,66,.58)';g.fillRect(0,0,256,184);g.globalCompositeOperation='destination-out';for(let i=0;i<17;i++){const a=i*2.4,u=1-Math.pow((i*37%100)/100,2)*.8;g.beginPath();g.ellipse(256*u,92+Math.sin(a*1.7)*84,7+i*13%19,5+i*7%13,a,0,7);g.fill();}for(let i=0;i<7;i++){g.beginPath();g.moveTo(256,i*28);g.lineTo(170+i*23%60,i*28+10);g.lineTo(256,i*28+17);g.fill();}}
  t=gl.createTexture();FTEX.set(k,t);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);
}
function drawFlags(){
  if(!FLAGS.length)return;const groups=new Map();FLAGS.forEach(f=>{const k=flagSig(f[6])+f[7];if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f);});useProg(PR.flag);gl.disable(gl.CULL_FACE);groups.forEach(drawFlagSet);gl.enable(gl.CULL_FACE);
}
function drawFlagSet(set){
  flagTexture(set[0][6],set[0][7]);FQ.length=0;const N=Q.lvl<1?6:10,g=.35+.65*clamp(WIND.w+WIND.g*.5,0,1);
  /* полотнище держим почти лицом к камере, чтобы герб читался при любом повороте карты */
  const base=cam.a+.32;
  set.forEach(f=>{const [x,y,z,w,h,ph]=f,a=base+.16*Math.sin(NOW*.7+ph),c=Math.cos(a),s=Math.sin(a),P=i=>{const u=i/N,t=NOW*(3.2+2.4*g)+ph-u*5.2,am=.13*w*g*Math.sqrt(u)*(.35+u),d=Math.sin(t)*am,sl=Math.cos(t)*-5.2*am/w,sag=.09*h*u*u*(1.2-g);
      return {x:x+c*u*w*.98-s*-d,z:z-s*u*w*.98+c*d,y:y-sag,n:v3norm([s-c*sl*.8,0,c+s*sl*.8]),u:u};};let p=P(0);
    for(let i=1;i<=N;i++){const q=P(i),V=(k,v)=>FQ.push(k.x,k.y-h*v,k.z,k.n[0],k.n[1],k.n[2],k.u,v);V(p,0);V(p,1);V(q,1);V(p,0);V(q,1);V(q,0);p=q;}});
  drawDyn(DYN.flag,FQ,FQ.length/8,gl.TRIANGLES);STAT.tri+=FQ.length/24;
}
/* древко со знаменем: k — рост */
function flagPole(x,y,z,k,w,o){put(MODELS.flagpole,x,y,z,0,k,STEEL,po({sw:-2}));addFlag(x+.02*k,y+1.90*k,z,w,w*.72,o?0:x*3+z,o);}
const flagRgb=i=>hexf(FCOL[i]);
