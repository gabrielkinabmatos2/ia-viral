"""Isola a voz por repeticao (REPET-SIM): o que se repete e base, o que sobra e voz."""
import librosa,numpy as np,soundfile as sf,sys
sr=22050; y,_=librosa.load('../a/full.wav',sr=sr); D=librosa.stft(y,n_fft=2048,hop_length=441); S=np.abs(D)   # quadros de 20 ms
F=librosa.decompose.nn_filter(S,aggregate=np.median,metric='cosine',width=int(1.2/.02)); F=np.minimum(S,F)
Mv=librosa.util.softmask(S-F,3*F,power=2); f=librosa.fft_frequencies(sr=sr,n_fft=2048); Mv[f<140]=0
v=librosa.istft(D*Mv,hop_length=441,length=len(y)); sf.write('voz.wav',v,sr); print('voz/musica dB',round(20*np.log10(v.std()/y.std()),1))
