# Writes the maps for the page. Usage: python export.py <data folder> [output folder]
import zlib,base64,math,sys,os; from model import *
OUT=(sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../site/ranges'))+'/'; g={k:G[k] for k in G.files}; ha=S*S/1e4
W0=int(W);H0=int(H)
# affine from the page's frame to the picture: u = a x + b z + c, v = d x + e z + f
C_,S_=math.cos(math.pi/6),math.sin(math.pi/6); KX=111320*math.cos(math.radians(51.745556)); KY=111240
B=Transformer.from_crs(25832,4326,always_xy=True); gx,gy=np.meshgrid(np.linspace(0,1,9),np.linspace(0,1,9)); lo,la=B.transform(X0+gx.ravel()*W0*S,Y1-gy.ravel()*H0*S)
e=(lo-11.028333)*KX; n=(la-51.745556)*KY; x=e*C_+n*S_; z=e*S_-n*C_; M=np.c_[x,z,np.ones(81)]; A,_,_,_=np.linalg.lstsq(M,np.c_[gx.ravel(),gy.ravel()],rcond=None); err=(M@A-np.c_[gx.ravel(),gy.ravel()])*[W0*S,H0*S]; print('fit error m',np.abs(err).max().round(2)); AT=[float(f'{v:.6g}') for v in A.T.ravel()]
def clean(m,k): 
    l,c=nd.label(m,np.ones((3,3))); s=nd.sum(m,l,range(c+1)); return m&(s[l]>=k)
def coarse(m,share=.03): # squares of 500 m that hold some of it, so that no single spot can be read off
    n=20; h,w=math.ceil(H0/n),math.ceil(W0/n); p=np.zeros((h*n,w*n)); p[:H0,:W0]=m; b=p.reshape(h,n,w,n).mean((1,3))>=share; b=np.kron(b,np.ones((n,n)))[:H0,:W0]; return nd.gaussian_filter(b.astype(float),7)>.45
def write(id,best,poss,extra=''):
    v=np.zeros((H0,W0),np.uint8); v[poss]=1
    if best is not None: v[best]=2
    d=base64.b64encode(zlib.compress(v.tobytes(),9)).decode(); m=v>0; j,i=np.nonzero(m); k=[int(np.percentile(i,2)),int(np.percentile(j,2)),int(np.percentile(i,98)),int(np.percentile(j,98))]
    q=lambda i,j:(lambda lo,la:[round((lo-11.028333)*KX*C_+(la-51.745556)*KY*S_),round((lo-11.028333)*KX*S_-(la-51.745556)*KY*C_)])(*B.transform(X0+i*S,Y1-j*S)); a,b=q(k[0],k[1]),q(k[2],k[3]); c=[(a[0]+b[0])//2,(a[1]+b[1])//2]
    info=dict(w=W0,h=H0,at=AT,mid=c,wide=round(math.hypot(a[0]-b[0],a[1]-b[1])),best=round(float((v==2).sum()*ha)),all=round(float(m.sum()*ha)),share=round(float(m.mean()*100),1))
    open(OUT+id+'.js','w').write('// Written by ehw/tools/ranges/export.py: 0 no, 1 possible, 2 most likely, squares of 25 m. Sources: CREDITS.md\nexport default '+json.dumps(info)[:-1]+f', "d": "{d}"}};\n'); print(id,info['best'],info['all'],info['share'],info['mid'],info['wide'],len(d)//1024,'KB')
for id,sp in (('liverleaf','Hepatica'),('honesty','Lunaria'),('heather','Calluna')):
    r=np.load(D+f'r_{sp}.npy'); write(id,clean(r<=.05,3),clean(r<=.20,5))
# Rules for species with too few precise finds: what the sources ask for, measured on the squares
bode=g['d_bode']; R={}; xx=(X0+(np.arange(W0)+.5)*S)[None]; gorge=(g['z']>170)&(xx>635500) # Treseburg to Thale
R['butterbur']=(g['d_river']<=25)&(g['slope']<20)
dry=(g['z']<260)&(g['sun']>.66)&(g['slope']>4)&(g['tree']<.6)&(g['crop']<.3)&(g['built300']<.25)
R['adonis']=dry; R['feather']=dry&(g['slope']>7)
R['crags']=nd.binary_dilation((g['steep']>45)&(g['tree300']>.4)&(bode<900))&gorge
R['lime']=(g['slope']>27)&(g['tree']>.5)&(bode<900)&(xx>637800)&(xx<641500)
R['yew']=(g['slope']>20)&(g['tree']>.5)&(bode<1200)&(g['tree300']>.7)&gorge
R['stork']=(g['tree1k']>.75)&(g['built1k']<.03)&(g['d_stream']<400)
grow=lambda m,k=1:nd.binary_dilation(m,iterations=k)
write('butterbur',None,grow(R['butterbur'])); write('feather',None,grow(clean(R['feather'],2))); write('adonis',None,coarse(R['adonis'],.04))
write('pink',None,coarse(R['crags']&(g['sun']>.55),.04)); write('aster',None,coarse(R['crags']&(xx<638900),.04))
write('yew',None,coarse(R['yew'],.22)); write('lime',None,clean(R['lime'],4)); write('falcon',None,coarse(R['crags'],.05))
write('kite',None,g['tree1k']<.75)
# dipper: the whole Bode, stronger within 250 m of a sighting
s=np.zeros((H0,W0),bool); s.ravel()[cells([q for q in BI if q['species']=='Cinclus cinclus'])]=1; riv=bode<=25; write('dipper',grow(riv&(nd.distance_transform_edt(~s)*S<=250)),grow(riv))
# from the satellite map: more than half and more than an eighth of the square
T_=np.load(D+'species.npz'); leafy=sum(T_[k] for k in('beech','oak','alder','birch','other')); write('stork',None,coarse(R['stork']&(nd.uniform_filter(leafy,81)>.5),.5))
for k in ('beech','oak','spruce','pine','alder'):
    m=nd.gaussian_filter(T_[k],1); write(k,clean(m>.5,2),clean(m>.12,3))
