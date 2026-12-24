import numpy as np,cv2
from PIL import Image,ImageDraw
from scipy import ndimage as nd
U='../originais/'; S='../'
def checker(n):
    b=np.array(Image.open(U+n+'-image.png').convert('RGB')).astype(np.int16)
    mn,mx=b.min(2),b.max(2); light=(mn>188)&(mx-mn<26)
    g=b.mean(2); mu=nd.uniform_filter(g,11); sd=np.sqrt(np.maximum(nd.uniform_filter(g*g,11)-mu*mu,0))
    lab,k=nd.label(light); H,W=light.shape
    border=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
    idx=np.arange(1,k+1); area=nd.sum(light,lab,idx); msd=nd.mean(sd,lab,idx); mg=nd.mean(g,lab,idx); lo=nd.mean(((g>205)&(g<232)).astype(float),lab,idx); hi=nd.mean((g>248).astype(float),lab,idx); mnl=nd.minimum(mn,lab,idx)
    bg=np.zeros(k+1,bool)
    for i in idx:
        a=area[i-1]
        if a>1500 and i in border: bg[i]=True
        elif a>90 and msd[i-1]>9 and lo[i-1]>.28 and hi[i-1]>.28: bg[i]=True; print(n,'hole',int(a),[q.start for q in nd.find_objects((lab==i).astype(int))[0]],round(lo[i-1],2),round(hi[i-1],2))
    m=bg[lab]
    m=nd.binary_closing(m,iterations=2)&((mn>150)) | m
    for _ in range(3): m|=nd.binary_dilation(m)&(mn>165)&(mx-mn<34)&(nd.distance_transform_edt(~m)<4)
    fg=~m; a=(fg*255).astype(np.uint8)
    # edge softness: light neutral pixels next to bg are semi
    d=nd.binary_dilation(m,iterations=2)&fg
    lum=g; aa=a.astype(np.float32); aa[d]=np.clip((235-lum[d])/(235-60),0,1)*255*((mx-mn)[d]<60)+255*((mx-mn)[d]>=60)
    return b.astype(np.uint8),aa.astype(np.uint8)
def rgba():
    im=np.array(Image.open(U+'16a475e8-image.png')); a=im[...,3].astype(np.float32); a=np.clip((a-60)/(238-60),0,1); return im[...,:3],(a*255).astype(np.uint8)
if __name__=='__main__':
    for nm,(rgb,a) in dict(B=rgba(),A=checker('ef80fdbb'),C=checker('cd6f134d')).items():
        pm=(rgb*(a[...,None]/255.)).astype(np.uint8)
        Image.fromarray(np.dstack([pm,a])).save(S+f'spr/{nm}.png')
        v=(pm+np.array([0,170,120])*(1-a[...,None]/255.)).astype(np.uint8); Image.fromarray(v).save(S+f'spr/{nm}_view.png')
        lab,k=nd.label(a>128); ob=nd.find_objects(lab); ar=nd.sum(a>128,lab,np.arange(1,k+1))
        print(nm,[(i+1,o[1].start,o[0].start,o[1].stop,o[0].stop,int(ar[i])) for i,o in enumerate(ob) if ar[i]>2500])
