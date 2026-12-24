"""Efeitos sonoros sintetizados (numpy) nos mesmos tempos dos cortes; a musica fica intacta por baixo."""
import numpy as np, soundfile as sf
from scipy.signal import butter,sosfilt,lfilter
import render as R
SR=44100; rng=np.random.default_rng(7); BT=R.BT; mus,sr=sf.read('../a/full.wav'); assert sr==SR
N=int(R.DUR*SR)+SR; bus=np.zeros((N,2))
def T(d): return np.arange(int(d*SR))/SR
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo/(SR/2),min(.99,hi/(SR/2))],'band',output='sos'),x)
def hp(x,f): return sosfilt(butter(2,f/(SR/2),'high',output='sos'),x)
def lp(x,f): return sosfilt(butter(2,f/(SR/2),'low',output='sos'),x)
def put(x,t,g=1.,pan=0.):
    x=np.asarray(x); x=x/(np.abs(x).max()+1e-9)*g; i=int(t*SR); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i); bus[i:i+n,0]+=x[:n]*np.cos((pan+1)*np.pi/4)*1.2; bus[i:i+n,1]+=x[:n]*np.sin((pan+1)*np.pi/4)*1.2
def whoosh(d=.42,pk=.55,lo=300,hi=5200):  # ruido com filtro varrendo; pico em pk*d
    t=T(d); n=rng.standard_normal(len(t)); out=np.zeros(len(t)); k=8
    for i in range(k): c=lo*(hi/lo)**(i/(k-1)); w=np.exp(-((t/d-pk*(i+.6)/(k*.75))/.16)**2); out+=bp(n,c*.7,min(c*1.4,20000))*w*(1-.06*i)
    return out*np.exp(-((t/d-pk)/.24)**2)
def boom(d=.9,f0=130,f1=36): t=T(d); f=f1+(f0-f1)*np.exp(-t*16); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*4.6); return np.tanh(x*2.2)+.35*lp(rng.standard_normal(len(t)),900)*np.exp(-t*34)
def thud(): t=T(.28); return np.sin(2*np.pi*(70+90*np.exp(-t*40))*t)*np.exp(-t*17)+.5*bp(rng.standard_normal(len(t)),300,2400)*np.exp(-t*55)
def slash():
    t=T(.5); n=hp(rng.standard_normal(len(t)),4200)*np.exp(-((t-.05)/.045)**2)*1.4; s=sum(np.sin(2*np.pi*f*t*(1+.02*t))*np.exp(-t*a) for f,a in ((3150,11),(4730,13),(6890,15),(8420,19)))*(1-np.exp(-t*120)); return n+.28*s
def glitch(d=.16):
    t=T(d); x=np.zeros(len(t)); i=0
    while i<len(t): m=int(rng.uniform(.006,.022)*SR); f=rng.choice([180,420,900,1700,3200]); q=np.arange(min(m,len(t)-i)); x[i:i+len(q)]=np.sign(np.sin(2*np.pi*f*q/SR))*rng.choice([0,1,.6]); i+=m
    return bp(x,250,6500)*np.exp(-t*6)
def glass(d=.9):
    t=T(d); x=hp(rng.standard_normal(len(t)),2600)*np.exp(-t*26)
    for _ in range(46): t0=rng.uniform(0,.42)**1.3; f=rng.uniform(2200,9500); q=np.clip(t-t0,0,None); x+=.17*np.sin(2*np.pi*f*q)*np.exp(-q*rng.uniform(16,46))*(t>t0)
    return x
def rise(d=1.): t=T(d); f=110*2**(t/d*3); s=sum(np.sin(2*np.pi*np.cumsum(f*k)/SR)/k for k in (1,2,3,4)); n=bp(rng.standard_normal(len(t)),900,7000); return (s*.5+n*.7*(t/d))*(t/d)**1.6*np.minimum(1,(d-t)*60)
def pop(f=700): t=T(.09); return np.sin(2*np.pi*(f+f*1.2*np.exp(-t*70))*t)*np.exp(-t*48)
def tick(f=2600): t=T(.05); return (np.sin(2*np.pi*f*t)+.6*rng.standard_normal(len(t)))*np.exp(-t*150)
def ding(f=1318): t=T(.9); return sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(4+3*k))/k for k in (1,2.01,3.02))
def paper(): t=T(.2); return bp(rng.standard_normal(len(t)),1500,8500)*np.exp(-((t-.06)/.045)**2)
def shimmer(d=.8): t=T(d); return sum(np.sin(2*np.pi*f*t+i)*np.exp(-np.clip(t-i*.035,0,None)*7)*(t>i*.035) for i,f in enumerate((1568,2093,2637,3136,4186)))
def zap(d=.5): t=T(d); return np.tanh(3*np.sin(2*np.pi*(90+40*np.sin(2*np.pi*37*t))*t)*rng.uniform(.3,1,len(t)))*np.exp(-t*3)+.5*hp(rng.standard_normal(len(t)),3000)*np.exp(-t*9)
def ring(d):  # campainha de despertador: dois sinos batidos ~22x por segundo
    t=T(d); x=np.zeros(len(t)); step=1/22.
    for i in range(int(d/step)):
        q=t[int(i*step*SR):]-int(i*step*SR)/SR; q=q[:int(.12*SR)]; f=(2093,2349)[i%2]; j=int(i*step*SR); x[j:j+len(q)]+=sum(a*np.sin(2*np.pi*f*r*q) for r,a in ((1,1),(1.52,.6),(2.74,.45),(3.9,.25)))*np.exp(-q*42)+.25*np.exp(-q*400)*rng.standard_normal(len(q))
    return x
