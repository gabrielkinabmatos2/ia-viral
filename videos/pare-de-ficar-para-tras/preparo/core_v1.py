"""Tempo, sincronia labial, personagem, legenda, placar de nivel."""
from fx import *
import re
DUR=205.8; FPS=30
WD=json.load(open(D+'words_v1.json')); ENV=np.load(D+'env.npy')
def env(t,i=0): k=int(cl(t,0,DUR-.05)*30); return float(ENV[i,k])
def snap(t,div=1): return PH+round((t-PH)/BT*div)/div*BT
# --- visemas
def _vis():
    V=[]
    for w in WD:
        s=re.sub(r'[^a-záàâãéêíóôõúç0-9]','',w['w'].lower()); 
        if s=='2019': s='doismiedezenovi'
        s=s.replace('ch','x').replace('lh','l').replace('nh','n').replace('qu','k').replace('gu','g').replace('ss','s').replace('rr','r')
        seq=[]
        for c in s:
            if c in 'aáàâã': seq.append(('A',2.2))
            elif c in 'eéê': seq.append(('E',1.9))
            elif c in 'iíy': seq.append(('E',1.5))
            elif c in 'oóôõ': seq.append(('O',2.))
            elif c in 'uúw': seq.append(('U',1.6))
            elif c in 'mbp': seq.append(('X',.8))
            elif c in 'fv': seq.append(('F',.8))
            else: seq.append(('S',.6))
        T=sum(q for _,q in seq) or 1; t=w['s']; d=max(.1,w['e']-w['s'])
        for k,(v,q) in enumerate(seq): dt=d*q/T; V.append([v,t,t+dt]); t+=dt
    # junta trechos curtos demais (< 55 ms) para a boca nao tremer
    O=[]
    for v in V:
        if O and v[1]-O[-1][2]<.02 and (v[2]-v[1]<.045 and v[0] in 'S' or v[0]==O[-1][0]): O[-1][2]=v[2]
        else: O.append(v)
    return O
VS=_vis(); VT=np.array([v[1] for v in VS])
def vis(t,loud=False):
    t=tw(t+.045,24); i=int(np.searchsorted(VT,t,'right'))-1
    if i<0: return 'X'
    v,s,e=VS[i]
    if t>e+.03: return 'S' if t<e+.09 and v!='X' else 'X'
    if v=='A' and (loud or e-s>.20) and t-s>.05: return 'W'
    return v
def singing(t): i=int(np.searchsorted(VT,t,'right'))-1; return i>=0 and t<VS[i][2]+.15
def blink(t,seed=0):
    k=int(t/2.9); r=random.Random(k*31+seed); b=k*2.9+r.uniform(.3,2.3); d=t-b
    return {0:1,1:2,2:2,3:1}.get(int(d*15),0) if 0<=d<4/15 else 0
def ch(cv,n,t,x=540,y=1965,s=4.3,talk=True,en=1.,loud=False,seed=0,rims=None,rc=None,d=None,**k):
    """personagem vivo: canta, pisca, respira e balanca na batida; anima 'em dois' (15 qps) como anime de TV"""
    q=tw(t,15); p=pulse(q,4.); g=dict(rot=1.7*en*wob(q,.42,seed)+.9*en*math.cos(math.pi*beat(q)),hy=2.0*en*p,hx=1.3*en*wob(q,.5,seed+2),sway=2.4*en*wob(q,.8,seed+1),breath=1.1*math.sin(q*2.3+seed)-1.6*en*p,lean=2.5*en*wob(q,.27,seed+4))
    if d:
        for a,b in d.items(): g[a]=g.get(a,0)+b if isinstance(b,(int,float)) and a not in('legs','hip','hipx') else b
    if rims is None and rc: rims=(('L',rc[0],.95),('R',rc[1],.8))
    draw(cv,n,x,y,s,mouth=vis(t,loud) if talk else 'X',blink=blink(t,seed) if k.pop('bl',True) else 0,d=g,rims=rims or (),**k)
def full(cv,n,t,x,y,s,rims=None,rc=None,walk=None,en=1.,**k):
    q=tw(t,15); d=dict(sway=1.*en*wob(q,.9),lean=2*en*wob(q,.5),sq=.02*en*pulse(q))
    if walk: d['legs']=.18+.82*abs(math.cos(math.pi*walk*q)); d['hip']=k.pop('hip',.52); y-=abs(math.sin(math.pi*walk*q))*8*s
    k.pop('hip',None)
    if rims is None and rc: rims=(('L',rc[0],.95),('R',rc[1],.8))
    d.update(k.pop('d',{})); draw(cv,n,x,y,s,d=d,rims=rims or (),**k)
