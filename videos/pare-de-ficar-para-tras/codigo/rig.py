"""Boneco: carrega as poses ampliadas, cria bocas (visemas), piscadas, luz de recorte e deforma por malha."""
import numpy as np,cv2,skia,os,math
from functools import lru_cache
S=os.environ.get('GKM_SPR','../spr/x4/')
# landmarks em px da pose original (x4 na arte ampliada): m=(cantoE, cantoD, meio) ; o=boca aberta original (x0,y0,x1,y1); e=[(fora,dentro,topo,baixo),...]
F=dict(
c_neutral=dict(m=((141.3,158.5),(195,149.8),(173,151.6)),e=[((118.2,120.6),(150.2,115.2),(135.4,110),(139,119)),((204,110),(176.4,111.9),(189.5,103.4),(189.5,112.8))]),
c_serious=dict(m=((120.7,184),(159.4,186),(141.4,184.7)),e=[((100.4,127.3),(131,136.3),(115.7,128),(117.5,137.7)),((184,133.6),(157,137.2),(169.7,131),(170.6,140.8))]),
c_think=dict(m=((101.6,165.5),(138.6,172.7),(119.7,165.9)),e=[((85,111),(116,121.3),(99.8,109.2),(101.6,120.8)),((163,133),(140,126.7),(150.4,121.7),(152,133.4))]),
c_thumb=dict(m=((153.6,129),(197.1,139),(175.8,130.7)),e=[((139.7,91.5),(170.4,97),(154.2,87.9),(156.9,96.6)),((217,109.6),(191.2,101.4),(203.8,99),(203.8,107.4))]),
c_point=dict(m=((152.2,121.3),(191.3,133.4),(172.4,124)),e=[((140.3,84.7),(167.9,91.2),(154.3,82),(155.2,89.7)),((209.7,106),(188.3,97.8),(198.5,94.8),(199,103.2))]),
c_arms=dict(m=((124.2,101),(158.8,110),(143,101.4)),e=[((111.6,71.7),(135,75.8),(122.4,69.5),(123.3,75.8)),((172.7,88.8),(152.9,79.8),(164.6,80.7),(162.8,87))]),
c_open=dict(m=((137.9,112),(172.2,125),(155.4,115.7)),e=[((131,79.8),(153.6,87.4),(141.9,79.2),(142.8,86)),((191.5,101.4),(171.3,91.9),(182.5,91.9),(180.7,99.5))]),
c_glasses=dict(m=((141.2,143.7),(176.5,131.4),(156.3,136)),e=[]),
c_headph=dict(m=((130.7,126.4),(161.4,139.4),(147.3,128.9)),e=[]),
a_fone=dict(m=((149.3,110),(177,122.6),(160.5,118.4)),e=[((147.3,78.7),(165.5,88.6),(156,78.7),(156,87.2)),((198.9,102.2),(181.8,95),(190.3,94),(190.3,101.6))]),
a_tutor=dict(m=((127.3,118.6),(151,116.4),(139,114.3)),e=[]),
a_audi=dict(m=((111.9,96.7),(135.7,104.3),(122.7,99.8)),e=[((104.3,69),(121.3,75),(112.8,68.8),(112.8,74.9)),((148.5,84),(138,79),(143.5,78.7),(143.5,84))]),
a_stop=dict(m=((155,118),(184.8,128.5),(170,121.7)),e=[((146,82),(168.2,90.6),(157.4,81.6),(157.4,89.5)),((206,101.8),(188.6,92.8),(196.2,93.7),(197,100.9))]),
a_analise=dict(m=((140.8,130.7),(162.8,139.4),(152,134.8)),e=[]),
a_fist=dict(m=((130.3,126.9),(162.8,135.6),(147.8,131.4)),e=[((117.7,93),(142.4,99.5),(129.8,92.2),(130.7,99.5)),((181.2,109.7),(162.6,102.5),(171.3,101.6),(171.3,108.8))]),
b_self_point=dict(m=((134.5,90.4),(164.3,96.8),(148.9,90.4)),e=[((124.2,63.9),(143.5,66.6),(134.5,61.2),(135.4,67)),((178.3,74.7),(161.6,71.1),(169.7,68),(170.6,74.7))]),
b_calm=dict(m=((145.8,119),(182.9,128),(164.3,119.5)),e=[((133.2,80),(159.2,87),(145.3,78.5),(147,86)),((199.8,99),(180,90.6),(189.5,90),(190.4,97.8))]),
b_peace=dict(m=((153,103.8),(182.9,114.6),(168.4,108)),e=[]),
b_hang=dict(m=((133,96.8),(163.7,107.6),(149.6,98.4)),e=[((127,67),(146.4,73.3),(136,66.8),(137.4,72.7)),((180,85.7),(165,79),(173,77.8),(173,84.8))]),
b_stop=dict(m=((124.4,117.3),(146.9,121.3),(135.2,118)),e=[((113,80),(132.9,87.7),(123.5,80),(124.4,87.2)),((166.8,93.5),(151,90.8),(159,89.5),(159.6,95.7))]),
b_confused=dict(m=((118.4,106),(143,105.4),(130.7,104.5)),e=[((103.6,78.3),(122.6,79.2),(113.5,75.6),(114.4,80.7)),((153.2,78),(138.8,78.3),(146,75.6),(146,80.7))]),
b_point=dict(m=((112.3,72.7),(129,79.4),(120.4,74.2)),e=[((108.3,50.7),(120.4,55),(114,50.7),(114,54.7)),((141,63.7),(132.1,60),(136.6,59.7),(137.2,64.6))]),
b_phone=dict(m=((121,114.4),(140.4,119),(129.6,116.2)),e=[]),
# bocas ja abertas: apaga a original e redesenha
b_angry_yell=dict(m=((131.4,154),(162.5,152.3),(147.7,151)),o=(129,140,165,171),e=[((117,105.4),(140.4,112.6),(128.7,104.5),(129.6,113.5)),((189,113.5),(166.6,115.3),(178.3,110.8),(178.3,118))],big=1),
b_fist_yell=dict(m=((146.4,136),(172.6,134),(160.5,133)),o=(144,126,175,149),e=[((137.9,97.5),(156.9,104.9),(147,97.5),(148.7,105.6)),((192,105),(178.5,105),(185.7,101.3),(185.7,109.7))],big=1),
c_shock=dict(m=((100.5,166),(133.4,166),(117,164)),o=(97,150,137,190),e=[((68.6,118.6),(99.8,118.6),(84.5,105.6),(85.4,125.5)),((158,118.6),(127,118.6),(141,105.6),(141,125.5))],big=1),
a_porque=dict(m=((130.3,132),(157.8,133),(145,130)),o=(127,118,161,149),e=[],big=1),
c_cheer=dict(m=((146.8,93),(178.3,98),(162,94)),o=(144,85,182,117),e=[],big=1),
a_renda=dict(m=((124.4,103),(155,110),(140,105)),o=(121,99,158,115),e=[]),
)
# pescoco (pivo da cabeca) para poses sem rosto anotado: (x,y)
NECK=dict(c_grin=(125,215),c_shh=(105,170),c_stress=(130,190),c_facepalm=(110,170),b_sad=(135,170),b_pray=(110,150),b_cover_mouth=(115,185),a_yawn=(115,190),a_y2019=(130,170),a_manual=(150,190),b_bored=(110,150),b_laugh=(135,170),a_bot1=(125,150),a_bot2=(120,155),a_outros=(155,190),d_face=(180,440))
VIS=dict(S=(.62,.17,.15),E=(.80,.27,.25),A=(.70,.50,.35),W=(.80,.70,.35),O=(.46,.46,.95),U=(.34,.26,1.),F=(.60,.13,.2))
OUT=np.array([14,8,10],np.uint8)
def _path(pts,closed=False):
    p=skia.Path(); p.moveTo(*pts[0])
    for q in pts[1:]:
        if len(q)==2: p.lineTo(*q)
        elif len(q)==4: p.quadTo(*q)
        else: p.cubicTo(*q)
    if closed: p.close()
    return p
