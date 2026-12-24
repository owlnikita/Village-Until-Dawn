/* ====================== РЕНДЕР: основа WebGL2 ======================
   40 пикселей логики = 1 клетка = 1 единица мира. X = x/40, Z = y/40, Y вверх. */
const canvas=$('c');
const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,depth:true,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:__TEST__});
const VIEW_OK=!!gl;
const U=1/S,HALF_OK=gl&&gl.getExtension('EXT_color_buffer_float');void HALF_OK;

/* ---------- матрицы 4×4 по столбцам ---------- */
function m4mul(a,b,o){o=o||new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function m4persp(f,as,n,fr){const t=1/Math.tan(f/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(fr+n)/(n-fr),-1,0,0,2*fr*n/(n-fr),0]);}
function m4ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);}
function v3norm(a){const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];}
function v3cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function m4look(e,t,up){const z=v3norm([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),x=v3norm(v3cross(up,z)),y=v3cross(z,x),d=q=>-(q[0]*e[0]+q[1]*e[1]+q[2]*e[2]);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,d(x),d(y),d(z),1]);}

/* карта света и зон накрывает поле с полями по 8 клеток */
const LM_M=8,LM_W=COLS+LM_M*2,LM_H=ROWS+LM_M*2;
/* ---------- шейдеры ---------- */
const GLSL_HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n'+
'layout(std140) uniform Frame{mat4 uVP;mat4 uSM;vec4 uSun;vec4 uSunC;vec4 uSky;vec4 uGnd;vec4 uFog;vec4 uSeason;vec4 uTime;vec4 uCam;vec4 uFx;vec4 uQk;vec4 uWk;vec4 uDr;vec4 uBl;vec4 uCt;};\n'+
/* землетрясение: uQk — эпицентр xz, секунды, сила. Все вершины мира качает одна и та же волна, поэтому дома едут вместе с землёй */
'vec3 quake(vec3 p){p.y+=uWk.x+uWk.y*(p.x-20.)+uWk.z*(p.z-26.);if(uQk.w<.0005)return p;vec2 d=p.xz-uQk.xy;float r=length(d),k=uQk.w*exp(-r*.055)*smoothstep(0.,2.,uQk.z*6.-r);p.y+=k*(sin(r*1.7-uQk.z*8.5)+.35*sin(p.x*3.1+uQk.z*17.));p.xz+=(d/max(r,.3))*k*.35*cos(r*1.7-uQk.z*8.5);return p;}\n'+
'#define LMAPV vec4('+LM_M.toFixed(1)+','+(1/LM_W).toFixed(8)+','+(1/LM_H).toFixed(8)+',0.)\n'+
'#define MAPSZ vec2('+COLS.toFixed(1)+','+ROWS.toFixed(1)+')\n';
/* uSun: xyz направление, w сила; uSeason: лето, осень, зима, снег; uTime: секунды, ветер, дождь, ночь; uCam: xyz, w=без тумана; uFx: обморожение, гроза, вспышка, масштаб */
const GLSL_LIGHT=`
uniform sampler2D uLM;uniform sampler2D uZone;uniform sampler2D uZone2;uniform sampler2D uNoise;uniform sampler2DShadow uShadow;
in vec3 vW;in vec3 vN;in vec4 vS;
vec2 lmUV(vec2 p){return (p+LMAPV.x)*LMAPV.yz;}
/* uZone.a: 1 пустыня, .5 обычная земля, 0 болото */
float shadowAt(){
#ifdef NOSHADOW
  return 1.;
#else
  vec3 q=vS.xyz;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 1.;
  float t=1./float(textureSize(uShadow,0).x);
#ifdef SOFT
  return (texture(uShadow,q+vec3(-t*.75,-t*.75,0.))+texture(uShadow,q+vec3(t*.75,-t*.75,0.))+texture(uShadow,q+vec3(-t*.75,t*.75,0.))+texture(uShadow,q+vec3(t*.75,t*.75,0.)))*.25;
#else
  return texture(uShadow,q);
#endif
#endif
}
/* освещение в линейном пространстве, затем туман неизведанного и перевод в sRGB */
vec3 lit(vec3 c,vec3 n,float glow,float spec){
  vec4 lm=texture(uLM,lmUV(vW.xz));
  float nl=dot(n,uSun.xyz),d=clamp(nl*.8+.2,0.,1.),sh=mix(1.,shadowAt(),smoothstep(-.05,.25,nl));
  vec3 L=uSunC.rgb*uSun.w*d*sh+mix(uGnd.rgb,uSky.rgb,n.y*.5+.5);
  vec3 pl=lm.rgb/(1.+max(max(lm.r,lm.g)-.45,0.)*.9);L+=pl*pl*2.5*(.6+.4*n.y)*(1.-.45*uSeason.w);
  vec3 o=c*L+c*glow;
  o+=uSunC.rgb*spec*sh;
  return o;
}
vec3 finish(vec3 o){
  float v=max(texture(uLM,lmUV(vW.xz)).a,uCam.w);
  vec2 fp=vW.xz+uDr.xy;float ns=texture(uNoise,fp*.045+vec2(uTime.x*.006,-uTime.x*.004)).r*.6+texture(uNoise,fp*.11-vec2(uTime.x*.011,uTime.x*.003)).g*.4;
  v=smoothstep(.12,.88,v+(ns-.5)*.55*(1.-abs(v*2.-1.)));
  /* за краем карты только туман */
  vec2 eg=max(-vW.xz,vW.xz-MAPSZ);float ot=smoothstep(.15,1.5,max(eg.x,eg.y)+(ns-.5)*.6)*step(uCam.w,1.5);v*=1.-ot;   /* uCam.w=2: рисуем значок, а не карту */
  vec3 hid=uFog.rgb*(.62+.75*ns);
  float g=dot(o,vec3(.3,.59,.11));
  o=mix(mix(vec3(g)*uFog.rgb*2.2,hid,max(uFog.w,ot)),o,v);
  float mx=max(o.r,max(o.g,o.b));if(mx>.6)o*=(.6+(mx-.6)/(1.+(mx-.6)*2.2))/mx;
  return sqrt(clamp(o,0.,1.));
}
vec3 finishOut(vec3 o){
  vec2 fp=vW.xz+uDr.xy;float ns=texture(uNoise,fp*.045+vec2(uTime.x*.006,-uTime.x*.004)).r*.6+texture(uNoise,fp*.11).g*.4;vec3 hid=uFog.rgb*(.62+.75*ns);
  o=mix(hid,o,smoothstep(-.35,1.9,vW.y+(ns-.5)*1.3)*.92);float mx=max(o.r,max(o.g,o.b));if(mx>.6)o*=(.6+(mx-.6)/(1.+(mx-.6)*2.2))/mx;return sqrt(clamp(o,0.,1.));
}
`;
/* туман вокруг карты: продолжает тот же рисунок за пределами сетки земли */
const VS_FOGP=GLSL_HEAD+`layout(location=0) in vec2 aP;out vec2 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP.x,0.,aP.y,1.);}`;
const FS_FOGP=GLSL_HEAD+`uniform sampler2D uNoise;in vec2 vP;out vec4 o;void main(){
  vec2 fp=vP+uDr.xy;float ns=texture(uNoise,fp*.045+vec2(uTime.x*.006,-uTime.x*.004)).r*.6+texture(uNoise,fp*.11-vec2(uTime.x*.011,uTime.x*.003)).g*.4;
  o=vec4(sqrt(clamp(uFog.rgb*(.62+.75*ns),0.,1.)),1.);}`;
