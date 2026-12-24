"""Звуки игры: слои из записей CC0 (VSCO 2 CE, SFX Kit by Wyzowl) и немного синтеза.
python sfx.py <папка VSCO> <папка sounds из @fastmotion/sfx> <куда>  ->  sfx/*.mp3 (встраиваются в игру), amb-*.mp3 (подгружаются)"""
import sys,os,subprocess,tempfile,numpy as np
from scipy.io import wavfile
from sampler import *
V,F,OUT=sys.argv[1:4];b=Bank(V);R=np.random.default_rng(7);IR=hall(1.5,.01);IRb=hall(4.,.02,dark=1.2)
def fm(p):
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        subprocess.run(['ffmpeg','-y','-v','error','-i',os.path.join(F,p+'.flac'),'-ar','44100','-c:a','pcm_s16le',t.name],check=True);x=read(t.name)
    return x/np.abs(x).max()
def vs(p,cut=None):
    x=read(os.path.join(V,p+'.wav'));m=np.abs(x).max(1);i=max(0,int(np.argmax(m>m.max()*.15))-60);x=x[i:]
    if cut:x=x[:int(cut*SR)].copy();n=int(cut*SR*.4);x[-n:]*=np.linspace(1,0,min(n,len(x)))[:,None]**2
    return x/np.abs(x).max()
def pit(x,st):
    r=2**(st/12);t=np.arange(int((len(x)-2)/r))*r;i=t.astype(int);f=(t-i)[:,None];return (x[i]*(1-f)+x[i+1]*f).astype(np.float32)
def nt(ins,n,d,v=1.,rel=.5,att=0.):
    x=b.note(ins,midi(n) if isinstance(n,str) else n,d,rel,att);return x/np.abs(x).max()*v
def mix(*L):
    """(звук, время, громкость) …"""
    N=max(int(t*SR)+len(x) for x,t,g in L);o=np.zeros((N,2),np.float32)
    for x,t,g in L:i=int(t*SR);o[i:i+len(x)]+=x*g
    return o
def room(x,w=.15,ir=None):
    y=conv(x,IR if ir is None else ir)*w;y[:len(x)]+=x;return y
def env(n,a,d):t=np.arange(n)/SR;return (np.minimum(1,t/a)*np.exp(-t/d))[:,None]
def noise(d):return R.standard_normal((int(d*SR),2)).astype(np.float32)
def bell(f=98.,d=7.):
    """башенный колокол: гул, прима, терция, квинта, номинал и верхние частичные, каждая пара слегка расстроена"""
    n=int(d*SR);t=np.arange(n)/SR;o=np.zeros((n,2))
    for r,a,k in [(.5,.55,1.),(1,.75,.75),(1.19,.8,.6),(1.5,.35,.42),(2,1.,.45),(2.52,.4,.26),(3.01,.45,.24),(4.17,.4,.16),(5.43,.28,.11),(6.8,.2,.08),(8.2,.12,.05)]:
        for c in (0,1):
            for q in (-1,1):o[:,c]+=.5*a*np.sin(2*np.pi*f*r*(1+q*.0007+c*.0002)*t+R.uniform(0,6.28))*np.exp(-t/(d*.42*k))
    o*=np.minimum(1,t/.002)[:,None];return (o/np.abs(o).max()).astype(np.float32)
