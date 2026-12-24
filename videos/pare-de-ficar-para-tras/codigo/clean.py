import cv2,numpy as np,os
D='../spr/x4/'; B='../spr/x4_bak/'; os.makedirs(B,exist_ok=True)
def go(n,polys=(),white=None,halo=None):
    if not os.path.exists(B+n+'.png'): os.system(f'cp {D}{n}.png {B}{n}.png')
    a=cv2.imread(B+n+'.png',-1); h,w=a.shape[:2]
    if white:
        x0,y0,x1,y1=white; r=a[y0:y1,x0:x1]; hs=cv2.cvtColor(r[...,:3],cv2.COLOR_BGR2HSV); m=((hs[...,1]<95)&(hs[...,2]>120)&(r[...,3]>40)).astype(np.uint8); m=cv2.dilate(m,np.ones((7,7),np.uint8))>0; m&=r[...,3]>0; k=(r[...,3:]/255.); c=(np.array([14,34,66])*k).astype(np.uint8); r[...,:3][m]=c[m]
    if halo:
        x0,y0,x1,y1,S,V=halo; hs=cv2.cvtColor(a[...,:3],cv2.COLOR_BGR2HSV); reg=np.zeros((h,w),bool); reg[y0:y1,x0:x1]=1
        br=(hs[...,1]<S)&(hs[...,2]>V)&(a[...,3]>0)&reg; tr=a[...,3]<200; pad=np.pad((br|tr).astype(np.uint8),2,constant_values=1); nl,lab=cv2.connectedComponents(pad,connectivity=8); m=(lab==lab[0,0])[2:-2,2:-2]&br; m=cv2.dilate(m.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)&reg&((hs[...,2]>90)&(hs[...,1]<S+60)); a[m]=0
    if polys:
        M=np.zeros((h,w),np.uint8); [cv2.fillPoly(M,[np.array(p,np.int32)],255,cv2.LINE_AA) for p in polys]; a=(a*(1-M[...,None]/255.)).astype(np.uint8)
    nl,lab,st,_=cv2.connectedComponentsWithStats((a[...,3]>30).astype(np.uint8),connectivity=8)
    if nl>2:
        big=st[1:,4].max()
        for i in range(1,nl):
            if st[i,4]<big*.02: a[lab==i]=0
    cv2.imwrite(D+n+'.png',a)
k=1.136
L=lambda ox,oy,p:[(ox+x*k,oy+y*k) for x,y in p]
go('a_porque',[[(705,20),(860,20),(860,56),(770,84),(742,80),(722,62),(706,55)]],white=(300,30,860,100))
go('a_renda',[L(150,0,[(30,0),(385,0),(385,52),(345,68),(320,58),(285,62),(225,85),(190,110),(170,118),(30,130)])],white=(150,30,620,130))
go('a_audi',[L(200,0,[(90,0),(350,0),(350,50),(290,55),(240,58),(215,60),(180,62),(150,80),(95,85)])],white=(330,30,560,130),halo=(560,130,1036,640,120,150))
go('b_f_cheer',[[(300,0),(620,0),(620,38),(300,42)]])
go('a_bot2',[L(150,0,[(195,40),(335,40),(335,73),(300,75),(270,78),(240,84),(205,92)])])
go('c_open',[[(1010,0),(1256,0),(1256,1264),(1010,1264)]])
go('a_laptop',[[(120,0),(944,0),(944,440),(708,440),(626,84),(60,50)]],halo=(0,0,944,620,110,150))
for n in ('a_i_wave','a_i_img','a_i_play'): a=cv2.imread(D+n+'.png',-1); go(n,halo=(0,0,a.shape[1],a.shape[0],110,150))
go('a_i_clap',[[(130,20),(195,20),(195,43),(130,48)]],halo=(0,0,304,364,90,170))