const GLSL_INST=`
layout(location=0) in vec4 aPos;layout(location=1) in vec4 aNor;layout(location=2) in vec4 aCol;
layout(location=3) in vec4 iA;layout(location=4) in vec4 iB;layout(location=5) in vec4 iC;layout(location=6) in vec4 iD;layout(location=7) in vec2 aBF;
#ifdef SKIN
uniform highp sampler2D uBones;
mat4 bone(int b,float fr){int y=int(fr);b*=3;vec4 r0=texelFetch(uBones,ivec2(b,y),0),r1=texelFetch(uBones,ivec2(b+1,y),0),r2=texelFetch(uBones,ivec2(b+2,y),0);return transpose(mat4(r0,r1,r2,vec4(0,0,0,1)));}
#endif
void place(out vec3 w,out vec3 n){
  vec4 p=vec4(aPos.xyz*${(1/4096).toFixed(10)},1.);n=aNor.xyz;
#ifdef SKIN
  int b=int(aBF.x);mat4 m=bone(b,iB.y)*(1.-iB.w)+bone(b,iB.z)*iB.w;p=m*p;n=mat3(m)*n;
#endif
  p.y*=iD.z;p.xyz*=iB.x;
  float c=cos(iA.w),s=sin(iA.w);
  w=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
  float sw=iD.w<-1.5?0.:abs(iD.w);
  if(sw>0.){float k=sw*max(w.y,0.);w.x+=k*(sin(uTime.x*1.7+iA.x*.9+iA.z*1.3)*.5+.5*uTime.y+sin(uTime.x*4.1+iA.x*3.)*uTime.y*.5)*(.35+uTime.y);w.z+=k*cos(uTime.x*1.3+iA.z*1.1)*.25;}
  w+=iA.xyz;
}`;
const VS_MODEL=GLSL_HEAD+GLSL_INST+`
uniform sampler2D uZone;uniform sampler2D uZone2;out vec3 vW;out vec3 vN;out vec4 vS;out vec3 vC;flat out vec4 vI;out float vF;flat out float vH;
void main(){
  vec3 w,n;place(w,n);w=quake(w);vW=w;vN=n;vS=uSM*vec4(w+n*.02,1.);vF=aBF.y;vec3 c=aCol.rgb;
  vec4 zz=texture(uZone,(iA.xz+LMAPV.x)*LMAPV.yz);float tz=zz.r,sn=max(tz,uSeason.w*(1.-smoothstep(.62,.85,zz.a))*(1.-texture(uZone2,(iA.xz+LMAPV.x)*LMAPV.yz).r));
  if(aBF.y>.5&&aBF.y<1.5){
    vec3 t=iC.rgb;
    if(iD.w>0.){float h=fract(sin(dot(floor(iA.xz*7.),vec2(12.99,78.23)))*43758.5);   /* листва: осенью желтеет и краснеет вразнобой */
      vec3 a=h<.33?vec3(.93,.62,.12):(h<.66?vec3(.85,.30,.13):vec3(.93,.78,.25));t=mix(t,a,clamp(uSeason.y*1.5-h*.5,0.,1.)*(1.-tz)*(1.-uSeason.z));
      if(uDr.w>.01){vec3 d=uDr.z<1.5?mix(vec3(.42,.74,.24),vec3(.62,.86,.30),h):uDr.z<2.5?mix(vec3(.62,.80,.92),vec3(.80,.92,1.),h):uDr.z<3.5?(h<.3?vec3(1.,.90,.93):h<.65?vec3(.97,.66,.78):vec3(.90,.52,.68)):mix(vec3(.86,.34,.14),vec3(.95,.60,.20),h);t=mix(t,d,clamp(uDr.w*1.7-h*.7,0.,1.)*(uDr.z>1.5&&uDr.z<2.5?.55:.9));}}
    c*=t;
  }
  float L=dot(c,vec3(.33));
  if(iD.x>1.5){c=mix(vec3(.07,.30,.78),vec3(.88,.98,1.),smoothstep(.12,.85,L));vF=0.;}   /* замёрзло: ледяная палитра целиком, окна гаснут */
  else if(iD.x<0.){if(aBF.y<.5){   /* материал местности: песчаник, замшелое дерево, тёмный сруб */
    if(iD.x>-1.5)c=mix(c,mix(vec3(.46,.27,.15),vec3(1.,.90,.70),L),.82);
    else if(iD.x>-2.5)c=mix(c,mix(vec3(.12,.15,.08),vec3(.70,.74,.48),L),.78);
    else if(iD.x>-3.5)c=mix(c,mix(vec3(.17,.11,.09),vec3(.86,.78,.72),L),.72);
    else if(iD.x>-4.5)c=mix(c,mix(vec3(.09,.07,.08),vec3(.60,.52,.50),L),.84);
    else if(iD.x>-5.5)c=mix(c,mix(vec3(.20,.13,.26),vec3(.93,.86,.90),L),.74);
    else c=mix(c,mix(vec3(.24,.24,.40),vec3(.90,.92,1.),L),.78);}}
  else c=mix(c,iC.rgb*(.35+.8*L),iD.x);
  if(uCt.z>.05){float cd=length(iA.xz-uCt.xy),k=smoothstep(uCt.z+.3,uCt.z-1.,cd)*smoothstep(2.6,3.2,cd);if(k>0.){float g=dot(c,vec3(.3,.59,.11));c=mix(c,uCt.w<0.?vec3(g)*vec3(1.25,1.1,.72):vec3(g)*vec3(.62,.46,.78),k*.72);}}
  c*=c;c=mix(c,vec3(1.,.95,.9),clamp(iC.w,0.,1.)*.75);
  vC=c;vI=vec4(iD.y,sn,iD.w,iC.w);vH=fract(iA.x*3.7+iA.z*5.3);
  gl_Position=uVP*vec4(w,1.);
}`;
const FS_MODEL=GLSL_HEAD+GLSL_LIGHT+`
in vec3 vC;flat in vec4 vI;in float vF;flat in float vH;out vec4 o;
void main(){
  vec3 n=normalize(vN),c=vC;float glow=0.;
  if(vF>2.5){glow=.55+1.5*max(uTime.w,.25);}
  else if(vF>1.5){float on=smoothstep(.1,.5,uTime.w)*vI.x;c=mix(vec3(.05,.07,.1),c,.25+.75*on);glow=2.6*on;}
  else{glow=max(vI.x-1.,0.);float sn=vI.y*smoothstep(.45,.8,n.y+(texture(uNoise,vW.xz*.6).r-.5)*.5); if(vI.z>-1.5)c=mix(c,vec3(.84,.89,.95),sn*.9);}
  
#ifdef GEM
  float fr=pow(1.-abs(dot(n,normalize(uCam.xyz-vW))),1.7),up=smoothstep(1.6,6.,vW.y),nv=texture(uNoise,vW.xy*.35+vW.z*.21).r;c=mix(c*vec3(.72,.70,.95),vec3(.93,.92,1.),fr*.7+.25*smoothstep(.58,.70,nv));
  vec3 gq=lit(c,n,.22+.35*uTime.w+.5*fr*uTime.w,0.);o=vec4(finish(gq),clamp(.21+.58*fr+.34*up+.12*smoothstep(.58,.70,nv),0.,.93));return;
#endif
  vec3 q=lit(c,n,glow,0.);o=vec4(vI.z<-2.5?finishOut(q):finish(q),1.);
}`;
const VS_DEPTH=GLSL_HEAD+GLSL_INST+`void main(){vec3 w,n;place(w,n);w=quake(w);vec4 p=uSM*vec4(w,1.);gl_Position=vec4(p.xyz*2.-1.,1.);}`;
const FS_NONE=GLSL_HEAD+`void main(){}`;
const VS_TERR=GLSL_HEAD+`
layout(location=0) in vec3 aP;layout(location=1) in vec4 aNr;out vec3 vW;out vec3 vN;out vec4 vS;
void main(){vec3 q=quake(aP);vW=aP;vN=aNr.xyz;vS=uSM*vec4(q+aNr.xyz*.03,1.);gl_Position=uVP*vec4(q,1.);}   /* цвет земли берём по высоте без волны: иначе просевший луг красится как берег */`;
/* земля: трава, тропы, берег, склоны, площадь у колокола, снег */
const FS_TERR=GLSL_HEAD+GLSL_LIGHT+`
uniform sampler2D uDirt;out vec4 o;
void main(){
  vec3 n=normalize(vN);vec2 p=vW.xz;
  vec3 n1=texture(uNoise,p*.037).rgb,n2=texture(uNoise,p*.21).rgb,n3=texture(uNoise,p*.93).rgb;
  vec4 z=texture(uZone,lmUV(p));float dirt=texture(uDirt,lmUV(p)).r;
  float tz=smoothstep(.3,.7,z.r+(n2.g-.5)*.5);
  float a=smoothstep(.35,.65,n1.r*.6+n2.r*.4),tuft=smoothstep(.62,.72,n3.g*.6+n2.b*.4);
  vec3 gr=mix(vec3(.33,.53,.24),vec3(.44,.62,.29),a);gr=mix(gr,gr*vec3(.84,.93,.80),tuft);gr*=.95+.1*n3.r;
  vec3 n4=texture(uNoise,mat2(.8,.6,-.6,.8)*p*.41+.37).rgb;vec3 au=mix(vec3(.50,.50,.24),vec3(.62,.54,.27),a);au=mix(au,vec3(.70,.42,.17),smoothstep(.56,.62,n4.b*.6+n3.r*.4)*.6);au=mix(au,vec3(.76,.58,.2),smoothstep(.58,.64,n4.r*.5+n3.g*.5)*.55);
  float hi=smoothstep(.45,.8,vW.y);gr=mix(gr,vec3(.55,.66,.30),hi*.5);au=mix(au,vec3(.68,.56,.28),hi*.4);
  float wn=uSeason.z+uSeason.x+uSeason.y;vec3 c=(gr*uSeason.x+au*uSeason.y+mix(gr,au,.6)*uSeason.z)/max(wn,.001);
  float zb=z.a+(n2.r-.5)*.30+(n3.g-.5)*.12,ds=smoothstep(.66,.80,zb),sw=smoothstep(.34,.20,zb);
  if(ds>0.){float du=sin(p.x*2.1+p.y*5.6+(n1.g-.5)*22.+(n2.b-.5)*3.);vec3 sd=mix(vec3(.80,.63,.39),vec3(.90,.76,.51),a);sd*=.965+.035*du;sd=mix(sd,vec3(.74,.55,.33),tuft*.35);sd=mix(sd,vec3(.93,.80,.56),hi*.4);c=mix(c,sd,ds);}
  if(sw>0.){vec3 sg=mix(vec3(.25,.34,.17),vec3(.36,.41,.20),a);sg=mix(sg,vec3(.44,.42,.20),uSeason.y*.5);sg=mix(sg,vec3(.26,.25,.15),smoothstep(.50,.68,n2.g*.75+n3.b*.25)*.65);sg=mix(sg,vec3(.40,.50,.18),tuft*.4);c=mix(c,sg,sw);}
  vec3 zv=texture(uZone2,lmUV(p)).rgb;float hot=0.,asz=smoothstep(.36,.62,zv.r+(n2.r-.5)*.34+(n3.g-.5)*.12),shz=smoothstep(.36,.62,zv.g+(n2.g-.5)*.34),crz=smoothstep(.36,.62,zv.b+(n2.b-.5)*.34);
  if(asz>0.){vec3 as=mix(vec3(.25,.215,.215),vec3(.36,.31,.30),a);as=mix(as,vec3(.18,.15,.155),smoothstep(.52,.66,n2.g*.7+n3.b*.3)*.8);as=mix(as,vec3(.47,.42,.40),tuft*.35);float cr=abs(n2.b*.62+n1.g*.38-.5),k=smoothstep(.022,.004,cr)*smoothstep(.50,.62,n1.b*.7+n2.r*.3);as=mix(as,vec3(1.,.36,.08),k);hot=k*asz*(1.3+.4*sin(uTime.x*1.3+p.x));c=mix(c,as,asz);}
  if(shz>0.){vec3 sg=mix(vec3(.20,.34,.32),vec3(.28,.44,.38),a);sg=mix(sg,vec3(.42,.31,.52),smoothstep(.52,.68,n2.g*.7+n3.r*.3)*.75);sg=mix(sg,vec3(.38,.66,.58),tuft*.45);c=mix(c,sg,shz);}
  if(crz>0.){vec3 cg=mix(vec3(.54,.58,.70),vec3(.68,.69,.82),a);cg=mix(cg,vec3(.76,.66,.86),smoothstep(.52,.68,n2.r*.7+n3.b*.3)*.6);cg=mix(cg,vec3(.90,.92,1.),smoothstep(.70,.76,n3.g*.6+n2.b*.4)*.8);c=mix(c,cg,crz);}
  /* скверна цитадели: тёмная корка и светящиеся жилы */
  float ctk=0.;if(uCt.z>.05){float cd=length(p-uCt.xy)+(n1.g-.5)*2.6+(n2.r-.5)*1.4;ctk=smoothstep(uCt.z+.35,uCt.z-.9,cd);if(ctk>0.){bool lt=uCt.w<0.;vec3 cc=lt?mix(vec3(.70,.60,.38),vec3(.86,.78,.54),a):mix(vec3(.13,.09,.17),vec3(.21,.15,.26),a);float vn=smoothstep(.030,.004,abs(n2.g*.6+n1.r*.4-.5))*smoothstep(.40,.60,n2.b*.6+n3.r*.4);cc=mix(cc,lt?vec3(1.,.86,.36):vec3(.66,.20,.95),vn);c=mix(c,cc,ctk*.93);hot+=vn*ctk*(1.1+.5*sin(uTime.x*1.7-cd*1.3));}}
  /* тёмная кромка леса */
  c*=1.-.16*z.g;
  vec3 dc=mix(vec3(.62,.47,.31),vec3(.71,.56,.38),n3.r);dc=mix(dc,dc*.86,smoothstep(.6,.7,n3.g));dc=mix(dc,vec3(.40,.33,.22),sw*.75);
  float dk=smoothstep(.38,.62,dirt+(n2.r-.5)*.35+(n3.b-.5)*.25);c=mix(c,dc,dk);
  /* берег */
  float bk=smoothstep(.0,-.10,vW.y+(n2.g-.5)*.06);c=mix(c,mix(mix(vec3(.75,.65,.45),vec3(.66,.56,.39),n3.r),vec3(.24,.21,.14),sw),bk);
  c=mix(c,vec3(.17,.13,.13),bk*asz);c=mix(c,mix(vec3(.33,.36,.33),vec3(.3,.1,.05),asz),smoothstep(-.16,-.34,vW.y));
  /* брусчатка у колокола */
  vec2 q=p-uBl.xy;float rd=length(q)+(n2.b-.5)*.35;
  if(rd<1.75){float ring=floor(length(q)*4.2),an=atan(q.y,q.x)*max(3.,ring*3.)/3.14159+ring*.5;vec2 ce=vec2(fract(length(q)*4.2),fract(an));float g=min(min(ce.x,1.-ce.x),min(ce.y,1.-ce.y));float id=fract(sin(ring*17.3+floor(an)*7.7)*431.);vec3 st=mix(vec3(.58,.56,.52),vec3(.70,.66,.60),id);st*=mix(.62,1.,smoothstep(.04,.16,g));c=mix(c,st,smoothstep(1.75,1.55,rd));dk=max(dk,1.);}
  /* склоны */
float sl=smoothstep(.93,.78,n.y)*(1.-z.b),st=smoothstep(.76,.60,n.y+(n3.g-.5)*.28+(n2.g-.5)*.12)*(1.-z.b);vec3 rk=mix(mix(vec3(.42,.39,.35),vec3(.58,.54,.48),n3.r),mix(vec3(.62,.41,.26),vec3(.80,.58,.38),fract(vW.y*3.2+n2.r*.6)),ds);rk=mix(rk,rk*vec3(.48,.42,.44),asz);rk=mix(rk,vec3(.60,.58,.78)*(.8+.4*n3.r),crz);c=mix(c,c*mix(vec3(.74,.80,.72),vec3(.90,.82,.74),ds),sl);c=mix(c,rk,st*.9);sl=st;
  c=mix(c,dc,z.b*smoothstep(.45,.6,z.b+(n2.r-.5)*.4));
  /* снег */
  float sn=max(uSeason.w*(1.-ds)*(1.-asz),tz)*(1.-ctk);float sk=smoothstep(1.02,.55,(1.-sn)*1.25+.28*(n2.r-.5)+dk*.33+sl*.55+bk*.8);
  vec3 snow=mix(vec3(.78,.84,.91),vec3(.87,.91,.95),a);snow*=.97+.05*n3.r;c=mix(c,snow,sk*step(.02,sn));
  if(uDr.w>.01){vec3 d=uDr.z<1.5?vec3(.96,1.10,.82):uDr.z<2.5?vec3(.90,1.,1.12):uDr.z<3.5?vec3(1.10,.97,.98):vec3(1.22,.92,.66);c*=mix(vec3(1.),d,uDr.w*(1.-dk*.6));if(uDr.z>2.5&&uDr.z<3.5)c=mix(c,vec3(.98,.76,.84),uDr.w*.75*smoothstep(.66,.74,n3.g*.55+n2.r*.45)*(1.-sk*step(.02,sn)));}
  c*=1.-.35*uTime.z*(1.-tz)*(1.-uSeason.w)*(1.-ds);
  c*=c;hot*=1.-dk;
  o=vec4(finish(lit(c,n,hot,0.)),1.);
}`;
const VS_WATER=GLSL_HEAD+`layout(location=0) in vec4 aP;out vec3 vW;out vec3 vN;out vec4 vS;out float vD;void main(){vW=aP.xyz;vW.y+=sin(uTime.x*1.3+aP.x*2.+aP.z*1.4)*.008;vW=quake(vW);vD=aP.w;vN=vec3(0,1,0);vS=uSM*vec4(vW,1.);gl_Position=uVP*vec4(vW,1.);}`;
const FS_WATER=GLSL_HEAD+GLSL_LIGHT+`in float vD;out vec4 o;
void main(){
  vec2 p=vW.xz;float t=uTime.x;vec3 a=texture(uNoise,p*.16+vec2(t*.013,t*.021)).rgb,b=texture(uNoise,p*.27-vec2(t*.017,-t*.012)).rgb;
  vec4 zz=texture(uZone,lmUV(p));float tz=zz.r,sw=smoothstep(.36,.16,zz.a),lv=smoothstep(.40,.60,texture(uZone2,lmUV(p)).r),cold=max(uSeason.w*(1.-smoothstep(.62,.85,zz.a))*(1.-lv),tz);
  float dp=smoothstep(.0,.30,vD);
  vec3 c=mix(mix(vec3(.38,.72,.76),vec3(.16,.44,.66),dp),mix(vec3(.46,.68,.80),vec3(.24,.44,.62),dp),cold);c=mix(c,mix(vec3(.22,.33,.20),vec3(.12,.22,.17),dp),sw*(1.-cold*.6));
  float rip=smoothstep(.54,.60,a.r*.5+b.g*.5)-smoothstep(.60,.66,a.r*.5+b.g*.5);c+=rip*.10*(1.-.6*sw);
  float foam=smoothstep(.075,.03,vD+(b.r-.5)*.07+sin(t*1.1+p.x*3.)*.008);foam*=1.-.8*sw;c=mix(c,vec3(.90,.97,1.),foam*.75);
  float ice=smoothstep(.50,.58,texture(uNoise,p*.09).g*.55+texture(uNoise,p*.33).r*.25+.26*cold+smoothstep(.3,.0,vD)*.16-.06)*smoothstep(.55,.9,cold);c=mix(c,vec3(.84,.92,.98),ice*.92);
  vec3 n=normalize(vec3((a.g-.5)*.5,1.,(b.b-.5)*.5));n=mix(n,vec3(0,1,0),ice);
  vec3 v=normalize(uCam.xyz-vW),h=normalize(v+uSun.xyz);float sp=pow(max(dot(n,h),0.),90.)*uSun.w*.8*(1.-ice);
  float gw=0.;if(lv>0.){float f=texture(uNoise,p*.19+vec2(t*.010,t*.006)).g*.6+texture(uNoise,p*.47-vec2(t*.013,0.)).r*.4,ck=smoothstep(.47,.60,f+smoothstep(.20,.02,vD)*.10);vec3 l=mix(mix(vec3(1.,.62,.16),vec3(.96,.27,.05),smoothstep(.36,.50,f)),vec3(.20,.10,.09),ck);c=mix(c,l,lv);gw=lv*(1.-ck)*1.5;sp*=1.-lv;}
  c*=c;o=vec4(finish(lit(c,n,gw,sp)),max(lv,mix(mix(mix(.55,.92,dp),.93,sw),1.,max(ice,foam*.6))));
}`;
/* карта света и видимости */
const VS_LM=GLSL_HEAD+`layout(location=0) in vec2 aQ;layout(location=1) in vec4 aL;layout(location=2) in vec4 aK;out vec2 vQ;out vec4 vK;void main(){vQ=aQ;vK=aK;vec2 w=aL.xy+aQ*aL.z;gl_Position=vec4((w+LMAPV.x)*LMAPV.yz*2.-1.,0.,1.);}`;
const FS_LM=GLSL_HEAD+`in vec2 vQ;in vec4 vK;out vec4 o;void main(){float d=length(vQ);float f=max(0.,1.-d);o=vec4(vK.rgb*f*f*(3.-2.*f),vK.a*smoothstep(1.,.80,d));}`;
/* частицы, линии, подписи */
const VS_PT=GLSL_HEAD+`layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;out vec4 vC;void main(){gl_Position=uVP*vec4(aP.xyz,1.);gl_PointSize=min(aP.w*uFx.w/gl_Position.w,220.);vC=aC;}`;
const FS_PT=GLSL_HEAD+`in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float a=vC.a;o=vec4(vC.rgb*a,a)*(1.-smoothstep(uFx.x,1.,d));}`;
const VS_TRI=GLSL_HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;out vec4 vC;void main(){gl_Position=uVP*vec4(quake(aP),1.);vC=aC;}`;
const FS_TRI=GLSL_HEAD+`in vec4 vC;out vec4 o;void main(){o=vec4(vC.rgb*vC.a,vC.a);}`;
const VS_LBL=GLSL_HEAD+`layout(location=0) in vec4 aP;layout(location=1) in vec4 aT;layout(location=2) in vec4 aC;uniform vec2 uPx;out vec2 vT;out vec4 vC;void main(){vec4 q=uVP*vec4(aP.xyz,1.);q.xy+=aT.xy*uPx*q.w;gl_Position=q;vT=aT.zw;vC=aC;}`;
const FS_LBL=GLSL_HEAD+`uniform sampler2D uAt;in vec2 vT;in vec4 vC;out vec4 o;void main(){vec4 t=texture(uAt,vT);o=vec4(mix(vec3(.04,.05,.08),vC.rgb,t.r)*t.g*vC.a,t.g*vC.a);}`;
/* осадки: вся работа в вершинном шейдере, коробка частиц ездит за камерой */
/* вихрь: воронка из вложенных оболочек; сетка и изгиб считаются по номеру вершины, дымка — по бесшовному шуму */
const TW_N=30,TW_M=16;
const VS_TW=GLSL_HEAD+`uniform vec4 uTw;uniform vec4 uTz;out vec2 vA;out vec3 vN;out vec3 vP;flat out float vS;
void main(){int q=gl_VertexID/6,e=gl_VertexID%6;ivec2 g=ivec2(q%${TW_N},q/${TW_N})+ivec2((e==1||e==3||e==5)?1:0,(e==2||e==4||e==5)?1:0);
  float a=float(g.x)/${TW_N}.*6.28319,h=float(g.y)/${TW_M}.,s=float(gl_InstanceID),t=uTz.x;
  float r=uTw.w*(.13+.20*h+.56*h*h)*(1.-.24*s)*(1.+.07*sin(a*3.+t*5.-h*7.)*h);
  vec2 bend=vec2(sin(t*1.15+h*2.6),cos(t*.92+h*2.1))*(h*h*.42+.05)*uTw.w*.45;
  vP=vec3(uTw.x+cos(a)*r+bend.x,uTw.y+h*uTz.z,uTw.z+sin(a)*r+bend.y);vN=vec3(cos(a),-.35,sin(a));vA=vec2(a/6.28319,h);vS=s;gl_Position=uVP*vec4(vP,1.);}`;
const FS_TW=GLSL_HEAD+`uniform vec4 uTz;uniform sampler2D uNoise;uniform vec3 uEye;in vec2 vA;in vec3 vN;in vec3 vP;flat in float vS;out vec4 o;
void main(){float t=uTz.x,h=vA.y,s=vS;
  float n=texture(uNoise,vec2(vA.x+h*.55+t*(.55+.12*s),h*.42-t*.10+s*.37)).r*.62+texture(uNoise,vec2(vA.x*2.+h*1.5+t*(1.15+.2*s),h*.9-t*.2+s*.21)).g*.38;
  float st=smoothstep(.40,.66,n),rim=1.-abs(dot(normalize(vN),normalize(uEye-vP)));
  float a=(.24+.72*st)*(.55+.45*rim)*smoothstep(0.,.04,h)*(1.-smoothstep(.66,1.,h)*(.55+.45*(1.-st)))*(1.-smoothstep(.93,1.,h))*(1.-.12*s)*uTz.y;
  vec3 c=mix(vec3(.38,.27,.18),vec3(.90,.76,.55),st);c=mix(c,vec3(.78,.40,.15),smoothstep(.60,.72,n)*.7);c*=.66+.5*h;c*=mix(1.,.5,uTime.w);
  a=clamp(a,0.,.9);o=vec4(c*a,a);}`;
const VS_WX=GLSL_HEAD+`uniform sampler2D uZone;uniform vec4 uBox;uniform vec4 uKind;out vec4 vC;
float h(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){
  bool rain=uKind.x<.5;int id=rain?gl_VertexID/2:gl_VertexID;float e=rain?float(gl_VertexID&1):0.,i=float(id);
  vec3 r=vec3(h(i+1.),h(i+7.3),h(i+13.7));float t=uTime.x,sp=rain?9.+r.y*3.:(uKind.x<1.5?.9+r.x*.8:uKind.x>2.5?.12:.55+r.x*.4),wx=rain?-1.2:(.25+uTime.y*4.5)*(uKind.x>2.5?1.5:1.);
  float HH=uBox.w;vec3 q=vec3(r.x+wx*t/uBox.z*(rain?1.:.6+.6*r.z),r.y*3.1-sp*t/HH,r.z+(rain?0.:.05*sin(t*.7+i)));
  vec3 c=vec3(uBox.x,0.,uBox.y);
  vec2 w=c.xz+(fract(q.xz-c.xz/uBox.z)-.5)*uBox.z;float y=fract(q.y)*HH;if(uKind.x>2.5)y*=.16;
  if(!rain)w+=vec2(sin(t*1.7+i),cos(t*1.3+i*2.))*.12*(1.-uTime.y*.7);
  vec3 p=vec3(w.x,y,w.y);if(rain){p.y+=e*.42;p.x+=e*.055;}
  vec4 zz=texture(uZone,(w+LMAPV.x)*LMAPV.yz);float tz=zz.r,ds=smoothstep(.65,.82,zz.a);float ok=uKind.x>2.5?ds:(uKind.x<.5||uKind.x>1.5?1.-smoothstep(.4,.6,tz):max(uKind.z,smoothstep(.4,.6,tz)))*(1.-ds);
  if(h(i+3.3)>uKind.y*ok+(uKind.x>.5&&uKind.x<1.5?0.:0.))p.y=-999.;
  gl_Position=uVP*vec4(p,1.);
  float s=uKind.x>2.5?.022+.03*r.y:uKind.x>1.5?.085:.03+.035*r.y;gl_PointSize=clamp(s*uFx.w/gl_Position.w*(uKind.x>1.5?.6+.4*abs(sin(t*2.+i)):1.),1.,40.);
  vC=rain?vec4(.70,.82,.95,.34*(1.-e*.8)):(uKind.x<1.5?vec4(.93,.97,1.,.85):vec4(h(i+5.)<.4?vec3(.90,.58,.18):(h(i+5.)<.7?vec3(.80,.32,.16):vec3(.92,.76,.24)),.95));
  if(uKind.x>2.5)vC=vec4(.95,.80,.54,.30+.30*uTime.y);
  vC.rgb*=mix(1.,.55,uTime.w);
}`;
const FS_WX=GLSL_HEAD+`uniform vec4 uKind;in vec4 vC;out vec4 o;void main(){if(uKind.x>.5){vec2 q=gl_PointCoord*2.-1.;if(uKind.x>1.5&&uKind.x<2.5){q.x+=q.y*.4;if(abs(q.x)+abs(q.y)*.55>.62)discard;}else if(dot(q,q)>1.)discard;}o=vec4(vC.rgb*vC.a,vC.a);}`;

function mkProg(vs,fs,defs){
  const p=gl.createProgram(),d=(defs||[]).map(x=>'#define '+x+'\n').join(''),add=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s.replace('precision highp float;',m=>m).replace(/^(#version 300 es\n)/,'$1'+d));gl.compileShader(h);gl.attachShader(p,h);return h;};
  const a=add(gl.VERTEX_SHADER,vs),b=add(gl.FRAGMENT_SHADER,fs);gl.linkProgram(p);
  return {p:p,a:a,b:b,u:null};
}
/* проверку отложили: драйвер успевает собрать все программы параллельно */
const TEX_UNIT={uLM:0,uZone:1,uNoise:2,uShadow:3,uBones:4,uDirt:5,uAt:6,uFlag:7,uZone2:8};
function useProg(q){
  gl.useProgram(q.p);
  if(!q.u){
    if(!gl.getProgramParameter(q.p,gl.LINK_STATUS)){const e=gl.getShaderInfoLog(q.a)+gl.getShaderInfoLog(q.b)+gl.getProgramInfoLog(q.p);q.u={};throw new Error('Шейдер: '+e);}
    q.u={};const bi=gl.getUniformBlockIndex(q.p,'Frame');if(bi!==gl.INVALID_INDEX)gl.uniformBlockBinding(q.p,bi,0);
    const n=gl.getProgramParameter(q.p,gl.ACTIVE_UNIFORMS);
    for(let i=0;i<n;i++){const f=gl.getActiveUniform(q.p,i),l=gl.getUniformLocation(q.p,f.name);if(!l)continue;q.u[f.name]=l;if(TEX_UNIT[f.name]!==undefined)gl.uniform1i(l,TEX_UNIT[f.name]);}
  }
  return q.u;
}
function tex2(unit,w,h,int,fmt,typ,data,fil,wrap){
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,int,w,h,0,fmt,typ,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,fil===2?gl.LINEAR_MIPMAP_LINEAR:fil?gl.LINEAR:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,fil?gl.LINEAR:gl.NEAREST);
  const w2=wrap?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w2);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w2);
  if(fil===2)gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

/* ---------- модели ---------- */
let MODELS=null,CLIPS=null,BONE_TEX=null,JOINTS=null;
const VAO0=()=>gl.bindVertexArray(null);
function unpackModels(buf){
  const dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength),hl=dv.getUint32(0,true),H_=JSON.parse(new TextDecoder().decode(buf.subarray(4,4+hl)));
  let o=4+hl;const un=(n,st)=>{const out=new Uint8Array(n*st);for(let k=0;k<st;k++){let p=0;for(let i=0,j=k;i<n;i++,j+=st){p=p+buf[o++]&255;out[j]=p;}}return out;};
  const vb=un(H_.nv,16),ib=un(H_.ni,2),bd=new Uint16Array(un(H_.tw*H_.th*4,2).buffer),rw=H_.tw*4;
  for(let i=rw;i<bd.length;i++)bd[i]=bd[i]+bd[i-rw];
  const B=gl.createBuffer(),I=gl.createBuffer();
  VAO0();gl.bindBuffer(gl.ARRAY_BUFFER,B);gl.bufferData(gl.ARRAY_BUFFER,vb,gl.STATIC_DRAW);
  MODELS={};let id=0;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,I);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ib,gl.STATIC_DRAW);
  Object.keys(H_.meshes).forEach(n=>{
    const m=H_.meshes[n];m.name=n;m.id=id++;m.skin=!!m.r;
    m.lod=m.l.map(l=>{
      const v=gl.createVertexArray(),s=l[0]*16;gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,B);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,I);
      gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,16,s);
      gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,16,s+8);
      gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.UNSIGNED_BYTE,true,16,s+12);
      gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,2,gl.UNSIGNED_BYTE,false,16,s+6);
      for(let k=3;k<7;k++){gl.enableVertexAttribArray(k);gl.vertexAttribDivisor(k,1);}
      return {vao:v,off:l[2]*2,n:l[3]};
    });
    m.sh=m.s?m.lod.pop():m.lod[m.lod.length-1];   /* силуэт для карты теней */
    m.data=new Float32Array(16*8);m.count=0;m.at0=0;   /* экземпляры этого кадра */
    MODELS[n]=m;
  });
  VAO0();
  CLIPS=H_.clips;JOINTS=H_.joints;
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  BONE_TEX=tex2(TEX_UNIT.uBones,H_.tw,H_.th,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,bd,0);
  BONE_CPU={d:bd,w:H_.tw};
}
let BONE_CPU=null;
function half2f(h){const s=h&0x8000?-1:1,e=h>>10&31,m=h&1023;return e?s*Math.pow(2,e-15)*(1+m/1024):s*Math.pow(2,-14)*(m/1024);}
/* шумовая текстура: четыре независимых бесшовных слоя */
function mkNoise(){
  const N=256,o=new Uint8Array(N*N*4),r=mulberry(77);
  for(let ch=0;ch<3;ch++){
    const f=new Float32Array(N*N);let amp=1,tot=0;
    for(let g=4;g<=128;g*=2){
      const a=new Float32Array(g*g);for(let i=0;i<a.length;i++)a[i]=r();
      for(let y=0;y<N;y++){const fy=y/N*g,y0=fy|0,y1=(y0+1)%g,v=fy-y0,vv=v*v*(3-2*v);for(let x=0;x<N;x++){const fx=x/N*g,x0=fx|0,x1=(x0+1)%g,u=fx-x0,uu=u*u*(3-2*u);f[y*N+x]+=amp*((a[y0*g+x0]*(1-uu)+a[y0*g+x1]*uu)*(1-vv)+(a[y1*g+x0]*(1-uu)+a[y1*g+x1]*uu)*vv);}}
      tot+=amp;amp*=.55;
    }
    let lo=9,hi=-9;for(let i=0;i<f.length;i++){f[i]/=tot;lo=Math.min(lo,f[i]);hi=Math.max(hi,f[i]);}
    for(let i=0;i<f.length;i++)o[i*4+ch]=(f[i]-lo)/(hi-lo)*255;
  }
  for(let i=0;i<N*N;i++)o[i*4+3]=255;
  return tex2(TEX_UNIT.uNoise,N,N,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,o,2,true);
}
