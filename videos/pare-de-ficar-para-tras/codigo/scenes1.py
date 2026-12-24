"""Planos do clipe (parte 1): intro ate o fim do primeiro refrao."""
from core import *
from rig import _path
import random
RD,OR,BL,PK,GR=0xff2f45,0xffa53a,0x3aa0ff,0xff4fa0,0x3dff8a
def cam(cv,z=1.,x=0,y=0,rot=0,cx=540,cy=900): cv.translate(cx+x,cy+y); cv.scale(z,z); cv.rotate(rot); cv.translate(-cx,-cy)
def shake(t,a): q=tw(t,24); return (a*math.sin(q*91),a*math.cos(q*77))
def alarm(cv,t,x,y,s,ring=1.,glow=None):
    q=tw(t,24); obj(cv,'a_alarm',x+ring*9*math.sin(q*97),y+ring*7*math.cos(q*83),s,rot=ring*7*math.sin(q*70),glow=glow)
    if ring>.1:
        for sd in (-1,1):
            for k in range(3): r=s*(52+k*17+4*math.sin(q*40+k)); cv.drawArc(skia.Rect.MakeXYWH(x-r,y-r-s*8,2*r,2*r),(-28 if sd>0 else 152),56,False,P(RED if k%2==0 else YEL,.95*ring,w=s*3.2))
def table(cv,y,c=0x5a2f1f): cv.drawRect(skia.Rect.MakeLTRB(-50,y,1130,2000),P(c)); cv.drawRect(skia.Rect.MakeLTRB(-50,y,1130,y+26),P(mixc(c,WHT,.25))); cv.drawLine(-50,y,1130,y,P(BLK,w=12))
# ---------------------------------------------------------------- INTRO
def s_alarm(cv,u,t,T):
    room(cv,t,60,'dawn',1.12); rays(cv,980,260,t,a=.42,base=118); table(cv,1370); cv.drawImage(halft(BLK,28,'cornerbr'),0,0,SAMP,P(BLK,.5)); k=1+.05*pulse(t)
    cv.drawOval(skia.Rect(250,1330,850,1420),P(BLK,.45,blur=18)); alarm(cv,t,540,1085,5.1*k)
    onoma(cv,'TRIIIIM!',560,740,230,t,seed=3,rot=-9,grow=.35)
    label(cv,[[('SEU CANAL',WHT)],[('PAROU EM ',WHT),('2019?',YEL)]],540,400,165,1.,rot=-5,seed=4)
def s_sleep(cv,u,t,T):
    room(cv,t,-20,'dawn',1.05); rays(cv,980,260,t,a=.4,base=118); ch(cv,'a_yawn',t,470,1990,4.9,talk=False,en=.7,rims=(('R',0xffd9a0,.9),('T',0xffc27a,.4)))
    alarm(cv,t,880,1500,2.5); 
    for i in range(3):
        k=(u*.55+i/3)%1; text(cv,'Z',760+120*k+30*math.sin(k*9),640-330*k,70+110*k,'Bangers',CYA,a=1-k,rot=12)
def s_acorda(cv,u,t,T):
    burst(cv,t); focus(cv,540,1050,int(t*15),BLK,120,.50,1.,.05); z=lerp(1.35,1.,ease(u/.16)); cam(cv,z,*shake(t,16*math.exp(-u*5)))
    ch(cv,'b_angry_yell',t,520,2010,6.4,loud=True,en=1.6,rc=(YEL,RED)); label(cv,[[('ACORDA!',YEL)]],520,330,330,u,rot=-8,seed=9); jp(cv,'起きろ',985,720,120,WHT,stroke=BLK,sw=22,a=cl(u/.1))
def tunnel(cv,t,c1=0x12062e,c2=0x3b1478,sp=1.,n=9,face=0xf7f3ea,rim=0xd01624):
    fill(cv,c1,c2,c1); 
    for i in range(n):
        k=((i+t*.8*sp)%n)/n; r=40*(1.75**(k*n*.95)); 
        if r<1700: cv.save(); cv.translate(540,860); cv.rotate(i*40+t*30*sp*(1 if i%2 else -1)); clock(cv,0,0,r*.5,t*3+i,t*70*sp+i*13,face,rim,a=cl(k*3)*.0+.0) if 0 else None; cv.drawCircle(0,0,r,P(mixc(0x7a35ff,0xff4fa0,k),.25+.5*k,w=4+16*k)); [cv.drawLine(math.sin(a)*r*.86,-math.cos(a)*r*.86,math.sin(a)*r*.98,-math.cos(a)*r*.98,P(WHT,.2+.7*k,w=2+14*k)) for a in np.arange(0,6.28,6.2832/12)]; cv.restore()
    cv.save(); cv.translate(540,860); 
    for a,l,w in ((t*4*sp,900,26),(t*.9*sp,560,40)): cv.save(); cv.rotate(math.degrees(a)); p=_path([(-w/2,60),(-w*.3,-l),(0,-l-60),(w*.3,-l),(w/2,60)],True); cv.drawPath(p,P(WHT,.92)); cv.drawPath(p,P(BLK,1,w=8)); cv.restore()
    cv.restore()
def s_hora(cv,u,t,T): tunnel(cv,t,sp=1.5); embers(cv,t,YEL,24,star=True); cam(cv,1+.05*u); ch(cv,'c_point',t,560,1990,4.7,rc=(PK,CYA),d=dict(blobs=[(78,196,60,0,0,1.10+.10*pulse(t),0)])); 
def s_acontecendo(cv,u,t,T):
    cv.drawPaint(P(WHT)); focus(cv,540,1000,int(t*12),BLK,130,.47,1.,.045); cam(cv,1+.14*ease(u/T),*shake(t,4)); ch(cv,'c_shock',t,540,1955,5.7,en=1.2,rims=(('L',0xff3048,.8),),outline=[(26,WHT)]); text(cv,'!?',890,330,330,'Bangers',RED,stroke=BLK,sw=34,k=back(u/.2),rot=10)
# ---------------------------------------------------------------- ABERTURA / TITULO
def s_run(cv,u,t,T,n='c_f_run',mode='sunset',sp=900,fl=False,rc=(0xffd76a,0xff5fa0)):
    city(cv,t,u*sp*.6,mode,-60); streaks(cv,t,0,WHT,26,3,5200,.5,(2,9)); q=tw(t,15); b=abs(math.sin(q*9)); 
    for i in range(3,0,-1): full(cv,n,t-i*.05,470-i*85,1520-60*b,3.15,sil=[0,0xff3a6a,0xff7a4a,0xffc04a][i],alpha=.55-i*.12,rot=5,flip=fl)
    full(cv,n,t,560+30*math.sin(u*2),1520-60*b,3.15,rc=rc,rot=4+3*math.sin(q*9),flip=fl); cv.drawRect(skia.Rect.MakeLTRB(-60,1580,1140,2100),P(0x140a30)); cv.drawRect(skia.Rect.MakeLTRB(-60,1580,1140,1596),P(0xff7ac0)); 
    x=(-u*2600)%420
    for i in range(-1,4): cv.drawRect(skia.Rect.MakeXYWH(x+i*420,1690,230,20),P(0xffd76a,.8))
    streaks(cv,t,0,0xffe9b0,14,8,7400,.55,(3,12))
