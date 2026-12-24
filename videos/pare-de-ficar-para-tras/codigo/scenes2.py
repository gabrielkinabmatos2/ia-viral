"""Planos do clipe (parte 2): gancho, rap, refrao 2, ponte e final."""
from scenes1 import *
from rig import _path
GOLD=((1.16,1.02,.66),(.045,.02,.0))
_RI={}
def raw(n):
    if n not in _RI: _RI[n]=img(spr(n).rgba)
    return _RI[n]
def rocks(cv,t,n=16,seed=2,col=0x2a1640):
    r=random.Random(seed)
    for i in range(n): x=r.random()*W; v=r.uniform(180,520); y=1900-((r.random()*2000+v*t)%2000); s=r.uniform(18,62); a0=r.random()*6+t*r.uniform(-1.5,1.5); p=_path([(x+math.cos(a0+k*1.05)*s*(.7+.3*((k*7+i)%3)/2),y+math.sin(a0+k*1.05)*s*(.7+.3*((k*5+i)%3)/2)) for k in range(6)],True); cv.drawPath(p,P(col)); cv.drawPath(p,P(BLK,w=7))
def s_power(cv,u,t,T,n='c_serious',c=(0x4a14a0,0x08021a),au=(0xffd23a,0xff6a00),lab=None,s=5.4,gold=False,loud=False,ly=370,y=2000):
    burst(cv,t,c[0],c[1],c[1]); aura(cv,540,1960,1250,1750,t,au[0],au[1]); rocks(cv,t); rr_=random.Random(int(t*8)); [bolt(cv,rr_.uniform(0,W),-20,rr_.uniform(200,880),1500,int(t*8)*3+i,WHT,7) for i in range(2)] if (t*2)%1<.55 else None
    cam(cv,1+.12*u/T+.025*pulse(t),*shake(t,5)); ch(cv,n,t,540,y,s,loud=loud,en=1.3,rims=(("L",au[0],1),('R',au[0],1),('T',WHT,.5)),**(dict(tint=GOLD) if gold else {})); embers(cv,t,au[0],36); lab and label(cv,lab,540,ly,215,u-.05,rot=-6,seed=5)
def kinetic(cv,u,t,T,ws,pal=((RED,WHT),(BLK,YEL),(YEL,BLK),(WHT,RED)),n=None,seed=0):
    """uma palavra por vez, tela cheia; ws=[(t0,texto)]"""
    i=max([k for k,(a,_) in enumerate(ws) if t>=a-.05] or [0]); a0,w=ws[i]; v=max(0,t-a0+.05); bg,fg=pal[(i+seed)%len(pal)]; cv.drawPaint(P(bg)); focus(cv,540,860,int(t*12)+i,mixc(bg,fg,.35),80,.52,.8,.05); cv.drawImage(halft(fg,30,'corner' if i%2 else 'cornerbr'),0,0,SAMP,P(BLK,.45))
    if n: full(cv,n[i%len(n)],t,540,1660,3.0 if 'f_' in n[i%len(n)] else 4,sil=mixc(bg,fg,.28))
    e=lerp(2.6,1,ease(v/.12)); ft=font('Anton',400); k=min(1.9,940/ft.measureText(w)); rot=(-8,6,-4,9)[(i+seed)%4]; cv.save(); cv.translate(540+14*math.exp(-v*9)*math.sin(v*90),860); cv.rotate(rot); cv.scale(e,e); [text(cv,w,0,dy,400,'Anton',fg,sw=0,k=k,a=.16) for dy in (-560,560,-1100,1100)]; text(cv,w,0,0,400,'Anton',fg,stroke=bg if bg!=WHT else BLK,sw=26,k=k*(1+.05*v)); cv.restore()
def s_kin1(cv,u,t,T): kinetic(cv,u,t,T,[(74.54,'CHEGA'),(75.4,'DE'),(75.9,'ESPERAR!')])
def s_pula(cv,u,t,T,n='c_f_jump',mode='sunset',lab=(('COMEÇA ',WHT),('AGORA!',YEL)),gold=False):
    city(cv,t,u*200,mode,90); focus(cv,540,960,int(t*12),WHT,60,.5,.6,.05); streaks(cv,t,-90,WHT,24,3,5200,.55); k=ease(u/.5); y=lerp(2150,1600,k)-30*math.sin(u*2.2); [full(cv,n,t,540,y+90*i,2.65,sil=YEL,alpha=.35/i) for i in (2,1)]; full(cv,n,t,540,y,2.65,rc=(YEL,PK),rot=5*math.sin(t*2.5),**(dict(tint=GOLD) if gold else {})); shock(cv,540,1650,u,YEL,1300,60); lab and label(cv,[list(lab)],540,340,190,u-.12,rot=-6,seed=7); embers(cv,t,YEL,24,star=True)
def neon(cv,s,x,y,size,c,t,rot=0,jpn=False,seed=0):
    on=1 if (int(t*13+seed*5)%17) else .35
    if jpn: jp(cv,s,x,y,size,WHT,a=on,stroke=c,sw=14)
    else: text(cv,s,x,y,size,'Bangers',WHT,stroke=c,sw=18,a=on,glow=c,rot=rot)
def cars(cv,t,n=6,y0=300,y1=900):
    r=random.Random(12)
    for i in range(n):
        d=1 if i%2 else -1; v=r.uniform(500,1100); y=lerp(y0,y1,r.random()); s=r.uniform(.5,1.2); x=((r.random()*1800+v*t)%1800)-360; x=x if d>0 else W-x; c=(CYA,PK,YEL)[i%3]
        cv.save(); cv.translate(x,y+8*math.sin(t*4+i)); cv.scale(d*s,s); cv.drawRect(skia.Rect(-420,-6,-80,8),P(c,.6,add=True,shader=grad([(c,0),(c,.9)],(-420,0),(-80,0)))); p=_path([(-90,10),(-70,-24),(-20,-30),(10,-58),(62,-54),(90,-20),(110,0),(90,18),(-70,20)],True); cv.drawPath(p,P(0x1a1434)); cv.drawPath(p,P(c,w=7)); cv.drawPath(_path([(4,-30),(20,-50),(54,-46),(70,-24)],True),P(c,.8)); cv.drawCircle(108,2,9,P(WHT)); cv.restore()
def s_neon(cv,u,t,T,n='b_f_back',x=540,y=1690,s=3.2,lab=None,mode='night',yy=0):
    city(cv,t,u*40,mode,yy); cars(cv,t); neon(cv,'未来',150,520,190,PK,t,jpn=True); neon(cv,'IA',900,640,230,CYA,t,rot=6,seed=2); neon(cv,'2026+',850,930,120,YEL,t,rot=-4,seed=3) if n=='b_f_back' else None; cv.drawRect(skia.Rect.MakeLTRB(-60,1640,1140,2000),P(0x0a0620)); cv.drawRect(skia.Rect.MakeLTRB(-60,1640,1140,1654),P(CYA)); [cv.drawRect(skia.Rect.MakeXYWH(random.Random(i).uniform(0,W),1660,8,240),P((PK,CYA,YEL)[i%3],.35,blur=6)) for i in range(18)]
    cam(cv,1+.08*u/T,cy=1500)
    if 'f_' in n: full(cv,n,t,x,y,s,rc=(PK,CYA))
    else: ch(cv,n,t,x,2000,s,rc=(PK,CYA))
    lab and label(cv,[list(lab)],540,360,180,u-.15,rot=-5,seed=4)
def s_convite(cv,u,t,T,n='c_point',c=(0xffb21a,0xc8220e),lab=(('NÃO FICA ',WHT),('DE FORA!',YEL)),x=540,s=5.4,blob=True,rc=(WHT,YEL)):
    burst(cv,t,c[0],c[1],c[1]); focus(cv,540,1050,int(t*12),WHT,60,.6,.7,.05); cam(cv,lerp(1.3,1,ease(u/.16))+.05*u/T); ch(cv,n,t,x,2010,s,en=1.2,rc=rc,outline=[(16,BLK)],d=dict(blobs=[(78,196,60,0,0,lerp(.8,1.14,back(u/.25))+.06*pulse(t),0)]) if blob else None); lab and label(cv,[list(lab)],540,360,185,u-.05,rot=-6,seed=3)
