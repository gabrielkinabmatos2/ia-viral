"""Cenarios, efeitos de manga/anime, textos e pos-producao."""
import numpy as np,cv2,skia,math,random,json,os
from functools import lru_cache
from rig import *
from rig import _path
W,H=1080,1920; BPM=131.0; PH=.14; BT=60/BPM
D=os.path.dirname(os.path.abspath(__file__))+'/'
YEL,RED,BLK,WHT,CYA,PUR=0xffd21a,0xff1f2d,0x0b0810,0xffffff,0x25d3ff,0x7a35ff
def C(c,a=1.): return skia.Color((c>>16)&255,(c>>8)&255,c&255,int(max(0,min(1,a))*255))
def mixc(a,b,k): return sum(int(((a>>s)&255)*(1-k)+((b>>s)&255)*k)<<s for s in (16,8,0))
def cl(x,a=0.,b=1.): return max(a,min(b,x))
def lerp(a,b,k): return a+(b-a)*k
def ease(k): k=cl(k); return 1-(1-k)**3
def eio(k): k=cl(k); return k*k*(3-2*k)
def back(k,s=1.9): k=cl(k)-1; return k*k*((s+1)*k+s)+1
def beat(t): return (t-PH)/BT
def pulse(t,sh=5.): b=beat(t); return math.exp(-(b-math.floor(b))*sh)
def tw(t,fps=15): return math.floor(t*fps+1e-6)/fps
def wob(t,f=1.,s=0.): return math.sin(6.2832*f*t+s)*.6+math.sin(6.2832*f*1.73*t+s*2.1)*.4
_f={}
def font(n,size):
    k=(n,round(size*2)/2)
    if k not in _f:
        if n not in _f: _f[n]=skia.Typeface.MakeFromFile(D+f'fonts/{n}.ttf')
        ft=skia.Font(_f[n],k[1]); ft.setSubpixel(True); ft.setEdging(skia.Font.Edging.kAntiAlias); _f[k]=ft
    return _f[k]
JP=json.load(open(D+'fonts/jp.json'))
def grad(stops,p0,p1,pos=None): return skia.GradientShader.MakeLinear([skia.Point(*p0),skia.Point(*p1)],[C(*s) if isinstance(s,tuple) else C(s) for s in stops],pos)
def rad(stops,c,r,pos=None): return skia.GradientShader.MakeRadial(skia.Point(*c),r,[C(*s) if isinstance(s,tuple) else C(s) for s in stops],pos)
def fill(cv,*st,pos=None): cv.drawPaint(skia.Paint(Shader=grad(list(st),(0,0),(0,H),pos)) if len(st)>1 else P(st[0]))
def layer(w,h,fn):
    a=np.zeros((h,w,4),np.uint8); c=skia.Canvas(a,colorType=skia.kRGBA_8888_ColorType); fn(c); c.flush() if hasattr(c,'flush') else None; del c
    return img(a)
def put(cv,im,x=0,y=0,k=1.,a=1.,add=False):
    p=skia.Paint(AntiAlias=True); p.setAlphaf(a); add and p.setBlendMode(skia.BlendMode.kPlus); cv.save(); cv.translate(x,y); cv.scale(k,k); cv.drawImage(im,0,0,SAMP,p); cv.restore()
# ---------- linhas de foco / velocidade
def focus(cv,cx=540,cy=900,seed=0,color=WHT,n=90,inner=.55,a=1.,wmax=.035,jit=.25):
    r=random.Random(seed); p=skia.Path(); R=2300
    for i in range(n):
        an=6.2832*(i+r.random())/n; w=wmax*(.25+r.random()**2); ri=(inner+r.random()*jit)*1000*(1+.35*abs(math.sin(an)))
        p.moveTo(cx+math.cos(an)*ri,cy+math.sin(an)*ri); p.lineTo(cx+math.cos(an-w)*R,cy+math.sin(an-w)*R); p.lineTo(cx+math.cos(an+w)*R,cy+math.sin(an+w)*R); p.close()
    cv.drawPath(p,P(color,a))
def streaks(cv,t,ang=0,color=WHT,n=46,seed=1,speed=5200,a=.8,wid=(2,16),L=(300,1300)):
    r=random.Random(seed); cv.save(); cv.translate(W/2,H/2); cv.rotate(ang); p=skia.Path()
    for i in range(n):
        y=(r.random()-.5)*2500; l=r.uniform(*L); w=r.uniform(*wid)*(r.random()**1.5+.2); v=speed*r.uniform(.7,1.4); x=((r.random()*4000+v*t)%4200)-2100
        p.moveTo(x-l,y); p.lineTo(x,y-w/2); p.lineTo(x+l*.15,y); p.lineTo(x,y+w/2); p.close()
    cv.drawPath(p,P(color,a)); cv.restore()