def s_panels(cv,u,t,T,names=('b_calm','c_glasses','b_peace'),bg=((RED,0x7a0510),(0x1b56ff,0x061a66),(YEL,0xd07a00))):
    cv.drawPaint(P(BLK)); hs=[(-40,0,620,470),(-40,650,1290,1120),(-40,1320,1980,1770)]
    P3=[[(-40,-40),(1120,-40),(1120,520),(-40,700)],[(-40,730),(1120,550),(1120,1140),(-40,1320)],[(-40,1350),(1120,1170),(1120,1960),(-40,1960)]]
    pos=[(560,850,4.1),(520,1440,3.6),(560,2070,3.7)]
    for i,(p,n,b) in enumerate(zip(P3,names,bg)):  # quadros em espera: cor escura + silhueta correndo
        def w(c,i=i,n=n,b=b): x,y,s=pos[i]; fill(c,mixc(b[0],BLK,.35),mixc(b[1],BLK,.45)); streaks(c,t,-9,WHT,34,i+2,6400,.8); ch(c,n,t,x+60-160*u,y,s,talk=False,seed=i,sil=mixc(b[1],BLK,.7))
        u<i*BT*.5+.2 and panel(cv,p,w)
    for i,(p,n,b) in enumerate(zip(P3,names,bg)):
        k=ease((u-i*BT/1.0*.5)/.18); 
        if k<=0: continue
        def f(c,i=i,n=n,b=b): fill(c,b[0],b[1],pos=[0,1]); c.drawImage(halft(BLK,28,'diag'),0,0,SAMP,P(BLK,.28)); streaks(c,t,-9,WHT,30,i+2,4600,.75); x,y,s=pos[i]; ch(c,n,t,x+(1-k)*300-40*u,y,s,talk=False,seed=i,rc=(WHT,WHT),outline=[(16,BLK)])
        panel(cv,p,f,off=((1-k)*(1300 if i%2==0 else -1300),0))
def s_title(cv,u,t,T):
    burst(cv,t); focus(cv,540,1100,int(t*12),0x1a0508,80,.62,.9,.05); aura(cv,540,1960,1150,1500,t,YEL,0xff6a00,.95); embers(cv,t,YEL,36,star=True); cam(cv,1.02+.05*u/T+.03*pulse(t))
    ch(cv,'c_arms',t,540,1985,4.5,talk=False,rims=(('L',YEL,1.),('R',0xff8a2a,1.)),outline=[(14,BLK)])
    a=u-.05; label(cv,[[('PARE DE FICAR',WHT)]],520,300,170,a,rot=-6,seed=2); label(cv,[[('PARA TRÁS',YEL)]],545,500,260,a-BT,rot=-6,seed=3)
    if u>BT*2: jp(cv,'今、行け!',540,1290,105,WHT,vertical=False,stroke=BLK,sw=22,k=back((u-BT*2)/.2)) if 0 else None; label(cv,[[('GABRIEL',WHT),('KM',YEL)]],540,1500,130,u-BT*2,rot=-4,seed=5)
    if u>BT*4: k=back((u-BT*4)/.25); obj(cv,'a_crown',140,170,2.3*k,rot=-16+4*math.sin(t*5))
# ---------------------------------------------------------------- VERSO 1
def crt(cv,t,a=1.):
    for y in range(int((t*90)%10),H,10): cv.drawLine(0,y,W,y,P(BLK,.18*a,w=4))
    y=(t*700)%2300-200; cv.drawRect(skia.Rect.MakeXYWH(0,y,W,90),P(WHT,.07*a)); cv.drawCircle(880,190,16,P(0xff4040,(1 if int(t*2)%2 else .2)*a)); text(cv,'REC',950,190,44,'Mont800',WHT,sw=8,a=a)
def s_cal(cv,u,t,T):
    fill(cv,0x2a1a12,0x6a4a2c,0x2a1a12); cv.drawImage(halft(BLK,30,'rad'),0,0,SAMP,P(BLK,.5)); yrs=['2026','2025','2024','2023','2022','2021','2020','2019']; hit=17.84-(t-u); k=cl(u/hit)*7; i=min(7,int(k)); f=k-int(k) if i<7 else 0; X,Y,Wd,Hh=140,420,800,860; j=shake(t,18*math.exp(-(u-hit)*7)) if u>hit else (0,0); cam(cv,1+(.10*math.exp(-(u-hit)*4) if u>hit else 0),*j)
    rr(cv,X+18,Y+24,Wd,Hh,30,BLK,.5); rr(cv,X,Y,Wd,Hh,30,0xf4ead2,1,BLK,14); rr(cv,X,Y,Wd,190,30,0xb3202f,1,BLK,14); [cv.drawCircle(X+130+q*180,Y,24,P(BLK)) or cv.drawRoundRect(skia.Rect.MakeXYWH(X+120+q*180,Y-60,20,90),10,10,P(0xd8d8e0)) for q in range(4)]
    text(cv,'ANO',540,Y+104,110,'Bangers',WHT); text(cv,yrs[i],540,Y+540,370,'Anton',BLK if i<7 else RED,sw=0)
    if i<7: cv.save(); cv.clipRect(skia.Rect.MakeLTRB(0,Y+190,W,Y+Hh+400)); cv.translate(540+500*f,Y+190+f*f*900); cv.rotate(40*f); rr(cv,-Wd/2,0,Wd,Hh-190,20,0xf4ead2,1,BLK,10); text(cv,yrs[max(0,i)],0,350,370,'Anton',BLK,sw=0); cv.restore()
    else: v=u-hit; cv.save(); cv.translate(540,Y+540); cv.rotate(-12); s=lerp(1.8,1,ease(v/.12)); cv.scale(s,s); rr(cv,-430,-170,860,340,40,0,0,RED,26); cv.restore()
def s_2019(cv,u,t,T):
    room(cv,t,-40,'night'); cv.drawColor(C(0x6a4a20,.28)); ch(cv,'a_y2019',t,540,1990,4.5,talk=False,en=.6,rc=(0xffc27a,0x6f8cff)); 
    r=random.Random(3)
    for i in range(5): k=(u*.5+i/5)%1; jpX=200+i*170; text(cv,'...',jpX,700-300*k,90,'Mont900',0xd8d0ff,a=(1-k)*.8)
    label(cv,[[('MODO ',WHT),('2019',RED)]],540,420,200,u,rot=-5,seed=6); crt(cv,t)
