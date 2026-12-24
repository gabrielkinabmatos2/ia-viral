import sys,librosa,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('med',device='cpu',compute_type='int8',cpu_threads=1); a,_=librosa.load('../a/full.wav',sr=16000)
for s in sys.argv[1:]:
    t0,t1=map(float,s.split(',')); x=np.concatenate([np.zeros(6400,np.float32),a[int(t0*16000):int(t1*16000)],np.zeros(9600,np.float32)])
    g,_=m.transcribe(x,language='pt',beam_size=1,temperature=0,without_timestamps=True,condition_on_previous_text=False); print(s,'|',' '.join(q.text.strip() for q in g),flush=True)