def scan(d): t=T(d); f=420*(2600/420)**(t/d); return (np.sin(2*np.pi*np.cumsum(f)/SR)+.5*np.sin(2*np.pi*np.cumsum(f*1.5)/SR)+.25*np.sin(2*np.pi*np.cumsum(f*2.01)/SR))*(.75+.25*np.sin(2*np.pi*18*t))*np.minimum(1,t*8)*np.minimum(1,(d-t)*8)+.25*bp(rng.standard_normal(len(t)),2500,9000)
# --- cortes
for i,(t,n,kw,tr,cap,d) in enumerate(R.SH):
    if i==0: continue
    pan=.35 if i%2 else -.35
    if tr=='whip': put(whoosh(),t-.23,.17,pan)
    elif tr=='zoom': put(whoosh(.5,.6,200,3600),t-.30,.17); put(boom(.5),t,.12)
    elif tr=='slash': put(slash(),t-.05,.17,pan)
    elif tr=='glitch': put(glitch(),t-.05,.10,pan)
    elif tr=='inv': put(whoosh(.36,.8,250,4200),t-.29,.13); put(boom(),t,.40)
    elif tr=='flash': put(boom(.6),t,.18); put(shimmer(),t,.05)
    else: put(thud(),t,.20)
# --- momentos dentro dos planos
def at(name,k=0): return [s for s in R.SH if s[1]==name][k]
g=ring(4.55); env=np.interp(T(4.55),[0,.55,.9,2.3,2.5,4.4,4.55],[1,1,.62,.50,.24,.20,0]); put(g*env,0,.30); put(boom(),0,.30)
e=at('s_alarm',1); put(ring(R.DUR-e[0]),e[0],.24)
t0=at('s_title')[0]; [put(thud(),t0+k,.26) for k in (.05,.05+BT,2*BT,)]; put(shimmer(),t0+4*BT,.08)
c=at('s_cal'); [put(paper(),c[0]+(17.84-c[0])*k/7,.12,(-.3,.3)[k%2]) for k in range(1,8)]; put(thud(),17.84,.30)
put(glitch(.5),at('s_2019')[0],.06)
b=at('s_bots')[0]; put(thud(),b+.16,.26,-.4); put(thud(),b+.33,.26,.4)
b=at('s_minhoras')[0]; [put(pop(620+90*k),b+(k*.55+.4)/3.2,.10,-.2) for k in range(4)]; put(whoosh(.3),b+4*BT-.25,.13); put(thud(),b+4*BT,.24)
[put(thud(),x-.03,.20,p) for x,p in ((30.36,-.4),(31.4,.4),(32.24,-.4),(32.88,.4))]
b=at('s_tempo')[0]; [put(tick(2600 if k%2 else 2100),b+k*BT/2,.09) for k in range(6)]
[put(whoosh(.12,.5,500,2500),at('s_ideia_vai')[0]+.15+k*.2,.06,.2+.1*k) for k in range(6)]
b=at('s_perfeito'); put(glass(),b[0]+b[5]*.52,.24); put(boom(),b[0]+b[5]*.52,.26)
b=at('s_ajusta')[0]; [put(tick(1500+200*k),b+.1+k*.12,.08) for k in range(7)]
b=at('s_enquanto')[0]; put(whoosh(.3),b+2*BT-.25,.13); put(thud(),b+2*BT,.24)
b=at('s_grafico')[0]; [put(pop(400+110*k),b+.1+k*.17,.11) for k in range(6)]; put(ding(),b+1.36,.12)
b=at('s_start')[0]; put(thud(),b+.32,.32); put(tick(1800),b+.32,.14); put(boom(),b+.34,.26)
b=at('s_monstro')[0]; put(zap(1.),b,.13); put(lp(rng.standard_normal(int(1.6*SR)),130)*np.hanning(int(1.6*SR)),b,.16)
b=at('s_soco')[0]; put(whoosh(.4,.8),b+BT-.33,.18); put(boom(),b+BT,.42); put(glass(),b+BT,.22)
for k in range(sum(s[1]=='s_power' for s in R.SH)): q=at('s_power',k); put(rise(.8),q[0]-.8,.07); put(zap(),q[0]+.04,.09)
for k in range(sum(s[1]=='kin' for s in R.SH)): q=at('kin',k); [put(thud(),x-.03,.28) for x in [w[0] for w in q[2].get('extra',[])][1:]]
for k in range(3): q=at('s_convite',k); put(thud(),q[0]+.05,.16)
b=at('s_renda')[0]; [put(ding(1568+262*k),b+.05+k*.1,.07,(-.5,.5)[k%2]) for k in range(4)]
b=at('s_script')[0]; [put(bp(rng.standard_normal(int(.12*SR)),2500,7000)*np.hanning(int(.12*SR)),b+.06+k*.2,.05) for k in range(6)]
b=at('s_ideia')[0]; put(ding(1760),b,.12)
b=at('s_veloz')[0]; put(whoosh(1.2,.45,250,3000),b,.13)
b=at('s_roda')[0]; [put(tick(1000+300*(k%2)),b+k*.115,.05) for k in range(11)]
b=at('s_bateria'); [put(pop(620-75*k),b[0]+.15+k*.24,.09) for k in range(7)]
b=at('s_calend')[0]; [put(paper(),b+.02+k*.18,.12,-.4+.27*k) for k in range(4)]; [put(ding(1318+130*k),b+.24+k*.18,.05) for k in range(4)]
b=at('s_plano')[0]; [put(pop(600+120*k),b+.05+k*.18,.10) for k in range(4)]
b=at('s_cartas'); [put(paper(),b[0]+k*.08,.12) for k in range(3)]; put(shimmer(),b[0]+b[5]*.5,.10)
b=at('s_largada')[0]; [put(np.sign(np.sin(2*np.pi*660*T(.12)))*np.exp(-T(.12)*8),b+k*BT,.06) for k in range(3)]; put(np.sign(np.sin(2*np.pi*1320*T(.4)))*np.exp(-T(.4)*5),b+3*BT,.07)
b=at('s_montagem')[0]; [put(thud(),b+k*BT+.05,.22,(-.4,.4)[k%2]) for k in range(1,4)]
b=at('s_coroa')[0]; put(ding(1046),b+2*BT,.13); put(shimmer(),b+2*BT,.09)
b=at('s_parede')[0]; put(boom(.6),b,.30); put(boom(.6),b+BT,.36); put(boom(),b+2*BT,.46); put(glass(.7),b+2*BT,.16); put(lp(rng.standard_normal(int(.8*SR)),1200)*np.exp(-T(.8)*5),b+2*BT,.18)
b=at('s_gigante')[0]; put(zap(1.2),b,.14)
b=at('s_feixe')[0]; q=T(3*BT); put((np.sin(2*np.pi*220*q+3*np.sin(2*np.pi*55*q))+.5*bp(rng.standard_normal(len(q)),1500,8000))*np.minimum(1,q*10),b,.10); put(boom(),b+3*BT,.40); put(shimmer(1.),b+3*BT,.11); [put(pop(900+200*k),b+3*BT+.25+k*.12,.09) for k in range(3)]
b=at('s_seis')[0]; [put(paper(),b+3*BT*k/6,.12,(-.3,.3)[k%2]) for k in range(1,7)]; put(boom(),b+3*BT,.30)
b=at('s_rpg')[0]; [put(rise(.3),b+.25+k*.12,.05) for k in range(4)]
b=at('s_raiox'); put(scan(b[5]*.62),b[0]+.35,.13); put(shimmer(1.2),b[0]+b[5]*.66,.10)
b=at('s_portas')[0]; put(boom(1.),b+.1,.18)
b=at('s_vidro')[0]; put(glass(.4),b+BT,.12); put(glass(.4),b+2*BT,.14); put(glass(1.),b+3*BT,.30); put(boom(),b+3*BT,.46)
b=at('s_carimbo')[0]; [put(thud(),b+k*BT*.75+.08,.30) for k in range(5)]; put(slash(),b+4*BT-.05,.24); put(boom(),b+4*BT,.30)
b=at('s_explode')[0]; [put(tick(2700 if k%2 else 2100),b+k*.075,.10) for k in range(12)]; put(boom(1.2),b+2*BT,.55); put(glass(),b+2*BT,.22)
b=at('s_seguir')[0]; put(tick(1700),b+2*BT,.18); put(ding(1568),b+2*BT+.05,.12)
b=at('s_escolha')[0]; put(whoosh(),b-.2,.16); put(boom(),b+.2,.24)
b=at('s_evolui')[0]; [put(pop(500+200*k),b+k*BT*1.5+.03,.16) for k in range(3)]; put(shimmer(),b+3*BT,.09)
b=at('s_fim')[0]; [put(thud(),b+k*BT+.05,.24) for k in (0,1,2)]
[put(thud(),at('s_olhos',k)[0],.26) for k in (0,1)]
n=int(R.DUR*SR); m=np.zeros((n,2)); m[:min(n,len(mus))]=mus[:n]; fx=np.tanh(bus[:n]*1.0); fx[-int(.04*SR):]*=np.linspace(1,0,int(.04*SR))[:,None]
sf.write('aud/fx.wav',fx,SR); mix=m+fx*.62; sf.write('aud/mix.wav',mix,SR,subtype='FLOAT'); print('fx rms',20*np.log10(np.sqrt((fx**2).mean())),'mus',20*np.log10(np.sqrt((m**2).mean())),'pico',np.abs(mix).max())
