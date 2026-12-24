"""Бетховен, соната №14 «Лунная», 1-я часть (Adagio sostenuto) для зимнего списка.
Ноты: lunnaya.json — [начало в четвертях, длительность, MIDI-номер] по голосам, сверены с изданием 1908 года (общественное достояние)
через набор Mutopia-2007/02/11-276. Рояль: Salamander Grand Piano V3 (Alexander Holm, CC BY 3.0), npm @audio-samples/piano-velocity3/5/7/9.
Пьеса длинная, поэтому режется на пять частей по границам тактов: каждая звучит до конца своих хвостов, а следующая
вступает поверх в точное время (сдвиги печатаются в конце, они же стоят в SEQ в src/sim/audio.js).
python lunnaya.py <папка с v3,v5,v7,v9> <куда>"""
import sys,os,re,glob,json,subprocess,numpy as np
from sampler import SR,midi,hall,conv,eq
root,out=sys.argv[1:3];here=os.path.dirname(os.path.abspath(__file__));V=json.load(open(os.path.join(here,'lunnaya.json')))
rng=np.random.default_rng(14)
# ---------- рояль: четыре слоя силы удара ----------
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    x=np.frombuffer(r,np.float32).reshape(-1,2).copy();e=np.abs(x).max(1);on=max(0,int(np.argmax(e>e.max()*.06))-60);return x[on:]
LAY={}
for v in (3,5,7,9):
    LAY[v]={}
    for p in glob.glob(os.path.join(root,'v%d'%v,'**','*.ogg'),recursive=True):
        m=re.match(r'([A-G]#?\d)v',os.path.basename(p))
        if m and 24<=midi(m[1])<=93:LAY[v][midi(m[1])]=load(p)
rms=lambda x:float(np.sqrt((x[:int(.5*SR)]**2).mean()))
REF={v:np.median([rms(x) for x in L.values()]) for v,L in LAY.items()}
def note(n,vel,dur,rel=.42):
    v=3 if vel<.27 else 5 if vel<.42 else 7 if vel<.6 else 9;L=LAY[v];b=min(L,key=lambda q:abs(q-n));x=L[b];r=2**((n-b)/12)
    N=min(int((dur+rel)*SR),int(len(x)/r)-2);t=np.arange(N)*r;i=t.astype(int);f=(t-i)[:,None].astype(np.float32);y=x[i]*(1-f)+x[i+1]*f
    R=min(int(rel*SR),N);y[-R:]*=((np.cos(np.linspace(0,np.pi,R))+1)/2)[:,None].astype(np.float32)
    return y*(10**((vel-.4)*26/20)*REF[5]/REF[v])
# ---------- темп: четверть ~ 54, фразы дышат, к концу замедление ----------
def bpm(b):   # b — такт с нуля, дробный
    k=54.
    for c,w,d in [(4,.7,.07),(8.9,.7,.05),(14,.8,.06),(22,.8,.09),(27.7,.8,.07),(41.2,1.2,.09),(50.8,.8,.05),(59.6,.9,.09)]:k*=1-d*np.exp(-((b-c)/w)**2)
    k*=1+.07*np.exp(-((b-33.6)/2.2)**2)+.04*np.exp(-((b-48)/1.6)**2)
    if b>64:k*=1-.30*min(1,(b-64)/3.2)
    return k
grid=np.arange(0,277,.25);sec=np.concatenate([[0],np.cumsum([.25*60/bpm(g/4) for g in grid[:-1]])]);T=lambda q:float(np.interp(q,grid,sec))
DY=[(0,.86),(4,.84),(9,.92),(14,1.),(19,.94),(24,1.12),(26,1.2),(27.8,.96),(31,1.),(34.6,1.32),(36.5,1.05),(40,.82),(42,.86),(47,1.16),(48.6,1.24),(50.5,1.),(57.6,1.16),(59.5,.84),(64,.76),(66,.66),(68,.56),(69,.54)]
dyn=lambda b:float(np.interp(b,[a for a,_ in DY],[c for _,c in DY]))
# ---------- педаль: меняется с басом и с гармонией триолей ----------
ped=set(float(b*4) for b in range(70))|{a for a,_,n in V['bottom'] if a<236}
sec_=V['topsecondary'];pcs=lambda a,b:{n%12 for t,_,n in sec_ if a<=t<b}
for h in range(1,132,2):
    if not pcs(h*2,h*2+2)<=pcs(h*2-2,h*2):ped.add(float(h*2))
