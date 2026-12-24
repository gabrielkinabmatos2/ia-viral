import sys,time,os,glob,numpy as np; sys.path.insert(0,'../up')
from up import Up; from PIL import Image,ImageDraw
S='../spr/'
skip='b_smirk b_sunglasses b_arms b_thumb b_think b_f_arms b_f_side1 b_f_side2 b_f_squat b_headph b_cheer'.split()
# exclusion rects (in raw px, after padding) for neighbours
ex=dict(c_open=[(250,190,999,999)],c_shh=[(0,0,20,999),(0,140,46,215)],c_glasses=[(0,0,20,170)],a_yawn=[(228,0,999,999)],a_y2019=[(272,150,999,999)],a_porque=[(0,215,14,999)])
A=Up('realesr-animevideov3-x4',threads=3); R=Up('realesrgan-x4plus-anime',threads=3)
order=sorted(glob.glob(S+'raw/*.png'),key=lambda p:('c_ab_d_'.find(os.path.basename(p)[:2]),p)); t0=time.time()
for p in order:
    n=os.path.basename(p)[:-4]
    if n in skip or os.path.exists(S+f'x4/{n}.png'): continue
    a=np.array(Image.open(p))
    for x0,y0,x1,y1 in ex.get(n,[]): a[y0:y1,x0:x1]=0
    H,W=a.shape[:2]; T=128; k=4; out=np.zeros((H*4,W*4,3),np.uint8); pad=10; q=np.pad(a[...,:3],((pad,pad),(pad,pad),(0,0)),'edge')
    for y in range(0,H,T):
        for x in range(0,W,T):
            h=min(T,H-y);w=min(T,W-x)
            if a[y:y+h,x:x+w,3].max()<20: continue
            o=R.run(q[y:y+h+2*pad,x:x+w+2*pad]).transpose(1,2,0).clip(0,1)
            out[y*4:(y+h)*4,x*4:(x+w)*4]=(o[pad*4:(pad+h)*4,pad*4:(pad+w)*4]*255+.5)
    al=A(np.repeat(a[...,3:],3,2),tile=256).mean(2) if a[...,3].min()<255 else np.full((H*4,W*4),255.)
    Image.fromarray(np.dstack([out,al.astype(np.uint8)])).save(S+f'x4/{n}.png',compress_level=1); print(n,out.shape,round(time.time()-t0),flush=True)
print('ALLDONE')