def s_porque(cv,u,t,T):
    fill(cv,0x1b1042,0x4b1f8c); focus(cv,560,1000,int(t*8),0x120a30,70,.6,.9,.05); r=random.Random(5)
    for i in range(12): v=r.uniform(.5,1.2); y=((r.random()*2200+520*v*t)%2300)-200; x=r.random()*W; s=r.uniform(90,240); text(cv,'?',x,y,s,'Bangers',r.choice([YEL,PK,0x9a6bff]),rot=30*math.sin(t*2+i),a=.9)
    ch(cv,'a_porque',t,548,1995,5.25,rc=(PK,0x7ab0ff),anchor=(.5,.97))
def s_flat(cv,u,t,T):
    fill(cv,0x14101f,0x2a2036); 
    for i in range(1,12): cv.drawLine(0,i*160,W,i*160,P(WHT,.08,w=3)); cv.drawLine(i*160-100,0,i*160-100,H,P(WHT,.08,w=3))
    cv.save(); cam(cv,1+.05*u); k=cl(u/.9); r=random.Random(2); pts=[(60+i*48,1060+r.uniform(-16,16)) for i in range(21)]; n=max(2,int(1+20*k)); cv.drawPath(_path(pts[:n]),P(RED,.35,w=40,blur=18)); cv.drawPath(_path(pts[:n]),P(RED,1,w=16)); x,y=pts[n-1]; cv.drawCircle(x,y,24+8*pulse(t),P(WHT)); text(cv,'SEGUIDORES',540,300,110,'Bangers',WHT); text(cv,'+0',540,465,240,'Anton',RED,sw=30,k=1+.05*pulse(t)); cv.restore()
    ch(cv,'b_sad',t,560,1500,3.9,talk=False,en=.6,rc=(RED,0x6f8cff)); rain(cv,t,.5); table(cv,1440,0x2c2140)
def rain(cv,t,a=.6,n=70,col=0xa9c4ff,ang=12):
    r=random.Random(8); cv.save(); cv.rotate(ang,540,900); p=skia.Path()
    for i in range(n): x=r.random()*1700-300; v=r.uniform(1700,2600); y=((r.random()*2600+v*t)%2700)-300; l=r.uniform(60,150); p.moveTo(x,y); p.lineTo(x,y+l)
    cv.drawPath(p,P(col,a,w=4)); cv.restore()
ICN=['a_i_play','a_i_img','a_i_wave','a_i_clap']
def orbit(cv,t,cx,cy,R,s,front=None,n=8,sp=1.1,tilt=.34,names=ICN,glow=CYA):
    L=[]
    for i in range(n): a=6.2832*i/n+t*sp; L.append((math.sin(a),cx+math.cos(a)*R,cy+math.sin(a)*R*tilt+14*math.sin(t*3+i),names[i%len(names)],i))
    for z,x,y,m,i in sorted(L):
        if front is None or (z>0)==front: obj(cv,m,x,y,s*(1+.32*z),rot=6*math.sin(t*2+i),a=.75+.25*z,glow=glow)
def s_laptop(cv,u,t,T):
    cyber(cv,t); k=back(u/.4); y=lerp(1700,1050,k); cv.drawPath(_path([(300,y),(780,y),(1300,-200),(-220,-200)],True),P(0,.9,add=True,shader=grad([(CYA,.0),(CYA,.45)],(0,-200),(0,y)))); orbit(cv,t,540,900,420,1.9,False); obj(cv,'a_laptop',540,y+12*math.sin(t*3),3.7*k,glow=0x1f8cff); orbit(cv,t,540,900,420,2.1,True); label(cv,[[('FERRAMENTAS',WHT)],[('DE IA',YEL)]],540,440,175,u-.12,rot=-5,seed=7)
def s_bots(cv,u,t,T,talk=False):
    cyber(cv,t,0x0a0424,0x2a0f6e,PK,hz=1250); streaks(cv,t,90,CYA,26,4,6000,.6); 
    for n,x,s,dl,fl in (('a_bot1',285,3.75,0,False),('a_bot2',815,3.75,.17,False)):
        v=u-dl
        if v<0: continue
        y=lerp(700,1990,ease(v/.16)); sq=.10*math.exp(-max(0,v-.16)*9)*math.cos((v-.16)*26) if v>.16 else -.12; ch(cv,n,t,x,y,s,talk=False,en=.8,rc=(CYA,PK),d=dict(sq=sq)); shock(cv,x,1500,v-.16,CYA,900,50)
    label(cv,[[('INTELIGÊNCIA',WHT)],[('ARTIFICIAL',CYA)]],540,430,165,u-.25,rot=-4,seed=8)
def s_minhoras(cv,u,t,T):
    A=[(-40,-40),(1120,-40),(1120,780),(-40,1000)]; B=[(-40,1030),(1120,810),(1120,1960),(-40,1960)]; cv.drawPaint(P(BLK)); hit=BT*4
    if u<.35: burst(cv,t,0x18b860,0x04402a,0x04402a); streaks(cv,t,-9,WHT,40,5,6000,.8)
    def a(c):
        cyber(c,t,0x041a3a,0x0a3a8a,CYA,hz=900); ch(c,'a_bot1',t,260,1110,3.0,talk=False,rc=(CYA,WHT)); items=['LEGENDA','ROTEIRO','CORTE','CAPA']
        for i,s in enumerate(items):
            v=u*3.2-i*.55; k=ease(v/.4); 
            if v>0: x=560+(1-k)*500; y=350+i*122; rr(c,x,y-50,440,104,22,0x0d1b3e,1,CYA,6); rr(c,x+18,y-32,68,68,14,GR if v>.7 else 0x223a6a); v>.7 and c.drawPath(_path([(x+32,y+2),(x+48,y+20),(x+74,y-18)]),P(BLK,w=12)); text(c,s,x+106,y+2,62,'Bangers',WHT,sw=0,align=0)
        label(c,[[('EM ',WHT),('MINUTOS',GR)]],300,330,120,u-.1,rot=-7,seed=3)
    def b(c):
        fill(c,0x3a0b12,0x120306); clock(c,900,1090,140,t*2.2,t*220,0xf2dcc8); ch(c,'a_manual',t,560,1810,3.3,talk=False,en=1.2,rc=(RED,0xff9a3a)); table(c,1790,0x3a1410); label(c,[[('ANTES',RED)]],200,1180,130,u-hit,rot=-7,seed=4)
    def b0(c):
        burst(c,t,0x18b860,0x04402a,0x04402a); streaks(c,t,-9,WHT,24,5,5200,.6); k=cl((u-.15)/(BT*2.6)); rr(c,110,1120,860,250,30,0x14101f,1,BLK,14); c.save(); c.translate(540,1245); c.clipRect(skia.Rect(-410,-110,410,110)); timeline(c,t,820,220,6,5); c.restore(); rr(c,110,1410,860,70,35,BLK); rr(c,120,1420,max(50,840*k),50,25,GR); label(c,[[('PRONTO!',GR)]],560,1760,210,u-.15-BT*2.6,rot=-7,seed=6)
        if k<1: text(c,f'{int(k*100)}%',540,1795,180,'Anton',WHT,sw=24)
    ka=ease(u/.16); panel(cv,A,a,off=((1-ka)*-1300,0)); k0=ease((u-.05)/.14); k0>0 and panel(cv,B,b0,off=((1-k0)*1300,0)); kb=ease((u-hit+.1)/.16); 
    if kb>0: panel(cv,B,b,off=((1-kb)*1300,0))
