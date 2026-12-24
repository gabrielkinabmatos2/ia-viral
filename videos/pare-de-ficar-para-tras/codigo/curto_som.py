"""Som da versao curta: emenda a musica na batida (emendas de 14 ms) e coloca os efeitos nos cortes novos."""
import re,subprocess,librosa
txt=open('sfx.py').read().split('# --- cortes')[0]
exec(txt)
import curto as K
from scipy.signal import resample_poly
voz,vs=sf.read('voz.wav'); voz=resample_poly(voz,2,1)[:len(mus)]; voz=np.pad(voz,(0,len(mus)-len(voz)))
mus=mus.copy() if mus.ndim==2 else np.stack([mus]*2,1)
# comeco do trecho B: o "a" que sobra do verso anterior sai (fica so a base ate a voz entrar)
def grave(a,b,fc=210,r=.018):   # sobra de voz do verso anterior: fica so o grave ate a frase nova entrar
    i,j=int(a*SR),int(b*SR); p=int(.1*SR); L=np.stack([lp(lp(mus[i-p:j+p,c],fc),fc) for c in (0,1)],1)[p:-p]; w=np.ones(j-i); k=int(r*SR); w[-k:]=np.linspace(1,0,k); mus[i:j]=mus[i:j]*(1-w[:,None])+1.15*L*w[:,None]
grave(66.90,67.135)
X=int(.014*SR); n=int(K.NF/30*SR); m=np.zeros((n+SR,2)); H=X//2
for (a,b),o in zip(K.SEG,K.O0):
    i0=int(a*SR)-H; L=int((b-a)*SR)+2*H; x=mus[i0:i0+L].copy(); w=np.sin(np.linspace(0,np.pi/2,X))[:,None]; x[:X]*=w; x[-X:]*=w[::-1]; p=int(o*SR)-H
    if p<0: x=x[-p:]; p=0
    m[p:p+len(x)]+=x
m=m[:n]; e=int(.006*SR); m[:e]*=np.linspace(0,1,e)[:,None]; m[-e:]*=np.linspace(1,0,e)[:,None]
S=K.SH; G=lambda b:K.out(K.G(b)); at=lambda nm,k=0:[s for s in S if s['n']==nm][k]['o']
for i,s in enumerate(S):
    t=s['o']; tr=s['tr']; pan=.35 if i%2 else -.35
    if i==0: put(boom(),0,.46); put(slash(),0,.14); continue
    if tr=='whip': put(whoosh(),t-.23,.19,pan)
    elif tr=='zoom': put(whoosh(.5,.6,200,3600),t-.30,.19); put(boom(.5),t,.14)
    elif tr=='slash': put(slash(),t-.05,.19,pan); put(boom(.5),t,.14)
    elif tr=='glitch': put(glitch(),t-.05,.12,pan)
    elif tr=='inv': put(whoosh(.36,.8,250,4200),t-.29,.15); put(boom(),t,.42)
    elif tr=='flash': put(boom(.6),t,.20); put(shimmer(),t,.05)
    else: put(whoosh(.22,.7,400,4000),t-.15,.13); put(thud(),t,.22)
put(whoosh(.26,.8,300,4000),.76-.2,.13); put(thud(),.78,.20)                       # zoom do gancho
c=at('s_cal'); h=K.out(17.84); [put(paper(),c+(h-c)*k/7,.13,(-.3,.3)[k%2]) for k in range(1,8)]; put(thud(),h,.34); put(boom(.5),h,.18)
b=at('s_flat'); q=T(.8); put(np.sin(2*np.pi*np.cumsum(420*2**(-q*1.1))/SR)*np.exp(-q*2.2),b+.35,.06)
b=at('s_bots'); put(thud(),b+.16,.28,-.4); put(thud(),b+.33,.28,.4)
b=at('s_minhoras'); [put(pop(620+90*k),b+(k*.55+.4)/3.2,.11,-.2) for k in range(4)]; put(ding(1568),b+.15+BT*2.6,.12); put(whoosh(.3),b+4*BT-.25,.14); put(thud(),b+4*BT,.28); [put(tick(2500 if k%2 else 2000),b+4*BT+.2+k*BT/2,.07,.4) for k in range(8)]
b=at('s_monstro'); put(boom(.7),b,.36); put(zap(1.),b,.14); put(lp(rng.standard_normal(int(1.6*SR)),130)*np.hanning(int(1.6*SR)),b,.18)
put(zap(1.),at('s_gigante'),.12)
b=G(159); put(whoosh(.4,.8),b-.33,.18); put(boom(),b,.44); put(glass(),b,.22)
b=at('s_explode'); [put(tick(2700 if k%2 else 2100),b+k*.075,.10) for k in range(9)]; b=G(372); put(boom(1.2),b,.55); put(glass(),b,.22)
for k in (0,1): put(zap(),at('s_power',k)+.04,.09)
put(rise(.6),at('s_power')-.6,.06)
b=G(388); put(tick(1700),b,.20); put(ding(1568),b+.05,.13)
put(rise(.55),n/SR-.57,.07)                                                      # sobe e cai no impacto do comeco: o loop fica natural
fx=np.tanh(bus[:n]); fx[-int(.01*SR):]*=np.linspace(1,0,int(.01*SR))[:,None]
sf.write('aud/c_fx.wav',fx,SR); sf.write('aud/c_mus.wav',m,SR); mix=m+fx*.62; sf.write('aud/c_mix.wav',mix,SR,subtype='FLOAT')
g=3.9
for _ in range(4):
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','aud/c_mix.wav','-af',f'volume={g}dB,aresample=176400,alimiter=limit=0.80:attack=3:release=60:level=0,aresample=44100','-c:a','pcm_s16le','aud/c_final.wav'],check=True)
    r=subprocess.run(['ffmpeg','-i','aud/c_final.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1]); pk=re.findall(r'Peak:\s+(-?[\d.]+) dBFS',r)[-1]
    if abs(I+14)<.15: break
    g+=-14-I
print('LUFS',I,'pico',pk,'ganho',round(g,2),'dur',n/SR)
