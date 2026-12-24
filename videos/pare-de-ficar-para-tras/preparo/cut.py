import numpy as np,json
from PIL import Image,ImageDraw
from scipy import ndimage as nd
S='../'; U='../originais/'
sh={k:np.array(Image.open(S+f'spr/{k}.png')) for k in 'ABC'}; ra={'A':np.array(Image.open(U+'ef80fdbb-image.png').convert('RGB')),'C':np.array(Image.open(U+'cd6f134d-image.png').convert('RGB'))}
def poly(shape,p):
    m=Image.new('L',(shape[1],shape[0]),0); ImageDraw.Draw(m).polygon([tuple(q) for q in p],fill=255); return np.array(m)>0
def hole(k,x,y,r=5):
    a=sh[k]; g=ra[k].astype(int); mn=g.min(2); lt=(mn>182)&(g.max(2)-mn<30)
    lab,_=nd.label(lt); ids=set(np.unique(lab[y-r:y+r+1,x-r:x+r+1]))-{0}
    m=nd.binary_dilation(np.isin(lab,list(ids)),iterations=1); assert m.sum()<9000,(k,x,y,m.sum()); a[m]=0
for q in [('A',190,795),('C',91,418),('C',457,713),('C',1057,741),('C',1132,781)]: hole(*q)
o=[(0,845),(5,640),(50,530),(120,480),(235,465),(270,470),(430,620),(500,530),(560,540),(600,650),(640,740),(600,845)]
sm=poly(sh['A'].shape,[(725+x/3,60+y/3) for x,y in o]); A=sh['A']; A[sm,:3]=ra['A'][sm]; A[sm,3]=255
def grab(k,box,cut=None,keep='big'):
    x0,y0,x1,y1=box; a=sh[k].copy()
    if cut: a[~poly(a.shape,cut+[(cut[-1][0],y1+5),(cut[0][0],y1+5)])]=0
    a=a[y0:y1,x0:x1]; lab,n=nd.label(a[...,3]>110); ar=nd.sum(a[...,3]>110,lab,np.arange(1,n+1))
    if keep=='big': a[nd.binary_dilation(lab==ar.argmax()+1,iterations=1)==0]=0
    else: a[~np.isin(nd.grey_dilation(lab,3),np.where(ar>40)[0]+1)]=0
    p=8; return np.pad(a,((p,p),(p,p),(0,0)))
L={}
Bn={1:'smirk',2:'calm',3:'angry_yell',4:'laugh',5:'cover_mouth',6:'sunglasses',8:'sad',20:'self_point',21:'arms',22:'thumb',24:'peace',27:'hang',30:'pray',31:'stop',48:'fist_yell',49:'think',50:'confused',59:'phone',62:'cheer',63:'bored',82:'f_open',83:'f_arms',84:'f_walk',85:'f_side1',86:'f_side2',87:'point',88:'f_back',89:'f_jump1',93:'f_squat'}
lab,_=nd.label(sh['B'][...,3]>128); ob=nd.find_objects(lab)
for i,n in Bn.items():
    s=ob[i-1]; y,x=s; a=sh['B'][max(0,y.start-2):y.stop+2,max(0,x.start-2):x.stop+2].copy(); l=lab[max(0,y.start-2):y.stop+2,max(0,x.start-2):x.stop+2]
    a[nd.binary_dilation(l==i,iterations=2)==0]=0; L['b_'+n]=np.pad(a,((8,8),(8,8),(0,0)))
# headphones + airborne cheer share a component in B
h=lab==58; 
for n,(y0,y1) in dict(headph=(485,689),f_cheer=(684,1006)).items():
    a=sh['B'].copy(); a[nd.binary_dilation(h,iterations=2)==0]=0; a=a[y0:y1,861:1106]
    if n=='headph':
        l2,_=nd.label(a[...,3]>128); a[(np.arange(a.shape[0])[:,None]>196)&(np.arange(a.shape[1])[None]>85)&(np.arange(a.shape[1])[None]<130)]=0
    else: a[:8][:,:80]=0; a[:8][:,135:]=0
    L['b_'+n]=np.pad(a,((8,8),(8,8),(0,0)))