W='foley/foley-wood-touch';I='impacts/impact-';P='Percussion/'
anv=lambda k,st,c=.9:pit(vs(P+'Anvil_Hit1_v%d_Sum'%k,c),st)
log=lambda h,v,rr=1,c=.35:vs(P+'LogDrum%s_MedM_v%d_rr%d_Sum'%(h,v,rr),c)
def debris(n,span,lo=-9,hi=2):return [(pit(fm(W),R.uniform(lo,hi)),.05+span*R.random()**1.5,R.uniform(.2,.55)) for _ in range(n)]
def gliss(ins,notes,step,v=.7,d=1.6):return mix(*[(nt(ins,n,d,v*(.7+.3*i/len(notes))),i*step,1.) for i,n in enumerate(notes)])
S={}
# интерфейс: дерево, бумага, струны
S['tick']=(room(mix((log('Hi',1,1,.12),0,.8),(fm('interface/click-tap-soft'),0,.5)),.05),-27)
S['select']=(room(mix((log('Hi',2,1,.22),0,.8),(pit(fm(W),3),.0,.35)),.08),-24)
S['mode']=(room(mix((fm('foley/foley-paper-slide'),0,.55),(pit(log('Hi',1,2,.2),3),.05,.6)),.08),-25)
S['deny']=(room(mix((log('Lo',2,1,.2),0,.9),(pit(log('Lo',2,2,.25),-3),.11,.9)),.08),-23)
S['pause']=(room(mix((nt('harp','A4',.7),0,.7),(nt('harp','E4',.9),.09,.8)),.2),-25)
S['resume']=(room(mix((nt('harp','E4',.7),0,.7),(nt('harp','A4',.9),.09,.8)),.2),-25)
S['coins']=(room(mix((fm('money/money-coin-stack'),0,.8),(pit(fm('money/money-coin-drop'),2),.10,.4)),.08),-24)
S['achievement']=(room(mix((gliss('harp',['D4','F#4','A4','D5','F#5','A5','D6'],.055),0,.8),(nt('horn','D4',1.1,1,.5,.04),.38,.42),(nt('horn','F#4',1.1,1,.5,.04),.38,.36),(nt('horn','A4',1.1,1,.5,.04),.38,.36),(nt('glock',98,1.6),.40,.4),(nt('glock',102,1.6),.52,.3),(nt('timp','D3',1.2),.38,.4)),.3),-20)
# стройка
for i in (1,2):S['build%d'%i]=(room(mix((fm(I+'medium-soft'),0,.8),(pit(log('Lo',3,i),-2),0,.55),(pit(fm(W),-4),.02,.5),(pit(fm(W),-1-i),.13,.5),(pit(fm(I+'light-soft'),-3),.13,.4)),.12),-20)
S['demolish']=(room(mix((fm(I+'heavy-firm'),0,.9),(pit(fm(I+'deep-soft'),-2),.02,.5),*debris(14,.55)),.14),-19)
S['collapse']=(room(mix((fm(I+'deep-hard'),0,.9),(fm(I+'heavy-hard'),.03,.7),(pit(fm(I+'heavy-firm'),-5),.22,.6),*debris(30,1.1,-12,0)),.2),-16)
S['repair']=(room(mix((anv(1,3,.5),0,.5),(pit(fm(W),-3),0,.7),(anv(1,4,.5),.17,.45),(pit(fm(W),-2),.17,.6),(anv(2,3,.6),.34,.45),(pit(fm(W),-4),.34,.7)),.12),-22)
S['upgrade']=(room(mix((anv(2,5,.8),0,.35),(gliss('harp',['G4','B4','D5','G5','B5'],.07),.06,.8),(nt('glock',95,1.4),.36,.35)),.22),-21)
for i,p in enumerate([-3,-1,-5],1):S['chop%d'%i]=(room(mix((fm(I+'light-hard'),0,.7),(pit(vs(P+'Claves1_Hit_v%d_rr1_Sum'%(1+i%3),.15),p-9),0,.6),(pit(log('Lo',3,1+i%2,.25),p),.004,.6)),.1),-21)
for i,p in enumerate([0,2,-2],1):S['mine%d'%i]=(room(mix((anv(1+i%3,7+p,.45),0,.42),(fm(I+'light-firm'),0,.8),(pit(fm('foley/foley-glass-touch'),-9+p),.02,.18)),.12),-22)
S['felled']=(room(mix((pit(vs(P+'Guiro-Slow_v1_Sum',.7),-14),0,.35),(pit(fm('foley/foley-fabric-slide'),-5),.25,.6),(fm(I+'deep-soft'),.55,.9),(pit(fm(I+'medium-soft'),-4),.56,.6),(pit(fm('foley/foley-fabric-touch'),-3),.62,.5)),.14),-20)
S['hero']=(room(mix((nt('horn','G3',.22,1,.12,.02),0,.7),(nt('horn','C4',.22,1,.12,.02),.2,.75),(nt('horn','E4',.9,1,.5,.02),.4,.8),(nt('horn','G3',.9,1,.5,.02),.4,.5),(nt('timp','C3',1.2),.4,.5)),.3),-20)
# мир
S['caravan']=(room(mix(*[(vs(P+'Sleighbells_Hit_v1_rr%d_Mid'%(1+i%2),.4),i*.22,.35+.1*(i%2)) for i in range(6)],*[(nt('harp',n,1.2),t,.7) for n,t in [('D4',.0),('A4',.22),('B4',.44),('A4',.66),('D5',.88),('F#5',1.1)]]),.2),-22)
S['autumn']=(room(mix(*[(nt('harp',n,2),t,.7) for n,t in [('A5',0),('F5',.35),('D5',.7),('A4',1.05),('D4',1.4)]],(nt('oboe','F5',1.,1,.4,.05),.7,.35),(nt('oboe','D5',1.8,1,.8,.05),1.65,.35),(nt('cello','D3',2.2,1,1.,.4),1.2,.4)),.35),-22)
S['winter']=(room(mix(*[(nt('glock',midi(n)+12,2.4),t,.5) for n,t in [('B5',0),('G5',.4),('E5',.8),('B4',1.2)]],(nt('vlntr','E6',2.6,1,1.2,1.),.2,.22),(nt('vlntr','B5',2.6,1,1.2,1.),.2,.2),(eq(noise(3.6),500,2200)*(np.sin(np.linspace(0,np.pi,int(3.6*SR)))**2)[:,None]*.2,0,.8)),.4),-22)
S['thunder1']=(fm('cinematic-hits/cinematic-thunder-big'),-15);S['thunder2']=(pit(fm('cinematic-hits/cinematic-thunder-massive'),-1),-15)
S['bell']=(room(bell(),.22,IRb),-19)
S['nightfall']=(room(mix((nt('horn','D3',.9,1,.3,.05),0,.7),(nt('horn','A3',2.,1,.9,.05),.85,.85),(nt('horn','D3',2.,1,.9,.05),.85,.5),(nt('timp','D3',1.6),.85,.45),(vs(P+'BDrumNewhit_v3_rr1_Sum',1.6),0,.45)),.4,IRb),-20)
S['bless']=(room(mix((fm('shimmers/shimmer-medium-soft'),.1,.35),(gliss('harp',['A4','C#5','E5','A5','C#6','E6'],.08),0,.7),(nt('glock',100,2),.5,.35)),.35),-22)
# обряд и рассвет
S['rite']=(room(mix((pit(fm('risers-and-fallers/riser-4s-soft'),0)[:int(3.3*SR)],0,.4),(vs('VSCO 1 Percussion/varMetal/Gong/gong_roll_medium_f',3.4),0,.45),*[(nt('vlatr',n,3.,1,.3,1.6),0,.35) for n in ('C4','Db4','G4')],(nt('bass','C2',3.,1,.3,1.5),0,.6)),.3,IRb),-19)
S['morphburst']=(room(mix((fm('cinematic-hits/cinematic-drum-massive'),0,.9),(vs('VSCO 1 Percussion/varMetal/Gong/gong_hit_f',4.),0,.5),*[(nt('tuba',n,1.4,1,.8),0,.35) for n in ('C2','G2')],*[(nt('vlatr',n,1.6,1,.9),0,.3) for n in ('C4','Db4','F#4')]),.3,IRb),-15)
S['morph']=(room(mix((pit(fm('appear-and-vanish/appear-poof'),-4),0,.7),(pit(fm('whooshes/whoosh-fast-soft'),-5),0,.5)),.15),-22)
S['dawn']=(room(mix((gliss('harp',['D4','A4','D5','F#5','A5','D6','F#6'],.13,.7,2.4),0,.8),*[(nt('vln',n,2.8,1,1.3,.8),.3,.28) for n in ('A4','D5','F#5')],(nt('cello','D3',3.,1,1.3,.7),.3,.4),(nt('horn','A3',2.4,1,1.2,.3),.8,.3),*[(nt('glock',n,2.4),t,.3) for n,t in [(98,.95),(102,1.1),(105,1.25)]]),.35),-20)
S['lost']=(room(mix((bell(82.4,6.),0,.8),*[(nt('cello',n,2.6,1,1.4,.3),.5,.45) for n in ('A2','E3','C4')],(nt('bass','A1',3.,1,1.4,.3),.5,.6),(nt('horn','E3',1.2,1,.4,.05),.6,.4),(nt('horn','C3',2.2,1,1.2,.05),1.75,.45)),.35,IRb),-18)
# бой
for i,p in enumerate([3,5,1],1):S['arrow%d'%i]=(room(mix((pit(vs(P+'Quinto-Tap1_v1_rr%d_Sum'%(1+i%2),.12),7+p),0,.35),(pit(fm('swishes-and-zips/swish-soft'),p),.01,.8)),.06),-27)
for i,p in enumerate([0,-2,2],1):S['hit%d'%i]=(room(mix((pit(fm(I+['medium-soft','light-firm','medium-firm'][i-1]),p),0,.8),(pit(fm('foley/foley-fabric-touch'),p-2),0,.35)),.07),-24)
for i,p in enumerate([-3,-6,0],1):S['mobdie%d'%i]=(room(mix((pit(fm('appear-and-vanish/appear-poof'),p),.0,.7),(pit(fm(I+'medium-soft'),p-3),0,.6),(pit(vs(P+'Guiro-Hit_v1_rr%d_Sum'%(1+i%2),.3),p-7),.02,.25)),.12),-23)
for i,p in enumerate([-2,-5],1):S['bhit%d'%i]=(room(mix((pit(fm(I+'heavy-soft'),p),0,.8),(pit(fm(W),p-3),.01,.6),(pit(fm(W),p),.07,.3)),.12),-21)
S['orb']=(room(mix((pit(fm('shimmers/shimmer-short-soft'),-3),0,.5),(pit(fm('whooshes/whoosh-fast-soft'),2),0,.6)),.12),-26)
S['boom']=(room(mix((fm('booms-and-bass/boom-hit-soft'),0,.8),(fm(I+'heavy-hard'),0,.6),*debris(6,.4)),.16),-18)
def howl(pts,seed,v=1.):
    """волчий вой: кривая высоты по точкам (секунды, Гц), гортанные обертоны, лёгкое дрожание и дыхание"""
    r=np.random.default_rng(seed);T=pts[-1][0];n=int(T*SR);t=np.arange(n)/SR
    f=np.exp(np.interp(t,[a for a,_ in pts],np.log([c for _,c in pts])));k=np.hanning(int(.12*SR));f=np.convolve(np.pad(f,len(k)//2,'edge'),k/k.sum(),'valid')[:n]
    dr=np.interp(t,np.arange(0,T+.2,.09),r.normal(0,1,len(np.arange(0,T+.2,.09))));f=f*(1+.007*np.sin(2*np.pi*5.2*t)*np.minimum(1,t/1.2)+.004*dr);ph=2*np.pi*np.cumsum(f)/SR
    y=sum(a*np.exp(-((h*f-760)/900)**2*.5)*np.sin(h*ph+h) for h,a in [(1,1.),(2,.75),(3,.42),(4,.22),(5,.10)])
    y=y+.05*r.standard_normal(n)*np.abs(y);e=np.minimum(1,t/.22)*np.minimum(1,(T-t)/.55)**1.3;y=y*e*(.8+.2*np.sin(np.pi*t/T))*v;return np.stack([y,y],1).astype(np.float32)
S['howl']=(room(mix((howl([(0,290),(.35,470),(.8,610),(1.7,585),(2.3,470),(2.75,330)],1),0,.9),(howl([(0,340),(.4,560),(.9,735),(1.4,700),(1.9,520)],2),.75,.34)),.42),-21)
S['pet']=(room(mix((eq(noise(.16)*env(int(.16*SR),.012,.05),180,1100),0,1.),(howl([(0,520),(.09,780),(.26,560)],3)*.5,.13,.5),(eq(noise(.13)*env(int(.13*SR),.01,.04),200,1300),.44,.7)),.1),-25)
def save(name,x,lv,q,mono=True,trim=True):
    x=eq(x,35)
    if trim:
        e=np.convolve(np.abs(x).max(1),np.ones(200)/200,'same');k=np.where(e>e.max()*.006)[0];x=x[max(0,k[0]-60):k[-1]+1];n=min(len(x)//4,int(.25*SR));x[-n:]*=(np.linspace(1,0,n)**2)[:,None]
    # громкость по самому громкому отрезку 60 мс; пик не выше -1 дБ
    m=x.mean(1);w=int(.06*SR);p=np.sqrt(np.convolve(m**2,np.ones(w)/w,'same').max());x=x*10**((lv+6)/20)/p;pk=np.abs(x).max();c=.89
    if pk>c:x=np.sign(x)*np.where(np.abs(x)>c*.6,c*.6+c*.4*np.tanh((np.abs(x)-c*.6)/(c*.4)),np.abs(x))
    if mono:x=x.mean(1)
    f=os.path.join(OUT,name+'.wav');wavfile.write(f,SR,(x*32767).astype(np.int16));g=f[:-4]+'.mp3'
    subprocess.run(['ffmpeg','-y','-v','error','-i',f,'-c:a','libmp3lame',*q,g],check=True);os.remove(f);return len(x)/SR,os.path.getsize(g),np.abs(x).max()
# ---------- фон: петли. В файле период и ещё хвост того же периода, игра крутит внутреннюю часть, стык не слышен
def wrap(x,P):
    n=int(P*SR);y=x[:n].copy();k=min(len(x)-n,n)
    if k>0:y[:k]+=x[n:n+k]
    return y
def perno(P,lo,hi,sl=0.):
    """периодический шум со срезами по спектру"""
    n=int(P*SR);f=np.fft.rfftfreq(n,1/SR);H=1/(1+(lo/np.maximum(f,1))**4)*1/(1+(f/hi)**4)*np.maximum(f,20)**(-sl);o=[]
    for c in (0,1):z=np.fft.irfft(np.fft.rfft(R.standard_normal(n))*H,n);o.append(z/z.std())
    return np.stack(o,1)
def slow(P,ks,seed):
    r=np.random.default_rng(seed);t=np.arange(int(P*SR))/SR/P;x=sum(np.sin(2*np.pi*(k*t+r.random()))/k**.5 for k in ks);x-=x.min();return (x/x.max())[:,None]
def rain(P=9.):
    x=perno(P,700,7500,.35)*.5+perno(P,120,600,.5)*.28;N=int(P*SR);d=np.zeros((N+SR,2))
    for _ in range(900):   # отдельные капли по крышам и листьям
        i=R.integers(0,N);n=int(R.uniform(.006,.03)*SR);f=R.uniform(900,4200);t=np.arange(n)/SR;s=np.sin(2*np.pi*f*t*(1+t*6))*np.exp(-t*R.uniform(150,420))*R.random()**3*3.;a=R.random();d[i:i+n,0]+=s*a;d[i:i+n,1]+=s*(1-a)
    return x+wrap(d,P)
def wind(P=16.):return perno(P,60,380,.6)*(.25+.75*slow(P,[1,2,3,5],4))+perno(P,300,1100,.8)*.35*slow(P,[1,3,4,7],5)**2
def blizzard(P=16.):
    g=slow(P,[1,2,3,5],9);x=perno(P,150,900,.5)*(.3+.7*g)*.7
    for f,k,sd in [(520,.5,1),(760,.4,2),(1130,.22,3)]:x+=perno(P,f*.94,f*1.06)*k*slow(P,[1,2,4,5,7],20+sd)**2*1.2
    return x+perno(P,2500,7000)*.05*g
def birds(P=24.):
    N=int(P*SR);o=np.zeros((N+3*SR,2),np.float32)
    def put(s,t,pan,g):i=int(t*SR);o[i:i+len(s),0]+=s*g*np.cos(pan);o[i:i+len(s),1]+=s*g*np.sin(pan)
    def syl(f0,f1,d,vib=0,vr=28,h=.18):
        n=int(d*SR);t=np.arange(n)/SR;u=t/d;f=f0*(f1/f0)**u*(1+vib*np.sin(2*np.pi*vr*t));ph=2*np.pi*np.cumsum(f)/SR;return (np.sin(ph)+h*np.sin(2*ph))*np.sin(np.pi*u)**.7
    t=.4
    while t<P-.5:
        k=R.integers(0,4);pan=R.uniform(.15,1.42);g=R.uniform(.25,1.);f=R.uniform(.9,1.12)
        if k==0:   # синица: две ноты по кругу
            for j in range(R.integers(3,6)):put(syl(4300*f,4200*f,.10),t+j*.30,pan,g*.7);put(syl(3300*f,3250*f,.13),t+j*.30+.13,pan,g*.7)
            t+=1.6
        elif k==1:   # зяблик: спуск с росчерком
            for j in range(9):put(syl(5200*f*.94**j,4300*f*.94**j,.055),t+j*.085,pan,g*.5*(.5+j/16))
            put(syl(2700*f,4600*f,.16,.03),t+.80,pan,g*.6);t+=1.2
        elif k==2:   # свист дрозда
            for j in range(R.integers(2,5)):a=R.uniform(1900,2900);put(syl(a,a*R.uniform(.8,1.3),R.uniform(.14,.3),.012,11,.08),t,pan,g*.8);t+=R.uniform(.25,.42)
        else:   # воробей
            for j in range(R.integers(2,6)):put(syl(3900*f,3000*f*R.uniform(.9,1.1),.06,.05,60,.4),t,pan,g*.35);t+=R.uniform(.12,.26)
        t+=R.uniform(.5,2.4)
    x=eq(o,900,9000);y=conv(x,IR)*.55;y[:len(x)]+=x*.8;L=wrap(y,P);return L/np.abs(L).max()*3+perno(P,250,2200,.8)*.035
def crickets(P=8.):
    N=int(P*SR);t=np.arange(N)/SR;o=np.zeros((N,2))
    for f,rate,bl,pan,g in [(4150,4,3,.3,1.),(4480,3.5,4,1.2,.7),(3890,2.5,3,.8,.5),(5050,5,2,.1,.3)]:
        n=int(round(rate*P));u=(t*n/P)%1;k=u*2.2*bl;am=np.where(k<bl,np.sin(np.pi*(k%1))**2,0);s=np.sin(2*np.pi*round(f*P)/P*t)*am*g*(.7+.3*np.sin(2*np.pi*t/P*2+f));o[:,0]+=s*np.cos(pan);o[:,1]+=s*np.sin(pan)
    y=conv(np.concatenate([o,o]).astype(np.float32),IR)[N:2*N]*.35;return o*.6+y+perno(P,150,900,.8)*.03
os.makedirs(OUT,exist_ok=True);tot=0
os.makedirs(os.path.join(OUT,'sfx'),exist_ok=True)
ONLY=sys.argv[4:]   # можно пересобрать только часть
for k,(x,lv) in S.items():
    if ONLY and k not in ONLY:continue
    d,z,pk=save('sfx/'+k,x,lv,['-q:a','7' if len(x)>SR else '6']);tot+=z;print('%-12s %.2f с %5.1f КБ пик %.2f'%(k,d,z/1024,pk))
print('эффекты всего',tot//1024,'КБ')
for k,f in dict(rain=rain,wind=wind,blizzard=blizzard,birds=birds,crickets=crickets).items():
    if ONLY and k not in ONLY:continue
    x=f().astype(np.float32);P_=len(x);x=x/np.sqrt((x**2).mean());y=np.concatenate([x[-int(.25*SR):],x,x[:int(.25*SR)]])*10**(-26/20);pk=np.abs(y).max();y=y*min(1,.8/pk)
    f_=os.path.join(OUT,'amb-%s.wav'%k);wavfile.write(f_,SR,(y*32767).astype(np.int16));subprocess.run(['ffmpeg','-y','-v','error','-i',f_,'-c:a','libmp3lame','-q:a','7',f_[:-4]+'.mp3'],check=True);os.remove(f_)
    print(k,'период %.1f с'%(P_/SR),os.path.getsize(f_[:-4]+'.mp3')//1024,'КБ пик %.2f'%np.abs(y).max())
