import sys,json,numpy as np,wave,time
from faster_whisper import WhisperModel
from faster_whisper.tokenizer import Tokenizer
from faster_whisper.audio import pad_or_trim
m=WhisperModel('med',device='cpu',compute_type='int8',cpu_threads=4)
w=wave.open('../a/m16.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
tk=Tokenizer(m.hf_tokenizer,True,task='transcribe',language='pt')
mode=sys.argv[1]
if mode=='alt':
    for s,e in [(15,24),(23,31),(60,76),(84,106),(147,163),(160,173),(173,205)]:
        for bs,pr in ((5,None),):
            sg,_=m.transcribe(a[int(s*16000):int(e*16000)],language='pt',beam_size=bs,condition_on_previous_text=False,vad_filter=False,no_speech_threshold=None)
            print(s,e,' | '.join(x.text.strip() for x in sg),flush=True)
else:
    L=json.load(open('lyr.json')); out=[]
    # janelas de ate ~28 s
    i=0
    while i<len(L):
        j=i; 
        while j+1<len(L) and L[j+1]['e']-L[i]['s']<24: j+=1
        t0=max(0,L[i]['s']-.6); cl=a[int(t0*16000):int(min(205.8,L[j]['e']+.8)*16000)]; f=m.feature_extractor(cl); nf=f.shape[-1]; enc=m.encode(pad_or_trim(f))
        for q in range(i,j+1): pass
        txt=[tk.encode(' '+x['t']) for x in L[i:j+1]]; flat=sum(txt,[])
        r=m.find_alignment(tk,[flat],enc,nf)[0]
        for x in r: 
            if x['word'].strip(): out.append([x['word'],round(t0+float(x['start']),2),round(t0+float(x['end']),2),round(float(x['probability']),2)])
        i=j+1
    json.dump(out,open('words_al.json','w'),ensure_ascii=False)
    print(' '.join(f"{w.strip()}@{s}" for w,s,e,p in out)); print('low',[(w,s,p) for w,s,e,p in out if p<.15])
