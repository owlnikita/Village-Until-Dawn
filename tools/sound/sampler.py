"""Сэмплер: ноты -> живые записи VSCO 2 CE (CC0). Высоту, начало и громкость каждого сэмпла измеряем сами."""
import os,re,json,glob,numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve,butter,sosfilt,resample_poly
SR=44100
NOTE={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(s):
    m=re.match(r'([A-G])([#b]?)(-?\d)$',s);return NOTE[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
def hz(n):return 440*2**((n-69)/12)
def read(p):
    sr,x=wavfile.read(p)
    x=x.astype(np.float32)/(32768. if x.dtype==np.int16 else 2147483648. if x.dtype==np.int32 else 1.)
    if x.ndim==1:x=np.stack([x,x],1)
    x=x[:,:2]
    if sr!=SR:
        g=np.gcd(sr,SR);x=resample_poly(x,SR//g,sr//g,axis=0).astype(np.float32)
    return x
# инструмент: папка, шаблон (тихий слой, громкий слой), сдвиг октавы имён, тянется ли звук
INS={
 'harp':('Strings/Harp',r'KSHarp_(.+?)_',0,0),
 'flute':('Woodwinds/Flute/susvib',r'susvib_(.+?)_v1_1',1,1),
 'clar':('Woodwinds/Clarinet/susLong',r'susLong_(.+?)_v2_',1,1),
 'oboe':('Woodwinds/Oboe/Vib',r'Vib_(.+?)_v1_',1,1),
 'bsn':('Woodwinds/Bassoon/sus',r'_([A-G]#?\d)_v1_',1,1),
 'cello':('Strings/Cello Section/susvib',r'susvib_(.+?)_v1_1',1,1),
 'cellopz':('Strings/Cello Section/pizzT',r'pizzT_(.+?)_v1_RR1',1,0),
 'cellosp':('Strings/Cello Section/spic',r'_([A-G]#?\d)_v1_RR1',1,0),
 'cellotr':('Strings/Cello Section/trem',r'trem_(.+?)_v1_1',1,1),
 'vln':('Strings/Violin Section/susVib',r'susVib_(.+?)_v1',1,1),
 'vlnpz':('Strings/Violin Section/Pizz',r'Pizz_(.+?)_v1_rr1',1,0),
 'vlntr':('Strings/Violin Section/Trem',r'Trem_(.+?)_v1',1,1),
 'vla':('Strings/Viola Section/susvib',r'susvib_(.+?)_v1_1',1,1),
 'vlatr':('Strings/Viola Section/trem',r'_([A-G]#?\d)_v1_',1,1),
 'bass':('Strings/Solo Contrabass/SusVib',r'SusVib_(.+?)_v1_',1,1),
 'basspz':('Strings/Solo Contrabass/Pizz',r'Pizz_(.+?)_v1_rr1',1,0),
 'solo':('Strings/Solo Violin/Arco Vib',r'ArcoVib_(.+?)_p',0,1),
 'horn':('Brass/F Horn/sus',r'sus_(.+?)_v2_1',1,1),
 'tuba':('Brass/Tuba/sus',r'sus_(.+?)_v1_',1,1),
 'glock':('Percussion/Glock',r'medium_(.+?)\.',1,0),
 'timp':('Percussion/Timpani',r'(Timpani\d)_Hit_v3_rr1',0,0),
 'piano':('Keys/Upright Nr1',r'UR1_(.+?)_pp_RR1',0,0),
 'pianomf':('Keys/Upright Nr1',r'UR1_(.+?)_mf_RR1',0,0),
}
# ударные без высоты: имя -> (маска файлов, базовый сдвиг в полутонах); записи чередуются, чтобы удары не звучали одинаково
PERC={'%dum':('Percussion/Quinto-HitN_v3_rr*',-9),'%tek':('Percussion/Quinto-Tap1_v1_rr*',2),'%conga':('Percussion/Quinto-HitN_v2_rr*',0),'%bells':('Percussion/Sleighbells_Hit_v1_rr*',0),
 '%loglo':('Percussion/LogDrumLo_MedM_v2_rr*',0),'%loghi':('Percussion/LogDrumHi_MedM_v2_rr*',0),'%guiro':('Percussion/Guiro-Hit_v1_rr*',0),'%guirol':('Percussion/Guiro-M_v1_*',-5),'%kick':('Percussion/BDrumNewhit_v3_rr*',0),'%claves':('Percussion/Claves1_Hit_v1_rr*',-3)}
def f0(x,guess,wide=1.5):
    """уточнить частоту около ожидаемой: сумма гармоник по спектру (±wide полутона)"""
    n=min(len(x),1<<16);w=x[:n]*np.hanning(n);S=np.abs(np.fft.rfft(w,1<<18));df=SR/(1<<18);best=(0,0)
    for c in np.arange(-wide*100,wide*100+1,2):
        f=guess*2**(c/1200);s=sum(S[int(round(f*h/df))]/h**.5 for h in range(1,7) if f*h<SR/2)
        if s>best[0]:best=(s,c)
    return guess*2**(best[1]/1200)
class Bank:
    def __init__(s,root):s.root=root;s.c={}
    def ins(s,name):
        if name in s.c:return s.c[name]
        d,pat,octv,sus=INS[name];L=[]
        for p in sorted(glob.glob(os.path.join(s.root,glob.escape(d),'*.wav'))):
            m=re.search(pat,os.path.basename(p))
            if not m:continue
            x=read(p);mono=x.mean(1);e=np.sqrt(np.convolve(mono**2,np.ones(441)/441,'same'));pk=e.max();on=int(np.argmax(e>pk*(.12 if sus else .2)))
            on=max(0,on-(441 if sus else 90));x=x[on:];mono=mono[on:]
            body=mono[int(.15*SR):int(.15*SR)+(1<<16)] if sus else mono[int(.02*SR):int(.02*SR)+(1<<16)]
            if name=='timp':
                S=np.abs(np.fft.rfft(mono[4000:4000+65536]*np.hanning(65536),1<<18));fr=np.arange(len(S))*SR/(1<<18);k=(fr>60)&(fr<260);f=fr[k][np.argmax(S[k])];nm=69+12*np.log2(f/440)
            else:nm0=midi(m[1])+12*octv;f=f0(body,hz(nm0));nm=69+12*np.log2(f/440)
            e=np.sqrt(np.convolve(mono**2,np.ones(2205)/2205,'same'))
            lv=np.median(e[int(.3*SR):int(2*SR)]) if sus else e[:int(.4*SR)].max()
            a=np.where(e>e.max()*.02)[0];L.append(dict(n=nm,x=x[:min(len(x),a[-1]+4000)]/(lv+1e-9),f=os.path.basename(p)))
        L.sort(key=lambda q:q['n']);s.c[name]=L;return L
    def hit(s,name,n):
        if name not in s.c:
            L=[]
            for p in sorted(glob.glob(os.path.join(s.root,PERC[name][0]))):
                x=read(p);e=np.abs(x).max(1);on=max(0,int(np.argmax(e>e.max()*.15))-60);x=x[on:on+int(2.5*SR)];L.append(x/(np.sqrt((x[:int(.12*SR)]**2).mean())+1e-9)*.5)
            s.c[name]=[L,0]
        c=s.c[name];x=c[0][c[1]%len(c[0])];c[1]+=1;r=2**((n+PERC[name][1])/12);N=int(len(x)/r)-2;t=np.arange(N)*r;i=t.astype(int);f=(t-i)[:,None].astype(np.float32);y=x[i]*(1-f)+x[i+1]*f
        y[-2000:]*=np.linspace(1,0,min(2000,len(y)))[:,None];return y
    def note(s,name,n,dur,rel=.25,att=0.):
        if name[0]=='%':return s.hit(name,n)
        L=s.ins(name);q=min(L,key=lambda q:abs(q['n']-n)+(.3 if q['n']<n else 0));r=2**((n-q['n'])/12);x=q['x'];sus=INS[name][3]
        need=int((dur+rel)*SR);N=int(len(x)/r)-2
        t=np.arange(min(need,N))*r;i=t.astype(int);fr=(t-i)[:,None].astype(np.float32);y=x[i]*(1-fr)+x[i+1]*fr
        if sus and len(y)<need:
            # петля с длинным перекрёстным затуханием внутри ровной части
            a=int(.35*len(y));b=int(.8*len(y));f=int(.2*len(y));seg=y[a:b];out=y[:b].copy();w=np.linspace(0,1,f)[:,None]
            while len(out)<need:
                out[-f:]=out[-f:]*np.sqrt(1-w)+seg[:f]*np.sqrt(w);out=np.concatenate([out,seg[f:]])
            y=out[:need]
        y=y.copy();R=min(int(rel*SR),len(y))
        if len(y)>=need-2 or sus:y[-R:]*=(np.cos(np.linspace(0,np.pi,R))[:,None]+1)/2
        else:
            R=min(2000,len(y));y[-R:]*=np.linspace(1,0,R)[:,None]
        A=int(max(att,.003)*SR);A=min(A,len(y));y[:A]*=(np.sin(np.linspace(0,np.pi/2,A))**2)[:,None]
        return y
def hall(t60=2.2,pre=.018,seed=3,dark=1.):
    """зал: шум с частотно-зависимым затуханием, разный слева и справа"""
    r=np.random.default_rng(seed);n=int(t60*1.25*SR);t=np.arange(n)/SR;out=np.zeros((n+int(pre*SR),2),np.float32)
    for lo,hi,k in [(120,500,1.05),(500,2000,1.),(2000,5000,.62/dark),(5000,11000,.34/dark)]:
        s=butter(2,[lo,hi],'band',fs=SR,output='sos')
        for c in (0,1):out[int(pre*SR):,c]+=sosfilt(s,r.standard_normal(n))*10**(-3*t/(t60*k))*(1-np.exp(-t/.012))
    for c in (0,1):
        for d,g in [(.011,.5),(.017,.4),(.026,.33),(.037,.25)]:out[int((d+.0023*c)*SR),c]+=g*3
    return out/np.sqrt((out**2).sum(0).mean())
def conv(x,ir):return np.stack([fftconvolve(x[:,c],ir[:,c]) for c in (0,1)],1).astype(np.float32)
def eq(x,lo=None,hi=None,o=2):
    if lo:x=sosfilt(butter(o,lo,'high',fs=SR,output='sos'),x,axis=0)
    if hi:x=sosfilt(butter(o,hi,'low',fs=SR,output='sos'),x,axis=0)
    return x.astype(np.float32)
if __name__=='__main__':
    import sys
    b=Bank(sys.argv[1])
    for k in (sys.argv[2:] or INS):
        L=b.ins(k);print(k.ljust(8),len(L),'диапазон %.1f–%.1f'%(L[0]['n'],L[-1]['n']) if L else '—',' отклонения, центы:',[int(round((q['n']-round(q['n']))*100)) for q in L],' длина',['%.1f'%(len(q['x'])/SR) for q in L][:30:4])