# ---------------------------------------------------------------- RAP
def eye(cv,x,y,s,c=WHT): cv.save(); cv.translate(x,y); cv.scale(s,s); p=skia.Path(); p.moveTo(-60,0); p.quadTo(0,-62,60,0); p.quadTo(0,62,-60,0); p.close(); cv.drawPath(p,P(WHT)); cv.drawPath(p,P(BLK,w=11)); cv.drawCircle(0,0,22,P(c)); cv.drawCircle(0,0,10,P(BLK)); cv.restore()
def rise(cv,t,fn,n=14,seed=1,v0=500,v1=1100,down=False):
    r=random.Random(seed)
    for i in range(n): x=r.random()*W; v=r.uniform(v0,v1); q=(r.random()*2300+v*t)%2300; fn(x+30*math.sin(t*3+i),(q-200) if down else 2100-q,r.uniform(.6,1.4),i)
def s_views(cv,u,t,T): burst(cv,t,0xe0101c,0x1a0308,0x1a0308); rise(cv,t,lambda x,y,s,i:eye(cv,x,y,s*1.1,(RED,YEL,CYA)[i%3])); cam(cv,1+.06*u); ch(cv,'a_fone',t,560,1995,5.0,en=1.5,rc=(WHT,YEL),outline=[(16,BLK)]); label(cv,[[('VISUALIZAÇÃO?',YEL)]],540,370,190,u-.03,rot=-6,seed=2)
def s_audi(cv,u,t,T):
    fill(cv,0x1a0540,0x7a1fa0,0xff5a9a); [cv.drawPath(_path([(x,-40),(x+320*math.sin(t*2+x)-90,1500),(x+320*math.sin(t*2+x)+130,1500)],True),P(c,.30,add=True,blur=12)) for x,c in ((120,CYA),(540,YEL),(960,PK))]; crowd(cv,3,1290,t=t,col=PK); crowd(cv,3,1302,t=t); ch(cv,'a_audi',t,520,2000,4.9,en=1.5,rc=(PK,CYA),outline=[(14,BLK)]); label(cv,[[('AUDIÊNCIA?',CYA)]],540,370,210,u-.03,rot=5,seed=3)
def bill(cv,x,y,s,i,t): cv.save(); cv.translate(x,y); cv.rotate(40*math.sin(t*3+i)+i*30); cv.scale(s*abs(.35+.65*abs(math.sin(t*3+i*2))),s); rr(cv,-95,-48,190,96,10,0x6fe0a0,1,BLK,8); rr(cv,-76,-32,152,64,8,0,0,0x1c7a4a,6); cv.drawCircle(0,0,24,P(0x1c7a4a)); text(cv,'R$',0,1,30,'Anton',WHT,sw=0); cv.restore()
def s_renda(cv,u,t,T): burst(cv,t,0x18a860,0x03301c,0x03301c); rise(cv,t,lambda x,y,s,i:bill(cv,x,y,s*1.1,i,t),20,4,600,1200,True); ch(cv,'a_renda',t,540,1995,5.0,en=1.5,rc=(YEL,GR),outline=[(16,BLK)]); label(cv,[[('CRIAÇÃO = ',WHT),('RENDA?',YEL)]],540,370,185,u-.03,rot=-5,seed=4)
def s_script(cv,u,t,T):
    fill(cv,0x0c2f6a,0x1f7ad0); streaks(cv,t,-20,WHT,18,5,3800,.3); L=['GANCHO','PROBLEMA','VIRADA','PROVA','PERGUNTA']
    def f(c):
        rr(c,-360,-440,720,120,20,RED); text(c,'ROTEIRO',0,-380,110,'Bangers',WHT,sw=14)
        for i,s in enumerate(L):
            k=cl(u*5-i*.7); y=-240+i*120
            if k>0: rr(c,-320,y-34,68,68,12,0,0,BLK,9); k>.6 and c.drawPath(_path([(-306,y),(-288,y+22),(-250,y-30)]),P(0x12a050,w=15)); text(c,s[:int(math.ceil(k*len(s)))],-220,y+4,84,'Bangers',BLK,sw=0,align=0)
    card(cv,540,840,800,920,-4+2*math.sin(t*3),f,k=1.12*back(u/.2)); q=min(4.99,u*5/.7*.72); i=int(q); f_=q-i; cv.save(); cv.translate(330+f_*330+90*0,610+i*132+18*math.sin(t*40)); cv.rotate(28); p=_path([(0,0),(-26,-60),(-26,-420),(26,-420),(26,-60)],True); cv.drawPath(p,P(YEL)); cv.drawPath(_path([(0,0),(-26,-60),(26,-60)],True),P(0xffd9a8)); cv.drawRect(skia.Rect(-26,-420,26,-360),P(PK)); cv.drawPath(p,P(BLK,w=11)); cv.restore()
def s_ideia(cv,u,t,T): burst(cv,t,0xffc42a,0xe06a00,0xe06a00); focus(cv,540,640,int(t*12),WHT,70,.4,.8,.05); bulb(cv,540,600,2.1*back(u/.2)*(1+.05*pulse(t)),t,False,rot=8*math.sin(t*6)); ch(cv,'c_thumb',t,560,2010,3.9,en=1.4,rc=(WHT,YEL),outline=[(14,BLK)])
def pod(cv,x,y,w,t,c=0x2a56ff):
    h=w*.42; cv.drawPath(_path([(x-w*.7,y+h*.4),(x-w*3.2,y+h*(.15+.2*math.sin(t*50))),(x-w*.7,y-h*.05)],True),P(YEL,.7,blur=10)); p=skia.Path(); p.moveTo(x-w*1.15,y-h*.3); p.lineTo(x+w*1.15,y-h*.3); p.cubicTo(x+w*1.05,y+h*1.1,x-w*1.05,y+h*1.1,x-w*1.15,y-h*.3); p.close(); cv.drawPath(p,P(c)); cv.drawPath(p,P(BLK,w=12)); rr(cv,x-w*1.2,y-h*.45,w*2.4,h*.3,h*.15,WHT,1,BLK,10); [cv.drawCircle(x+i*w*.45,y+h*.25,h*.13,P(YEL)) for i in (-1,0,1)]
def s_veloz(cv,u,t,T):
    cyber(cv,t,0x06021a,0x2a0f6e,YEL,hz=700,speed=4); streaks(cv,t,0,CYA,40,3,8000,.8); q=tw(t,24)
    for n,y,s,o,X in (('a_bot2',980,2.0,.0,330),('a_bot1',1400,2.9,.35,680)): x=X+60*math.sin(t*3+o*9); [ch(cv,n,t,x-i*110,y+6*math.sin(q*50),s,talk=False,alpha=.22,sil=CYA) for i in (2,1)]; ch(cv,n,t,x,y+6*math.sin(q*50),s,talk=False,en=.6,rc=(CYA,PK),d=dict(sway=-14),rot=7); pod(cv,x,y+6*math.sin(q*50),s*105,t)
    cv.drawRect(skia.Rect.MakeLTRB(-60,1500,1140,2000),P(0x0a0424)); streaks(cv,t,0,YEL,10,9,9000,.9); label(cv,[[('ACELERA ',WHT),('A ENTREGA',YEL)]],540,340,175,u-.05,rot=-5,seed=6)