@lru_cache(24)
def halft(color,step=26,mode='down',k=.62,w=W,h=H):
    def f(c):
        p=P(color)
        for j,y in enumerate(np.arange(0,h+step,step*.5)):
            for x in np.arange((j%2)*step/2,w+step,step):
                g={'down':y/h,'up':1-y/h,'diag':(x/w+y/h)/2,'rdiag':((w-x)/w+y/h)/2,'rad':min(1,math.hypot(x-w/2,(y-h*.45)*.8)/(h*.55)),'corner':max(0,1-math.hypot(x,y)/(w*1.15)),'cornerbr':max(0,1-math.hypot(w-x,h-y)/(w*1.15))}[mode]
                r=step*k*max(0,g-.18)
                if r>1: c.drawCircle(float(x),float(y),float(r),p)
    return layer(w,h,f)
def bolt(cv,x0,y0,x1,y1,seed,color=YEL,w=9,j=.16,core=WHT):
    r=random.Random(seed); pts=[(x0,y0),(x1,y1)]
    for it in range(5):
        q=[pts[0]]
        for a,b in zip(pts,pts[1:]):
            l=math.hypot(b[0]-a[0],b[1]-a[1]); m=((a[0]+b[0])/2+r.uniform(-j,j)*l,(a[1]+b[1])/2+r.uniform(-j,j)*l); q+=[m,b]
        pts=q
    p=_path(pts); cv.drawPath(p,P(color,.35,w=w*4,blur=w*1.6)); cv.drawPath(p,P(color,1,w=w*1.3)); cv.drawPath(p,P(core,1,w=w*.5))
def aura(cv,cx,by,w,h,t,c1=YEL,c2=0xff7a00,a=1.,n=11,seed=3):
    """chamas de energia em cel-shading subindo atras do personagem"""
    tt=tw(t,15)
    for k,(col,s,al,bl) in enumerate([(c2,1.30,.35,60),(c2,1.10,.95,0),(c1,.92,1.,0),(0xfff3b0,.70,.95,0)]):
        r=random.Random(seed+k*7); p=skia.Path(); W2=w*s/2; p.moveTo(cx-W2*.8,by); tips=[]
        for i in range(n):
            u=(i+.5)/n; env=math.sin(math.pi*(.10+u*.80))**.75; f=r.random(); hh=h*s*env*(.80+.20*math.sin(tt*(10+7*f)+f*40)+.06*math.sin(tt*23+i)); tips.append((cx-W2+2*W2*u+w*.03*math.sin(tt*8+i*1.9),by-hh))
        for i,(x,y) in enumerate(tips):
            step=2*W2/n; vx=x+step*.5; vy=by-(by-y)*(.50+.12*math.sin(tt*9+i*2.3)); p.cubicTo(x-step*.75,y+(by-y)*.40,x-step*.10,y+(by-y)*.22,x+step*.12,y); p.cubicTo(x+step*.05,y+(by-y)*.20,vx-step*.25,vy-(by-vy)*.05,vx,vy)
        p.lineTo(cx+W2*.8,by); p.close(); cv.drawPath(p,P(col,al*a,blur=bl))
def embers(cv,t,color=YEL,n=40,seed=5,a=1.,up=260,size=(3,9),blur=0,star=False):
    r=random.Random(seed)
    for i in range(n):
        x0=r.random()*1200-60; ph=r.random(); v=up*r.uniform(.5,1.6); y=H+80-((ph*2200+v*t)%2150); x=x0+40*math.sin(t*r.uniform(1,3)+ph*9); s=r.uniform(*size); al=a*(.45+.55*math.sin(t*r.uniform(3,8)+ph*20)**2)
        if star: spark(cv,x,y,s*2.4,color,al)
        else: cv.drawCircle(x,y,s,P(color,al,blur=blur))
def petals(cv,t,n=26,seed=2,color=0xffb7d5,a=.95,wind=260):
    r=random.Random(seed)
    for i in range(n):
        v=r.uniform(.6,1.4); x=((r.random()*1500+wind*v*t)%1500)-200; y=((r.random()*2300+230*v*t)%2300)-180; s=r.uniform(10,24); cv.save(); cv.translate(x,y); cv.rotate(360*r.random()+t*160*v); cv.scale(1,.35+.65*abs(math.sin(t*3*v+i))); p=skia.Path(); p.moveTo(0,-s); p.quadTo(s*.9,-s*.4,0,s); p.quadTo(-s*.9,-s*.4,0,-s); cv.drawPath(p,P(color,a)); cv.restore()
def spark(cv,x,y,s,color=WHT,a=1.):
    p=skia.Path(); p.moveTo(x,y-s)
    for i in range(1,9):
        an=-math.pi/2+i*math.pi/4; rr=s if i%2==0 else s*.18; p.lineTo(x+math.cos(an)*rr,y+math.sin(an)*rr)
    p.close(); cv.drawPath(p,P(color,a)); cv.drawCircle(x,y,s*.45,P(color,a*.35,blur=s*.25))