def card(cv,x,y,w,h,rot,fn,col=0xf6f3ff,k=1.): cv.save(); cv.translate(x,y); cv.rotate(rot); cv.scale(k,k); rr(cv,-w/2+14,-h/2+18,w,h,26,BLK,.55); rr(cv,-w/2,-h/2,w,h,26,col,1,BLK,12); fn(cv); cv.restore()
def timeline(c,t,w,h,sp=1.,seed=3):
    r=random.Random(seed); cols=[0x3aa0ff,0xff4fa0,YEL,0x3dff8a,0x9b5cff]
    for j in range(4):
        x=-w/2+16-(t*60*sp)%40; y=-h/2+20+j*(h-30)/4
        while x<w/2-20: l=r.uniform(60,210); a,b=max(x,-w/2+14),min(x+l,w/2-14); b-a>16 and rr(c,a,y,b-a,(h-30)/4-14,10,cols[(j+int(l))%5],1); x+=l+8
    c.drawLine(math.sin(t*2)*w*.35,-h/2,math.sin(t*2)*w*.35,h/2,P(RED,w=8))
def s_legenda(cv,u,t,T):
    fill(cv,0x1a0f3a,0x51206e); streaks(cv,t,-18,WHT,20,5,4200,.35); t0=t-u; ch(cv,'b_confused' if u<1.9 else 'c_shock',t,540,1990,4.9 if u<1.9 else 3.9,en=1.4,rc=(PK,CYA))
    c=[(30.36,320,400,-8,'LEGENDA'),(31.4,755,520,6,'EDIÇÃO'),(32.24,300,760,-5,'DETALHE'),(32.88,785,860,7,'DETALHE')]
    for i,(s,x,y,ro,nm) in enumerate(c):
        v=t-s+.06
        if v<0: continue
        k=lerp(2.2,1,ease(v/.13))
        def f(c,i=i,nm=nm):
            if i==0: rr(c,-270,-130,540,170,14,0x20183a); text(c,'escrevendo'[:int(cl(v/1.)*10)]+('|' if int(t*6)%2 else ''),-240,-45,62,'Mont800',YEL,sw=0,align=0); text(c,nm,0,100,120,'Bangers',BLK,sw=0)
            elif i==1: c.save(); c.translate(0,-50); c.clipRect(skia.Rect(-275,-95,275,95)); timeline(c,t,550,190,3); c.restore(); text(c,nm,0,105,120,'Bangers',BLK,sw=0)
            else: c.drawCircle(-60,-60,84,P(0xcfe6ff)); c.drawCircle(-60,-60,84,P(BLK,w=16)); c.drawLine(6,4,80,70,P(BLK,w=30)); text(c,'1px' if i==2 else '2px',-60,-60,64,'Mont900',RED,sw=0); text(c,nm,0,112,120,'Bangers',BLK,sw=0)
        card(cv,x,y,600,340,ro+2*math.sin(t*4+i),f,k=k)
def s_stress(cv,u,t,T):
    burst(cv,t,0x5a1a8a,0x12041f,0x12041f); r=random.Random(9)
    for i in range(22): v=r.uniform(700,1500); y=((r.random()*2300+v*t)%2400)-240; x=r.random()*W; cv.save(); cv.translate(x,y); cv.rotate(r.uniform(-60,60)+t*80); rr(cv,-60,-80,120,160,8,0xf6f3ff,1,BLK,7); [cv.drawLine(-40,-50+k*28,40-r.random()*30,-50+k*28,P(0x8a84a8,w=8)) for k in range(4)]; cv.restore()
    ch(cv,'c_stress',t,540,2000,4.7,talk=False,en=2.,rc=(PK,CYA),d=dict(hx=3*math.sin(tw(t,15)*60))); label(cv,[[('TUDO NO ',WHT),('BRAÇO',RED)]],540,400,180,u,rot=-6,seed=3)
def hourglass(cv,x,y,s,k,t,sand=YEL,rot=0):
    cv.save(); cv.translate(x,y); cv.rotate(rot); cv.scale(s,s); g=_path([(-150,-230),(150,-230),(150,-190,18,0),(150,190,150,230),(-150,230),(-150,190,-18,0),(-150,-190,-150,-230)],True) if 0 else skia.Path()
    g.moveTo(-150,-240); g.lineTo(150,-240); g.cubicTo(150,-90,22,-60,22,0); g.cubicTo(22,60,150,90,150,240); g.lineTo(-150,240); g.cubicTo(-150,90,-22,60,-22,0); g.cubicTo(-22,-60,-150,-90,-150,-240); g.close()
    cv.drawPath(g,P(0xcfe8ff,.30)); cv.save(); cv.clipPath(g,True); cv.drawRect(skia.Rect(-200,-240+230*k+10*math.sin(t*3),200,0),P(sand)); cv.drawPath(_path([(-190,240),(0,240-210*k-20),(190,240)],True),P(sand)); cv.drawRect(skia.Rect(-7,-10,7,240),P(sand)); cv.restore(); cv.drawPath(g,P(BLK,1,w=16)); cv.drawPath(g,P(WHT,.5,w=4))
    for yy in (-262,240): rr(cv,-190,yy,380,34,12,0x8a4a22,1,BLK,12)
    cv.restore()
def s_tempo(cv,u,t,T):
    fill(cv,0x2a0a3a,0x8a2a4a,0xffa04a); cv.drawImage(halft(BLK,30,'down'),0,0,SAMP,P(BLK,.4)); hourglass(cv,540,860,2.5,cl(.15+u/T*.85),t,YEL,3*math.sin(t*2)); r=random.Random(3)
    for i in range(9): v=((r.random()+u*.45)%1); clock(cv,r.random()*W,H*1.05-v*2300,54+46*r.random(),t*3+i,t*200+i*9)
    ch(cv,'c_facepalm',t,560,1955,4.2,talk=False,en=.5,rc=(YEL,RED))