C=dict(neutral=(5,2,290,285),grin=(290,4,524,290),serious=(524,6,756,290),shock=(764,6,997,291),think=(996,7,1212,291),thumb=(0,286,281,598),point=(280,287,536,601),arms=(526,288,785,600),cheer=(0,596,301,865),stress=(296,604,563,860),facepalm=(556,602,756,860),headph=(997,602,1216,869),f_arms=(14,840,212,1286),f_walk=(227,860,487,1277),f_run=(447,867,776,1292),f_jump=(715,868,1012,1274),f_squat=(986,918,1216,1293))
for n,b in C.items(): L['c_'+n]=grab('C',b)
L['c_open']=grab('C',(759,298,1056,598),[(759,298),(1020,298),(1020,470),(1058,490),(1058,520),(1010,560),(1010,600)]) if 0 else grab('C',(759,298,1057,598))
L['c_shh']=grab('C',(1018,298,1216,598)); L['c_glasses']=grab('C',(735,600,1034,876))
A=dict(yawn=((497,60,735,346),[(490,97),(540,86),(575,77),(610,74),(655,72),(655,190),(740,215)]),
 y2019=((730,70,1006,346),[(728,100),(830,92),(860,85),(900,79),(960,75),(1006,75)]),
 porque=((985,60,1212,346),[(985,94),(1060,83),(1090,73),(1120,65),(1212,62)]),
 bot1=((6,380,228,638),[(6,440),(35,419),(90,409),(115,399),(150,391),(228,385)]),
 bot2=((246,390,470,638),[(246,425),(270,415),(310,409),(345,402),(400,398),(470,396)]),
 manual=((698,410,986,640),[(698,470),(745,439),(790,431),(830,421),(890,417),(986,410)]),
 tutor=((986,405,1202,640),[(986,441),(1030,431),(1070,423),(1100,417),(1155,408),(1155,560),(1202,570)]),
 outros=((0,685,310,938),[(0,730),(60,713),(130,706),(175,701),(200,695),(310,688)]),
 fone=((530,695,766,938),[(530,745),(570,729),(630,716),(680,706),(720,699),(766,695)]),
 audi=((767,700,1010,938),[(767,722),(800,715),(840,710),(880,704),(1010,700)]),
 renda=((985,690,1211,942),[(985,722),(1030,713),(1070,705),(1100,697),(1211,690)]),
 stop=((0,1020,253,1298),[(0,1062),(70,1051),(120,1041),(160,1031),(253,1025)]),
 analise=((234,1005,496,1298),[(234,1047),(270,1037),(320,1027),(360,1017),(496,1008)]),
 fist=((485,1000,727,1296),[(485,1032),(530,1023),(570,1016),(600,1010),(727,1003)]))
for n,(b,c) in A.items(): L['a_'+n]=grab('A',b,c)
for n,b in dict(alarm=(655,68,748,183),laptop=(476,498,696,637),i_play=(474,436,527,487),i_img=(543,441,616,502),i_wave=(638,417,696,467),i_clap=(641,470,701,545),crown=(476,698,541,768)).items(): L['a_'+n]=grab('A',b,keep='all' if n!='laptop' else 'big')
raw={'d_face':(75,0,440,570),'a_futuro':(700,1035,948,1297),'d_shout':(868,672,1200,918),'d_chair':(565,905,905,1294)}
D=np.array(Image.open(U+'75acf7f2-image.png').convert('RGB'))
for n,(x0,y0,x1,y1) in raw.items():
    r=(D if n[0]=='d' else ra['A'])[y0:y1,x0:x1]; L[n]=np.dstack([r,np.full(r.shape[:2],255,np.uint8)])
for n,a in L.items(): Image.fromarray(a.astype(np.uint8)).save(S+f'spr/raw/{n}.png')
print(len(L),sum(a.shape[0]*a.shape[1] for a in L.values())/1e6)
# contact
import math
cw=230;cols=10;rows=math.ceil(len(L)/cols); W=Image.new('RGB',(cols*cw,rows*(cw+12)),(0,170,120)); d=ImageDraw.Draw(W)
for i,(n,a) in enumerate(L.items()):
    im=Image.fromarray(a.astype(np.uint8)); im.thumbnail((cw,cw)); v=Image.new('RGBA',im.size,(0,170,120,255)); x=np.array(im).astype(float); al=x[...,3:]/255
    pm=x[...,:3] if n[0]!='b' else x[...,:3]; v=(pm+np.array([0,170,120])*(1-al)).clip(0,255).astype(np.uint8)
    p=(i%cols*cw,i//cols*(cw+12)); W.paste(Image.fromarray(v),p); d.text((p[0]+3,p[1]+cw-2),n,fill=(255,255,0))
W.save(S+'spr/contact.png')
