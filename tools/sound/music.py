"""Музыка игры: тринадцать пьес, сочинённых для неё. Ноты ниже, исполнение — живые записи VSCO 2 CE (CC0).
python music.py <папка VSCO> <куда> [имена…]"""
import sys,os,re,subprocess,numpy as np
from scipy.io import wavfile
from sampler import *
Q={'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'maj7':(0,4,7,11),'sus2':(0,2,7),'sus4':(0,5,7),'add9':(0,4,7,14),'madd9':(0,3,7,14),'5':(0,7,12)}
def chord(s):
    a,*b=s.split('/');m=re.match(r'([A-G][#b]?)(.*)',a);r=midi(m[1]+'0')%12;return r,[(r+i)%12 for i in Q[m[2]]],(midi(b[0]+'0')%12 if b else r)
def near(pc,lo):return lo+(pc-lo)%12
class Song:
    def __init__(s,bank,bpm,meter=4,seed=1,swing=0):s.b=bank;s.bpm=bpm;s.m=meter;s.ev=[];s.r=np.random.default_rng(seed)
    def add(s,ins,beat,n,dur,v,rel=.3,att=0.,hum=1.):s.ev.append((ins,beat,n,dur,v,rel,att,hum))
    def mel(s,ins,bar,txt,v,leg=1.04,rel=.22,att=0.,tr=0):
        """мелодия: 'F#5:1.5 E5:.5 -:1 | …'; фраза дышит — громче к середине, тише к концу"""
        t=bar*s.m
        for ph in txt.split('||'):
            L=[(a.split(':')[0],float(a.split(':')[1])) for a in ph.replace('|',' ').split()];T=sum(d for _,d in L);u=0
            for i,(k,d) in enumerate(L):
                if k!='-':
                    sh=.80+.28*np.sin(np.pi*min(1,(u+.1)/T)**.8);acc=1.05 if u%s.m==0 else 1.
                    n=midi(k)+tr;s.add(ins,t+u,n,d*leg,v*sh*acc*(.92 if d<.75 else 1),rel,att)
                u+=d
            t+=T
        return t/s.m
    def bars(s,bar,txt):
        out=[]
        for i,c in enumerate(txt.replace('|',' ').split()):
            for j,h in enumerate(c.split(',')):n=len(c.split(','));out.append(((bar+i)*s.m+j*s.m/n,s.m/n,chord(h)))
        return out
    def pad(s,ins,ch,lo,v,k=3,att=.5,rel=.9,skip=()):
        """аккорды с плавным голосоведением: каждый голос идёт к ближайшей ноте"""
        prev=None
        for t,d,(r,p,b) in ch:
            if prev is None:vo=sorted(near(x,lo) for x in p[:k])
            else:
                import itertools
                best=None
                for pm in itertools.permutations(p,k) if len(p)>=k else [p]:
                    vo=[min((x+12*o for o in range(1,9)),key=lambda q:abs(q-a)+(9 if q<lo-3 or q>lo+15 else 0)) for x,a in zip(pm,prev)]
                    c=sum(abs(a-q) for a,q in zip(prev,vo))+(20 if len(set(vo))<k else 0)
                    if best is None or c<best[0]:best=(c,vo)
                vo=best[1]
            prev=vo
            for i,n in enumerate(vo):s.add(ins,t,n,d*1.02,v*(1-.06*i),rel,att)
    def bass(s,ins,ch,lo,v,pat,rel=.3,att=0.):
        for t,d,(r,p,b) in ch:
            for u,k,l in pat:
                if u<d:s.add(ins,t+u,near(b if k==0 else near(p[2],0),lo)+(12 if k==2 else 0),min(l,d-u),v*(1 if u==0 else .8),rel,att)
    def arp(s,ins,ch,lo,v,pat,step,rel=1.6,ring=3.):
        for t,d,(r,p,b) in ch:
            base=sorted(near(x,lo) for x in p);sc=[near(b,lo-12)]+base+[x+12 for x in base]+[x+24 for x in base]
            i=0
            while i*step<d-1e-6:
                k=pat[i%len(pat)]
                if k is not None:s.add(ins,t+i*step,sc[k],ring,v*(1.12 if i==0 else .86+.1*((i%2)==0)),rel)
                i+=1
    def render(s,mix,tail=4.,ir=None,wet=.25,out=1.):
        """mix: инструмент -> (громкость, панорама, посыл в зал, срез низа, срез верха)"""
        spb=60/s.bpm;T=max(e[1]+min(e[3],8) for e in s.ev)*spb+tail;N=int(T*SR);dry=np.zeros((N,2),np.float32);snd=np.zeros((N,2),np.float32);st={}
        by={}
        for e in s.ev:by.setdefault(e[0],[]).append(e)
        for ins,L in by.items():
            g,pan,w,lo,hi=mix[ins];buf=np.zeros((N,2),np.float32)
            name=ins.split('.')[0]
            for _,bt,n,d,v,rel,att,h in L:
                x=s.b.note(name,n+s.r.normal(0,.02),d*spb,rel,att);t=max(0,bt*spb+.25+s.r.normal(0,.008)*h);i=int(t*SR);k=min(len(x),N-i)
                if k>0:buf[i:i+k]+=x[:k]*v*10**(s.r.normal(0,.5)*h/20)
            buf=eq(buf,lo,hi);a=(pan+1)*np.pi/4;L0=buf.mean(1);wd=.45   # ширину записи частично сводим к точке на сцене
            buf=np.stack([(buf[:,0]*wd+L0*(1-wd))*np.cos(a),(buf[:,1]*wd+L0*(1-wd))*np.sin(a)],1)*1.41*g
            st[ins]=buf;dry+=buf;snd+=buf*w
        rv=conv(eq(snd,160,9000),ir)[:N]*wet;x=dry+rv
        s.stem={k:20*np.log10(np.sqrt((b**2).mean())+1e-9) for k,b in st.items()}
        return master(x*out)
def master(x,lufs=-19.):
    x=eq(x,32);x=x+.45*eq(x,3200,None,1)   # немного воздуха сверху: динамики телефона его любят
    e=np.sqrt(np.convolve((x**2).mean(1),np.ones(8820)/8820,'same'))+1e-6;th=np.percentile(e,80);x=x*(np.minimum(1,(th/e)**.35))[:,None]   # мягкая компрессия пиков громкости
    y=eq(x,90);p=np.array([(y[i:i+17640]**2).mean() for i in range(0,len(y)-17640,8820)]);p=p[p>p.max()*.01];g=10**(lufs/20)/np.sqrt(p.mean());x=x*g
    pk=np.abs(x).max();c=.82
    if pk>c:x=np.where(np.abs(x)>c*.7,np.sign(x)*(c*.7+(c*.3)*np.tanh((np.abs(x)-c*.7)/(c*.3))),x)
    f=int(1.8*SR);x[-f:]*=(np.cos(np.linspace(0,np.pi,f))[:,None]+1)/2
    return x.astype(np.float32)

# --------------------------------------------------------------- пьесы
def leto1(b):
    """Лето, «Утро над крышами»: ре мажор, флейта и арфа, потом скрипки"""
    s=Song(b,84,4,11);I='D | Gmaj7';A='D | A/C# | Bm7 | G | D/F# | G | Em7 | A';B='G | A | F#m | Bm | G | D/F# | Em7 | A7';C='D | A/C# | Bm7 | G | Em7 | A7 | D | D'
    ch=s.bars(0,'|'.join([I,A,B,C]));s.arp('harp',ch,62,.55,[0,2,3,4,5,4,3,2],.5);
    a='F#5:1.5 E5:.5 D5:1 A4:1 | E5:1.5 F#5:.5 E5:2 | D5:1.5 C#5:.5 B4:1 D5:1 | B4:1.5 D5:.5 G5:2 || F#5:1.5 G5:.5 A5:1 F#5:1 | E5:1 D5:1 B4:2 | E5:1 F#5:.5 G5:.5 B5:1 G5:1 | F#5:.5 E5:2.5 -:1'
    s.mel('flute',2,a,.8)
    s.mel('vln',10,'B5:3 A5:1 | A5:1 G5:1 E5:2 | F#5:2 C#5:1 E5:1 | D5:3 F#5:1 || G5:2 F#5:1 D5:1 | A4:2 D5:1 F#5:1 | G5:1.5 F#5:.5 E5:1 B4:1 | C#5:2 E5:2',.8,1.08,.4,.12)
    s.mel('clar',10,'D4:4 | C#4:4 | A3:2 C#4:2 | B3:2 D4:2 || B3:4 | A3:4 | B3:2 E4:2 | G4:2 C#4:2',.5,1.02,.3,.08)
    c='F#5:1.5 E5:.5 D5:1 A4:1 | E5:1.5 F#5:.5 E5:2 | D5:1.5 C#5:.5 B4:1 D5:1 | G5:1 B5:1 A5:1 G5:1 || F#5:1 G5:.5 F#5:.5 E5:1 B4:1 | C#5:1 E5:1 A5:1 G5:1 | F#5:4 | -:4'
    s.mel('flute',18,c,.8);s.mel('vln',18,c,.42,1.08,.4,.12,-12)
    s.pad('vla',ch[2:],55,.42,3);s.pad('cello',ch[10:],48,.4,2)
    s.bass('basspz',ch[2:24],33,.8,[(0,0,1.8),(2,1,1.5)]);s.bass('cello',ch[24:],36,.4,[(0,0,4)],1.,.3)
    for t,n in [(25,86),(25.25,90),(25.5,93)]:s.add('glock',t*4,n,2,.5)
    return s.render(dict(harp=(.50,-.35,.8,90,None),flute=(.40,.12,.9,200,9000),vln=(.34,-.3,1,180,8000),clar=(.26,.3,.9,120,7000),vla=(.16,.25,1,130,5500),cello=(.24,.3,.8,60,4500),basspz=(.40,.1,.4,35,3500),glock=(0.36,.4,1.2,500,None)),ir=hall(2.3),wet=.30)
def leto2(b):
    """Лето, «Ярмарочный вальс»: соль мажор, три четверти, кларнет и щипки"""
    s=Song(b,112,3,12);I='G Em C D';A='G Em C D G Em Am D';A2='G Em C D G/B Am7 D7 G';B='C G/B Am G/D C G/B A7 D';E='C D7 G G'
    ch=s.bars(0,' '.join([I,A,A2,B,A2,E]))
    a='B4:2 D5:1 | G5:2 E5:1 | E5:1 D5:1 C5:1 | D5:3 || B4:1 C5:1 D5:1 | E5:2 B4:1 | C5:1 B4:1 C5:1 | A4:3';a2='B4:2 D5:1 | G5:2 A5:1 | G5:1 E5:1 C5:1 | F#5:2 D5:1 || G5:1 D5:1 B4:1 | E5:1 C5:1 A4:1 | A4:1 C5:1 F#4:1 | G4:3'
    s.mel('clar',4,a,.8,1.);s.mel('clar',12,a2,.8,1.);s.mel('flute',12,a2,.4,1.,tr=12)
    s.mel('flute',20,'E5:2 G5:1 | D5:2 B4:1 | C5:1 D5:1 E5:1 | D5:3 || E5:1 G5:1 C6:1 | B5:2 G5:1 | A5:1 G5:1 E5:1 | F#5:3',.8,1.02)
    s.mel('vln',28,a2,.75,1.05,.35,.08);s.mel('clar',28,a2,.5,1.,tr=-12);s.mel('clar',36,'E5:1 C5:1 E5:1 | D5:1 A4:1 F#4:1 | G4:3 | -:3',.6)
    for i,(t,d,(r,p,bb)) in enumerate(ch[:39]):
        s.add('cellopz',t,near(bb,43),1.,.9)
        for u in (1,2):
            for x in p[:3]:s.add('vlnpz',t+u,near(x,59),.8,.42 if u==1 else .34)
    s.arp('harp',ch[4:],62,.42,[None,1,2,3,4,3],.5);s.pad('vla',ch[20:],55,.4,3,.3,.6);s.arp('harp.2',ch[39:],55,.6,[0,2,4,5,6,7],.33)
    s.arp('glock',ch[:4],79,.5,[3,None,2,None,1,None],.5)
    return s.render(dict(clar=(.40,.15,.8,130,8000),flute=(.32,-.15,.9,200,9000),vln=(.32,-.3,1,180,8000),cellopz=(.42,.25,.5,50,4500),vlnpz=(.24,-.35,.7,150,7000),harp=(.30,-.1,.9,90,None),**{'harp.2':(.34,-.1,.9,90,None)},vla=(.20,.3,1,130,5500),glock=(0.25,.45,1.2,500,None)),ir=hall(1.9),wet=.27)
def osen(b):
    """Осень, «Листья на колоколе»: ре минор, гобой, скрипка соло, фортепиано"""
    s=Song(b,66,4,13);ch=s.bars(0,'Dm Bbmaj7 | Dm Bb F C Gm Dm/F Bb A | Bb C Am Dm Gm A7 Dm Dm | Bbmaj7 Dm')
    s.arp('piano',ch,57,.6,[0,1,2,3,4,3,2,1],.5,1.2,2.4)
    s.mel('oboe',2,'A4:2 D5:1 E5:1 | F5:3 D5:1 | C5:2 A4:1 C5:1 | G4:1 C5:1 E5:2 || D5:1.5 C5:.5 Bb4:2 | A4:2 D5:1 F5:1 | D5:1.5 E5:.5 F5:1 D5:1 | E5:2 C#5:2',.8,1.03,.28)
    s.mel('solo',10,'D5:2 F5:2 | E5:2 G5:1 E5:1 | C5:2 E5:2 | F5:1.5 E5:.5 D5:2 || Bb4:1 D5:1 G5:2 | F5:1 E5:1 C#5:2 | D5:4',.8,1.05,.35,.06)
    s.mel('oboe',10,'-:4 | -:4 | -:4 | A4:4 || G4:4 | E4:2 G4:2 | F4:4',.45,1.03,.3,.06)
    s.mel('solo',18,'A4:1 D5:1 F5:2 | D5:4',.6,1.05,.6,.06)
    s.pad('cello',ch[2:],50,.42,3,.6,1.);s.pad('vla',ch[10:],57,.32,2,.6,1.);s.bass('bass',ch[2:],31,.42,[(0,0,4)],.8,.25)
    return s.render(dict(piano=(.46,-.2,.7,60,7000),oboe=(.24,.2,.9,200,7500),solo=(.27,-.15,1,190,8000),cello=(.24,.3,.9,60,4500),vla=(.17,-.3,1,130,5000),bass=(.22,.1,.6,34,2500)),ir=hall(2.5,dark=1.2),wet=.32)
def zima(b):
    """Зима, «Тихий снег»: ми минор, фортепиано, колокольчики, высокие скрипки"""
    s=Song(b,60,4,14);ch=s.bars(0,'Em | Em Cmaj7 G/B D Em Cmaj7 Am7 Bm | Cmaj7 D Em Em Cmaj7 G/B Am7 Bsus4 | Em')
    s.mel('piano',1,'B4:1 E5:1 F#5:2 | G5:2 E5:2 | D5:1 B4:1 D5:2 | A4:4 || B4:1 E5:1 F#5:1 B5:1 | G5:3 E5:1 | C5:1 E5:1 G5:2 | F#5:4 || E5:1 G5:1 B5:2 | A5:2 F#5:2 | G5:1 F#5:1 E5:2 | B4:4 || E5:2 D5:1 C5:1 | D5:2 B4:2 | C5:1 B4:1 A4:2 | B4:4 || E5:4',.85,1.6,1.4)
    for t,d,(r,p,bb) in ch:
        s.add('piano',t,near(bb,40),5,.5,1.5);s.add('piano',t+1,near(p[2],50),4,.36,1.5);s.add('piano',t+2,near(p[1],55),3,.38,1.5)
    for bar,n in [(0,'B5'),(2,'E6'),(4,'A5'),(4.5,'D6'),(6,'B5'),(8,'F#6'),(9.5,'G5'),(11.5,'E6'),(12,'B5'),(13.5,'G6'),(15,'E6'),(16.5,'F#6'),(17,'E6'),(17.25,'B6')]:s.add('glock',bar*4+.5,midi(n)+12,3,.6)
    s.pad('vln',ch[3:],71,.36,2,1.4,1.8);s.pad('cello',ch[5:],48,.36,2,1.2,1.6);s.bass('bass',ch[9:],28,.34,[(0,0,4)],1.4,.6)
    s.arp('harp',ch[9:17],64,.34,[None,2,None,4,None,5,None,3],.5)
    return s.render(dict(piano=(.52,-.08,.8,50,7500),glock=(0.32,.35,1.5,500,None),vln=(.12,-.3,1.2,250,6500),cello=(.18,.3,1,60,3800),bass=(.18,.05,.7,34,2200),harp=(.26,.3,1.1,90,None)),ir=hall(3.2,.025),wet=.40)
def noch(b):
    """Ночь, «До рассвета»: ре минор, пульс виолончелей, валторна, литавры"""
    s=Song(b,96,4,15);ch=s.bars(0,'Dm Dm | Dm Dm Bb Bb Gm Gm A A | Dm F Bb Gm Dm/A A Dm Dm | Dm Dm Bb Bb Gm A7 Dm Dm | Dm')
    for i,(t,d,(r,p,bb)) in enumerate(ch[:26]):
        lo=near(bb,38);q=[lo,lo,near(p[2],lo),lo,lo+12,lo,near(p[2],lo),near(p[1],lo)]
        for k,n in enumerate(q):s.add('cellosp',t+k*.5,n,.4,(1. if k in (0,4) else .62)*(.8+.02*min(i,10)),.12)
        if i%2==0:s.add('timp',t,near(bb,43) if near(bb,43)<54 else near(bb,43)-12,2,.8)
        if i%4==3:
            for u,v in [(2.5,.35),(3,.45),(3.5,.6)]:s.add('timp',t+u,near(p[2],45),1,v)
    h='D4:3 F4:1 | A4:4 | Bb4:2 A4:1 F4:1 | D4:4 || G4:3 A4:1 | Bb4:2 G4:2 | A4:4 | C#4:2 E4:2'
    s.mel('horn',2,h,.8,1.03,.3,.03)
    s.mel('vln',10,'D5:2 A5:2 | C6:2 A5:2 | Bb5:3 A5:1 | G5:2 D5:2 || F5:2 A5:2 | G5:1 F5:1 E5:2 | D5:4 | -:4',.8,1.06,.4,.1);s.mel('bsn',10,'D4:4 | C4:4 | D4:4 | Bb3:4 || A3:4 | C#4:4 | D4:4 | A3:4',.5,1.02,.3,.05)
    s.mel('horn',18,'D4:3 F4:1 | A4:4 | Bb4:2 A4:1 F4:1 | D4:4 || G4:2 Bb4:2 | A4:2 C#4:2 | D4:4 | -:4',.8,1.03,.4,.03);s.mel('vln',18,'F5:4 | E5:2 D5:2 | D5:4 | F5:4 || G5:4 | E5:4 | F5:2 E5:2 | D5:4',.5,1.06,.5,.2)
    s.pad('vlatr',ch[2:],57,.36,2,.5,.6);s.pad('cello',ch[10:],50,.34,2,.4,.7);s.bass('bass',ch,33,.4,[(0,0,4)],.4,.05);s.add('timp',26*4,45,4,.6);s.add('bass',26*4,38,4,.5,1.5)
    return s.render(dict(cellosp=(.34,.25,.5,55,5000),timp=(.46,-.1,.8,40,3500),horn=(.30,-.3,1.,90,5000),vln=(.27,-.3,1,180,7500),bsn=(.20,.2,.8,80,5000),vlatr=(.13,.3,1,140,5000),cello=(.18,.3,.8,60,4500),bass=(.24,.1,.5,34,2500)),ir=hall(2.1),wet=.27)
def demon(b):
    """Путь тьмы, «Багровая луна»: до фригийский, низкие струнные, туба, литавры-сердце"""
    s=Song(b,72,4,16);ch=s.bars(0,'C5 C5 | Cm Db Cm Bbm Cm Db Ab G | Fm Cm Db G Cm Db Cm Cm | C5 C5')
    s.mel('bsn',2,'C4:3 Db4:1 | F4:2 Db4:2 | Eb4:1 Db4:1 C4:2 | Bb3:2 Db4:2 || C4:2 G4:2 | Ab4:3 F4:1 | Eb4:2 C4:2 | B3:4',.8,1.03,.3)
    s.mel('solo',10,'C5:2 Ab4:2 | G4:3 Eb5:1 | F5:2 Db5:2 | D5:1 B4:3 || C5:2 Eb5:2 | Db5:1 F5:1 Ab5:2 | G5:4 | C5:4',.8,1.05,.4,.08);s.mel('cello',10,'F3:4 | Eb3:4 | Db3:4 | B2:4 || C3:4 | Db3:4 | Eb3:4 | C3:4',.6,1.05,.6,.2)
    for i,(t,d,(r,p,bb)) in enumerate(ch):
        s.add('timp',t,near(bb,41),1.5,.75);s.add('timp',t+.6,near(bb,41),1.2,.42)
        if i>1:s.add('timp',t+2,near(bb,41),1.5,.5);s.add('timp',t+2.6,near(bb,41),1.2,.3)
        if i%4==0 and i<18:s.add('piano',t,near(bb,24),8,.9,3.);s.add('piano',t+.02,near(bb,36),8,.6,3.)
        if i%4==2:s.add('piano',t+3,midi('Db5'),6,.42,3.);s.add('piano',t+3.5,midi('C5'),6,.5,3.)
    s.pad('vlatr',ch[2:],53,.42,3,.8,1.);s.pad('tuba',ch,36,.4,1,.4,.7);s.bass('bass',ch,28,.55,[(0,0,4)],.6,.1);s.pad('vlntr',ch[10:18],72,.26,2,1.2,1.)
    return s.render(dict(bsn=(.30,.15,.9,70,5500),solo=(.25,-.2,1,190,7000),cello=(.26,.3,.8,55,4500),timp=(.55,0,.7,38,3000),piano=(.36,-.25,1.2,28,5000),vlatr=(.13,.3,1,120,4500),tuba=(.20,-.2,.8,40,2500),bass=(.30,.1,.5,30,2500),vlntr=(.07,-.4,1.2,300,6000)),ir=hall(3.2,.03,dark=1.3),wet=.36)
def svet(b):
    """Путь света, «Лилия»: ля мажор, арфа, колокольчики, скрипки и флейта. Она же звучит в меню"""
    s=Song(b,72,4,17);P='A E/G# F#m7 D A/C# D Bm7 E';ch=s.bars(0,'A Dmaj7 | '+P+' | '+P+' | D A')
    s.arp('harp',ch[:-1],57,.52,[0,1,2,3,4,5,6,5,4,3,2,3,4,3,2,1],.25,1.6,2.2);s.arp('harp',ch[-1:],57,.6,[0,1,2,3,4,5,6,7,8,9]+[None]*6,.25,2.5,5)
    m='C#5:1 E5:1 A5:2 | B5:2 G#5:2 | A5:1 E5:1 C#5:2 | F#5:4 || E5:1 A5:1 C#6:2 | D6:1 C#6:1 A5:2 | B5:1 A5:1 F#5:2 | E5:2 G#5:2'
    s.mel('vln',2,m,.75,1.08,.5,.15,-12);s.mel('glock',2,m,.5,1.5,1.,tr=12);s.mel('flute',10,m,.8,1.04,.3);s.mel('vln',10,m,.5,1.08,.5,.15,-12)
    s.mel('horn',10,'E4:4 | E4:4 | C#4:4 | A3:4 || E4:4 | F#4:4 | D4:4 | B3:4',.45,1.02,.5,.1);s.mel('flute',18,'F#5:2 D5:2 | E5:4',.7,1.04,.6)
    s.pad('vla',ch[2:],57,.4,3,.7,1.);s.pad('cello',ch[10:],45,.4,2,.6,1.);s.bass('bass',ch[2:],33,.38,[(0,0,4)],.8,.25)
    return s.render(dict(harp=(.42,-.25,.9,80,None),glock=(0.27,.35,1.3,500,None),flute=(.33,.12,1,200,9000),vln=(.28,-.3,1,170,8000),horn=(.18,.35,1,100,3500),vla=(.18,.25,1,130,5500),cello=(.20,.3,.8,60,4500),bass=(.20,.1,.5,34,2500)),ir=hall(2.8),wet=.34)
def pustynya(b):
    """Пустыня, «Караван-сарай»: ре хиджаз, гобой и скрипка соло над арфой, ручной барабан в ритме максум"""
    s=Song(b,98,4,18);ch=s.bars(0,'D D | D D Gm Eb D Gm Cm D | D Cm Gm D Gm Eb Cm D | D D Gm Eb D Gm Cm D | D')
    A='D5:1.5 Eb5:.5 F#5:1 G5:1 | A5:3 G5:.5 F#5:.5 | G5:1 F#5:.5 Eb5:.5 D5:2 | Eb5:1.5 D5:.5 Eb5:1 G5:1 || F#5:1 A5:.5 Bb5:.5 A5:2 | G5:1.5 A5:.5 G5:1 D5:1 | Eb5:1 F#5:.5 Eb5:.5 D5:1 C5:1 | D5:4'
    s.mel('oboe',2,A,.8,1.03,.25);s.mel('solo',10,'D5:1 A5:1 Bb5:1.5 A5:.5 | C6:1 Bb5:.5 A5:.5 G5:2 | A5:1 G5:.5 F#5:.5 G5:1 Bb5:1 | A5:4 || G5:1 Bb5:1 A5:1 G5:1 | F#5:.5 G5:.5 F#5:1 Eb5:2 | C5:1 Eb5:1 F#5:1 G5:1 | D5:4',.8,1.05,.35,.05)
    s.mel('oboe',18,A,.7,1.03,.25);s.mel('solo',18,A,.5,1.05,.35,.05,-12);s.mel('clar',10,'D4:4 | Eb4:4 | D4:4 | F#4:4 || G4:4 | G4:4 | Eb4:4 | D4:4',.45,1.02,.4,.1)
    for i,(t,d,(r,p,bb)) in enumerate(ch[:26]):
        lo=near(bb,50);q=[lo,lo+12,near(p[2],lo),lo+12,None,lo+12,near(p[2],lo),near(p[1],lo+12)]
        for k,n in enumerate(q):
            if n is not None:s.add('harp',t+k*.5,n,1.4,.8 if k==0 else .5,1.)
        if i>=1:
            for u,k,v in [(0,'%dum',1.),(.5,'%tek',.6),(1.5,'%tek',.7),(2,'%dum',.85),(3,'%tek',.75)]+([(3.5,'%tek',.4),(3.75,'%tek',.35)] if i%2 else [(2.75,'%conga',.35)]):s.add(k,t+u,0,1,v)
            for u in (0,1,2,3):s.add('%bells',t+u+.5,3,1,.32 if u%2 else .22)
    s.add('harp',104,38,5,.9,3.);s.add('harp',104.1,50,5,.7,3.);s.add('harp',104.2,57,5,.6,3.);s.add('%dum',104,0,1,.8)
    s.pad('cello',ch[2:26],45,.36,2,.4,.8);s.pad('vla',ch[10:26],57,.3,2,.5,.8);s.bass('basspz',ch[:26],33,.8,[(0,0,1.6),(2,1,1.4)])
    return s.render(dict(oboe=(.27,.15,.9,200,7500),solo=(.27,-.2,1,190,8000),clar=(.18,.3,.9,120,6000),harp=(.42,-.3,.8,80,None),cello=(.2,.3,.8,60,4500),vla=(.14,-.25,1,130,5000),basspz=(.36,.1,.4,35,3500),**{'%dum':(.46,.05,.4,45,5000),'%tek':(.48,.18,.5,200,9000),'%conga':(.6,-.1,.5,100,7000),'%bells':(.45,.4,.8,900,10000)}),ir=hall(1.8),wet=.26)
def boloto(b):
    """Болота, «Огоньки над трясиной»: соль минор, шесть восьмых, крадущийся фагот, щипки, деревянные барабаны и гуиро вместо лягушек"""
    s=Song(b,156,6,19);A='Gm Cm Gm D7 Cm D7 D7 Gm';ch=s.bars(0,'Gm Gm | '+A+' | Gm Ab Gm D7 Cm D7 D7 Gm | '+A+' | Gm')
    f='G3:2 Bb3:1 D4:2 Db4:1 | C4:3 Bb3:3 | G3:2 Bb3:1 C4:1 Db4:1 C4:1 | D4:5 -:1 || Eb4:2 D4:1 C4:2 Bb3:1 | A3:3 C4:3 | Bb3:2 A3:1 G3:1 F#3:1 A3:1 | G3:5 -:1'
    s.mel('bsn',2,f,.85,.86,.14);s.mel('clar',10,'D5:3 Db5:2 C5:1 | Eb5:3 C5:3 | Bb4:2 C5:1 D5:2 G4:1 | A4:6 || C5:2 Eb5:1 G5:3 | F#5:2 D5:1 A4:3 | Bb4:1 A4:1 G4:1 F#4:2 A4:1 | G4:6',.8,1.02,.25,.04)
    s.mel('bsn',18,f,.8,.86,.14);s.mel('clar',18,f,.45,.95,.2,.03,12);s.mel('flute',18,'-:6 | -:3 G5:1 Ab5:1 G5:1 | -:6 | -:2 F#5:1 A5:1 F#5:1 D5:1 || -:6 | -:3 C6:1 A5:1 F#5:1 | -:6 | G5:4 -:2',.5,.9,.3)
    for i,(t,d,(r,p,bb)) in enumerate(ch[:26]):
        lo=near(bb,40);s.add('basspz',t,near(bb,31),2,.9);s.add('cellopz',t+3,near(p[2],43),1.5,.7);s.add('cellopz',t+5,near(p[1],48),1,.45)
        for u,k in [(1,1),(2,2),(4,1),(5,0)]:s.add('vlnpz',t+u,near(p[k],60),.8,.32 if u in(1,4) else .42)
        s.add('%loglo',t,-2,1,.8);s.add('%loghi',t+2,0,1,.35);s.add('%loglo',t+3,2,1,.5);s.add('%loghi',t+(4 if i%2 else 5),3,1,.35)
        if i%4==1:s.add('%guirol',t+2,-3,1,.5);s.add('%guiro',t+4,-6,1,.45)
        if i%4==3:s.add('%guiro',t+1,-8,1,.4);s.add('%guiro',t+2,-5,1,.45)
    for bar,n in [(1,'D6'),(5,'Bb5'),(9,'G6'),(11,'Ab5'),(13,'F#6'),(17,'D6'),(21,'A5'),(25,'G6')]:s.add('glock',bar*6+4,midi(n),4,.45);s.add('glock',bar*6+5,midi(n)-1,4,.3)
    s.pad('cellotr',ch[2:26],43,.26,2,.5,.6);s.pad('vla',ch[10:26],55,.3,2,.5,.7);s.add('basspz',156,31,3,.9,1.);s.add('cellopz',156,43,3,.7,1.);s.add('%loglo',156,-4,1,.8)
    return s.render(dict(bsn=(.34,.12,.7,70,5000),clar=(.30,-.15,.9,130,7000),flute=(.2,.35,1.2,250,8000),basspz=(.42,.05,.4,34,3000),cellopz=(.34,.28,.6,50,4200),vlnpz=(.18,-.35,.8,150,6500),cellotr=(.12,.3,1,60,3500),vla=(.14,-.3,1,130,4500),glock=(.2,.45,1.6,500,None),**{'%loglo':(.55,-.2,.6,70,5000),'%loghi':(.7,.25,.7,150,7000),'%guiro':(.7,.5,1.,200,6000),'%guirol':(.22,-.5,1.,200,5000)}),ir=hall(2.4,dark=1.2),wet=.31)
def taiga(b):
    """Тайга, «Дым над срубом»: ми дорийский, валторна издалека, скрипка соло, арфа и бубенцы"""
    s=Song(b,66,4,20);ch=s.bars(0,'Em Em | Em D G A Em D A Em | Em A G D Em D A Em | Em A | Em')
    s.mel('horn',2,'E4:1.5 F#4:.5 G4:1 B4:1 | A4:2 F#4:2 | G4:1 B4:1 D5:2 | C#5:3 B4:1 || B4:1.5 A4:.5 G4:1 E4:1 | F#4:2 D4:2 | E4:1 F#4:1 C#4:2 | E4:4',.8,1.03,.5,.04)
    s.mel('solo',10,'B4:1 E5:1 G5:1.5 F#5:.5 | E5:2 C#5:2 | D5:1 G5:1 B5:2 | A5:3 F#5:1 || G5:1.5 F#5:.5 E5:2 | D5:1 E5:1 F#5:2 | E5:1 C#5:1 A4:1 C#5:1 | E5:4 || B5:2 G5:2 | A5:1 C#5:1 E5:2 | E5:4',.8,1.05,.5,.07)
    s.mel('horn',10,'E4:4 | C#4:4 | D4:4 | F#4:4 || E4:4 | A3:4 | C#4:4 | B3:4 || G4:4 | E4:4 | E4:4',.42,1.02,.6,.1)
    s.mel('flute',2,'-:4 | -:2 D6:.5 F#6:.5 -:1 | -:4 | -:2 E6:.5 C#6:.5 A5:1 || -:4 | -:4 | -:2 E6:.33 F#6:.33 E6:1.34 | -:4',.34,1.02,.6)
    s.arp('harp',ch[:20],57,.5,[0,2,3,4,5,4,3,2],.5,1.6,2.6);s.pad('cello',ch[1:],45,.42,2,.7,1.2);s.pad('vla',ch[6:],55,.32,3,.8,1.2);s.pad('vln',ch[14:],67,.24,2,1.2,1.4);s.bass('bass',ch,28,.44,[(0,0,4)],.9,.3)
    for i in range(1,20):
        s.add('%kick',i*4,-2,1,.55);s.add('%loglo',i*4+2,-5,1,.4);s.add('%loglo',i*4+2.5,-5,1,.25)
        for u in (0,1,2,3):s.add('%bells',i*4+u,0,1,.42 if u%2==0 else .24)
    s.add('harp',80,40,6,.8,3.);s.add('harp',80.2,52,6,.6,3.);s.add('harp',80.4,59,6,.55,3.);s.add('harp',80.6,64,6,.5,3.)
    return s.render(dict(horn=(.32,-.25,1.3,90,4500),solo=(.27,.18,1,190,8000),flute=(.2,.45,1.8,300,8000),harp=(.36,-.35,.9,80,None),cello=(.24,.3,.9,60,4500),vla=(.16,-.3,1,130,5000),vln=(.12,.35,1.2,220,6500),bass=(.22,.05,.6,32,2500),**{'%kick':(.55,0,.6,35,1800),'%loglo':(.55,-.2,.9,70,4000),'%bells':(.6,.35,.9,800,11000)}),ir=hall(3.,.028),wet=.36)
def pepel(b):
    """Пепельные земли, «Остывший очаг»: до минор, виолончели и скрипка соло над низким фортепиано. Без верхов и колокольчиков"""
    s=Song(b,60,4,31);ch=s.bars(0,'Cm Cm | Cm Ab Eb/G Bb Fm Cm Db G | Ab Bb Cm Eb/G Fm Db G G | Cm Ab Eb/G Bb Fm G Cm Cm')
    m='G3:3 Ab3:.5 G3:.5 | Eb3:3 C3:1 | G3:2 Bb3:2 | F3:3 D3:1 || Ab3:2 C4:1 Ab3:1 | G3:3 Eb3:1 | F3:1.5 Ab3:.5 Db4:2 | B3:4'
    s.arp('piano',ch[:-1],48,.5,[0,1,2,3,2,3,2,1],.5,1.4,2.6);s.mel('cello',2,m,.85,1.06,.5,.12)
    s.mel('solo',10,'C5:2 Eb5:2 | D5:3 Bb4:1 | G4:2 C5:2 | Bb4:4 || Ab4:1 C5:1 F5:2 | Eb5:1 Db5:1 Ab4:2 | G4:2 D5:2 | B4:4',.75,1.06,.6,.1)
    s.mel('cello',10,'Eb3:4 | F3:4 | Eb3:4 | G3:4 || C3:4 | Db3:4 | B2:2 D3:2 | F3:4',.5,1.05,.7,.2)
    e='G3:3 Ab3:.5 G3:.5 | Eb3:3 C3:1 | G3:2 Bb3:2 | F3:3 D3:1 || Ab3:2 C4:2 | B3:2 D3:2 | Eb3:4 | C3:4'
    s.mel('cello',18,e,.8,1.06,.6,.12);s.mel('solo',18,e,.42,1.06,.7,.14,12)
    s.pad('vla',ch[6:],53,.32,3,1.,1.3);s.bass('bass',ch,28,.46,[(0,0,4)],1.,.3)
    for i in range(0,25):s.add('%kick',i*4,-4,1,.5);s.add('%kick',i*4+.7,-4,1,.28)
    for t,n in [(100,36),(100.05,48),(100.1,55)]:s.add('piano',t,n,6,.6,3.)
    return s.render(dict(piano=(.50,-.2,.8,40,3800),cello=(.25,.22,.9,55,3600),solo=(.25,-.15,1,180,4600),vla=(.17,-.3,1,120,3600),bass=(.26,.08,.6,32,2000),**{'%kick':(1.5,0,.6,32,1200)}),ir=hall(2.8,dark=1.4),wet=.33)
def griby(b):
    """Грибной лес, «Под шляпками»: ре дорийский, тихий вальс, кларнет в низком регистре, фортепиано, флейта вполголоса, скрипка"""
    s=Song(b,88,3,32);A='Dm7 G Fmaj7 C Dm7 Am7 Bbmaj7 A7';ch=s.bars(0,'Dm7 G Dm7 G | '+A+' | '+A+' | Bbmaj7 C Am7 Dm Gm7 C Fmaj7 A7 | '+A+' | Dm7 G Dm Dm')
    m='A3:2 D4:1 | B3:2 G3:1 | A3:1 C4:1 E4:1 | G4:3 || F4:2 D4:1 | E4:2 C4:1 | D4:1 C4:1 Bb3:1 | C#4:3'
    s.mel('clar',4,m,.8,1.02,.3,.04)
    s.mel('solo',12,'D4:2 F4:1 | G4:2 D4:1 | E4:1 F4:1 A4:1 | G4:3 || A4:2 F4:1 | G4:1 E4:1 C4:1 | D4:1 F4:1 A4:1 | G4:2 E4:1',.7,1.05,.45,.08);s.mel('clar',12,m,.42,1.,.3,.05)
    s.mel('flute',20,'F4:2 A4:1 | G4:2 E4:1 | C5:2 A4:1 | F4:3 || D4:1 F4:1 Bb4:1 | G4:2 E4:1 | A4:1 G4:1 F4:1 | E4:3',.75,1.03,.4,.05);s.mel('bsn',20,'D3:3 | E3:3 | C3:3 | A3:3 || G3:3 | E3:3 | C3:3 | C#3:3',.5,1.02,.4,.06)
    s.mel('clar',28,m,.7,1.02,.3,.04);s.mel('solo',28,m,.45,1.05,.5,.1,12);s.mel('clar',36,'A3:2 D4:1 | B3:3 | A3:3 | D4:3',.6,1.03,.6,.05)
    for i,(t,d,(r,p,bb)) in enumerate(ch):
        s.add('piano',t,near(bb,36),2.6,.62,1.2)
        if i<len(ch)-1:
            for u in (1,2):
                for k,x in enumerate(p[-3:]):s.add('piano',t+u+k*.012,near(x,53),1.5,.34 if u==1 else .27,.9)
        if i>=4 and i<36:s.add('basspz',t,near(bb,31),1.6,.6)
        if i%4==2:s.add('%loglo',t+1,-6,1,.35);s.add('%loglo',t+2,-4,1,.22)
    s.pad('vla',ch[8:],53,.26,2,1.,1.3);s.pad('cello',ch[20:36],45,.32,2,.8,1.2)
    return s.render(dict(piano=(.46,-.12,.8,45,3600),clar=(.32,.2,.9,110,4000),solo=(.21,-.28,1,180,4500),flute=(.24,.3,1.1,200,4800),bsn=(.2,-.1,.8,70,3500),basspz=(.32,.1,.4,34,2400),vla=(.15,-.3,1,120,3500),cello=(.18,.3,.9,55,3200),**{'%loglo':(.45,-.25,.8,60,2500)}),ir=hall(2.5,dark=1.4),wet=.32)
def hrustal(b):
    """Хрустальная долина, «Те, кто был до нас»: фа-диез минор, фортепиано, скрипка соло и виолончели. Медленно и тепло, звона нет нарочно"""
    s=Song(b,56,4,33);ch=s.bars(0,'F#m D | F#m D A E/G# Bm F#m/A D C#7 | D E C#m F#m Bm E Amaj7 C#7 | F#m D A E/G# Bm C#7 F#m F#m')
    a='C#5:2 A4:1 F#4:1 | A4:3 F#4:1 | E4:1 A4:1 C#5:2 | B4:4 || D5:2 B4:1 F#4:1 | A4:3 F#4:1 | F#4:1 A4:1 D5:2 | C#5:2 F4:2'
    s.mel('pianomf',2,a,.62,1.5,1.3)
    s.mel('solo',10,'F#4:1 A4:1 D5:2 | E5:3 B4:1 | G#4:1 C#5:1 E5:2 | C#5:4 || D5:1.5 C#5:.5 B4:2 | G#4:1 B4:1 E5:2 | C#5:2 A4:1 G#4:1 | F4:2 G#4:2',.8,1.06,.7,.09)
    c='C#5:2 A4:1 F#4:1 | A4:3 F#4:1 | E4:1 A4:1 C#5:2 | B4:4 || D5:2 B4:1 F#4:1 | G#4:2 F4:2 | F#4:4 | F#4:4'
    s.mel('cello',18,c,.75,1.06,.8,.12,-12);s.mel('solo',18,c,.5,1.06,.9,.12);s.mel('pianomf',18,'-:2 C#4:1 E4:1 | -:4 | -:2 A3:1 C#4:1 | -:4 || -:2 B3:1 D4:1 | -:4 | A3:4 | F#3:4',.4,1.5,1.4)
    for i,(t,d,(r,p,bb)) in enumerate(ch):
        s.add('piano',t,near(bb,33),5,.55,1.8)
        if i<25:
            for u,k in [(1,0),(1.5,1),(2,2),(3,1)]:s.add('piano',t+u,near(p[k],49),3,.34 if u<2 else .28,1.5)
    s.pad('cello',ch[4:18],45,.34,2,1.2,1.6);s.pad('vla',ch[8:],54,.28,3,1.2,1.6);s.bass('bass',ch[9:],28,.36,[(0,0,4)],1.4,.5)
    return s.render(dict(piano=(.42,-.12,.9,40,3600),pianomf=(.46,-.05,.9,90,4200),solo=(.22,.2,1.1,180,4200),cello=(.27,-.25,1,55,3600),vla=(.15,.32,1,120,3400),bass=(.2,.05,.6,32,2000)),ir=hall(3.3,.03,dark=1.4),wet=.38)
ALL=dict(pepel=pepel,griby=griby,hrustal=hrustal,pustynya=pustynya,boloto=boloto,taiga=taiga,leto1=leto1,leto2=leto2,osen=osen,zima=zima,noch=noch,demon=demon,svet=svet)
if __name__=='__main__':
    root,out,*names=sys.argv[1:];b=Bank(root);os.makedirs(out,exist_ok=True)
    for k in names or ALL:
        import types
        rr=Song.render
        def keep(s,*a,**q):x=rr(s,*a,**q);keep.st=s.stem;return x
        Song.render=keep;x=ALL[k](b);Song.render=rr
        if isinstance(x,tuple):x=x[0]
        w=os.path.join(out,k+'.wav');wavfile.write(w,SR,(x*32767).astype(np.int16))
        subprocess.run(['ffmpeg','-y','-v','error','-i',w,'-c:a','libmp3lame','-q:a','6','-ar','44100',os.path.join(out,k+'.mp3')],check=True)
        print(k,'%.1f с'%(len(x)/SR),'%d КБ'%(os.path.getsize(os.path.join(out,k+'.mp3'))//1024),{a:round(v) for a,v in sorted(keep.st.items(),key=lambda q:-q[1])},flush=True)