def bulb(cv,x,y,s,t,wing=True,a=1.,rot=0):
    cv.save(); cv.translate(x,y); cv.rotate(rot); cv.scale(s,s); cv.drawCircle(0,0,190,P(YEL,.55*a,blur=60))
    if wing:
        f=math.sin(tw(t,15)*22)*28
        for sd in (-1,1):
            cv.save(); cv.scale(sd,1); cv.rotate(-14+f); p=skia.Path(); p.moveTo(70,10); p.cubicTo(140,-130,260,-150,330,-120); p.cubicTo(290,-80,300,-60,270,-40); p.cubicTo(250,-10,240,0,205,10); p.cubicTo(180,40,120,50,70,40); p.close(); cv.drawPath(p,P(WHT,a)); cv.drawPath(p,P(BLK,a,w=10)); cv.restore()
    cv.drawCircle(0,0,108,P(YEL,a)); cv.drawCircle(-34,-38,28,P(WHT,.9*a)); cv.drawCircle(0,0,108,P(BLK,a,w=13)); cv.drawPath(_path([(-34,40),(-20,-10),(0,26),(20,-10),(34,40)]),P(0xff7a00,a,w=9)); rr(cv,-46,98,92,64,12,0xb8bccc,a,BLK,11); cv.drawLine(-40,130,40,130,P(BLK,a,w=8)); cv.restore()
def s_ideia_vai(cv,u,t,T):
    city(cv,t,u*60,'night',60); k=eio(u/T); label(cv,[[('TCHAU, ',WHT),('IDEIA',YEL)]],440,440,150,u-.25,rot=-5,seed=5); bulb(cv,lerp(500,930,k),lerp(820,560,k)+40*math.sin(t*6),lerp(1.35,.62,k),t,rot=10*math.sin(t*4)); ch(cv,'b_bored',t,480,1990,5.2,talk=False,en=.6,rc=(YEL if k<.6 else 0x6f8cff,0x9b7bff))
def s_hero(cv,u,t,T,n='a_bot1',c=(0x0b7a4a,0x02160e),txt='CHATGPT',tc=GR,seed=1):
    burst(cv,t,c[0],c[1],c[1]); focus(cv,540,1050,int(t*12),c[1],80,.58,.9,.05); z=lerp(1.4,1,ease(u/.16)); cam(cv,z+.05*u,*shake(t,14*math.exp(-u*6))); ch(cv,n,t,545,2010,6.0,talk=False,en=1.1,rims=(('L',tc,.9),('R',WHT,.7)),d=dict(blobs=[(90,130,50,0,0,1.08+.10*pulse(t),0)] if n=='a_bot1' else [(35,130,42,0,-4*pulse(t),1.04+.08*pulse(t),0)]),outline=[(18,BLK)]); label(cv,[[(txt,tc)]],540,400,270,u-.1,rot=-7,seed=seed); embers(cv,t,tc,22,star=True)
def s_abre(cv,u,t,T):
    k=eio(u/(T*.8)); fill(cv,0xfff2b0,0xffc23a,0xff7a1a); rays(cv,540,860,t,WHT,.8,16,360,0); focus(cv,540,860,int(t*10),WHT,70,.35,.8,.05); full(cv,'b_f_back',t,540,1560,3.5,tint=((.55,.42,.5),(0,0,0)),rims=(('L',YEL,1),('R',YEL,1)))
    for sd in (-1,1):
        cv.save(); cv.translate(540+sd*k*470,0); x0=0 if sd>0 else -640; cv.drawRect(skia.Rect.MakeXYWH(x0,-60,640,2100),P(0x1a1038)); [cv.drawRect(skia.Rect.MakeXYWH(x0+(40 if sd>0 else 100),120+i*420,500,330),P(0x2c1c5a)) or cv.drawRect(skia.Rect.MakeXYWH(x0+(40 if sd>0 else 100),120+i*420,500,330),P(BLK,w=12)) for i in range(5)]; cv.drawLine(0,-60,0,2100,P(YEL,w=16)); cv.drawCircle(sd*60,980,36,P(YEL)); cv.drawCircle(sd*60,980,36,P(BLK,w=10)); cv.restore()
    label(cv,[[('CAMINHO ',WHT),('ABERTO',YEL)]],540,345,150,u-.35,rot=-4,seed=2)
def s_passo(cv,u,t,T):
    fill(cv,0x24124e,0x7a2f8c); cv.drawRect(skia.Rect.MakeLTRB(-60,1330,1140,2000),P(0x1a0f33)); r=random.Random(4); [cv.drawLine(-60,1330+i*i*9,1140,1330+i*i*9,P(0x5a3aa0,.5,w=4)) for i in range(1,9)]; cv.save(); cv.translate(640,0); cv.skew(-.35,0); [cv.drawRect(skia.Rect.MakeXYWH(470+(i%2)*62,1330+j*62,62,62),P(WHT if (i+j)%2 else BLK)) for i in range(2) for j in range(11)]; cv.restore()
    b=math.sin(tw(t,15)*7); cv.save(); cv.clipRect(skia.Rect(-60,-60,1140,2000)); full(cv,'c_f_walk',t,470,1600+6*b,9.5,rc=(PK,CYA),d=dict(lean=0),anchor=(.62,1.)); cv.restore(); label(cv,[[('FALTA O ',WHT),('PRIMEIRO PASSO',YEL)]],540,370,150,u-.1,rot=-5,seed=8)
def stairs(cv,t,y0=1900,n=16,c=0x2b1560,top=520):
    for i in range(n): k=i/n; y=lerp(y0,top,k**.72); w=lerp(980,130,k**.72); h=(y0-top)/n*1.7*(1-k*.6); cv.drawRect(skia.Rect(540-w/2,y,540+w/2,y+h+30),P(mixc(c,0xffd27a,k*.75))); cv.drawRect(skia.Rect(540-w/2,y,540+w/2,y+9*(1-k*.5)),P(mixc(0x9a7bff,WHT,k)))
def s_sozinho(cv,u,t,T):
    fill(cv,0x120a34,0x4a2a9a,0xffb36a,pos=[0,.6,1]); cv.drawCircle(540,470,240,P(0xfff0b0,.9,blur=70)); rays(cv,540,470,t,WHT,.5,14,360,0); stairs(cv,t); embers(cv,t,YEL,24,star=True); cam(cv,1+.12*u/T,cy=1400); full(cv,'b_f_back',t,540,1820,2.9,rims=(('T',YEL,1),('L',YEL,.8),('R',PK,.8)))