def s_roda(cv,u,t,T):
    fill(cv,0x3a1020,0xb0402a); cv.drawImage(halft(BLK,30,'rad'),0,0,SAMP,P(BLK,.4)); cx,cy,R_=540,980,470; cv.save(); cv.translate(cx,cy); cv.drawCircle(0,0,R_,P(BLK,w=70)); cv.drawCircle(0,0,R_,P(0xd8d8e8,w=44)); cv.rotate(-t*260); [(cv.save(),cv.rotate(a),cv.drawLine(0,-R_+30,0,-R_-30,P(BLK,w=12)),cv.restore()) for a in range(0,360,20)]; cv.restore(); [cv.drawLine(cx,cy,cx+sd*330,1690,P(BLK,w=44)) or cv.drawLine(cx,cy,cx+sd*330,1690,P(0x9a9ab4,w=24)) for sd in (-1,1)]
    q=tw(t,15); full(cv,'c_f_run',t,540,1440-24*abs(math.sin(q*11)),1.72,rc=(YEL,RED),rot=5*math.sin(q*11)); [text(cv,'•',540+math.cos(i)*220,700+((t*900+i*170)%400),60,'Mont900',CYA,sw=8) for i in range(0)]; label(cv,[[('OCUPADO ≠ ',WHT),('PRODUTIVO',YEL)]] if 0 else [[('OCUPADO NÃO É',WHT)],[('PRODUTIVO',YEL)]],540,360,150,u-.05,rot=-5,seed=2)
def s_bateria(cv,u,t,T):
    fill(cv,0x12060c,0x3a0c18); k=cl(1-u/(T*.8)); c=mixc(RED,GR,cl(k*1.3-.2)); rr(cv,240,330,600,250,40,0x1a1420,1,WHT,18); rr(cv,850,405,44,100,14,WHT); rr(cv,262,352,max(10,556*k),206,24,c,1,glow=c); text(cv,f'{int(k*100)}%',540,458,170,'Anton',WHT,sw=20); ch(cv,'b_bored' if 0 else 'c_facepalm',t,540,1995,4.7,talk=False,en=.5,rc=(c,0x6f8cff)); label(cv,[[('ENERGIA ',WHT),('À TOA',RED)]],540,720,150,u-.2,rot=-5,seed=8)
def s_calend(cv,u,t,T):
    sky(cv,t,u*160,20); rays(cv,900,200,t,WHT,.4,10,140,60)
    for i in range(4):
        v=u*2.8-i*.5
        if v<=0: continue
        def f(c,i=i,v=v): rr(c,-150,-150,300,84,20,RED); text(c,'SEMANA',0,-108,58,'Bangers',WHT,sw=8); text(c,str(i+1),0,40,200,'Anton',BLK,sw=0); v>.6 and c.drawPath(_path([(-90,50),(-20,120),(110,-60)]),P(0x12b060,.95,w=34))
        card(cv,(165,415,665,915)[i],(500,400,400,500)[i],300,320,(-10,-4,4,10)[i]+3*math.sin(t*3+i),f,k=back(v/.35)*.80)
    ch(cv,'c_headph',t,540,2010,4.3,en=1.3,rc=(YEL,WHT),outline=[(12,BLK)]); petals(cv,t,16)
def s_plano(cv,u,t,T):
    fill(cv,0x1a1050,0x6a3ad0); streaks(cv,t,-30,WHT,16,4,3000,.25); L=['APRENDER','TESTAR','PUBLICAR','EVOLUIR']
    def f(c):
        rr(c,-380,-360,760,120,20,YEL,1,BLK,10); text(c,'MEUS PLANOS',0,-300,100,'Bangers',BLK,sw=0)
        for i,s in enumerate(L): k=cl(u*5-i*.9); y=-160+i*130; rr(c,-330,y-38,76,76,14,0xffffff,1,BLK,10); k>.1 and c.drawPath(_path([(-314,y),(-294,y+26),(-294+60*min(1,k*1.4),y+26-70*min(1,k*1.4))]),P(0x12a050,w=18)); text(c,s,-220,y+4,96,'Bangers',BLK if k>.1 else 0xb0a8c8,sw=0,align=0)
    card(cv,540,720,820,780,3+2*math.sin(t*3),f,k=back(u/.2)); ch(cv,'b_peace',t,560,2010,3.5,rc=(YEL,PK),outline=[(12,BLK)])
# ---------------------------------------------------------------- REFRAO 2
def s_shh(cv,u,t,T):
    fill(cv,0x050214,0x2a1060,0x7a2a90); r=random.Random(3); [cv.drawCircle(r.random()*W,r.random()*H,r.uniform(2,6),P(WHT,.5+.5*math.sin(t*4+i))) for i in range(70)]
    for i in range(8): x=(r.random()*1300-100+40*math.sin(t+i)); y=((r.random()*2000-60*t*r.uniform(.5,1.5))%2100)-100; cv.save(); cv.translate(x,y); cv.rotate(t*r.uniform(-60,60)); clock(cv,0,0,r.uniform(60,140),t*r.uniform(-3,3),t*90,0xfff3dc,0xb3202f); glass(cv,1,i,0,0) if 0 else cv.drawPath(_path([(-40,-90),(10,-20),(-20,10),(40,90)]),P(BLK,w=9)); cv.restore()
    ch(cv,'c_shh',t,540,2090,5.7,talk=False,en=.8,rc=(CYA,PK)); label(cv,[[('SEM ',WHT),('DESCULPAS',YEL)]],540,320,185,u-.1,rot=-5,seed=4)
def s_cartas(cv,u,t,T):
    burst(cv,t,0x1b56ff,0x050f3a,0x050f3a); pick=T*.5; D=[('IDEIA 1','a_i_play',RED),('IDEIA 2','a_i_clap',YEL),('IDEIA 3','a_i_wave',GR)]
    for j,i in enumerate((0,2,1)):
        nm,ic,c=D[i]; k=back(cl((u-j*.08)/.22)); sel=i==1 and u>pick; e=ease((u-pick)/.2) if u>pick else 0
        def f(cc,ic=ic,nm=nm,c=c): rr(cc,-170,-235,340,470,22,c); rr(cc,-140,-190,280,280,18,0x14102e); obj(cc,ic,0,-50,2.6,glow=CYA); text(cc,nm,0,155,100,'Bangers',WHT,sw=14)
        cv.save(); cv.translate(540+(i-1)*(300+90*e),(560+abs(i-1)*50)-(40*e if i==1 else -160*e)); sc=(1.35 if i==1 else .8)*e+(1-e) if u>pick else 1; cv.scale(sc,sc); sel and rays(cv,0,0,t,YEL,.6,12,360,0); card(cv,0,0,370,500,(i-1)*13*(1-e*.5)+2*math.sin(t*3+i),f,k=k); cv.restore()
    ch(cv,'c_grin' if u>pick else 'c_think',t,540,1972,4.2,talk=u<pick,en=1.2,rc=(YEL,CYA),outline=[(12,BLK)])
def gear(cv,x,y,r,a,c): 
    n=10; pts=[]
    for i in range(n*4): an=6.2832*i/(n*4)+a; R=r*(1.18 if i%4 in(1,2) else .94); pts.append((x+math.cos(an)*R,y+math.sin(an)*R))
    p=_path(pts,True); cv.drawPath(p,P(c)); cv.drawPath(p,P(BLK,w=12)); cv.drawCircle(x,y,r*.42,P(0x12082e)); cv.drawCircle(x,y,r*.42,P(BLK,w=12))
