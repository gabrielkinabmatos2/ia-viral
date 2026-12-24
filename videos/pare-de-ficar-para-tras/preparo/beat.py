import librosa,numpy as np,json
y,sr=librosa.load('../a/full.wav',sr=22050)
hop=256; fr=sr/hop
S=np.abs(librosa.stft(y,n_fft=2048,hop_length=hop)); f=librosa.fft_frequencies(sr=sr,n_fft=2048)
low=np.log1p(S[(f>30)&(f<120)].sum(0)); fl=np.maximum(0,np.diff(low,prepend=low[0]))
al=librosa.onset.onset_strength(y=y,sr=sr,hop_length=hop)
# tempo grid fit: maximise sum of onset at grid
o=al/al.max()+1.0*fl/fl.max(); best=(0,)
from numpy import interp
t=np.arange(len(o))/fr
for bpm in np.arange(60,180,.05):
    per=60/bpm; 
    if bpm<120 or bpm>145: continue
    ph=np.arange(0,per,.01); g=np.arange(0,int(204/per))*per
    v=[interp(g+p,t,o).mean() for p in ph]; i=int(np.argmax(v))
    if v[i]>best[0]: best=(v[i],bpm,ph[i])
print('best grid',best)
for a in range(0,200,25):
    sub=(t>=a)&(t<a+25); bb=(0,)
    for bpm in np.arange(120,145,.1):
        per=60/bpm; ph=np.arange(0,per,.01); g=a+np.arange(0,int(25/per)-1)*per; v=[interp(g+p,t,o).mean() for p in ph]; i=int(np.argmax(v))
        if v[i]>bb[0]: bb=(v[i],round(bpm,1),round((a+ph[i])%(60/best[1]),2))
    print(a,bb)
rms=librosa.feature.rms(y=y,frame_length=4096,hop_length=hop)[0]; e=[round(float(20*np.log10(rms[(t>=s)&(t<s+2)].mean()+1e-6)),1) for s in range(0,204,2)]; print('energy/2s',e)
lo=[round(float(low[(t>=s)&(t<s+2)].mean()),1) for s in range(0,204,2)]; print('low',lo)