# ---------------------------------------------------------------- REFRAO 1
def s_pare(cv,u,t,T,lab=(('PARE!',RED),),c=(0x1b56ff,0x040d33)):
    burst(cv,t,c[0],c[1],c[1]); q=ease(u/.14); shock(cv,330,1050,u-.08,WHT,1700,90); shock(cv,330,1050,u-.22,CYA,1500,50); cam(cv,lerp(1.3,1,q)+.04*u,*shake(t,16*math.exp(-u*6))); ch(cv,'a_stop',t,560,2010,5.0,en=1.1,rc=(CYA,WHT),d=dict(blobs=[(58,150,72,0,0,lerp(.7,1.16,back(u/.2))+.05*pulse(t),0)]),outline=[(16,BLK)]); label(cv,[list(lab)],610,370,290,u-.05,rot=-6,seed=4)
def glass(cv,u,seed=1,cx=540,cy=860):
    r=random.Random(seed); 
    for i in range(15):
        a=6.2832*(i+r.random()*.6)/15; x,y=cx,cy; pts=[(x,y)]
        for k in range(5): a+=r.uniform(-.18,.18); L=r.uniform(120,300); x+=math.cos(a)*L; y+=math.sin(a)*L; pts.append((x,y))
        n=max(2,int(1+5*cl(u/.10))); cv.drawPath(_path(pts[:n]),P(WHT,.95,w=8)); cv.drawPath(_path([(p[0]+6,p[1]+6) for p in pts[:n]]),P(BLK,.5,w=4))
def s_perfeito(cv,u,t,T):
    hit=T*.52; fill(cv,0x3a0a5a,0xa02a6a); cv.drawImage(halft(BLK,30,'corner'),0,0,SAMP,P(BLK,.5))
    if u<hit: k=1+.06*pulse(t); clock(cv,540,860,400*k,t*.3+11.9,58+u,0xfff6df,0xffb52a); label(cv,[[('O MOMENTO',WHT)],[('PERFEITO',YEL)]],540,860,190,u,rot=-5,seed=2); glass(cv,(u-hit+.16)) if u>hit-.16 else None
    else: v=u-hit; focus(cv,540,860,int(t*15),WHT,80,.3,.9,.05); shards(cv,v,4,[0xfff6df,0xffb52a,0xd01624,WHT,YEL],540,860,90,2100); label(cv,[[('NÃO EXISTE!',RED)]],540,840,260,v,rot=-7,seed=6)
def orbs(cv,t,L,s=1.):
    for i,(x,y,c,nm) in enumerate(L): yy=y+18*math.sin(t*3+i*2); k=s*(1+.10*pulse(t+i*.1)); cv.drawCircle(x,yy,96*k,P(c,.55,blur=36)); cv.drawCircle(x,yy,74*k,P(c)); cv.drawCircle(x,yy,74*k,P(BLK,w=11)); cv.drawCircle(x-24*k,yy-26*k,15*k,P(WHT,.9)); text(cv,nm,x,yy,72*k,'Bangers',WHT,sw=12)
def s_testa(cv,u,t,T):
    fill(cv,0x0a2a6a,0x1b7ad0,0x8ae0ff); focus(cv,540,900,int(t*10),0xbfeaff,60,.6,.5,.05); bulb(cv,470,520,1.5*back(u/.25),t,False,rot=6*math.sin(t*4)); ch(cv,'c_open',t,690,2010,4.3,rc=(YEL,WHT)); k=back((u-.1)/.25) if u>.1 else 0; orbs(cv,t,[(130,1010,RED,'A'),(960,560,0x9b5cff,'D'),(190,740,GR,'B'),(760,420,OR,'C')],k); embers(cv,t,YEL,20,star=True)
def s_ajusta(cv,u,t,T):
    cyber(cv,t,0x0a0424,0x31127a,YEL,hz=980); ch(cv,'c_neutral',t,540,2000,4.5,rc=(YEL,PK)); names=['LUZ','CORTE','RITMO','GANCHO']
    for i,nm in enumerate(names):
        y=300+i*98; k=ease((u-i*.07)/.2); x=150-(1-k)*900; v=.5+.42*math.sin(t*3.1+i*1.7)*math.exp(-u*.9)+.36*(1-math.exp(-u*1.5)); text(cv,nm,x,y,66,'Bangers',WHT,align=0); rr(cv,x+250,y-14,530,28,14,BLK); rr(cv,x+250,y-14,530*cl(v),28,14,YEL); cv.drawCircle(x+250+530*cl(v),y,34,P(WHT)); cv.drawCircle(x+250+530*cl(v),y,34,P(BLK,w=10))
def s_enquanto(cv,u,t,T):
    A=[(-40,-40),(1120,-40),(1120,760),(-40,960)]; B=[(-40,990),(1120,790),(1120,1960),(-40,1960)]; cv.drawPaint(P(BLK)); hit=BT*2
    def a(c): room(c,t,0,'gray' if 0 else 'night'); c.drawColor(C(0x3a3a46,.55)); ch(c,'b_bored',t,520,1100,3.7,talk=False,en=.4,tint=((.62,.62,.72),(0,0,0))); text(c,'VOCÊ',890,300,110,'Bangers',0xb9b9c9,rot=-6)
    def b(c): burst(c,t,0xffb21a,0xe0301c,0xe0301c); focus(c,540,1400,int(t*12),WHT,60,.55,.8,.05); ch(c,'a_outros',t,540,2000,3.9,talk=False,en=1.6,rc=(WHT,YEL),outline=[(16,BLK)]); label(c,[[('OUTROS ',WHT),('CRIADORES',YEL)]],545,1070,112,u-hit,rot=-8,seed=3)
    panel(cv,A,a); kb=ease((u-hit+.1)/.16)
    def b0(c): burst(c,t,0x7a2a10,0x2a0a0c,0x2a0a0c); focus(c,540,1400,int(t*12),0xffb21a,50,.55,.7,.05); ch(c,'a_outros',t,540,2000,3.9,talk=False,en=2.2,sil=0x14060a); text(c,'?',540,1180,330,'Bangers',YEL,sw=30,rot=8*math.sin(t*9),k=1+.12*pulse(t))
    if kb<1: panel(cv,B,b0)
    if kb>0: panel(cv,B,b,off=((1-kb)*1300,0))
def s_multidao(cv,u,t,T):
    fill(cv,0xff7a2a,0xffc44a,0xfff0b0); focus(cv,540,700,int(t*12),WHT,70,.4,.8,.05); names=['c_f_run','b_f_jump1','b_f_walk']
    for j,(y,s,c,v,n) in enumerate([(960,.62,0xd0601c,420,8),(1230,1.0,0x8a2f14,700,6),(1620,1.6,0x2a0c10,1100,4)]):
        for i in range(n): x=((i*1900/n+j*130+u*v)%1900)-400; full(cv,names[(i+j)%2],t+i*.13,x,y+30*abs(math.sin(t*9+i*1.3)),s,sil=c)
    streaks(cv,t,0,WHT,26,3,7000,.7); label(cv,[[('JÁ ',WHT),('COMEÇARAM!',YEL)]],540,430,210,u-.05,rot=-6,seed=5)
