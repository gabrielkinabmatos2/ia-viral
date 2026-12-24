"""Alinhamento por fonema (PocketSphinx, sons do portugues mapeados para ARPABET), verso a verso. uso: alinha.py audio.wav saida.json"""
import json,sys,re,numpy as np,librosa,pocketsphinx as ps,os,tempfile
V='aeiou'; NUM={'2019':'dois mil e dezenove'}
def g2p(w):
    s=w; o=[]; i=0; n=len(s); va='aáàâãeéêiíoóôõuú'; fr='eéêií'
    while i<n:
        c=s[i]; nx=s[i+1] if i+1<n else ''; n2=s[i+2] if i+2<n else ''; pv=s[i-1] if i else ''; last=i==n-1 or (i==n-2 and nx=='s'); two=c+nx
        if two=='ch': o+=['SH']; i+=2; continue
        if two=='lh': o+=['L','Y']; i+=2; continue
        if two=='nh': o+=['N','Y']; i+=2; continue
        if two=='rr': o+=['HH']; i+=2; continue
        if two=='ss': o+=['S']; i+=2; continue
        if two=='ão': o+=['AW','N']; i+=2; continue
        if two=='õe': o+=['OW','IY','N']; i+=2; continue
        if two in('ou','ôu'): o+=['OW']; i+=2; continue
        if two in('ei','éi','êi'): o+=['EY']; i+=2; continue
        if two in('ai','ái') : o+=['AY']; i+=2; continue
        if two in('au',): o+=['AW']; i+=2; continue
        if two=='qu': o+=['K'] if n2 in fr else ['K','W']; i+=2; continue
        if two=='gu' and n2 in fr and n2: o+=['G']; i+=2; continue
        if c in 'aáà': o+=['AA' if not(last and c=='a') else 'AH']
        elif c in 'âã': o+=['AH']+(['N'] if c=='ã' else [])
        elif c=='é': o+=['EH']
        elif c=='ê': o+=['EY']
        elif c=='e': o+=['IY' if last and n>1 or n==1 else ('EY' if nx in 'mn' and nx else 'EH')]
        elif c in 'ií': o+=['IY']
        elif c=='ó': o+=['AO']
        elif c in 'ôõ': o+=['OW']
        elif c=='o': o+=['UW' if last else 'OW']
        elif c in 'uú': o+=['UW']
        elif c=='t': o+=['CH'] if nx in 'ií' and nx or (nx=='e' and i+1==n-1) else ['T']
        elif c=='d': o+=['JH'] if nx in 'ií' and nx or (nx=='e' and i+1==n-1) else ['D']
        elif c=='c': o+=['S'] if nx in fr and nx else ['K']
        elif c=='ç': o+=['S']
        elif c=='g': o+=['ZH'] if nx in fr and nx else ['G']
        elif c=='j': o+=['ZH']
        elif c=='x': o+=['S'] if pv=='e' and nx=='p' else ['SH']
        elif c=='z': o+=['S' if last else 'Z']
        elif c=='s': o+=['Z'] if pv in va and nx in va and pv and nx else ['S']
        elif c=='r': o+=['HH'] if i==0 or last else ['R']
        elif c=='l': o+=['W'] if last or (nx and nx not in va) else ['L']
        elif c in 'mn': o+=[('M' if c=='m' and nx and (nx in va or nx in 'pb') else 'N')]
        elif c=='q': o+=['K']
        elif c=='h': pass
        else: o+=[c.upper()]
        i+=1
    r=[]
    for p in o:
        if not r or r[-1]!=p: r.append(p)
    return r
if __name__=='__main__':
    W=json.load(open('words.json')); L={}
    for i,w in enumerate(W): L.setdefault(w['l'],[]).append(i)
    norm=lambda x:re.sub(r'[^a-záàâãéêíóôõúç0-9]','',x.lower())
    D={}; 
    for w in W:
        for q in NUM.get(norm(w['w']),norm(w['w'])).split(): D[q]=g2p(q)
    key={q:f'w{k}' for k,q in enumerate(D)}; dic=tempfile.mktemp('.dict'); open(dic,'w').write('\n'.join(f"{key[q]} {' '.join(p)}" for q,p in D.items())+'\n')
    y,_=librosa.load(sys.argv[1],sr=16000); y=y/np.abs(y).max()*.7; PAD=float(sys.argv[3]) if len(sys.argv)>3 else .45; out={}; bad=[]
    ks=sorted(L)
    for li in ks:
        ix=L[li]; a=max(0,W[ix[0]]['s']-PAD); b=W[ix[-1]]['e']+PAD; seg=(y[int(a*16000):int(b*16000)]*32767).astype(np.int16).tobytes(); toks=[(i,q) for i in ix for q in NUM.get(norm(W[i]['w']),norm(W[i]['w'])).split()]
        ok=False
        for beam in (1e-60,1e-120,0):
            try:
                d=ps.Decoder(dict=dic,lm=None,beam=beam or 1e-300,wbeam=beam or 1e-300,pbeam=beam or 1e-300,loglevel='FATAL',samprate=16000,bestpath=False)
                d.set_align_text(' '.join(key[q] for _,q in toks)); d.start_utt(); d.process_raw(seg,no_search=False,full_utt=True); d.end_utt()
                if d.hyp() is None: continue
                d.set_alignment(); d.start_utt(); d.process_raw(seg,no_search=False,full_utt=True); d.end_utt(); al=d.get_alignment(); j=0
                for w in al:
                    if not w.name.startswith('w'): continue
                    i,q=toks[j]; assert key[q]==w.name.split('(')[0]; j+=1; ph=[(p.name,round(a+p.start*.01,3),round(a+(p.start+p.duration)*.01,3)) for p in w]; out.setdefault(i,[]).extend(ph)
                ok=j==len(toks); 
                if ok: break
            except Exception as e: err=e
        if not ok: bad.append((li,str(locals().get('err'))[:60]))
    json.dump([out.get(i,[]) for i in range(len(W))],open(sys.argv[2],'w')); print('palavras',sum(bool(out.get(i)) for i in range(len(W))),'de',len(W),'versos sem alinhamento',bad)
