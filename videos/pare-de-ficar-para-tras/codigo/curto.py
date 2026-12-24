"""Versao curta (29,3 s) para prender ate o fim: 4 trechos da musica emendados na batida, gancho novo e final em loop.
uso: python3 curto.py sheet saida.jpg "[quadros]"  |  python3 curto.py INICIO FIM saida.mp4"""
import render as R, core as CO
from render import *
from scenes1 import cam
from rig import _path
SEG=[(15.57,30.33),(66.97,74.54),(169.81,173.40),(177.07,180.46)]   # trechos da musica (s)
O0=[0.]
for a,b in SEG: O0.append(O0[-1]+b-a)
TOT=O0[-1]; NF=int(TOT*FPS)
def src(o):   # tempo do video curto -> (trecho, tempo na musica)
    k=max(i for i in range(len(SEG)) if O0[i]<=o+1e-6); return k,SEG[k][0]+o-O0[k]
def out(t):   # tempo na musica -> tempo do video curto
    for i,(a,b) in enumerate(SEG):
        if a-1e-6<=t<=b+1e-6: return O0[i]+t-a
# ---- planos novos
def s_gancho(cv,u,t,T):
    burst(cv,t,0xe0101c,0x1a0308,0x1a0308); focus(cv,540,900,int(t*12),BLK,70,.5,.9,.05); embers(cv,t,YEL,18)
    z=1+.05*u/T+(.16*ease((u-.76)/.10) if u>.76 else 0); cv.save(); cam(cv,z,0,120*cl((z-1)/.16)); ch(cv,'c_point',t,560,2030,4.75,rc=(YEL,WHT),en=1.5,outline=[(16,BLK)],d=dict(blobs=[(78,196,60,0,0,1.14+.12*pulse(t),0)])); cv.restore()
    label(cv,[[('A IA JÁ TE',WHT)],[('PASSOU?',YEL)]],540,430,235,1.+u,rot=-5,seed=5)
def s_pergunta(cv,u,t,T):
    burst(cv,t,0xe0101c,0x1a0308,0x1a0308); focus(cv,540,900,int(t*12),BLK,70,.5,.9,.05); embers(cv,t,YEL,18); cv.save(); cam(cv,1+.12*math.exp(-u*7),0,90*math.exp(-u*7)); ch(cv,'c_point',t,560,2030,4.75,rc=(YEL,WHT),en=1.5,outline=[(16,BLK)],d=dict(blobs=[(78,196,60,0,0,1.14+.12*pulse(t),0)])); cv.restore()
    label(cv,[[('VOCÊ TÁ EM',WHT)],[('2019 OU 2026?',YEL)]],540,430,200,u-.02,rot=-5,seed=5)
B.s_gancho=s_gancho; B.s_pergunta=s_pergunta
# (batida da musica, plano, opcoes, transicao, legenda?, zoom de corte, batida de referencia do plano)
T_=[(None,'s_gancho',{},'cut',1),(37,'s_cal',{},'whip',1),(40,'s_2019',{},'glitch',1),(42,'s_porque',{},'flash',1),(44,'s_porque',{},'cut',1,1.22),(46,'s_flat',{},'whip',1),(50,'s_laptop',{},'glitch',1),(52,'s_bots',{},'flash',1),(54,'s_hero',{},'zoom',1),(57,'s_minhoras',{},'slash',1),
(None,'s_monstro',{},'glitch',1),(149,'s_gigante',{},'inv',1),(151,'s_versus',{},'zoom',1),(153.5,'s_estrategia',{},'whip',1),(156,'s_estrategia',{},'cut',1,1.2,153.5),(158,'s_soco',{},'slash',1),
(None,'s_explode',{},'inv',1,1.,370),(374,'s_power',dict(n='a_fist',c=(0xffb21a,0x7a1a00),au=(0xfff0a0,0xffa01a),lab=[YW('COMEÇA ','AGORA!')],s=5.0,gold=True,loud=True),'inv',1),(376,'s_power',dict(n='b_fist_yell',c=(0xffb21a,0x7a1a00),au=(0xfff0a0,0xffa01a),lab=[YW('É AGORA!')],s=7.0,y=1990,gold=True,loud=True),'zoom',1),
(None,'s_seguir',{},'slash',1,1.,386),(390,'s_pergunta',{},'inv',1)]
SH=[]; g=-1
for x in T_:
    k,n,kw,tr,cap=x[:5]; z=x[5] if len(x)>5 else 1.; ref=G(x[6]) if len(x)>6 else None
    if k is None: g+=1; st=SEG[g][0]
    else: st=G(k)
    SH.append(dict(g=g,s=st,o=out(st),n=n,kw=kw,tr=tr,cap=cap,z=z,ref=st if ref is None else ref))