def s_aprende(cv,u,t,T):
    burst(cv,t,0x13a06a,0x03281a,0x03281a); streaks(cv,t,-35,WHT,30,7,6000,.6); ch(cv,'a_fist',t,560,2000,5.1,en=1.4,rc=(YEL,GR),d=dict(blobs=[(62,190,60,0,-16*pulse(t,6),1.05+.16*pulse(t,6),0)]),outline=[(14,BLK)]); label(cv,[[('APRENDE ',WHT),('FAZENDO',YEL)]],540,400,190,u-.05,rot=-6,seed=7); [text(cv,'+1',[95,985,160,930][k],1200-300*((u*1.2+k*.27)%1),110,'Bangers',GR,a=1-((u*1.2+k*.27)%1)) for k in range(4)]
def s_grafico(cv,u,t,T):
    sky(cv,t,u*80,60); k=eio(u/(T*.75)); 
    for i in range(6): x=80+i*160; h=(110+i*i*20)*back(cl(u*3-i*.25)); rr(cv,x,1500-h,120,h+20,10,mixc(0x1f6bff,CYA,i/5),1,BLK,10)
    pts=[(40,1400),(250,1290),(420,1310),(600,1090),(760,1120),(960,900)]; n=len(pts)-1; f=k*n; m=int(f); q=pts[:m+1]; 
    if m<n: a,b=pts[m],pts[m+1]; q=q+[(lerp(a[0],b[0],f-m),lerp(a[1],b[1],f-m))]
    x,y=q[-1]; cv.drawPath(_path(q),P(BLK,w=52)); cv.drawPath(_path(q),P(YEL,w=32)); full(cv,'c_f_jump',t,min(x,800),y+20,1.65,rc=(YEL,WHT),rot=6*math.sin(t*6),anchor=(.5,.95)); table(cv,1510,0x1c3f9a); embers(cv,t,WHT,18,star=True); label(cv,[[('RESULTADO!',YEL)]],340,400,165,u-.3,rot=-7,seed=9)
def s_grito(cv,u,t,T,n='b_fist_yell',lab=None,c=(0xe0101c,0x140306),s=6.6,y=1955,x=540,rc=(YEL,RED),au=False):
    burst(cv,t,c[0],c[1],c[1]); focus(cv,x,1100,int(t*15),c[1],110,.52,1,.05)
    if au: aura(cv,540,1960,1150,1650,t)
    cam(cv,lerp(1.25,1,ease(u/.15))+.05*u,*shake(t,10*math.exp(-u*3)+3*pulse(t))); ch(cv,n,t,x,y,s,loud=True,en=1.7,rc=rc,outline=[(16,BLK)]); lab and label(cv,lab,540,380,230,u-.04,rot=-7,seed=5)
def s_start(cv,u,t,T):
    cyber(cv,t,0x240505,0x7a0f12,YEL,hz=1200,speed=2.5); hit=.32; v=u-hit; p=cl(v/.08) if v>0 else 0; cam(cv,1+.08*math.exp(-max(0,v)*5)*(v>0),*(shake(t,20*math.exp(-v*7)) if v>0 else (0,0))); shock(cv,540,900,v,YEL,1500,90)
    y=880+50*p; rr(cv,110,800,860,300,70,0x8a0a10,1,BLK,18); rr(cv,110,y-150,860,250,70,RED,1,BLK,18); rr(cv,150,y-128,780,60,30,WHT,.25); text(cv,'COMEÇAR',540,y-22,210,'Bangers',WHT,sw=24); 
    if v>0: focus(cv,540,900,int(t*15),YEL,60,.62,.9,.04)
    hx=lerp(1500,770,ease(u/hit)); hy=lerp(2300,1240,ease(u/hit))+30*p; cv.save(); cv.translate(hx,hy); cv.rotate(-18); cursor(cv,0,0,3.4); cv.restore(); text(cv,'AGORA!',540,470,280,'Bangers',YEL,sw=34,k=back(v/.18) if v>0 else 0,rot=-6)
def cursor(cv,x,y,s): p=_path([(0,0),(0,96),(24,76),(42,116),(62,107),(44,68),(76,66)],True); cv.save(); cv.translate(x,y); cv.scale(s,s); cv.drawPath(p,P(WHT)); cv.drawPath(p,P(BLK,w=8)); cv.restore()
def hudring(cv,t,x,y,r,c=CYA):
    for i,(k,sp,sw) in enumerate(((1,60,6),(.86,-90,14),(.7,130,5))): cv.save(); cv.translate(x,y); cv.rotate(t*sp); q=skia.Rect(-r*k,-r*k,r*k,r*k); [cv.drawArc(q,a,46-i*10,False,P(c,.85,w=sw)) for a in range(0,360,60)]; cv.restore()
def s_intel(cv,u,t,T,n='c_glasses',lab=(('INTELIGÊNCIA',CYA),)):
    cyber(cv,t,0x03102e,0x0a3a7a,CYA,hz=1150); hudring(cv,t,540,960,470); orbit(cv,t,540,900,470,1.7,False,6); ch(cv,n,t,540,2000,4.6,rc=(CYA,PK)); orbit(cv,t,540,1330,520,1.8,True,6); label(cv,[list(lab)],540,390,180,u-.05,rot=-5,seed=2); 
    if n=='c_glasses': k=(u*.9)%1.4; spark(cv,600+60*k,985-20*k,150*max(0,math.sin(min(1,k)*3.14)),WHT,.95)
def s_relogio(cv,u,t,T,n='c_f_run'):
    fill(cv,0xffb21a,0xff5a2a); cv.drawImage(halft(0xc02a10,30,'rad'),0,0); cv.save(); cv.translate(540,1010); cv.rotate(-t*60); clock(cv,0,0,560,0,0,0xfff6df,0xb3202f); cv.restore(); q=tw(t,15); [full(cv,n,t-i*.05,540-i*60,1500-40*abs(math.sin(q*9)),2.5,sil=0xffffff,alpha=.4-i*.1) for i in (2,1)]; full(cv,n,t,560,1500-40*abs(math.sin(q*9)),2.5,rc=(YEL,WHT),rot=3*math.sin(q*9)); streaks(cv,t,0,WHT,24,3,6500,.7); label(cv,[[('A HORA É ',WHT),('AGORA',YEL)]],540,330,160,u-.05,rot=-5,seed=3)
