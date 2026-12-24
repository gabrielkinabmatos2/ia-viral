import sys,os,subprocess,time
from core import *
import scenes1 as A, scenes2 as B
from rig import _path
cv2.setNumThreads(1)
YW=lambda a,b='',c=YEL:[(a,WHT),(b,c)] if b else [(a,c)]
G=lambda k:PH+k*BT
# (batida, plano, opcoes, transicao de entrada, legenda?)
S=[(None,'s_alarm',{}, 'cut',1),(5,'s_sleep',{},'whip',1),(9.72,'s_acorda',{},'inv',0),(11.75,'s_hora',{},'zoom',1),(16,'s_acontecendo',{},'inv',1),
(20,'s_run',{},'whip',1),(23,'s_panels',{},'slash',1),(26,'s_title',{},'inv',1),(32,'s_pula',dict(n='b_f_jump1',mode='night',lab=None),'whip',1),(34,'s_neon',{},'glitch',1),
(35,'s_cal',{},'whip',1),(40,'s_2019',{},'glitch',1),(42,'s_porque',{},'flash',1),(46,'s_flat',{},'whip',1),(50,'s_laptop',{},'glitch',1),(54,'s_bots',{},'flash',1),(57,'s_minhoras',{},'slash',1),
(66,'s_legenda',{},'whip',1),(72,'s_stress',{},'inv',1),(74,'s_tempo',{},'whip',1),(77,'s_ideia_vai',{},'zoom',1),(81,'s_hero',{},'flash',1),
(84,'s_hero',dict(n='a_bot2',c=(0x1b56ff,0x040d33),txt='CAPCUT',tc=CYA,seed=5),'slash',1),(86,'s_abre',{},'whip',1),(90,'s_passo',{},'zoom',1),(94,'s_sozinho',{},'flash',1),
(98,'s_pare',{},'inv',1),(102,'s_perfeito',{},'whip',1),(105,'s_testa',{},'flash',1),(111,'s_ajusta',{},'whip',1),(114,'s_enquanto',{},'slash',1),(119,'s_multidao',{},'zoom',1),(122,'s_aprende',{},'flash',1),(126,'s_grafico',{},'whip',1),
(130,'s_grito',dict(lab=[YW('CHEGA!')]),'inv',1),(135,'s_start',{},'whip',1),(138,'s_intel',{},'glitch',1),(143,'s_relogio',{},'whip',1),(146,'s_monstro',{},'glitch',1),(151,'s_versus',{},'inv',1),(153,'s_estrategia',{},'whip',1),(158,'s_soco',{},'slash',1),
(162,'s_power',dict(loud=True),'inv',1),(165,'kin',dict(a=75.5,b=76,seed=0),'cut',0),(167,'s_power',dict(n='b_fist_yell',c=(0xe0101c,0x140306),s=6.4,loud=True),'zoom',1),(171,'s_pula',{},'whip',1),(175,'s_run',dict(mode='night',rc=(CYA,0xff4fa0)),'flash',1),
(178,'s_neon',{},'glitch',1),(181,'s_neon',dict(n='c_glasses',s=4.6,lab=YW('O FUTURO ','CHEGOU')),'zoom',1),(186,'s_convite',{},'inv',1),(189,'s_convite',dict(n='c_open',c=(0x18b8ff,0x0a3aa0),lab=YW('VEM ','JUNTO!'),x=705,s=4.5,blob=False),'slash',1),
(192,'s_panels',dict(names=('b_laugh','c_grin','c_cheer'),bg=((0x9b3aff,0x2a0a5a),(0x18a860,0x03301c),(0xff8a1a,0xa02a00))),'whip',1),
(195,'s_views',{},'inv',1),(198,'s_audi',{},'whip',1),(200,'s_renda',{},'slash',1),(203,'s_script',{},'whip',1),(206,'s_ideia',{},'flash',1),(208,'s_veloz',{},'whip',1),(212,'s_roda',{},'whip',1),(215,'s_bateria',{},'glitch',1),(220,'s_calend',{},'flash',1),(224,'s_plano',{},'whip',1),
(229,'s_shh',{},'inv',1),(233,'kin',dict(extra=[(106.6,'MOMENTO'),(107.44,'PERFEITO'),(107.95,'NÃO EXISTE!')],seed=1),'cut',0),(237,'s_cartas',{},'whip',1),(241,'s_engrena',{},'zoom',1),(244,'s_largada',{},'flash',1),(249,'s_corrida',{},'zoom',1),(251,'s_montagem',{},'slash',1),(256,'s_coroa',{},'inv',1),
(259,'s_parede',{},'whip',1),(266,'s_cerebro',{},'glitch',1),(271,'s_relogio',dict(n='b_f_jump1'),'whip',1),(274,'s_gigante',{},'inv',1),(278,'s_feixe',{},'flash',1),(286,'s_mundo',{},'whip',1),
(290,'s_palco',{},'inv',1),(293,'kin',dict(a=134.1,b=134.3,seed=2),'cut',0),(295,'s_palco',dict(n='b_laugh',lab=None,s=4.8),'zoom',1),(298,'s_power',dict(n='c_cheer',c=(0x1b56ff,0x040d33),au=(0x9af0ff,0x1b8cff),s=4.4,loud=True),'inv',1),(301,'kin',dict(a=137.9,b=138,seed=3),'cut',0),(303,'s_pula',dict(n='b_f_cheer',mode='night',lab=None),'whip',1),
(305,'s_futuro',{},'flash',1),(308,'s_neon',dict(n='b_f_open',mode='sunset',s=3.0,lab=YW('O FUTURO ','CHEGOU')),'glitch',1),(311,'s_grupo',{},'slash',1),(315,'s_convite',dict(n='b_hang',c=(0xff4fa0,0x4a0a5a),lab=YW('NÃO FICA ','DE FORA!'),s=5.6,blob=False),'whip',1),(319,'s_run',dict(n='b_f_jump1',mode='dawn'),'whip',1),
(322,'s_seis',{},'flash',1),(327,'s_telhado',{},'zoom',1),(330,'s_rpg',{},'whip',1),(334,'s_power',dict(n='c_glasses',c=(0x1b56ff,0x040d33),au=(0x9af0ff,0x1b8cff),lab=[YW('PRONTO!','',CYA)],s=5.0),'inv',1),(337,'s_raiox',{},'flash',1),(345,'s_portas',{},'zoom',1),(350,'s_oque',{},'inv',1),
(353,'s_vidro',{},'whip',1),(359,'s_olhos',{},'cut',1),(362,'s_carimbo',{},'whip',1),(368,'s_power',dict(n='b_angry_yell',c=(0xe0101c,0x140306),au=(0xff5a3a,0xb0101c),s=6.2),'zoom',1),(371,'s_explode',{},'cut',1),(375,'s_power',dict(n='a_fist',c=(0xffb21a,0x7a1a00),au=(0xfff0a0,0xffa01a),lab=[YW('COMEÇA ','AGORA!')],s=5.0,gold=True,loud=True),'inv',1),
(379,'s_corredouro',{},'whip',1),(382,'s_pula',dict(mode='dawn',lab=[YW('APROVEITA!')][0],gold=True),'flash',1),(386,'s_seguir',{},'slash',1),(390,'s_vem',{},'whip',1),(394,'s_galaxia',{},'glitch',1),(398,'s_pula',dict(n='b_f_cheer',mode='night',lab=YW('MAIS ','ALÉM!')),'whip',1),(401,'s_comecou',{},'flash',1),(405,'s_acredita',{},'inv',1),(409,'s_power',dict(n='c_thumb',c=(0x18a860,0x03301c),au=(0xc8ffa0,0x18c860),lab=[YW('ACREDITA!')],s=4.8),'zoom',1),
(414,'s_escolha',{},'cut',1),(420,'s_serio',dict(n='c_think',s=5.4),'zoom',1),(423,'s_olhos',dict(c=YEL),'cut',1),(426,'s_serio',dict(s=5.9),'flash',1),(432,'s_convite',dict(lab=[YW('VOCÊ')][0],s=5.8),'inv',1),(434,'s_evolui',{},'whip',1),(440,'s_fim',{},'inv',0),(447,'s_alarm',{},'whip',1)]
SH=[]
for i,(k,n,kw,tr,cap) in enumerate(S): SH.append([0. if k is None else round(G(k)*FPS)/FPS,n,kw,tr,cap])
for i,s in enumerate(SH): s.append((SH[i+1][0] if i+1<len(SH) else DUR+.02)-s[0])
def fnof(n): return getattr(B,n)
def canvas():
    a=np.zeros((H,W,4),np.uint8); return a,skia.Canvas(a,colorType=skia.kRGBA_8888_ColorType)