for i,s in enumerate(SH): s['e']=SH[i+1]['s'] if i+1<len(SH) and SH[i+1]['g']==s['g'] else SEG[s['g']][1]; s['d']=s['e']-s['s']
# legenda: so os versos que tocam nesta versao
CO.CH[:]=[c for c in CO.CH if c[0]['l'] in (1,2,3,4,15,16,49,50,53,54)]
NIV=[(0,1),(3.5,2),(5.6,6),(9.3,14),(10.7,20),(14.7,34),(17.2,44),(20,58),(22.3,74),(24.0,86),(24.9,99),(99,99)]
def hud2(cv,o,t):
    v=next(lerp(x,y,(o-a)/(b-a)) for (a,x),(b,y) in zip(NIV,NIV[1:]) if a<=o<b); k=v/99; x,y,w,h=70,168,430,30; mx=v>=98.5; col=mixc(0xff3a3a,YEL,cl(k*1.6)); X=x+40; cv.save(); cv.skew(-.18,0)
    rr(cv,X-8,y-8,w+16,h+16,8,BLK,.82); rr(cv,X,y,w,h,4,0x2a2438); rr(cv,X,y,max(6,w*k),h,4,col if not mx else mixc(YEL,WHT,.5+.5*math.sin(t*14))); rr(cv,X,y,max(6,w*k),h*.38,4,WHT,.35)
    for i in range(1,10): cv.drawLine(X+w*i/10,y,X+w*i/10,y+h,P(BLK,.5,w=3))
    text(cv,'NÍVEL '+('MÁX' if mx else str(int(v))),X-4,y-34,46,'Bangers',YEL if mx else WHT,sw=9,align=0); cv.restore()
def draw_(c,s,t):
    c.save()
    if s['z']!=1: z=s['z']+.04*(t-s['s'])/s['d']; c.translate(540,900); c.scale(z,z); c.translate(-540,-900)
    r=s['ref']; fnof(s['n'])(c,t-r,t,s['e']-r,**s['kw']); c.restore()
def frame(f):
    o=f/FPS; g,t=src(o); i=max(k for k,s in enumerate(SH) if s['g']<g or (s['g']==g and s['s']<=t+1e-6)); s=SH[i]; tr=s['tr']; k=int(round((o-s['o'])*FPS)); left=int(round((s['o']+s['d']-o)*FPS)); nx=SH[i+1]['tr'] if i+1<len(SH) else 'cut'
    a,c=canvas(); draw_(c,s,t); c.resetMatrix(); pp={}
    if tr=='slash' and k<6 and i:
        q=ease((k+1)/7); gg=1100*q
        for sd in (-1,1):
            c.save(); c.translate(sd*gg*.55,sd*gg*1.25); c.clipPath(_path([(-300,1330),(1380,590),(1380,-900),(-300,-900)] if sd<0 else [(-300,1330),(1380,590),(1380,2900),(-300,2900)],True),True); draw_(c,SH[i-1],SH[i-1]['e']-1/FPS); c.restore()
        w=60*(1-q)+4; c.drawPath(_path([(-300,1330-w),(1380,590-w),(1380,590+w),(-300,1330+w)],True),P(WHT,1-q*.6)); c.resetMatrix()
    if tr=='flash' and k<4: c.drawPaint(P(WHT,(.85,.5,.25,.1)[k]))
    hud2(c,o,t)
    if s['cap']: caption(c,t)
    p=pulse(t,7.); pp['chroma']=2.2*p if p>.35 else 0
    if i:
        if tr=='inv' and k<2: pp['invert']=1
        if tr=='inv' and 2<=k<6: pp['zoom']=(.10,.07,.04,.02)[k-2]; pp['chroma']=8-k
        if tr=='whip' and k<4: pp['blurx']=(260,150,70,24)[k]; pp['shift']=((150,80,30,8)[k],0)
        if tr=='zoom' and k<4: pp['zoom']=(.20,.12,.06,.02)[k]
        if tr=='glitch' and k<5: pp['glitch']=(1,.8,.6,.35,.15)[k]
    if nx=='whip' and 1<=left<=3: pp['blurx']=(300,150,50)[left-1]; pp['shift']=((-150,-70,-20)[left-1],0)
    if nx=='zoom' and 1<=left<=3: pp['zoom']=(.20,.10,.04)[left-1]
    if nx=='glitch' and 1<=left<=2: pp['glitch']=(.9,.5)[left-1]
    return post(a[...,:3].copy(),f,**pp)
if __name__=='__main__':
    if sys.argv[1]=='sheet':
        fs=eval(sys.argv[3]); ims=[cv2.resize(frame(f),(360,640),interpolation=cv2.INTER_AREA) for f in fs]; [cv2.putText(m,f'{f/30:.2f}',(6,632),0,.6,(255,255,255),2) for m,f in zip(ims,fs)]; n=7; ims+=[ims[0]*0]*(-len(ims)%n); cv2.imwrite(sys.argv[2],cv2.cvtColor(np.vstack([np.hstack(ims[j:j+n]) for j in range(0,len(ims),n)]),cv2.COLOR_RGB2BGR),[1,88])
    elif sys.argv[1]=='lista': print(NF,round(TOT,3)); [print(round(s['o'],2),round(s['d'],2),s['n'],s['tr']) for s in SH]
    else:
        a,b,fo=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
        p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-g','60','-threads','2',fo],stdin=subprocess.PIPE); t0=time.time()
        for f in range(a,b):
            p.stdin.write(frame(f).tobytes())
            if (f-a)%60==0: print(f,round((time.time()-t0)/(f-a+1),3),flush=True)
        p.stdin.close(); p.wait(); print('FIM',fo,flush=True)