def monster(cv,t,x=540,y=760,s=1.,hurt=0,seed=4,face=True,a=1.):
    """o ALGORITMO: sombra de codigo com olhos vermelhos"""
    q=tw(t,12); r=random.Random(seed); cv.save(); cv.translate(x+hurt*24*math.sin(q*80),y); cv.scale(s,s)
    for lay,(col,k) in enumerate([(0xff1f2d,1.10),(0x1a0410,1.0)]):
        p=skia.Path(); N=34; rr_=random.Random(seed)
        for i in range(N*2):
            an=6.2832*i/(N*2); R=(430 if i%2==0 else 560+120*rr_.random()+34*math.sin(q*9+i*1.7))*k; X=math.cos(an)*R; Y=math.sin(an)*R*.92; p.moveTo(X,Y) if i==0 else p.lineTo(X,Y)
        p.close(); cv.drawPath(p,P(col,a*(.6 if lay==0 else 1),blur=34 if lay==0 else 0))
    cv.save(); p=skia.Path(); p.addCircle(0,0,415); cv.clipPath(p,True)
    for i in range(22): xx=r.uniform(-400,400); l=r.uniform(4,10); [cv.drawString(r.choice('01#%<>/{}?$'),xx,((k*46+q*r.uniform(200,520)+i*70)%900)-450,font('JetBrainsMono',38) if 0 else font('Mont800',36),P(RED,.35)) for k in range(int(l))]
    cv.restore()
    if face:
        g=1+.06*pulse(t)
        for sd in (-1,1):
            e=_path([(sd*60,-40),(sd*330,-170*g),(sd*300,-10),(sd*150,40)],True); cv.drawPath(e,P(RED,.9*a,blur=40)); cv.drawPath(e,P(0xff2a2a if not hurt else WHT,a)); cv.drawPath(_path([(sd*120,-34),(sd*280,-110),(sd*262,-30),(sd*170,2)],True),P(YEL,a)); cv.drawOval(skia.Rect(sd*200-14,-90,sd*200+14,-10),P(BLK,a))
        o=60+50*env(t,1); m=skia.Path(); m.moveTo(-270,130); n=11
        for i in range(1,n+1): m.lineTo(-270+540*i/n,130+(56 if i%2 else 0)+20*math.sin(i))
        for i in range(n,-1,-1): m.lineTo(-250+500*i/n,190+o+(-50 if i%2 else 20)-abs(i-n/2)*8)
        m.close(); cv.drawPath(m,P(RED,.8*a,blur=30)); cv.drawPath(m,P(0xff3a2a,a)); cv.drawPath(m,P(BLK,a,w=8))
    cv.restore()
def s_monstro(cv,u,t,T,lab='ALGORITMO'):
    fill(cv,0x0a0208,0x3a0610,0x0a0208); [bolt(cv,random.Random(int(t*8)+i).uniform(0,W),-20,random.Random(int(t*8)+i+9).uniform(0,W),900,int(t*8)+i,RED,7) for i in range(2)]; k=back(u/.35,1.2); monster(cv,t,540,840,1.05*k); text(cv,lab,540,470-60,190,'Bangers',RED,sw=26,k=k*(1+.04*pulse(t)),glow=RED,rot=-3); full(cv,'b_f_back',t,540,1900,2.6,rims=(('T',RED,1),('L',RED,1),('R',RED,1))); embers(cv,t,RED,26)
def s_versus(cv,u,t,T):
    fill(cv,0x0a0208,0x5a0a14); monster(cv,t,800,560,.85,hurt=.4); shock(cv,300,1150,u%BT,YEL,1200,60); cam(cv,1.02+.06*u/T,*shake(t,6)); ch(cv,'a_stop',t,470,2010,4.9,loud=True,en=1.2,rims=(('R',RED,1),('T',RED,.7),('L',YEL,.9)),d=dict(blobs=[(58,150,72,0,0,1.10+.08*pulse(t),0)])); label(cv,[[('A CULPA NÃO',WHT)],[('É ',WHT),('DELE',RED)]],400,400,135,u-.15,rot=-6,seed=8)
def s_estrategia(cv,u,t,T):
    cyber(cv,t,0x02122a,0x07406a,GR,hz=1200); 
    for i,(x,y,w,h) in enumerate([(60,300,460,300),(560,260,460,340),(60,640,300,260),(720,640,300,260)]):
        k=ease((u-i*.08)/.2); 
        if k<=0: continue
        cv.save(); cv.translate(x+w/2,y+h/2+10*math.sin(t*2+i)); cv.scale(k,k); rr(cv,-w/2,-h/2,w,h,18,0x06243a,.85,GR if i%2 else CYA,6,glow=CYA)
        if i==0: [rr(cv,-w/2+40+b*66,h/2-30-(60+22*b+30*math.sin(t*3+b)),44,60+22*b+30*math.sin(t*3+b),6,mixc(CYA,GR,b/5)) for b in range(6)]
        elif i==1: cv.drawPath(_path([(-w/2+30+b*50,60-b*16+34*math.sin(b*1.3+t*2)) for b in range(9)]),P(YEL,w=12))
        elif i==2: cv.drawArc(skia.Rect(-90,-90,90,90),-90,250,False,P(PK,w=34)); cv.drawArc(skia.Rect(-90,-90,90,90),170,90,False,P(CYA,w=34))
        else: [cv.drawLine(-110,-70+b*46,110-(b*37)%90,-70+b*46,P(WHT,.85,w=14)) for b in range(4)]
        cv.restore()
    ch(cv,'a_analise',t,540,2000,4.5,rc=(CYA,GR)); label(cv,[[('NOVA ',WHT),('ESTRATÉGIA',YEL)]],540,950,130,u-.3,rot=-5,seed=6) if 0 else None
def s_soco(cv,u,t,T):
    hit=BT; v=u-hit
    if v<0: fill(cv,0x0a0208,0x6a0a14); monster(cv,t,560,700,1.0,hurt=.8); streaks(cv,t,-55,YEL,40,3,7000,.9); k=ease(u/hit); ch(cv,'a_fist',t,lerp(200,520,k),2050,lerp(4.6,6.2,k),loud=True,en=1,rc=(YEL,RED),d=dict(blobs=[(62,196,58,lerp(0,8,k),lerp(10,-14,k),lerp(1,1.32,k),0)]),outline=[(14,BLK)])
    else: sky(cv,t,v*60); focus(cv,540,800,int(t*12),WHT,70,.45,.8*math.exp(-v*1.2),.05); full(cv,'c_f_jump',t,540,1640-160*ease(v/.6),2.5,rc=(YEL,WHT),rot=4*math.sin(t*3)); shards(cv,v,7,[0x1a0410,RED,0x3a0610,0xff3a2a],540,800,90,1900); petals(cv,t,18); label(cv,[[('MUNDO ',WHT),('NOVO',YEL)]],540,320,170,v-.35,rot=-6,seed=7)