ped=sorted(ped)+[290.]
def play():
    ev=[]
    for k,L in V.items():
        for i,(a,d,n) in enumerate(L):
            b=a/4;D=dyn(b);pe=next(p for p in ped if p>a+1e-6);end=max(a+d*.98,pe+.06)
            if k=='topmain':
                v=(.63 if d>.3 else .55)*D;run=31<=b<37
                if run:v=.36*D
                v+=.0025*(n-64);lead=-.016
            elif k=='topsecondary':
                j=round((a%1)*3);v=(.165+(.022 if j==0 else 0)+(.012 if a%4==0 else 0))*D;lead=0.
                if 31<=b<37:v=(.33+.0045*(n-66))*D
                if b>=59.7 and b<65:v=(.23+.003*(n-64))*D
            else:
                v=(.27 if n>=36 else .29)*D;lead=0.
                if b>=59:v=(.36 if n==56 or n==44 else .24)*D
            t=T(a)+lead+rng.normal(0,.0055);ev.append([max(0,t),T(min(end,276))+(4.5 if a>=272 else 0)-t,n,float(np.clip(v+rng.normal(0,.012),.08,.9)),a])
    return ev
ev=play();total=T(276)+4.5
CUT=[0,14,27,41,55,69];ir=hall(1.9,.02,11,.8);pre=.05;gain=None;parts=[];starts=[]
for i in range(5):
    q0,q1=CUT[i]*4,CUT[i+1]*4;E=[e for e in ev if q0-1e-6<=e[4]<q1-1e-6 or (i==4 and e[4]>=q1)];t0=T(q0)-pre;starts.append(t0+pre)
    n=int((max(e[0]+e[1] for e in E)-t0+3.2)*SR);x=np.zeros((n,2),np.float32)
    for t,d,k,v,_ in E:
        y=note(k,v,max(.3,d));s=int((t-t0)*SR);y=y[:n-s];x[s:s+len(y)]+=y
    w=conv(x,ir)[:n];w/=1;x=eq(x,32,None);x=x+eq(w,160,5200)*.16*(np.sqrt((x**2).mean())/(np.sqrt((w**2).mean())+1e-9))*2.2
    f=int(1.2*SR);x[-f:]*=np.linspace(1,0,f)[:,None]**1.5;parts.append(x)
pk=max(np.abs(p).max() for p in parts);R=np.sqrt(np.mean(np.concatenate([p[:,0] for p in parts])**2));g=.080/R   # остальные пьесы около −16 LUFS; эта чуть тише их
soft=lambda y:np.where(np.abs(y)>.6,np.sign(y)*(.6+.32*np.tanh((np.abs(y)-.6)/.32)),y)
from scipy.io import wavfile
os.makedirs(out,exist_ok=True)
full=np.zeros((int((total+4)*SR),2),np.float32)
for i,p in enumerate(parts):
    p=soft(p*g).astype(np.float32);s=int((starts[i]-pre)*SR);s=max(0,s);full[s:s+len(p)]+=p[:len(full)-s]
    w=os.path.join(out,'lunnaya%d.wav'%(i+1));wavfile.write(w,SR,(np.clip(p,-1,1)*32767).astype(np.int16))
    m=w[:-3]+'mp3';subprocess.run(['ffmpeg','-y','-v','error','-i',w,'-c:a','libmp3lame','-q:a','7','-ar','44100',m],check=True);print(i+1,'%.2f с'%(len(p)/SR),os.path.getsize(m)//1024,'КБ')
wavfile.write(os.path.join(out,'lunnaya_full.wav'),SR,(np.clip(full,-1,1)*32767).astype(np.int16))
print('шаги между частями:',[round(b-a,3) for a,b in zip(starts,starts[1:])],'всего %.0f с'%total,'пик',round(float(np.abs(full).max()),2))
