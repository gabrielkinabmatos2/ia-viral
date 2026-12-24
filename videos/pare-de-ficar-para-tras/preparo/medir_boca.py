"""Atraso da boca na versao curta: compara abertura da boca (30 qps, como na tela) com a energia da voz isolada."""
import librosa,numpy as np,core as N,core_v1 as V
sr=22050; v,_=librosa.load('voz.wav',sr=sr); D=np.abs(librosa.stft(v,n_fft=1024,hop_length=220)); f=librosa.fft_frequencies(sr=sr,n_fft=1024); fps=sr/220; b=(f>300)&(f<3400); e=np.sqrt((D[b]**2).sum(0)); e=np.clip(20*np.log10(e/np.percentile(e,95)+1e-6),-35,3)
SEG=[(15.57,30.33),(67.1,74.54),(169.81,173.40),(177.07,180.46)]; op={'X':0,'F':.1,'S':.3,'U':.45,'E':.65,'O':.75,'A':1,'W':1}; w=np.ones(int(.8*fps))/int(.8*fps)
def hp(x): return x-np.convolve(x,w,'same')
E=hp(e); T=np.arange(len(e))/fps
for nome,M in (('ANTES',V),('AGORA',N)):
    m=hp(np.array([op[M.vis(int(x*30)/30)] for x in T])); r=[]
    for k in range(-40,41):
        A=np.concatenate([m[int(a*fps)+k:int(z*fps)+k] for a,z in SEG]); B=np.concatenate([E[int(a*fps):int(z*fps)] for a,z in SEG]); r.append(np.corrcoef(A,B)[0,1])
    i=int(np.argmax(r)); print(nome,'pico em',round((i-40)/fps*1000),'ms (+ = boca atrasada)','corr pico',round(r[i],2),'corr em 0',round(r[40],2))