# ---------- cenarios
def _wins(c,r,x,y,w,h,cols,sx=26,sy=34,p=.45):
    for i in range(int((w-14)//sx)):
        for j in range(int((h-20)//sy)):
            if r.random()<p: c.drawRect(skia.Rect.MakeXYWH(x+12+i*sx,y+16+j*sy,sx*.5,sy*.5),P(r.choice(cols),r.uniform(.55,1)))
@lru_cache(12)
def skyline(seed,base,hmin,hmax,col,wins,p,width=1900,h=1100,neon=False):
    def f(c):
        r=random.Random(seed); x=-20
        while x<width:
            w=r.uniform(90,210); hh=r.uniform(hmin,hmax); y=h-hh; c.drawRect(skia.Rect.MakeXYWH(x,y,w,hh+5),P(col)); c.drawRect(skia.Rect.MakeXYWH(x,y,8,hh),P(mixc(col,0xffffff,.16)))
            if r.random()<.4: c.drawRect(skia.Rect.MakeXYWH(x+w*.3,y-50,w*.4,52),P(col)); c.drawRect(skia.Rect.MakeXYWH(x+w*.49,y-150,5,110),P(col)); c.drawCircle(x+w*.5,y-150,5,P(0xff3040))
            _wins(c,r,x,y,w,hh,list(wins),p=p)
            if neon and r.random()<.55:
                nc=r.choice([0xff2f6d,0x25d3ff,0xffd21a,0x9b5cff]); nx,ny=x+w*.18,y+r.uniform(60,220); c.drawRect(skia.Rect.MakeXYWH(nx-6,ny-6,w*.64+12,r.uniform(90,150)),P(nc,.5,blur=16)); c.drawRect(skia.Rect.MakeXYWH(nx,ny,w*.64,110),P(0x0b0820)); c.drawRect(skia.Rect.MakeXYWH(nx,ny,w*.64,110),P(nc,1,w=5)); c.drawRect(skia.Rect.MakeXYWH(nx+14,ny+24,w*.4,10),P(nc)); c.drawRect(skia.Rect.MakeXYWH(nx+14,ny+50,w*.28,10),P(nc,.8)); 
            x+=w+r.uniform(-8,16)
    return layer(width,h,f)
@lru_cache(8)
def clouds(seed,light,shade,n=7,w=1700,h=700,flat=True):
    def f(c):
        r=random.Random(seed)
        for i in range(n):
            cx,cy=r.uniform(0,w),r.uniform(120,h-120); L=r.uniform(220,560)
            blobs=[(cx+r.uniform(-L/2,L/2),cy-abs(r.gauss(0,1))*(26 if flat else 90),r.uniform(20,44) if flat else r.uniform(60,150)) for _ in range(12 if flat else 22)]
            for col,dy,k in ((shade,10,1.),(light,-6,.9)):
                for x,y,rr in blobs: c.drawCircle(x,y+dy,rr*k,P(col))
                c.drawRoundRect(skia.Rect.MakeXYWH(cx-L/2-40,cy+dy-14,L+80,30 if flat else 60),20,20,P(col))
    return layer(w,h,f)
def city(cv,t,px=0,mode='sunset',y=0,sun=True):
    if mode=='sunset': fill(cv,0x2b1464,0x7a2a8f,0xe4507a,0xff9a4a,0xffd66b,pos=[0,.28,.5,.68,.8]); w1,w2,w3=0x7b3a8c,0x47226e,0x1a0f3a; cl1,cl2=0xffc6a0,0xc85a92; wn=(0xffd98a,0xff9f6e)
    elif mode=='night': fill(cv,0x050318,0x140a46,0x3a1a82,0x7a2fa0,pos=[0,.35,.65,.85]); w1,w2,w3=0x2f1c6b,0x1b1150,0x0a0626; cl1,cl2=0x4a2d92,0x2c1a68; wn=(0xffd98a,0x6fe3ff,0xff7ac0)
    elif mode=='dawn': fill(cv,0x3a5ad0,0x7fa8f5,0xffc9a8,0xffe9b8,pos=[0,.35,.62,.8]); w1,w2,w3=0x8fa3d8,0x5a6fb5,0x27315f; cl1,cl2=0xffffff,0xf5b8b0; wn=(0xfff2c0,0xffe08a)
    else: fill(cv,0x0a0a12,0x1c1c28,0x33333f); w1,w2,w3=0x2c2c38,0x1d1d28,0x0e0e16; cl1,cl2=0x3c3c4a,0x25252f; wn=(0x55556a,0x44445a)
    if mode=='night':
        r=random.Random(4)
        for i in range(70): cv.drawCircle(r.random()*W,r.random()*900,r.uniform(1,3.4),P(WHT,.3+.7*abs(math.sin(t*r.uniform(1,4)+i))))
    if sun and mode!='gray':
        sc={'sunset':(0xfff0a0,0xff7a4a),'night':(0xf4f0ff,0xb79cff),'dawn':(0xffffff,0xffe08a)}[mode]; sx,sy,sr=(600-px*.05,1000+y*.2,210) if mode!='night' else (780-px*.05,420+y*.1,120)
        cv.drawCircle(sx,sy,sr*2.1,P(sc[1],.35,blur=90)); cv.drawCircle(sx,sy,sr,P(0,shader=grad([sc[0],sc[1] if mode!='night' else 0xd8ccff],(0,sy-sr),(0,sy+sr))))
    put(cv,clouds(3,cl1,cl2),-250-px*.10-(t*14)%200,330+y*.15,1.,.95)
    put(cv,skyline(11,0,300,760,w1,wn,.18),-200-px*.25,560+y*.4)
    put(cv,skyline(23,0,260,700,w2,wn,.34),-300-px*.5,760+y*.65)
    put(cv,skyline(37,0,180,560,w3,wn,.40,neon=mode in('night','sunset')),-380-px*.9,960+y)
    cv.drawRect(skia.Rect.MakeLTRB(0,2050+y,W,H+900),P(w3))
def sky(cv,t,px=0,y=0):
    fill(cv,0x0d4ab8,0x2680e6,0x74bdf5,0xbfe6fb,pos=[0,.35,.75,1]); cv.drawCircle(820,300+y*.1,230,P(WHT,.4,blur=100)); cv.drawCircle(820,300+y*.1,90,P(WHT))
    put(cv,clouds(8,0xeaf4ff,0x9cc4ee,n=4,flat=False,h=900),-300-px*.2-(t*18)%240,420+y*.3,1.15); put(cv,clouds(9,0xf2f8ff,0xa8cdf3,n=5,flat=False,h=900),-420-px*.5-(t*34)%240,1050+y*.6,1.35)
def cyber(cv,t,c1=0x07031c,c2=0x1b0b4d,line=CYA,hz=1060,vx=540,speed=1.):
    fill(cv,c1,c2,c1,pos=[0,.55,1]); cv.drawRect(skia.Rect.MakeLTRB(0,hz-140,W,hz+60),P(line,.28,blur=80)); pt=P(line,.55,w=3)
    for i in range(-14,15): cv.drawLine(vx+i*26,hz,vx+i*330,H+200,pt)
    for i in range(14):
        k=((i+t*1.6*speed)%14)/14; y=hz+(H-hz+150)*k**2.6; cv.drawLine(0,y,W,y,P(line,.15+.6*k,w=1.5+4*k))
    r=random.Random(9)
    for i in range(26):
        x=r.random()*W; l=r.uniform(60,260); v=r.uniform(260,900)*speed; y=((r.random()*2400-v*t)%(hz+400))-200; cv.drawLine(x,y,x,min(hz,y+l),P(line if i%3 else 0xff3fa0,.28,w=r.uniform(2,5)))
@lru_cache(6)
def _burst(c1,c2,dot):
    def f(c):
        c.drawPaint(P(c1)); r=random.Random(6)
        for i in range(9):
            x=r.uniform(-200,W); y=r.uniform(-100,H); a=r.uniform(-1.0,-.5); L=r.uniform(500,1300); w=r.uniform(40,170); c.save(); c.translate(x,y); c.rotate(math.degrees(a)); p=skia.Path(); p.moveTo(0,0)
            for k in range(1,12): p.lineTo(L*k/11,r.uniform(-14,14)-w*.5*math.sin(k/11*3.14))
            for k in range(11,-1,-1): p.lineTo(L*k/11,r.uniform(-14,14)+w*.5*math.sin(k/11*3.14))
            p.close(); c.drawPath(p,P(c2,r.uniform(.5,1))); c.restore()
        c.drawImage(halft(dot,30,'corner'),0,0); c.drawImage(halft(dot,30,'cornerbr'),0,0)
    return layer(W,H,f)
def burst(cv,t,c1=0xe0101c,c2=0x120508,dot=0x120508,k=1.12):
    cv.save(); cv.translate(W/2,H/2); s=k+.03*math.sin(t*1.3)+.03*pulse(t); cv.scale(s,s); cv.rotate(2*math.sin(t*.7)); cv.translate(-W/2,-H/2); cv.drawImage(_burst(c1,c2,dot),0,0,SAMP); cv.restore()
@lru_cache(4)
def _room(mode):
    dawn=mode=='dawn'
    wall,wall2,fl=((0x3b2a6b,0x2a1c52,0x1a1036) if dawn else (0x1b1238,0x120b28,0x0a0618)); led=0xff2f5e if not dawn else 0xb26bff
    def f(c):
        c.drawPaint(skia.Paint(Shader=grad([wall,wall2],(0,0),(0,1500)))); c.drawRect(skia.Rect.MakeLTRB(0,1480,1400,1920),P(fl)); c.drawRect(skia.Rect.MakeLTRB(0,1470,1400,1484),P(BLK))
        # janela
        x,y,w,h=700,170,560,760; sk=[0x4d7ff0,0xffb59a,0xffe7a6] if dawn else [0x050318,0x1b0f5a,0x5a2a90]
        c.drawRect(skia.Rect.MakeXYWH(x-22,y-22,w+44,h+44),P(BLK)); c.drawRect(skia.Rect.MakeXYWH(x-12,y-12,w+24,h+24),P(0xe9dcc8 if dawn else 0x4a3a7a)); c.save(); c.clipRect(skia.Rect.MakeXYWH(x,y,w,h)); c.drawRect(skia.Rect.MakeXYWH(x,y,w,h),skia.Paint(Shader=grad(sk,(0,y),(0,y+h))))
        if dawn: c.drawCircle(x+w*.6,y+h*.62,88,P(0xfff3b8)); c.drawCircle(x+w*.6,y+h*.62,170,P(0xffe08a,.5,blur=50))
        else: c.drawCircle(x+w*.65,y+150,58,P(0xf3eeff)); [c.drawCircle(x+random.Random(i).random()*w,y+random.Random(i+99).random()*h*.6,2.4,P(WHT,.8)) for i in range(30)]
        s=skyline(5,0,120,330,0x6a5aa8 if dawn else 0x120a3c,(0xffe08a,),.15 if dawn else .5,width=900,h=420); c.drawImage(s,x-50,y+h-420); c.restore()
        for q in ((x+w/2,y,x+w/2,y+h),(x,y+h*.42,x+w,y+h*.42)): c.drawLine(*q,P(BLK,w=22)); c.drawLine(*q,P(0xe9dcc8 if dawn else 0x4a3a7a,w=12))
        for sx in (-1,1):  # cortinas
            X=x-40 if sx<0 else x+w+40; p=skia.Path(); p.moveTo(X-sx*0,y-60); p.lineTo(X-sx*-170,y-60); p.quadTo(X+sx*60*-1,y+h*.5,X-sx*-90,y+h+90); p.lineTo(X-sx*30,y+h+90); p.close(); c.drawPath(p,P(0xb3202f if dawn else 0x5a1030)); c.drawPath(p,P(BLK,w=8))
            for k in range(3): c.drawLine(X+sx*(40+k*36),y-50,X+sx*(16+k*22),y+h+70,P(BLK,.35,w=5))
        # prateleira + led
        c.drawRect(skia.Rect.MakeLTRB(-10,520,560,556),P(BLK)); c.drawRect(skia.Rect.MakeLTRB(-10,524,552,546),P(0x3a2b63)); c.drawRect(skia.Rect.MakeLTRB(0,556,552,566),P(led)); c.drawRect(skia.Rect.MakeLTRB(0,556,560,640),P(led,.35,blur=36))
        r=random.Random(2); bx=30
        while bx<300:
            bw=r.uniform(22,40); bh=r.uniform(120,190); c.drawRect(skia.Rect.MakeXYWH(bx,522-bh,bw,bh),P(r.choice([0xe0303f,0xffd21a,0x3f6df0,0xf2efe6,0x7a35ff]))); c.drawRect(skia.Rect.MakeXYWH(bx,522-bh,bw,bh),P(BLK,w=5)); bx+=bw+3
        c.drawRect(skia.Rect.MakeXYWH(380,436,90,86),P(0xe0303f)); c.drawRect(skia.Rect.MakeXYWH(380,436,90,86),P(BLK,w=6)); 
        for a in range(-60,61,20): c.save(); c.translate(425,440); c.rotate(a); c.drawOval(skia.Rect(-14,-130,14,0),P(0x35a05a)); c.drawOval(skia.Rect(-14,-130,14,0),P(BLK,w=5)); c.restore()
        # poster com coroa
        c.save(); c.translate(250,900); c.rotate(-4); c.drawRect(skia.Rect(-170,-230,170,230),P(BLK)); c.drawRect(skia.Rect(-158,-218,158,218),P(0xe0101c)); p=_path([(-90,40),(-110,-70),(-45,-10),(0,-105),(45,-10),(110,-70),(90,40)],True); c.drawPath(p,P(YEL)); c.drawPath(p,P(BLK,w=9)); ft=font('Bangers',120); c.drawString('KM',-ft.measureText('KM')/2,170,ft,P(WHT)); c.restore()
        c.drawImage(halft(BLK,30,'cornerbr',w=1400,h=1920),0,0,SAMP,P(BLK,.35))
    return layer(1400,1920,f)
def room(cv,t,px=0,mode='night',k=1.): put(cv,_room(mode),-160-px,-(k-1)*400,k)
def rays(cv,x,y,t,color=0xfff0b0,a=.35,n=9,spread=70,base=60):
    cv.save(); cv.translate(x,y); r=random.Random(3)
    for i in range(n):
        an=math.radians(base+spread*(i/(n-1)-.5)+3*math.sin(t*.8+i)); w=.03+.05*r.random(); p=_path([(0,0),(math.cos(an-w)*2600,math.sin(an-w)*2600),(math.cos(an+w)*2600,math.sin(an+w)*2600)],True); cv.drawPath(p,P(0,1,add=True,blur=10,shader=rad([(color,a*(.4+.6*r.random())),(color,0)],(0,0),2000)))
    cv.restore()
def clock(cv,x,y,r,h,m,face=0xf7f3ea,rim=0xd01624,hand=BLK,a=1.,num=True):
    cv.drawCircle(x,y,r*1.12,P(BLK,a)); cv.drawCircle(x,y,r*1.07,P(rim,a)); cv.drawCircle(x,y,r*.93,P(BLK,a)); cv.drawCircle(x,y,r*.9,P(face,a))
    for i in range(60):
        an=i*math.pi/30; l=.10 if i%5==0 else .04; cv.drawLine(x+math.sin(an)*r*.84,y-math.cos(an)*r*.84,x+math.sin(an)*r*(.84-l),y-math.cos(an)*r*(.84-l),P(hand,a,w=r*(.03 if i%5==0 else .012)))
    for an,l,w in ((h/12*6.2832,.45,.075),(m/60*6.2832,.70,.05)): cv.drawLine(x-math.sin(an)*r*.1,y+math.cos(an)*r*.1,x+math.sin(an)*r*l,y-math.cos(an)*r*l,P(hand,a,w=r*w))
    cv.drawCircle(x,y,r*.06,P(rim,a))
def crowd(cv,seed,y,n=16,col=0x0d0820,s=1.,t=0): # silhuetas
    r=random.Random(seed)
    for i in range(n):
        x=(i+.5)/n*1300-110+r.uniform(-20,20); h=r.uniform(.85,1.2)*s; dy=y+12*math.sin(t*7+i*1.9); cv.drawCircle(x,dy,46*h,P(col)); cv.drawRoundRect(skia.Rect(x-82*h,dy+48*h,x+82*h,dy+600),50,50,P(col))
# ---------- textos
def tw_(ft,s): return ft.measureText(s)
def text(cv,s,x,y,size,fnt='Bangers',col=WHT,stroke=BLK,sw=None,k=1.,rot=0,skew=0,a=1.,shadow=None,align=.5,glow=None,maxw=None,shader=None):
    ft=font(fnt,size); w=ft.measureText(s)
    if maxw and w>maxw: size*=maxw/w; ft=font(fnt,size); w=ft.measureText(s)
    cv.save(); cv.translate(x,y); cv.rotate(rot); cv.scale(k,k); skew and cv.skew(skew,0); X=-w*align; Y=size*.34; sw=size*.16 if sw is None else sw; b=skia.TextBlob.MakeFromString(s,ft)
    if glow: cv.drawTextBlob(b,X,Y,P(glow,.8*a,w=sw*1.6,blur=size*.18))
    if shadow is not None: cv.drawTextBlob(b,X+size*.05,Y+size*.075,P(shadow,a,w=sw)); 
    if sw: cv.drawTextBlob(b,X,Y,P(stroke,a,w=sw))
    p=P(col,a); shader and p.setShader(shader); cv.drawTextBlob(b,X,Y,p); cv.restore(); return w*k
def rich(cv,parts,x,y,size,fnt='Bangers',gap=.24,**kw): # [(txt,cor),...] centrado
    ft=font(fnt,size); ws=[ft.measureText(s) for s,_ in parts]; T=sum(ws)+gap*size*(len(parts)-1); mw=kw.pop('maxw',None); kk=min(1,mw/T) if mw else 1; k=kw.pop('k',1.)*kk; rot=kw.pop('rot',0); cv.save(); cv.translate(x,y); cv.rotate(rot); cv.scale(k,k); X=-T/2
    for (s,c),w in zip(parts,ws): text(cv,s,X,0,size,fnt,c,align=0,**kw); X+=w+gap*size
    cv.restore()
@lru_cache(64)
def _brush(w,h,seed,col):
    def f(c):
        r=random.Random(seed); y0=30
        for b in range(5):
            y=y0+h*(b+.5)/5; x0=20+r.uniform(0,46); x1=w+60-r.uniform(0,60); hh=h/5*1.35; p=skia.Path(); p.moveTo(x0,y-hh/2)
            for k in range(1,9): p.lineTo(x0+(x1-x0)*k/8,y-hh/2+r.uniform(-5,5))
            for k in range(4): p.lineTo(x1+r.uniform(-40,26),y-hh/2+hh*(k+.5)/4)
            for k in range(8,-1,-1): p.lineTo(x0+(x1-x0)*k/8,y+hh/2+r.uniform(-5,5))
            for k in range(4): p.lineTo(x0-r.uniform(-30,20),y+hh/2-hh*(k+.5)/4)
            p.close(); c.drawPath(p,P(col))
    return layer(int(w+90),int(h+60),f)
def label(cv,lines,x,y,size,t,rot=-6,seed=1,k=1.,back_=BLK,fnt='Bangers',slam=True,maxw=900):
    """titulo em pincelada, como as etiquetas que o Gabriel fez; t = segundos desde a entrada"""
    ft=font(fnt,size); ws=[sum(ft.measureText(s) for s,_ in L)+size*.24*(len(L)-1) for L in lines]; mw=max(ws); k*=min(1,maxw/mw); lh=size*.98
    if t<0: return
    e=lerp(2.4,1.,ease(t/.13)) if slam else back(t/.22); al=cl(t/.05); sh=14*math.exp(-t*9)*math.sin(t*90); w,h=mw+size*.7,lh*len(lines)+size*.22
    cv.save(); cv.translate(x+sh,y); cv.rotate(rot); cv.scale(k*e,k*e); 
    if back_ is not None: put(cv,_brush(int(w),int(h),seed,back_),-(w+90)/2,-(h+60)/2,a=al)
    for i,L in enumerate(lines): rich(cv,L,0,(i-(len(lines)-1)/2)*lh,size,fnt,a=al,sw=size*.05,skew=-.08)
    cv.restore()
def onoma(cv,s,x,y,size,t,seed=0,c1=YEL,c2=RED,rot=-10,jit=10,a=1.,fnt='Bangers',grow=0):
    ft=font(fnt,size); tt=tw(t,12); r=random.Random(seed+int(tt*12)); w=sum(ft.measureText(ch) for ch in s); cv.save(); cv.translate(x,y); cv.rotate(rot); X=-w/2
    for i,ch in enumerate(s):
        cw=ft.measureText(ch); kk=1+grow*i/len(s); text(cv,ch,X+cw/2+r.uniform(-jit,jit)*.4,r.uniform(-jit,jit)-grow*i*size*.05,size,fnt,c1,stroke=BLK,sw=size*.2,k=kk,rot=r.uniform(-5,5),a=a,shadow=c2); X+=cw*(kk*.5+.5)
    cv.restore()
def jp(cv,s,x,y,size,col=WHT,a=1.,vertical=True,stroke=None,sw=0,rot=0,k=1.,gap=1.04):
    cv.save(); cv.translate(x,y); cv.rotate(rot); cv.scale(k,k)
    for i,ch in enumerate(s):
        ft=font(JP[ch].replace('.woff2',''),size); w=ft.measureText(ch); X,Y=(-w/2,i*size*gap) if vertical else ((i-(len(s)-1)/2)*size*gap-w/2,size*.36)
        if stroke is not None: cv.drawString(ch,X,Y,ft,P(stroke,a,w=sw))
        cv.drawString(ch,X,Y,ft,P(col,a))
    cv.restore()
# ---------- interface / objetos
def rr(cv,x,y,w,h,r,c,a=1.,st=None,sw=6,glow=None): 
    q=skia.Rect.MakeXYWH(x,y,w,h)
    if glow: cv.drawRoundRect(q,r,r,P(glow,.55*a,w=sw*3,blur=18))
    cv.drawRoundRect(q,r,r,P(c,a)); 
    if st is not None: cv.drawRoundRect(q,r,r,P(st,a,w=sw))
def obj(cv,n,x,y,scale,rot=0,a=1.,tint=None,sx=1.,glow=None,outline=None):
    s=spr(n); k=scale/4; cv.save(); cv.translate(x,y); cv.rotate(rot); cv.scale(k*sx,k); cv.translate(-s.W/2,-s.H/2)
    if glow: q=P(glow,.7*a); q.setImageFilter(skia.ImageFilters.Blur(40,40)); q.setColorFilter(skia.ColorFilters.Blend(C(glow),skia.BlendMode.kSrcIn)); cv.drawImage(s.sil(0),0,0,SAMP,q)
    if outline: q=skia.Paint(); q.setColorFilter(skia.ColorFilters.Blend(C(outline[1]),skia.BlendMode.kSrcIn)); q.setAlphaf(a); cv.drawImage(s.sil(outline[0]),0,0,SAMP,q)
    p=skia.Paint(AntiAlias=True); p.setAlphaf(a); cv.drawImage(s._tex('X',0),0,0,SAMP,p); cv.restore()
def shock(cv,x,y,t,col=WHT,R=1500,w=60,a=1.):
    if 0<=t<.5: k=ease(t/.5); cv.drawCircle(x,y,R*k,P(col,a*(1-k),w=w*(1-k)+2)); cv.drawCircle(x,y,R*k*.8,P(col,a*.6*(1-k),w=w*.4*(1-k)+1))
def panel(cv,pts,fn,bw=16,bc=WHT,off=(0,0),k=1.):
    p=_path(pts,True); cv.save(); cx=sum(q[0] for q in pts)/len(pts); cy=sum(q[1] for q in pts)/len(pts); cv.translate(off[0]+cx,off[1]+cy); cv.scale(k,k); cv.translate(-cx,-cy); cv.save(); cv.clipPath(p,True); fn(cv); cv.restore(); cv.drawPath(p,P(BLK,1,w=bw+12)); cv.drawPath(p,P(bc,1,w=bw)); cv.restore()
def shards(cv,t,seed,col,cx=540,cy=900,n=60,v=1500,g=1400,size=(20,110)):
    r=random.Random(seed)
    for i in range(n):
        an=r.random()*6.2832; sp=v*r.uniform(.25,1.2); x=cx+math.cos(an)*sp*t; y=cy+math.sin(an)*sp*t+g*t*t*.5; s=r.uniform(*size); ro=r.uniform(-700,700)*t; c=col[i%len(col)]; cv.save(); cv.translate(x,y); cv.rotate(ro); p=_path([(0,-s),(s*r.uniform(.4,.9),s*.5),(-s*r.uniform(.3,.9),s*r.uniform(.1,.7))],True); cv.drawPath(p,P(c,cl(1.6-t*1.1))); cv.drawPath(p,P(WHT,.6*cl(1.6-t*1.1),w=3)); cv.restore()
# ---------- pos-producao
_rng=np.random.default_rng(1); _gr=[_rng.normal(0,4.2,(H//2,W//2)).astype(np.float32) for _ in range(6)]; _gr=[cv2.resize(g,(W,H),interpolation=cv2.INTER_NEAREST).astype(np.int16) for g in _gr]
_gr=[g*.55 for g in _gr]; _gp=[np.clip(g,0,99).astype(np.uint8) for g in _gr]; _gn=[np.clip(-g,0,99).astype(np.uint8) for g in _gr]
def post(a,fr,bloom=.42,chroma=0,blurx=0,blury=0,zoom=0,invert=0,shift=(0,0),grain=True,gray=0,glitch=0,seed=0):
    """a: HxWx3 uint8"""
    if shift[0] or shift[1]: a=cv2.warpAffine(a,np.float32([[1,0,shift[0]],[0,1,shift[1]]]),(W,H),borderMode=cv2.BORDER_REFLECT)
    if blurx>2: a=cv2.blur(a,(int(blurx)|1,1),borderType=cv2.BORDER_REFLECT)
    if blury>2: a=cv2.blur(a,(1,int(blury)|1),borderType=cv2.BORDER_REFLECT)
    if zoom>.004:
        s=cv2.resize(a,(W//2,H//2),interpolation=cv2.INTER_AREA); acc=s.astype(np.uint16); n=7
        for i in range(1,n): k=1+zoom*i/n; acc+=cv2.warpAffine(s,np.float32([[k,0,W/4*(1-k)],[0,k,H*.23*(1-k)]]),(W//2,H//2),borderMode=cv2.BORDER_REFLECT)
        a=cv2.resize((acc//n).astype(np.uint8),(W,H),interpolation=cv2.INTER_LINEAR)
    if glitch>0:
        r=random.Random(seed+fr); a=a.copy()
        for _ in range(int(4+14*glitch)): y=r.randrange(0,H-60); h=r.randrange(8,90); a[y:y+h]=np.roll(a[y:y+h],int(r.uniform(-140,140)*glitch),1)
        chroma=max(chroma,int(14*glitch))
    if chroma>=1: c=int(chroma); b=a.copy(); b[:,c:,0]=a[:,:-c,0]; b[:,:-c,2]=a[:,c:,2]; a=b
    if bloom>0:
        s=cv2.resize(a,(W//8,H//8),interpolation=cv2.INTER_AREA); s=cv2.subtract(s,(176,176,176,0)); s=cv2.GaussianBlur(s,(0,0),7); s=cv2.resize(s,(W,H),interpolation=cv2.INTER_LINEAR); a=cv2.addWeighted(a,1.,s,bloom*2.4,0)
    if gray: g=cv2.cvtColor(cv2.cvtColor(a,cv2.COLOR_RGB2GRAY),cv2.COLOR_GRAY2RGB); a=cv2.addWeighted(a,1-gray,g,gray,0)
    if invert: g=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY); g=np.where(g>105,0,255).astype(np.uint8) if invert==1 else np.where(g>105,255,0).astype(np.uint8); a=np.dstack([g]*3)
    if grain: i=0; a=cv2.subtract(cv2.add(a,cv2.merge([_gp[i]]*3)),cv2.merge([_gn[i]]*3))
    return a