def P(c,a=1.,w=0,cap=True,add=False,blur=0,shader=None):
    if isinstance(c,int): c=((c>>16)&255,(c>>8)&255,c&255)
    p=skia.Paint(AntiAlias=True,Color=skia.Color(int(c[0]),int(c[1]),int(c[2]),int(max(0,min(1,a))*255)))
    if w: p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(w); p.setStrokeJoin(skia.Paint.kRound_Join); cap and p.setStrokeCap(skia.Paint.kRound_Cap)
    if add: p.setBlendMode(skia.BlendMode.kPlus)
    if blur: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,blur))
    if shader is not None: p.setShader(shader)
    return p
def img(a):  # premult RGBA uint8 -> skia.Image
    a=np.ascontiguousarray(a); return skia.Image.fromarray(a,colorType=skia.kRGBA_8888_ColorType,copy=True).withDefaultMipmaps() if False else skia.Image.fromarray(a,colorType=skia.kRGBA_8888_ColorType,copy=True)
class Spr:
    def __init__(s,n):
        im=cv2.cvtColor(cv2.imread(S+n+'.png',cv2.IMREAD_UNCHANGED),cv2.COLOR_BGRA2RGBA)
        a=im[...,3].astype(np.float32)/255
        if a.min()<.5:
            b=(a>.5).astype(np.uint8); b[-28:]*=0 if n in('a_porque',) else 1
            b=cv2.erode(b,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7) if n[0]!='b' else (5,5)))
            if n not in('a_alarm',):
                k,lab,st,_=cv2.connectedComponentsWithStats(b); b=(lab==1+st[1:,4].argmax()).astype(np.uint8) if k>2 else b
            a=cv2.GaussianBlur(b.astype(np.float32),(0,0),1.6); a=np.clip((a-.25)/.5,0,1)
            a[:6]=0;a[-3:]=a[-3:]
        s.n=n; s.H,s.W=a.shape; rgb=im[...,:3].astype(np.float32); s.rgba=np.dstack([np.minimum(rgb,255)*a[...,None],a*255]).astype(np.uint8); s.a=a; s.f=F.get(n); s.cache={}; s._rim={}; s._sil=None; s._tiles={}
        if s.f: L,R,M=[np.array(q)*4 for q in s.f['m']]; w=np.linalg.norm(R-L); s.mw=w; s.neck=((L+R)/2)[0]-.25*w,((L+R)/2)[1]+1.2*w*(1 if s.f.get('o') is None else 1.25)
        elif n in NECK: s.neck=tuple(4*q for q in NECK[n])
        else: s.neck=(s.W*.5,s.H*.5)
    def _inp(s,rgb,mask):  # preenche com pele
        ys,xs=np.where(mask); p=14; y0,y1,x0,x1=max(0,ys.min()-p),ys.max()+p,max(0,xs.min()-p),xs.max()+p
        t=rgb[y0:y1,x0:x1].copy(); m=mask[y0:y1,x0:x1]
        sm=cv2.resize(cv2.inpaint(cv2.resize(t,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),(cv2.resize(m.astype(np.uint8),None,fx=.5,fy=.5,interpolation=cv2.INTER_NEAREST)>0).astype(np.uint8),5,cv2.INPAINT_TELEA),(t.shape[1],t.shape[0]))
        sm=cv2.GaussianBlur(sm,(0,0),5); f=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5)[...,None]; f=np.maximum(f,m[...,None]*1.); t[:]=t*(1-f)+sm*f; rgb[y0:y1,x0:x1]=t
    def _tex(s,mouth,blink):
        k=(mouth,blink)
        if k in s.cache: return s.cache[k]
        im=s.rgba.copy(); f=s.f
        if f and mouth!='X': im=s._mouth(im,mouth)
        if f and blink and f['e']: im=s._blink(im,blink)
        r=img(im)
        if len(s.cache)>40: s.cache.pop(next(iter(s.cache)))
        s.cache[k]=r; return r
    def _mouth(s,im,v):
        f=s.f; L,R,M=[np.array(q)*4 for q in f['m']]; w=s.mw; rgb=im[...,:3].copy(); mask=np.zeros(s.a.shape,np.uint8)
        if 'o' in f:
            x0,y0,x1,y1=[int(4*q) for q in f['o']]; cv2.ellipse(mask,((x0+x1)//2,(y0+y1)//2),((x1-x0)//2+8,(y1-y0)//2+10),0,0,360,1,-1)
        else:
            pts=np.array([L,(L+M)/2+(M-(L+R)/2)*.35,M,(R+M)/2+(M-(L+R)/2)*.35,R]).astype(np.int32); cv2.polylines(mask,[pts],False,1,int(.26*w))
            c=((L+R)/2+np.array([0,.10*w])).astype(int); cv2.ellipse(mask,tuple(map(int,c)),(int(.38*w),int(.17*w)),math.degrees(math.atan2(*(R-L)[::-1])),0,360,1,-1)
        mask&=(s.a>.98).astype(np.uint8); s._inp(rgb,mask>0)
        ww,hh,rd=VIS[v]; big=1.12 if f.get('big') else 1.; W=ww*w*big; Hh=hh*w*big; u=(R-L)/np.linalg.norm(R-L); n=np.array([-u[1],u[0]]); 
        if n[1]<0: n=-n
        c=(L+R)/2*.55+M*.45+n*.02*w
        # queixo desce
        jaw=Hh*.34; 
        if jaw>1:
            yy,xx=np.mgrid[0:s.H,0:s.W].astype(np.float32); dy=(yy-c[1])-(xx-c[0])*u[1]/max(u[0],.3); g=np.exp(-((xx-c[0])/(1.0*w))**2); r1=.30*w; r2=1.05*w
            up=np.clip((dy)/r1,0,1); dn=1-np.clip((dy-r1)/(r2-r1),0,1); d=jaw*g*(up*up*(3-2*up))*(dn*dn*(3-2*dn)); full=np.dstack([rgb,im[...,3]]); full=cv2.remap(full,xx,(yy-d).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
            rgb=full[...,:3]
        out=np.dstack([rgb,im[...,3]]).copy(order='C'); cv=skia.Canvas(out,colorType=skia.kRGBA_8888_ColorType)
        cv.save(); cv.translate(float(c[0]),float(c[1])); cv.rotate(math.degrees(math.atan2(u[1],u[0])))
        a,b=W/2,Hh; t=-.18*b; bt=b*.82; k=.55+.35*rd; sg=.12*b*(1-rd)
        p=skia.Path(); p.moveTo(-a,t+.30*b*rd+sg); p.cubicTo(-a*.8,t-.10*b,-a*.35,t-.06*b,0,t); p.cubicTo(a*.35,t-.06*b,a*.8,t-.10*b,a,t+.30*b*rd+sg)
        p.cubicTo(a*1.02,t+b*k,a*.62,bt,0,bt); p.cubicTo(-a*.62,bt,-a*1.02,t+b*k,-a,t+.30*b*rd+sg); p.close()
        cv.drawPath(p,P(0x2a0508)); cv.save(); cv.clipPath(p,True)
        if v in 'AWO': cv.drawOval(skia.Rect(-a*.72,bt-.40*b,a*.66,bt+.45*b),P(0xc8423f)); cv.drawOval(skia.Rect(-a*.55,bt-.34*b,a*.1,bt+.1*b),P(0xdb5b55))
        if v in 'AWESF':
            th={'A':.26,'W':.20,'E':.52,'S':.75,'F':.9}[v]*b; q=skia.Path(); q.moveTo(-a*1.1,t-.3*b); q.lineTo(a*1.1,t-.3*b); q.lineTo(a*.95,t+th*.75); q.quadTo(0,t+th*1.25,-a*.95,t+th*.75); q.close(); cv.drawPath(q,P(0xf6f3ef)); cv.drawPath(q,P(0x9a8f98,.5,w=.02*w))
        cv.restore(); cv.drawPath(p,P((16,8,10),1,w=.052*w)); 
        q=skia.Path(); q.moveTo(-a*.34,bt+.13*w); q.quadTo(0,bt+.18*w,a*.34,bt+.13*w); cv.drawPath(q,P(0xc96a4b,.75,w=.045*w)); cv.restore(); del cv
        out[...,:3]=np.minimum(out[...,:3],out[...,3:]); return out
    def _blink(s,im,b):
        rgb=im[...,:3].copy(); org=im.copy()
        for (o,i,t,m) in s.f['e']:
            o,i,t,m=[np.array(q)*4 for q in (o,i,t,m)]; w=np.linalg.norm(i-o); mask=np.zeros(s.a.shape,np.uint8); up=(t-m)/max(1,np.linalg.norm(t-m))
            poly=np.array([o,(o+t)/2+up*.06*w,t+up*.05*w,(i+t)/2+up*.05*w,i,(i+m)/2,m,(o+m)/2]).astype(np.int32); cv2.fillPoly(mask,[poly],1); cv2.polylines(mask,[poly],True,1,int(.12*w))
            q=(m+(m-t)/max(1,np.linalg.norm(m-t))*.22*w).astype(int); r=int(.12*w); pt=org[q[1]-r:q[1]+r,q[0]-r:q[0]+r,:3].reshape(-1,3); pt=pt[pt.sum(1)>420]; col=np.median(pt,0) if len(pt) else np.array([255,166,118]); fm=cv2.GaussianBlur(mask.astype(np.float32),(0,0),2.2)[...,None]; fm=np.maximum(fm,mask[...,None]*1.); lum=org[...,:3].sum(2); 
            rgb[:]=(rgb*(1-fm)+col*fm).astype(np.uint8)
        out=np.dstack([rgb,im[...,3]]).copy(order='C')
        for (o,i,t,m) in s.f['e']:
            o,i,t,m=[np.array(q)*4 for q in (o,i,t,m)]; w=np.linalg.norm(i-o); mid=(o+i)/2; k=.95 if b==2 else .45; c=t*(1-k)+m*k; ctl=2*c-mid
            if b==1:  # meia palpebra: devolve a parte de baixo do olho
                msk=np.zeros(s.a.shape,np.uint8); T=np.linspace(0,1,20)[:,None]; cur=(1-T)**2*o+2*T*(1-T)*ctl+T*T*i; low=np.array([i+(i-o)*.05,(i+m)/2+(m-t)*.35,m+(m-t)*.35,(o+m)/2+(m-t)*.35,o-(i-o)*.05]); cv2.fillPoly(msk,[np.vstack([cur,low]).astype(np.int32)],1); g=msk>0; out[g]=org[g]
            cv=skia.Canvas(out,colorType=skia.kRGBA_8888_ColorType)
            d=(ctl-mid); p=skia.Path(); p.moveTo(*map(float,o+(o-i)*.04)); p.quadTo(*map(float,ctl),*map(float,i)); p.quadTo(*map(float,ctl-(t-m)*-.0-np.array([0,.17*w])),*map(float,o+(o-i)*.04)); cv.drawPath(p,P((12,8,10))); cv.drawPath(p,P((12,8,10),1,w=.045*w)); del cv
        out[...,:3]=np.minimum(out[...,:3],out[...,3:]); return out
    def rim(s,side):  # mascara de luz de recorte
        if side not in s._rim:
            a=s.a; dx,dy={'L':(13,7),'R':(-13,7),'T':(0,15),'B':(0,-12)}[side]; M=np.float32([[1,0,dx],[0,1,dy]]); sh=cv2.warpAffine(a,M,(s.W,s.H)); r=np.clip(a-sh,0,1); r=cv2.GaussianBlur(r,(0,0),1.6)*a; lum=s.rgba[...,:3].mean(2)/255.; r=(np.clip(r*1.15,0,1)*255).astype(np.uint8); r[-26:]=0; s._rim[side]=img(np.dstack([r]*4))
        return s._rim[side]
    def sil(s,grow=0):  # silhueta branca (tingida depois)
        if not isinstance(s._sil,dict): s._sil={}
        if grow not in s._sil:
            a=np.pad(s.a,0); 
            if grow: a=cv2.GaussianBlur(cv2.dilate(a,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*grow+1,)*2)),(0,0),1.5)
            s._sil[grow]=img(np.dstack([(a*255).astype(np.uint8)]*4))
        return s._sil[grow]
@lru_cache(64)
def spr(n): return Spr(n)
def sm(x): x=np.clip(x,0,1); return x*x*(3-2*x)
NX,NY=13,15
_idx=[]
for j in range(NY-1):
    for i in range(NX-1):
        a=j*NX+i; _idx+=[a,a+1,a+NX,a+1,a+NX+1,a+NX]
def mesh(s,d):
    """d: rot (graus, cabeca), hx, hy, sway, breath, lean, sq, blobs[(cx,cy,r,dx,dy,scale,rot)] em px da pose original"""
    X,Y=np.meshgrid(np.linspace(0,s.W,NX),np.linspace(0,s.H,NY)); X=X.ravel();Y=Y.ravel(); x=X.copy();y=Y.copy(); nx,ny=s.neck; 
    band=max(60,.10*s.H); w=1-sm((Y-(ny-band*.6))/(band*1.6))
    r=math.radians(d.get('rot',0)); cx,cy=nx,ny; ddx=X-cx; ddy=Y-cy
    x+=w*(ddx*math.cos(r)-ddy*math.sin(r)-ddx+d.get('hx',0)*4); y+=w*(ddx*math.sin(r)+ddy*math.cos(r)-ddy+d.get('hy',0)*4)
    top=np.clip((ny*.55-Y)/(ny*.55),0,1); x+=d.get('sway',0)*4*top**1.4; y+=d.get('sway',0)*1.2*top*np.sin(X/s.W*6)
    b=d.get('breath',0); lw=sm((Y-ny*.75)/(s.H-ny*.75+1)); y-=b*4*(1-.0*lw)*np.where(Y<s.H*.985,1,0)*(1-lw*.55); x+=(X-s.W/2)*b*.004*sm((Y-ny)/(s.H-ny+1))
    for cx,cy,rr,dx,dy,sc,ro in d.get('blobs',()):
        cx,cy,rr=cx*4,cy*4,rr*4; q=np.exp(-(((X-cx)**2+(Y-cy)**2)/rr**2)**1.5); ro=math.radians(ro); ax=X-cx; ay=Y-cy
        x+=q*((ax*math.cos(ro)-ay*math.sin(ro))*sc-ax+dx*4); y+=q*((ax*math.sin(ro)+ay*math.cos(ro))*sc-ay+dy*4)
    x+=d.get('lean',0)*4*(1-Y/s.H); sq=d.get('sq',0)
    if sq: y=s.H-(s.H-y)*(1-sq); x=s.W/2+(x-s.W/2)*(1+sq*.7)
    if 'legs' in d:  # abre/fecha as pernas (caminhada)
        hy=d.get('hip',.5)*s.H; hxp=d.get('hipx',.5)*s.W; lw=sm((Y-hy)/(s.H*.18)); x=x*(1-lw)+(hxp+(x-hxp)*d['legs'])*lw
    return np.stack([x,y],1)
_tx={}
def verts(s,pos):
    k=(s.W,s.H)
    if k not in _tx:
        X,Y=np.meshgrid(np.linspace(0,s.W,NX),np.linspace(0,s.H,NY)); _tx[k]=[skia.Point(float(a),float(b)) for a,b in zip(X.ravel(),Y.ravel())]
    return skia.Vertices(skia.Vertices.kTriangles_VertexMode,[skia.Point(float(a),float(b)) for a,b in pos],_tx[k],None,_idx)
SAMP=skia.SamplingOptions(skia.FilterMode.kLinear,skia.MipmapMode.kNone)
def draw(cv,n,x,y,scale,mouth='X',blink=0,d=None,rot=0,flip=False,anchor=(.5,1.),alpha=1.,tint=None,rims=(),outline=None,sil=None,flash=0):
    """x,y = ponto da tela onde fica a ancora; scale = px de tela por px da arte original (a arte tem 4x)"""
    s=spr(n); k=scale/4.; d=d or {}; pos=mesh(s,d); v=verts(s,pos); ax,ay=anchor[0]*s.W,anchor[1]*s.H
    cv.save(); cv.translate(x,y); cv.rotate(rot); cv.scale(-k if flip else k,k); cv.translate(-ax,-ay)
    def go(im,cf=None,mode=None,a=1.):
        p=skia.Paint(AntiAlias=True,Shader=im.makeShader(skia.TileMode.kDecal,skia.TileMode.kDecal,SAMP)); p.setAlphaf(a)
        if cf is not None: p.setColorFilter(cf)
        if mode is not None: p.setBlendMode(mode)
        cv.drawVertices(v,p,skia.BlendMode.kModulate) if False else cv.drawVertices(v,p)
    col=lambda c: skia.ColorFilters.Blend(skia.Color((c>>16)&255,(c>>8)&255,c&255),skia.BlendMode.kSrcIn)
    if outline: 
        for g,c in outline: go(s.sil(g),col(c),a=alpha)
    if sil is not None: go(s.sil(0),col(sil),a=alpha)
    else:
        cf=None
        if tint is not None:  # (r,g,b mult 0..1.5, add)
            m,ad=tint; cf=skia.ColorFilters.Matrix([m[0],0,0,0,ad[0], 0,m[1],0,0,ad[1], 0,0,m[2],0,ad[2], 0,0,0,1,0])
        go(s._tex(mouth if s.f else 'X',blink if s.f else 0),cf,a=alpha)
        for side,c,a in rims: go(s.rim(side),col(c),skia.BlendMode.kPlus,a*alpha)
        if flash: go(s.sil(0),col(0xffffff),a=flash*alpha)
    cv.restore()