def s_engrena(cv,u,t,T): cyber(cv,t,0x12062e,0x4a1a8a,PK,hz=1200); gear(cv,250,560,190,t*2,YEL); gear(cv,640,430,150,-t*2.55+.2,RED); gear(cv,900,690,170,t*2.25,CYA); ch(cv,'a_analise',t,540,2000,4.4,rc=(YEL,CYA)); embers(cv,t,YEL,20)
def lane(cv,t,sp,hz=900,c=0xa8382a,g=0x2a8a4a):
    fill(cv,0x3aa0ff,0xbfe8ff); clouds(cv,t*40,620,1.,WHT,0xcfe4ff,3) if 0 else None; cv.drawRect(skia.Rect.MakeLTRB(-60,hz,1140,2000),P(g)); cv.drawPath(_path([(430,hz),(650,hz),(1500,2000),(-420,2000)],True),P(c)); [cv.drawPath(_path([(540+(i-2.5)*44-1,hz),(540+(i-2.5)*44+1,hz),(540+(i-2.5)*384+9,2000),(540+(i-2.5)*384-9,2000)],True),P(WHT)) for i in range(6)]
    for i in range(12): k=((i/12+t*sp)%1)**2.2; y=hz+(2000-hz)*k; [cv.drawCircle(540+sd*(150+900*k),y-10*k,8+50*k,P((RED,YEL,CYA)[i%3])) or cv.drawCircle(540+sd*(150+900*k),y-10*k,8+50*k,P(BLK,w=3+6*k)) for sd in(-1,1)]
def s_largada(cv,u,t,T):
    lane(cv,t,0); crowd(cv,t,930) if 0 else None; go=BT*3; n=int(u/BT); full(cv,'c_f_squat',t,540,1700+10*math.sin(t*8),2.35,rc=(YEL,WHT),d=dict(sq=.05*math.sin(t*9))); rr(cv,230,250,620,210,40,0x14101f,1,BLK,14); [cv.drawCircle(350+i*190,355,70,P((RED if n<3 else GR) if n>=i or n>=3 else 0x3a3448)) or (n>=i and cv.drawCircle(350+i*190,355,70,P(RED if n<3 else GR,.7,blur=30))) or cv.drawCircle(350+i*190,355,70,P(BLK,w=12)) for i in range(3)]; text(cv,['3','2','1','VAI!'][min(3,n)],540,600,270,'Bangers',YEL,sw=40,k=lerp(1.7,1,ease((u-n*BT)/.12)) if n<4 else 1)
def s_corrida(cv,u,t,T):
    lane(cv,t,1.2,660); focus(cv,540,900,int(t*15),WHT,60,.5,.8,.05); q=tw(t,15)
    for i,(x,y,s) in enumerate(((400,800,.75),(650,770,.68),(540,880,.95))): full(cv,'b_f_back',t+i*.2,x,y-16*abs(math.sin(q*10+i)),s*1.15,walk=2.2,sil=0x2a1a3a)
    ch(cv,'c_stress' if 0 else 'c_shock',t,540,1980,4.3,en=1.6,rc=(YEL,RED),outline=[(12,BLK)]); label(cv,[[('ELES JÁ ',WHT),('SAÍRAM!',RED)]],540,350,190,u-.05,rot=-6,seed=3)