# --- legenda karaoke
KEY=set('acorda perceber 2019 perfil sobe artificial inteligência minutos horas legenda edição detalhe tempo ideia ferramenta ferramentas caminho passo perfeito testa jeito começou aprende resultado agora cria hora culpar algoritmo estratégia mundo começa futuro fora visualização audiência renda roteiro acelera melhor energia imagina semanas planos meses preparado oportunidades escolha observar adiar esperar segue aprender além acreditar acompanhar continuar evolução fazer? chega'.split())
def _chunks():
    out=[]; cur=[]
    for i,w in enumerate(WD):
        nx=WD[i+1] if i+1<len(WD) else None; cur.append(w); n=sum(len(x['w']) for x in cur)+len(cur)-1
        if nx is None or nx['l']!=w['l'] or len(cur)>=3 or n+1+len(nx['w'])>15 or w['w'][-1] in ',.!?:' or nx['s']-w['e']>.35: out.append(cur); cur=[]
    fw=set('o a e de da do um uma por que pra à os as dos em ou seu sua é'.split())
    for i in range(len(out)-1):
        while len(out[i])>1 and out[i][-1]['w'].lower() in fw and out[i+1][0]['l']==out[i][0]['l'] and out[i+1][0]['s']-out[i][-1]['e']<.6 and sum(len(x['w'])+1 for x in out[i+1])<17: out[i+1].insert(0,out[i].pop())
    return out
CH=_chunks()
def caption(cv,t,y=1560,size=92):
    for i,c in enumerate(CH):
        s=c[0]['s']-.05; e=min(c[-1]['e']+.45,CH[i+1][0]['s']-.05 if i+1<len(CH) else 1e9)
        if s<=t<e:
            ft=font('Mont900',size); ws=[w['w'].upper().strip(',.:') for w in c]; L=[ft.measureText(q) for q in ws]; gap=size*.41; T=sum(L)+gap*(len(L)-1); k=min(1,900/T); a=t-s; pop=lerp(.80,1.,back(a/.13,2.6)); cv.save(); cv.translate(540,y); cv.scale(k*pop,k*pop); X=-T/2; q_=skia.Rect.MakeLTRB(-T/2-14,-size*.40,T/2+14,size*.42); cv.drawRoundRect(q_,24,24,P(BLK,.62,blur=16)); cv.drawRect(skia.Rect.MakeLTRB(-T/2+20,-size*.34,T/2-20,size*.36),P(0x120c1c,.94,blur=3))
            for w,q,l in zip(c,ws,L):
                on=t>=w['s']-.04; key=re.sub(r'[^\w?]','',w['w'].lower()) in KEY or re.sub(r'[^\w]','',w['w'].lower()) in KEY; z=1+min(.08,16/l)*math.exp(-max(0,t-w['s'])*9)*(1 if on else 0); col=(YEL if key else WHT) if on else 0xd9d6e6
                text(cv,q,X+l/2,0,size,'Mont900',col,sw=size*.24,k=z,shadow=BLK,a=1. if on else .92); X+=l+gap
            cv.restore(); return
# --- placar de nivel (linha B: enche o video todo)
LV=[(0,1),(16,1),(19,1.2),(23.3,4),(30.4,3),(37.4,6),(45,12),(56,18),(67,24),(74.5,30),(89,34),(105,40),(118,48),(133,55),(147,58),(151.5,72),(158.4,78),(162,82),(171.5,99),(193,99),(205,99)]
def level(t):
    for (a,x),(b,y) in zip(LV,LV[1:]):
        if a<=t<b: return lerp(x,y,(t-a)/(b-a))
    return 99
def hud(cv,t):
    if t<16 or t>201.3: return
    a=cl((t-16)/.4)*cl((201.3-t)/.3); v=level(t); k=v/99; x,y,w,h=70,168,430,30; col=mixc(0xff3a3a,YEL,cl(k*1.6)); mx=v>=98.5
    cv.save(); cv.translate(0,-60*(1-ease(cl((t-16)/.4)))); cv.skew(-.18,0); X=x+40
    rr(cv,X-8,y-8,w+16,h+16,8,BLK,.82*a); rr(cv,X,y,w,h,4,0x2a2438,a); rr(cv,X,y,w*k,h,4,col if not mx else mixc(YEL,WHT,.5+.5*math.sin(t*14)),a); rr(cv,X,y,w*k,h*.38,4,WHT,.35*a)
    for i in range(1,10): cv.drawLine(X+w*i/10,y,X+w*i/10,y+h,P(BLK,.5*a,w=3))
    text(cv,'NÍVEL '+('MÁX' if mx else str(int(v))),X-4,y-34,46,'Bangers',YEL if mx else WHT,sw=9,align=0,a=a); cv.restore()
