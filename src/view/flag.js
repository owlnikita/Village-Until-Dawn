/* ---------- знамёна в 3D: полотнище с настоящим рисунком игрока колышется на ветру ---------- */
const VS_FLAG=GLSL_HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aT;out vec3 vW;out vec3 vN;out vec4 vS;out vec2 vT;void main(){vW=quake(aP);vN=aN;vT=aT;vS=uSM*vec4(vW,1.);gl_Position=uVP*vec4(vW,1.);}`;
const FS_FLAG=GLSL_HEAD+GLSL_LIGHT+`uniform sampler2D uFlag;in vec2 vT;out vec4 o;void main(){vec4 t=texture(uFlag,vT);if(t.a<.5)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;n=normalize(n+vec3(0.,.55,0.));vec3 c=t.rgb/max(t.a,.01);o=vec4(finish(lit(c*c,n,.10,0.)),1.);}`;
const FLAGS=[],FQ=[];let flagTex=null,flagKey='';
/* x,y,z — верх древка у полотнища; w,h — размер; ry — куда смотрит древко при безветрии */
function addFlag(x,y,z,w,h,ph){if(onView(x,z,w+.5))FLAGS.push([x,y,z,w,h,ph||0]);}
function flagTexture(){
  const o=flagOf(),k=flagSig(o);if(k===flagKey&&flagTex)return;flagKey=k;
  const c=document.createElement('canvas');c.width=256;c.height=184;drawFlag(c.getContext('2d'),o,256,184,true);
  if(!flagTex)flagTex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uFlag);gl.bindTexture(gl.TEXTURE_2D,flagTex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);
}
function drawFlags(){
  if(!FLAGS.length)return;flagTexture();FQ.length=0;const N=Q.lvl<1?6:10,g=.35+.65*clamp(WIND.w+WIND.g*.5,0,1);
  /* полотнище держим почти лицом к камере, чтобы герб читался при любом повороте карты */
  const base=cam.a+.32;
  FLAGS.forEach(f=>{const [x,y,z,w,h,ph]=f,a=base+.16*Math.sin(NOW*.7+ph),c=Math.cos(a),s=Math.sin(a),P=i=>{const u=i/N,t=NOW*(3.2+2.4*g)+ph-u*5.2,am=.13*w*g*Math.sqrt(u)*(.35+u),d=Math.sin(t)*am,sl=Math.cos(t)*-5.2*am/w,sag=.09*h*u*u*(1.2-g);
      return {x:x+c*u*w*.98-s*-d,z:z-s*u*w*.98+c*d,y:y-sag,n:v3norm([s-c*sl*.8,0,c+s*sl*.8]),u:u};};let p=P(0);
    for(let i=1;i<=N;i++){const q=P(i),V=(k,v)=>FQ.push(k.x,k.y-h*v,k.z,k.n[0],k.n[1],k.n[2],k.u,v);V(p,0);V(p,1);V(q,1);V(p,0);V(q,1);V(q,0);p=q;}});
  useProg(PR.flag);gl.activeTexture(gl.TEXTURE0+TEX_UNIT.uFlag);gl.bindTexture(gl.TEXTURE_2D,flagTex);gl.disable(gl.CULL_FACE);drawDyn(DYN.flag,FQ,FQ.length/8,gl.TRIANGLES);STAT.tri+=FQ.length/24;gl.enable(gl.CULL_FACE);
}
/* древко со знаменем: k — рост */
function flagPole(x,y,z,k,w){put(MODELS.flagpole,x,y,z,0,k,STEEL,po({sw:-2}));addFlag(x+.02*k,y+1.90*k,z,w,w*.72,x*3+z);}
const flagRgb=i=>hexf(FCOL[i]);