def s_montagem(cv,u,t,T):
    cv.drawPaint(P(BLK)); D=[('b_phone',(0x1b56ff,0x061a66),'GRAVA'),('a_analise',(0x9b3aff,0x2a0a5a),'ANALISA'),('b_hang',(0xff8a1a,0xa02a00),'POSTA'),('c_cheer',(0x18a860,0x03301c),'CRESCE')]
    for i,(n,b,s) in enumerate(D):
        v=u-i*BT; x0,y0=(i%2)*540,(i//2)*975-15
        p=[(x0-10,y0-10),(x0+550,y0-10),(x0+550,y0+965),(x0-10,y0+965)]
        if v<.2:  # quadro em espera: silhueta e numero do passo
            def w(c,n=n,b=b,x0=x0,y0=y0,i=i): fill(c,mixc(b[0],BLK,.55),mixc(b[1],BLK,.6)); streaks(c,t,-9,WHT,20,i+2,5200,.4); c.save(); c.clipRect(skia.Rect(x0,y0,x0+540,y0+965)); ch(c,n,t,x0+270,y0+(985 if i<2 else 965),2.7,talk=False,seed=i,sil=0x0c0714); c.restore(); text(c,str(i+1),x0+270,y0+(330 if i<2 else 200),260,'Bangers',mixc(b[0],WHT,.35),sw=22)
            panel(cv,p,w)
        if v<0: continue
        k=ease(v/.14)
        def f(c,n=n,b=b,s=s,x0=x0,y0=y0,v=v,i=i): burst(c,t,b[0],b[1],b[1]); c.save(); c.clipRect(skia.Rect(x0,y0,x0+540,y0+965)); ch(c,n,t,x0+270,y0+(985 if i<2 else 860),2.7 if i<2 else 2.6,talk=False,en=1.5,seed=i,rc=(WHT,YEL),outline=[(10,BLK)]); i>1 and table(c,y0+800,mixc(b[1],BLK,.3)); c.restore(); text(c,s,x0+270,y0+(330 if i<2 else 120),130,'Bangers',YEL,sw=20,rot=-5,k=back(v/.2))
        panel(cv,p,f,off=((1-k)*(-700 if i%2==0 else 700),0))
def s_coroa(cv,u,t,T):
    burst(cv,t,0xffc42a,0xb04a00,0xb04a00); rays(cv,540,760,t,WHT,.6,16,360,0); aura(cv,540,1960,1150,1400,t,YEL,0xff8a1a); hit=BT*2; k=ease(u/hit)**2 if u<hit else 1; v=u-hit; ch(cv,'c_arms',t,540,2010,4.5,rc=(WHT,YEL),outline=[(14,BLK)],d=dict(sq=.05*math.exp(-v*8)*math.cos(v*24) if v>0 else 0)); obj(cv,'a_crown',545+10*math.sin(t*2),lerp(-250,615,k),4.6,rot=lerp(-60,-3,k)+1.7*wob(tw(t,15),.42,0),outline=[(10,BLK)] if 0 else None); shock(cv,545,650,v,WHT,1200,60); embers(cv,t,YEL,34,star=True)
def bricks(cv,t,c=0x9a3a2a):
    cv.drawPaint(P(0x3a1410)); [rr(cv,x*220-110*(y%2)-40,y*100-10,206,88,6,mixc(c,0xc85a3a,random.Random(x*31+y).random())) for y in range(20) for x in range(7)]
def s_parede(cv,u,t,T):
    hit=BT*2; v=u-hit
    if v<0: bricks(cv,t); text(cv,'ESPERAR',540,560,260,'Anton',WHT,sw=0,a=.92,rot=-3,k=1+.03*pulse(t)); glass(cv,.2,int(u/BT)+3,540,900) if u>BT*.9 else None; cam(cv,1,*shake(t,14 if u>BT else 4)); cv.drawImage(halft(BLK,30,'corner'),0,0,SAMP,P(BLK,.5)); onoma(cv,'BUM!' if u>BT else 'TUM!',540,1080,300,t,seed=int(u/BT),grow=.1)
    else: sky(cv,t,v*100); focus(cv,540,900,int(t*15),WHT,80,.42,.9,.05); full(cv,'b_f_jump1',t,560,lerp(1500,1620,ease(v/.5)),lerp(1.4,3.4,ease(v/.22)),rc=(YEL,WHT),rot=-4+3*math.sin(t*3)); shards(cv,v,11,[0x9a3a2a,0xc85a3a,0x6a2418],540,900,80,2000); label(cv,[[('COMEÇA ',WHT),('AGORA!',YEL)]],540,340,200,v-.2,rot=-6,seed=4)
def s_cerebro(cv,u,t,T):
    cyber(cv,t,0x03102e,0x0a3a7a,CYA,hz=1350); r=random.Random(6); pts=[]
    for i in range(46): a=r.random()*6.28; q=math.sqrt(r.random()); pts.append((540+math.cos(a)*q*370*(1+.06*math.sin(t*2+i)),530+math.sin(a)*q*220+8*math.sin(t*3+i)))
    cv.drawOval(skia.Rect(110,270,970,800),P(CYA,.20,blur=60))
    for i,(x,y) in enumerate(pts):
        for j in range(i+1,len(pts)):
            d=math.hypot(x-pts[j][0],y-pts[j][1]); 
            if d<130: on=(math.sin(t*7+i*1.3+j)>.4); cv.drawLine(x,y,pts[j][0],pts[j][1],P(YEL if on else CYA,.9 if on else .4,w=5 if on else 3))
    [cv.drawCircle(x,y,11+5*pulse(t+i*.05),P(WHT if i%3 else YEL)) for i,(x,y) in enumerate(pts)]; ch(cv,'c_neutral',t,540,1975,4.1,rc=(CYA,YEL)); 
def cute(cv,t,x,y,s,happy=True):
    q=tw(t,15); b=pulse(q); cv.save(); cv.translate(x,y-26*b*s); cv.scale(s*(1+.05*b),s*(1-.05*b)); p=skia.Path(); r=random.Random(3); N=26
    for i in range(N*2): an=6.2832*i/(N*2); R=(190 if i%2==0 else 224+12*math.sin(q*6+i)); X,Y=math.cos(an)*R,math.sin(an)*R; p.moveTo(X,Y) if i==0 else p.lineTo(X,Y)
    p.close(); cv.drawPath(p,P(0x7a4aff)); cv.drawPath(p,P(BLK,w=13)); [cv.drawOval(skia.Rect(sd*78-42,-70,sd*78+42,34),P(WHT)) or cv.drawOval(skia.Rect(sd*78-42,-70,sd*78+42,34),P(BLK,w=9)) or cv.drawCircle(sd*78+4,-12,25,P(BLK)) or cv.drawCircle(sd*78+13,-24,9,P(WHT)) or cv.drawOval(skia.Rect(sd*140-30,34,sd*140+30,66),P(PK,.7)) for sd in(-1,1)]; m=skia.Path(); m.moveTo(-46,56); m.quadTo(0,128+20*env(t,1),46,56); m.close(); cv.drawPath(m,P(0xb0182a)); cv.drawPath(m,P(BLK,w=9)); cv.restore()
def s_gigante(cv,u,t,T): fill(cv,0x12020a,0x6a0a1a,0x12020a); rain(cv,t,.35,50,0xff6a7a); [bolt(cv,random.Random(int(t*8)+i).uniform(0,W),-20,random.Random(int(t*8)+i+9).uniform(0,W),700,int(t*8)+i,RED,8) for i in range(2)]; cam(cv,lerp(1.25,1,ease(u/T)),*shake(t,4)); monster(cv,t,540,680,1.35); text(cv,'ALGORITMO',540,395,165,'Bangers',RED,sw=26,glow=RED); cv.drawRect(skia.Rect.MakeLTRB(-80,1700,1160,2050),P(0x0a0208)); full(cv,'c_f_arms',t,540,1730,1.35,rims=(('T',YEL,1),('L',YEL,1),('R',YEL,1)))
def s_feixe(cv,u,t,T):
    ch_=BT*3; v=u-ch_
    if v<0:
        fill(cv,0x12020a,0x5a0a5a); monster(cv,t,560,520,.95,hurt=1); q=tw(t,24); a=1+.2*math.sin(q*60)
        for c,w in ((YEL,240),(0xfff0a0,150),(WHT,80)): cv.drawPath(_path([(300-w*.16,1330),(300+w*.16,1330),(560+w*a,500),(560-w*a,500)],True),P(c,.85,blur=10 if w>200 else 0))
        cv.drawCircle(560,500,170*a,P(WHT,.9,blur=40)); streaks(cv,t,-72,YEL,30,4,8000,.8); cam(cv,1,*shake(t,14)); ch(cv,'a_stop',t,560,2060,4.0,loud=True,rc=(YEL,WHT),tint=((1.1,1,.8),(.12,.08,0.)),d=dict(blobs=[(58,150,72,0,0,1.15+.08*pulse(t),0)]))
    else: burst(cv,t,0x7a4aff,0xff6ab0,0xff6ab0); focus(cv,540,760,int(t*12),WHT,70,.45,.9*math.exp(-v),.05); cute(cv,t,790,690,1.3*back(v/.25)); embers(cv,t,YEL,40,star=True); label(cv,[[('AGORA É ',WHT),('AMIGO!',YEL)]],540,330,190,v-.1,rot=-5,seed=2); ch(cv,'c_grin',t,400,1985,4.3,talk=False,en=1.4,rc=(YEL,WHT),outline=[(12,BLK)])
def s_mundo(cv,u,t,T): sky(cv,t,u*120); rays(cv,860,240,t,WHT,.5,12,360,0); petals(cv,t,26); ch(cv,'c_thumb',t,430,2010,4.4,en=1.3,rc=(YEL,WHT)); label(cv,[[('SEU ',WHT),('MUNDO',YEL)]],540,360,210,u-.05,rot=-5,seed=6); cute(cv,t,915,1330,.72)
# ---------------------------------------------------------------- GANCHO 2
def s_palco(cv,u,t,T,n='c_cheer',lab=(('CHEGA DE ',WHT),('ESPERAR!',YEL)),s=4.2):
    fill(cv,0x0a0220,0x5a0f8a,0xff3a7a); 
    for i in range(7): x=90+i*150; a=.5*math.sin(t*2.6+i*1.1); cv.drawPath(_path([(x-14,-40),(x+14,-40),(x+math.sin(a)*1500+130,1600),(x+math.sin(a)*1500-130,1600)],True),P((YEL,CYA,PK,WHT)[i%4],.24+.22*pulse(t+i*.05),add=True,blur=10))
    ch(cv,n,t,540,1760,s,en=1.8,loud=True,rc=(PK,CYA),outline=[(14,BLK)]); crowd(cv,3,1590,t=t,col=(PK,CYA,YEL)[int(beat(t))%3]); crowd(cv,3,1602,t=t); lab and label(cv,[list(lab)],540,400,190,u-.05,rot=-5,seed=8)
    r=random.Random(5); [(cv.save(),cv.translate(r.random()*W,((r.random()*2100+r.uniform(300,700)*t)%2100)-80),cv.rotate(t*r.uniform(100,500)),cv.drawRect(skia.Rect(-14,-8,14,8),P((YEL,CYA,PK,WHT,GR)[i%5])),cv.restore()) for i in range(50)]
def s_futuro(cv,u,t,T):
    s=spr('a_futuro'); z=lerp(7.9,8.6,ease(u/T)); cv.save(); cv.translate(540,-34); cv.scale(z/4,z/4); cv.translate(-s.W*.5,0); cv.drawImage(raw(s.n),0,0,SAMP); cv.restore(); cv.drawRect(skia.Rect.MakeLTRB(-60,1500,1140,2000),skia.Paint(Shader=skia.GradientShader.MakeLinear([(0,1500),(0,1730)],[C(0x120a24,0),C(0x120a24,1)])))
def s_grupo(cv,u,t,T):
    sky(cv,t,u*100,60); focus(cv,540,700,int(t*10),WHT,60,.5,.6,.05); crowd(cv,t,1180,) if 0 else None; ch(cv,'a_bot1',t,200,1500,2.7,talk=False,rc=(WHT,CYA)); ch(cv,'a_bot2',t,880,1500,2.7,talk=False,seed=2,rc=(WHT,CYA)); ch(cv,'a_outros',t,540,1640,3.7,talk=False,en=1.5,rc=(WHT,YEL),outline=[(12,BLK)]); table(cv,1590,0x1c3f9a); ch(cv,'c_grin' if 0 else 'c_cheer',t,540,2060,3.3,en=1.6,rc=(YEL,WHT),outline=[(14,BLK)]); label(cv,[[('VEM ',WHT),('COM A GENTE!',YEL)]],540,360,180,u-.1,rot=-5,seed=5); petals(cv,t,14)
# ---------------------------------------------------------------- PONTE
def s_seis(cv,u,t,T):
    hit=BT*3; k=cl(u/hit)*6; i=min(6,int(k)); f=k-int(k) if i<6 else 0; M=['HOJE','MÊS 1','MÊS 2','MÊS 3','MÊS 4','MÊS 5','MÊS 6']; fill(cv,0x120830,mixc(0x3a1a6a,0xff9a5a,k/6),mixc(0x2a1050,0xffd08a,k/6)); embers(cv,t,YEL,18); v=u-hit; cam(cv,1+(.08*math.exp(-v*5) if v>0 else 0),*(shake(t,14*math.exp(-v*7)) if v>0 else (0,0)))
    rr(cv,170,470,740,700,30,0xf4ead2,1,BLK,14); rr(cv,170,470,740,160,30,YEL,1,BLK,14); text(cv,'CALENDÁRIO',540,554,100,'Bangers',BLK,sw=0); text(cv,M[i],540,900,260 if i else 230,'Anton',BLK if i<6 else RED,sw=0)
    if i<6: cv.save(); cv.clipRect(skia.Rect.MakeLTRB(-60,630,W+60,2000)); cv.translate(540+400*f,630+900*f*f); cv.rotate(34*f); rr(cv,-370,0,740,540,20,0xf4ead2,1,BLK,10); text(cv,M[i],0,270,260 if i else 230,'Anton',BLK,sw=0); cv.restore()
    if v>0: jp(cv,'半年後',985,800,150,WHT,stroke=BLK,sw=24,k=back(v/.2)); label(cv,[[('6 MESES ',YEL),('DEPOIS',WHT)]],540,330,190,v,rot=-5,seed=3)
def s_telhado(cv,u,t,T): city(cv,t,u*50,'dawn',100); rays(cv,540,900,t,0xffe0a0,.6,14,360,0); cv.drawRect(skia.Rect.MakeLTRB(-60,1600,1140,2000),P(0x1a0f33)); cv.drawRect(skia.Rect.MakeLTRB(-60,1600,1140,1618),P(0xffb36a)); [cv.drawLine(x,1600,x,1440,P(0x1a0f33,w=14)) for x in range(-20,1140,150)]; cv.drawLine(-60,1440,1140,1440,P(0x1a0f33,w=20)); cam(cv,lerp(1.18,1,eio(u/T)),cy=1300); full(cv,'b_f_back',t,540,1660,3.2,rims=(('T',YEL,1),('L',0xffb36a,1),('R',0xffb36a,1))); petals(cv,t,20)
def s_rpg(cv,u,t,T):
    burst(cv,t,0x2a56ff,0x060f3a,0x060f3a); aura(cv,300,1960,900,1500,t,CYA,0x1b56ff); ch(cv,'c_arms',t,500,1985,4.0,rc=(CYA,WHT),outline=[(12,BLK)]); v=ease(u/.2); rr(cv,90+(1-v)*900,240,900,440,30,0x081334,.92,CYA,10,glow=CYA); D=[('ROTEIRO',.92,RED),('EDIÇÃO',.86,YEL),('IDEIAS',.95,GR),('CORAGEM',1.,PK)]
    for i,(s,k,c) in enumerate(D): y=300+i*106; q=ease((u-.2-i*.12)/.6); text(cv,s,130+(1-v)*900,y+6,78,'Bangers',WHT,sw=12,align=0); rr(cv,470+(1-v)*900,y-22,470,48,12,0x1a2550,1,BLK,7); rr(cv,470+(1-v)*900,y-22,max(1,470*k*q),48,12,c)
def s_raiox(cv,u,t,T):
    """assinatura Raio-X: a linha amarela varre a tela e revela o que estava escondido"""
    k=eio((u-.35)/(T*.62)); y=lerp(-30,1960,k); s=spr('d_face'); z=lerp(3.05,3.3,u/T)
    def face(c,mode): 
        c.save(); c.translate(540,960); c.scale(z/4,z/4); c.translate(-s.W/2,-s.H*.44); c.drawImage(raw(s.n),0,0,SAMP,P(BLK) if 0 else skia.Paint(ColorFilter=skia.ColorFilters.Matrix([.25,.3,.1,0,0,.25,.3,.1,0,0,.35,.4,.2,0,.04,0,0,0,1,0])) if mode else skia.Paint()); c.restore()
    face(cv,1); cv.drawColor(C(0x0a0a2a,.35)); cv.save(); cv.clipRect(skia.Rect.MakeLTRB(-60,-60,W+60,y)); fill(cv,0x140a02,0x5a3208,0x140a02); rays(cv,540,900,t,YEL,.35,18,360,0); r=random.Random(4)
    for i,(x,yy,ss) in enumerate(((200,420,.8),(540,330,.95),(880,420,.8),(270,960,1.15),(810,960,1.15),(540,1420,1.4))):
        cv.save(); cv.translate(x,yy+10*math.sin(t*2+i)); cv.scale(ss,ss); rr(cv,-110,-190,220,380,16,0xffd23a,1,BLK,12,glow=YEL); rr(cv,-84,-160,168,140,10,0xffb21a,1,0xa05a00,8); rr(cv,-84,10,168,150,10,0xffb21a,1,0xa05a00,8); cv.drawCircle(74,0,13,P(WHT)); cv.drawPath(_path([(-110,-190),(-110,190),(-60,220),(-60,-160)],True),P(WHT,.75)); cv.restore()
    embers(cv,t,YEL,40,star=True); cv.restore()
    if -20<y<1950: cv.drawRect(skia.Rect.MakeLTRB(-60,y-130,W+60,y),P(YEL,.5,add=True,shader=grad([(YEL,0),(YEL,.6)],(0,y-130),(0,y)))); cv.drawRect(skia.Rect.MakeLTRB(-60,y-9,W+60,y+9),P(YEL)); cv.drawRect(skia.Rect.MakeLTRB(-60,y-3,W+60,y+3),P(WHT)); cv.drawRect(skia.Rect.MakeLTRB(-60,y-30,W+60,y+30),P(YEL,.6,blur=22))
    label(cv,[[('PORTAS QUE VOCÊ',WHT)],[('NÃO ESTAVA VENDO',YEL)]],540,700,125,u-T*.66,rot=-4,seed=3)
def s_portas(cv,u,t,T):
    fill(cv,0x0c0622,0x3a1c6a); cv.drawRect(skia.Rect.MakeLTRB(-60,1370,1140,2000),P(0x160c30)); hi=(int(beat(t))%2)
    for x,nm,c,j in ((285,'ESPERAR',0x6a6a80,0),(795,'COMEÇAR',YEL,1)):
        if j: cv.drawRect(skia.Rect.MakeXYWH(x-230,520,460,860),P(YEL,.6,blur=70)); cv.drawPath(_path([(x-190,1370),(x+190,1370),(x+330,2000),(x-420,2000)],True),P(YEL,.28))
        rr(cv,x-205,530,410,845,14,BLK); rr(cv,x-185,550,370,825,8,c if not j else 0xfff0b0); 
        if j: rays(cv,x,960,t,YEL,.0,2,1,0) if 0 else None; cv.save(); cv.clipRect(skia.Rect.MakeXYWH(x-185,550,370,825)); rays(cv,x,980,t,YEL,.9,14,360,0); cv.restore(); cv.drawPath(_path([(x-185,550),(x-185,1375),(x-60,1430),(x-60,500)],True),P(0xc87a10)); cv.drawPath(_path([(x-185,550),(x-185,1375),(x-60,1430),(x-60,500)],True),P(BLK,w=10))
        else: rr(cv,x-150,590,300,320,8,0x54546a,1,BLK,8); rr(cv,x-150,960,300,360,8,0x54546a,1,BLK,8); cv.drawCircle(x+140,940,18,P(0xb8b8c8))
        text(cv,nm,x,430,128,'Bangers',WHT if j else 0xb0b0c0,sw=20,k=1.0+(.12*pulse(t) if j==hi else 0),rot=-4 if j else 4)
    cam(cv,1+.07*u/T,cy=1400); full(cv,'b_f_back',t,540,1830,2.5,rims=(('R',YEL,1),('L',0x9a9ab4,.7)))
def s_oque(cv,u,t,T): cv.drawPaint(P(BLK)); focus(cv,540,1000,int(t*10),0x3a3a4a,70,.6,.7,.05); cam(cv,1.02+.14*ease(u/T)); ch(cv,'c_point',t,540,2010,5.6,rims=(('L',YEL,1),('R',YEL,1)),en=.7,d=dict(blobs=[(78,196,60,0,0,1.12,0)])); label(cv,[[('E VOCÊ?',YEL)]],540,330,220,u-.1,rot=-5,seed=2)
# ---------------------------------------------------------------- SUBIDA
def rawimg(cv,n,x,y,z,paint=None): s=spr(n); cv.save(); cv.translate(x,y); cv.scale(z/4,z/4); cv.translate(-s.W/2,-s.H/2); cv.drawImage(raw(s.n),0,0,SAMP,paint or skia.Paint()); cv.restore()
def s_vidro(cv,u,t,T):
    hit=BT*3; v=u-hit
    if v<0:
        fill(cv,0x0a1430,0x1c2c5a); ch(cv,'b_phone' if u<BT*1.5 else 'b_angry_yell',t,540,2010,5.4 if u<BT*1.5 else 6.0,loud=True,rc=(CYA,CYA),tint=((.6,.7,1.),(0,.02,.09))); rr(cv,40,60,1000,1800,60,0x9ad8ff,.10,0xcfeaff,14); cv.drawPath(_path([(150,60),(420,60),(40,900),(40,360)],True),P(WHT,.10)); [glass(cv,.2,k*3+1,300+k*220,700+k*170) for k in range(int(u/BT)+0)]; text(cv,'SÓ ASSISTINDO...',540,330,120,'Bangers',0xcfeaff,sw=18,rot=-3)
    else: burst(cv,t,0xff2a2a,0x2a0206,0x2a0206); focus(cv,540,960,int(t*15),WHT,80,.5,.9,.05); cam(cv,1,*shake(t,18*math.exp(-v*5))); ch(cv,'b_fist_yell',t,540,1960,lerp(5.2,6.8,ease(v/.15)),loud=True,en=1.8,rc=(YEL,WHT),outline=[(18,BLK)]); shards(cv,v,5,[0x9ad8ff,WHT,0xcfeaff,0x5aa8e0],540,900,100,2200); label(cv,[[('CHEGA!',YEL)]],540,340,300,v-.05,rot=-7,seed=4)
def s_carimbo(cv,u,t,T):
    hit=BT*4; v=u-hit; fill(cv,0xf3ead6,0xd9c7a0); cv.drawImage(halft(0x8a6a3a,28,'corner'),0,0,SAMP,P(BLK,.4)); W_=['DEPOIS','AMANHÃ','SEGUNDA','UM DIA','DEPOIS']; Q=[(330,420,-14),(760,640,9),(320,880,6),(740,1110,-10),(520,1330,4)]
    for i,(x,y,a) in enumerate(Q):
        w=u-i*BT*.75
        if w<0: continue
        e=lerp(2.2,1,ease(w/.1))
        for sd in ((-1,1) if v>0 else (0,)):
            cv.save(); 
            if v>0: cv.clipPath(_path([(-100,1500),(1180,300),(1180,-2000) if sd<0 else (1180,4000),(-100,-2000) if sd<0 else (-100,4000)],True)); cv.translate(sd*140*v,sd*900*v*v+sd*60*v)
            cv.translate(x,y); cv.rotate(a); cv.scale(e,e); rr(cv,-290,-95,580,190,24,0xfff8e8,.5,RED,18); text(cv,W_[i],0,6,170,'Anton',RED,sw=0); cv.restore()
    if v>0: a=math.exp(-v*3); cv.drawPath(_path([(-100,1530),(1180,300),(1180,270),(-100,1470)],True),P(BLK,a)); cv.drawPath(_path([(-100,1515),(1180,295),(1180,280),(-100,1490)],True),P(WHT,a)); ch(cv,'b_stop',t,540,2010,lerp(3.4,4.9,ease(v/.2)),loud=True,en=1.4,rc=(RED,YEL),outline=[(16,BLK)]); label(cv,[[('CHEGA DE ',WHT),('ADIAR!',YEL)]],540,360,200,v-.1,rot=-6,seed=7)
def s_explode(cv,u,t,T):
    hit=BT*2; v=u-hit
    if v<0: tunnel(cv,t,0x2a0206,0x8a0a14,3.); cam(cv,1,*shake(t,8+22*u/hit)); clock(cv,540,860,360*(1+.12*u/hit),t*14,t*1500,0xfff6df,RED); glass(cv,u-.3,5) if u>.3 else None; text(cv,'TIC TAC',540,340,200,'Bangers',YEL,sw=28,rot=5*math.sin(t*30))
    else: cv.drawPaint(P(WHT)); focus(cv,540,860,int(t*20),BLK,110,.3,1,.05); shards(cv,v,9,[0xfff6df,RED,BLK,YEL],540,860,110,2300); text(cv,'BOOM!',540,860,430,'Bangers',RED,sw=54,stroke=BLK,k=back(v/.14),rot=-9)
# ---------------------------------------------------------------- FINAL
def s_corredouro(cv,u,t,T):
    city(cv,t,u*900,'dawn',-60); streaks(cv,t,0,0xffe9a0,40,3,6500,.7); cv.drawRect(skia.Rect.MakeLTRB(-60,1560,1140,2000),P(0x2a1230)); cv.drawRect(skia.Rect.MakeLTRB(-60,1560,1140,1576),P(YEL)); q=tw(t,15); b=abs(math.sin(q*9)); ch(cv,'a_bot1',t,200,1180+10*math.sin(t*9),1.7,talk=False,rc=(YEL,WHT),rot=6); pod(cv,200,1180+10*math.sin(t*9),170,t); ch(cv,'a_bot2',t,880,900+10*math.sin(t*9+2),1.45,talk=False,rc=(YEL,WHT),rot=6); pod(cv,880,900+10*math.sin(t*9+2),145,t,RED); [full(cv,'c_f_run',t-i*.05,520-i*90,1530-50*b,2.75,sil=YEL,alpha=.5-i*.13) for i in (3,2,1)]; full(cv,'c_f_run',t,560,1530-50*b,2.75,rc=(YEL,WHT),rot=4+3*math.sin(q*9),tint=GOLD); embers(cv,t,YEL,40,star=True); streaks(cv,t,0,WHT,12,9,8200,.7)
def s_seguir(cv,u,t,T):
    burst(cv,t,0xffc42a,0xe0301c,0xe0301c); ch(cv,'b_point',t,330,1990,4.2,rc=(WHT,YEL),outline=[(14,BLK)],en=1.2); hit=BT*2; on=u>hit; v=u-hit; k=1-.10*math.exp(-max(0,v)*12)*(v>0); cv.save(); cv.translate(660,450); cv.scale(k,k); rr(cv,-340,-250,680,440,46,0x14101f,1,BLK,14); cv.drawCircle(0,-130,78,P(YEL)); obj(cv,'a_crown',0,-134,1.25); text(cv,'@gabriel_km_1',0,-10,68,'Mont800',WHT,sw=0,maxw=600) ; rr(cv,-250,50,500,110,55,0x3a3448 if on else RED,1,WHT,6); text(cv,'SEGUINDO' if on else 'SEGUIR',(-20 if on else 0),107,72,'Mont900',WHT,sw=0); on and cv.drawPath(_path([(196,104),(210,122),(236,84)]),P(GR,w=12)); cv.restore(); hx,hy=lerp(1150,790,ease(u/hit)),lerp(1300,580,ease(u/hit)); cursor(cv,hx,hy+(12 if on and v<.1 else 0),2.2); shock(cv,660,555,v,WHT,700,40); embers(cv,t,YEL,16,star=True) if on else None
def s_vem(cv,u,t,T): burst(cv,t,0x18b8ff,0x0a3aa0,0x0a3aa0); ch(cv,'a_outros',t,540,1560,3.7,talk=False,en=1.5,rc=(WHT,YEL),outline=[(12,BLK)]); table(cv,1500,0x0c2a7a); ch(cv,'c_open',t,765,2000,3.4,rc=(YEL,WHT),outline=[(14,BLK)],en=1.3); label(cv,[[('APRENDE ',WHT),('COM A GENTE',YEL)]],540,360,160,u-.05,rot=-5,seed=4)
def s_galaxia(cv,u,t,T,n='c_neutral'):
    fill(cv,0x050214,0x1c0f5a,0x6a2a9a); r=random.Random(9); [cv.drawCircle(r.random()*W,r.random()*H,r.uniform(2,6),P(WHT,.5+.5*math.sin(t*4+i))) for i in range(80)]; [cv.drawArc(skia.Rect(540-R_,800-R_*.36,540+R_,800+R_*.36),0,360,False,P(CYA,.35,w=4)) for R_ in (330,480,640)]; orbit(cv,t,540,800,330,1.6,False,5,1.6); orbit(cv,t,540,740,640,2.0,False,8,-.8); k=(u/T); cam(cv,1+.10*k); ch(cv,n,t,540,2000,4.0,rc=(CYA,PK)); orbit(cv,t,540,740,640,2.2,True,8,-.8); label(cv,[[('FERRAMENTAS',CYA),('+',WHT),('IDEIAS',YEL)]],540,360,140,u-.1,rot=-4,seed=6)
def s_comecou(cv,u,t,T): s_neon(cv,u,t,T,mode='sunset',yy=0); cv.resetMatrix(); label(cv,[[('O FUTURO JÁ ',WHT),('COMEÇOU',YEL)]],540,330,190,u-.1,rot=-5,seed=3)
def s_acredita(cv,u,t,T,n='b_self_point'): s_power(cv,u,t,T,n,(0xffb21a,0x7a1a00),(0xfff0a0,0xffa01a),[[('VOCÊ ',WHT),('CONSEGUE!',YEL)]],4.7)
def s_escolha(cv,u,t,T):
    A=[(-40,-40),(700,-40),(420,1960),(-40,1960)]; B=[(735,-40),(1120,-40),(1120,1960),(455,1960)]; cv.drawPaint(P(BLK)); u<.25 and (cv.drawPaint(P(0xffc42a)),focus(cv,540,960,int(t*15),WHT,80,.3,.9,.05))
    def a(c): city(c,t,u*800,'dawn',0); streaks(c,t,0,YEL,30,3,7000,.7); q=tw(t,15); full(c,'c_f_run',t,270,1440-50*abs(math.sin(q*9)),1.95,rc=(YEL,WHT),tint=GOLD,rot=4); text(c,'ACOMPANHAR',300,420,125,'Bangers',YEL,sw=20,rot=-6)
    def b(c): city(c,t,0,'gray',0); rain(c,t,.5); full(c,'c_f_arms',t,800,1640,2.1,en=.4,tint=((.45,.45,.55),(0,0,0))); text(c,'ESPERAR',860,620,125,'Bangers',0xb8b8c8,sw=20,rot=-6)
    k=ease(u/.2); panel(cv,A,a,off=(0,-(1-k)*2000)); panel(cv,B,b,off=(0,(1-k)*2000)); jp(cv,'選択',590,1130,150,WHT,stroke=BLK,sw=26,k=back((u-.2)/.2)) if u>.2 else None
def s_serio(cv,u,t,T,n='c_serious',s=5.6): cv.drawPaint(P(BLK)); fill(cv,0x12040a,0x3a0a14); rays(cv,540,300,t,RED,.25,10,360,0); cam(cv,1+.12*eio(u/T)); ch(cv,n,t,540,2010,s,rc=(RED,YEL),en=.7); embers(cv,t,YEL,20)
def s_evolui(cv,u,t,T):
    """a corrente da evolucao: 2019 -> agora -> futuro"""
    fill(cv,0x1a0a40,0xff7a3a,0xffd23a); rays(cv,1000,300,t,WHT,.5,14,360,0); D=[('a_y2019','2019',0x6a6a80),('c_neutral','HOJE',0x1b56ff),('c_glasses','AMANHÃ',YEL)]; cv.drawPath(_path([(0,1400),(1080,760),(1080,2000),(0,2000)],True),P(0x1a0f33))
    for i,(n,s,c) in enumerate(D):
        v=u-i*BT*1.5
        if v<0: continue
        x,y=200+i*340,1230-i*235; k=back(v/.22); r=170+i*26; cv.save(); cv.translate(x,y); cv.scale(k,k); cv.drawCircle(0,0,r+16,P(BLK)); cv.drawCircle(0,0,r,P(c)); cv.save(); p=skia.Path(); p.addCircle(0,0,r); cv.clipPath(p,True); ch(cv,n,t,0,r+30,(r*2.05)/300,talk=False,seed=i); cv.restore(); cv.drawCircle(0,0,r,P(WHT,w=12)); text(cv,s,0,r+70,96,'Bangers',c if i!=1 else CYA,sw=18); cv.restore()
        if i<2 and u>(i+1)*BT*1.5: cv.save(); cv.translate(x+175,y-150); cv.rotate(-36); q=_path([(-50,-18),(16,-18),(16,-46),(70,0),(16,46),(16,18),(-50,18)],True); cv.drawPath(q,P(WHT)); cv.drawPath(q,P(BLK,w=9)); cv.restore()
    label(cv,[[('VOCÊ VAI ',WHT),('EVOLUIR?',YEL)]],540,340,175,u-.2,rot=-5,seed=2)
def s_fim(cv,u,t,T):
    burst(cv,t); aura(cv,540,1960,1150,1500,t); focus(cv,540,1100,int(t*12),0x1a0508,80,.62,.9,.05); embers(cv,t,YEL,40,star=True); cam(cv,1.02+.05*u/T+.03*pulse(t)); ch(cv,'c_arms',t,540,1995,4.5,talk=t<201.2,rims=(('L',YEL,1),('R',YEL,1)),outline=[(14,BLK)]); label(cv,[[('VAI ACOMPANHAR?',WHT)]],540,300,170,u-.02,rot=-5,seed=2); label(cv,[[('SIM',YEL),('ou',WHT),('NÃO?',RED)]],540,500,210,u-BT,rot=-5,seed=3); u>BT*2 and label(cv,[[('GABRIEL',WHT),('KM',YEL)]],540,1500,130,u-BT*2,rot=-4,seed=5)

def kin(cv,u,t,T,a=0,b=1e9,seed=0,extra=None,n=None): kinetic(cv,u,t,T,extra or [(w['s'],w['w'].upper().strip(',.:')) for w in WD if a<=w['s']<b],seed=seed,n=n)
def s_olhos(cv,u,t,T,c=RED):
    """faixa de olhos, plano classico de anime"""
    cv.drawPaint(P(BLK)); k=ease(u/.16); h=230*k; y=900; cv.save(); cv.clipPath(_path([(-40,y-h+50),(1120,y-h-50),(1120,y+h-50),(-40,y+h+50)],True),True); s=spr('d_face'); z=lerp(4.9,5.7,u/T); cv.translate(540+lerp(-26,26,u/T),y); cv.scale(z/4,z/4); cv.translate(-s.W*.5,-s.H*.322); cv.drawImage(raw('d_face'),0,0,SAMP); cv.restore()
    for sd in (-1,1): cv.drawLine(-40,y+sd*h+50,1120,y+sd*h-50,P(WHT,w=16)); cv.drawLine(-40,y+sd*(h+30)+50,1120,y+sd*(h+30)-50,P(c,w=10))
    streaks(cv,t,-5,WHT,16,3,5200,.5); embers(cv,t,c,16)