def scene(c,i,t): s=SH[i]; c.save(); fnof(s[1])(c,t-s[0],t,s[5],**s[2]); c.restore(); c.resetMatrix()
def frame(f):
    t=f/FPS; i=max(k for k,s in enumerate(SH) if s[0]<=t+1e-6); s=SH[i]; k=int(round((t-s[0])*FPS)); left=int(round((s[0]+s[5]-t)*FPS)); nx=SH[i+1][3] if i+1<len(SH) else 'cut'
    a,c=canvas(); scene(c,i,t); pp={}
    if s[3]=='slash' and k<6 and i:
        q=ease((k+1)/7); g=1100*q
        for sd in (-1,1):
            c.save(); c.translate(sd*g*.55,sd*g*1.25); c.clipPath(_path([(-300,1330),(1380,590),(1380,-900),(-300,-900)] if sd<0 else [(-300,1330),(1380,590),(1380,2900),(-300,2900)],True),True); scene_(c,i-1,SH[i][0]-1/FPS); c.restore()
        c.save(); c.translate(0,0); w=60*(1-q)+4; c.drawPath(_path([(-300,1330-w),(1380,590-w),(1380,590+w),(-300,1330+w)],True),P(WHT,1-q*.6)); c.restore(); c.resetMatrix()
    if s[3]=='flash' and k<4: c.drawPaint(P(WHT,(.85,.5,.25,.1)[k]))
    if t>=16 or t<9.3 or 1: hud(c,t)
    if s[4]: caption(c,t)
    p=pulse(t,7.); pp['chroma']=2.2*p if p>.35 else 0
    if s[3]=='inv' and k<2: pp['invert']=1
    if s[3]=='inv' and 2<=k<6: pp['zoom']=(.10,.07,.04,.02)[k-2]; pp['chroma']=8-k
    if s[3]=='whip' and k<4: pp['blurx']=(260,150,70,24)[k]; pp['shift']=((150,80,30,8)[k],0)
    if nx=='whip' and left<=3: pp['blurx']=(300,150,50)[left-1]; pp['shift']=((-150,-70,-20)[left-1],0)
    if s[3]=='zoom' and k<4: pp['zoom']=(.20,.12,.06,.02)[k]
    if nx=='zoom' and left<=3: pp['zoom']=(.20,.10,.04)[left-1]
    if s[3]=='glitch' and k<5: pp['glitch']=(1,.8,.6,.35,.15)[k]
    if nx=='glitch' and left<=2: pp['glitch']=(.9,.5)[left-1]
    return post(a[...,:3].copy(),f,**pp)
def scene_(c,i,t): s=SH[i]; c.save(); fnof(s[1])(c,t-s[0],t,s[5],**s[2]); c.restore()
if __name__=='__main__':
    if sys.argv[1]=='sheet':
        fs=eval(sys.argv[3]); ims=[cv2.resize(frame(f),(360,640),interpolation=cv2.INTER_AREA) for f in fs]; [cv2.putText(m,f'{f/30:.2f}',(6,632),0,.6,(255,255,255),2) for m,f in zip(ims,fs)]; n=7; ims+=[ims[0]*0]*(-len(ims)%n); cv2.imwrite(sys.argv[2],cv2.cvtColor(np.vstack([np.hstack(ims[j:j+n]) for j in range(0,len(ims),n)]),cv2.COLOR_RGB2BGR),[1,88])
    else:
        a,b,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
        p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-g','60','-threads','2',out],stdin=subprocess.PIPE); t0=time.time()
        for f in range(a,b):
            p.stdin.write(frame(f).tobytes())
            if (f-a)%60==0: print(f,round((time.time()-t0)/(f-a+1),3),flush=True)
        p.stdin.close(); p.wait(); print('FIM',out,flush=True)
