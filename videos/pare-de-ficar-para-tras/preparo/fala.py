"""Junta os alinhamentos: para cada palavra usa a medicao que mais concorda com as outras (medoide) e grava fonemas reais."""
import json,numpy as np
W=json.load(open('words_v1.json')); F=[json.load(open(f)) for f in ('al_voz.json','al_mix.json','al1.json','al2.json','al3.json','al4.json')]
O=[]; pe=0
for i,w in enumerate(W):
    c=[f[i] for f in F if f[i]]; v=[np.array([p[1] for p in x]+[x[-1][2]]) for x in c]; n=max(set(map(len,v)),key=[len(x) for x in v].count); k=[j for j in range(len(v)) if len(v[j])==n]
    d=[sum(min(.35,np.abs(v[j]-v[q]).mean()) for q in k)+.25*max(0,abs(v[j][0]-w['s'])-.35) for j in k]; b=c[k[int(np.argmin(d))]]; ph=[]
    for p,s,e in b:
        s=max(s,pe); e=max(e,s+.02); ph.append([p,round(s,3),round(e,3)]); pe=e
    O.append(dict(w=w['w'],s=ph[0][1],e=ph[-1][2],l=w['l'],ph=ph,ag=int(sum(np.abs(v[j]-v[k[int(np.argmin(d))]]).mean()<.06 for j in k))))
json.dump(O,open('words.json','w'),ensure_ascii=False); print('concordancia 3+:',sum(o['ag']>=3 for o in O),'de',len(O)); print([(o['l'],o['w'],o['s'],o['ag']) for o in O if o['ag']<3 and o['l'] in (1,2,3,4,15,16,49,50,53,54)])
