# Bakes the real ground of the works yard and the station of today for ehw/site/relief.js, with its trees and the colours of the ground.
# Usage: python bake.py <data folder> <folder with the aerial photos (DOP20)>   (see README.md)
# The levels of terrain-data.js keep this area at 0, as the works of the past stand on it. The heights here take their place from 2019 on.
import sys,os,re,json,math,zlib,base64,numpy as np,rasterio
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import map_coordinates,gaussian_filter,maximum_filter,median_filter,uniform_filter
from scipy.spatial import cKDTree
from shapely.geometry import Point,Polygon,LineString,box,shape
from shapely.ops import unary_union
from shapely import contains_xy,distance,points
D,PHOTO=sys.argv[1]+'/',sys.argv[2]+'/'; HERE=os.path.dirname(os.path.abspath(__file__)); SITE=HERE+'/../../site/'; Image.MAX_IMAGE_PIXELS=None
LON,LAT,Y0=11.028333,51.745556,171; KX=111320*math.cos(math.radians(LAT)); KY=111240; C,S=math.cos(math.pi/6),.5; UTM=Transformer.from_crs(4326,25832,always_xy=True)
def utm(x,z): e,n=x*C+z*S,x*S-z*C; return UTM.transform(LON+e/KX,LAT+n/KY)
def xz(lo,la): e,n=(np.asarray(lo)-LON)*KX,(np.asarray(la)-LAT)*KY; return e*C+n*S,e*S-n*C
def survey(kind,E,N): # 1 m grids of the state survey, tiles of 2 km
    out=np.full(E.shape,np.nan)
    for a in np.unique(E//2000).astype(int)*2:
        for b in np.unique(N//2000).astype(int)*2:
            m=(E//2000*2==a)&(N//2000*2==b)
            if m.any():
                with rasterio.open(f'{D}surface/{kind}_32_{a}_{b}_2_st_2024.tif') as s: h=s.read(1); t=s.transform
                out[m]=map_coordinates(h,[(N[m]-t.f)/t.e-.5,(E[m]-t.c)/t.a-.5],order=1,mode='nearest')
    return out
smooth=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1)); b64=lambda b:base64.b64encode(zlib.compress(b,9)).decode()

# ---- the terrain as drawn, with the river's bed (bode-data.js)
unpack=lambda s:np.frombuffer(zlib.decompress(base64.b64decode(s)),'<i2').astype(int)
geo,src,bode=(open(SITE+f).read() for f in('geo.js','terrain-data.js','bode-data.js')); LV={}
for m in re.finditer(r"\{name:'(near|gorge|park)',cx:(-?\d+),cz:(-?\d+),n:(\d+),s:(\d+),m:\d+,h:'([^']+)'",src):
    n=int(m[4]); d=unpack(m[6]).reshape(n,n).copy(); d[:,0]=np.cumsum(d[:,0]); s=int(m[5]); h=(n-1)*s//2; LV[m[1]]=dict(H=np.cumsum(d,1)/5,x0=int(m[2])-h,z0=int(m[3])-h,x1=int(m[2])+h,z1=int(m[3])+h,n=n,s=s)
def tri(H,u,v): # as sample() in terrain.js
    i,j=np.clip(np.floor(u).astype(int),0,H.shape[1]-2),np.clip(np.floor(v).astype(int),0,H.shape[0]-2); a,b=u-i,v-j
    return np.where(a+b<=1,H[j,i]+a*(H[j,i+1]-H[j,i])+b*(H[j+1,i]-H[j,i]),H[j+1,i+1]+(1-a)*(H[j+1,i]-H[j+1,i+1])+(1-b)*(H[j,i+1]-H[j+1,i+1]))
for p in re.finditer(r"\{level:'(\w+)',step:(\d+),a:(\d+),b:(\d+),nx:(\d+),nz:(\d+),cells:'([^']+)',q:'([^']+)'\}",bode):
    l=LV[p[1]]; nx,nz=int(p[5]),int(p[6]); c=unpack(p[7]).reshape(-1,2); l.setdefault('patch',[]).append(dict(step=int(p[2]),a=int(p[3]),b=int(p[4]),D=np.cumsum(unpack(p[8]).reshape(nz,nx),1)/10,cells={(int(p[3])+a,int(p[4])+b) for a,b in c}))
def drawn(X,Z,river=True):
    X,Z=np.asarray(X,float),np.asarray(Z,float); out=np.zeros(X.shape); done=np.zeros(X.shape,bool)
    for k in('park','gorge','near'):
        l=LV[k]; m=~done&(X>=l['x0'])&(X<=l['x1'])&(Z>=l['z0'])&(Z<=l['z1']); u,v=(X[m]-l['x0'])/l['s'],(Z[m]-l['z0'])/l['s']; h=tri(l['H'],u,v)
        for p in l.get('patch',[]) if river else []:
            q=np.array([(a,b) in p['cells'] for a,b in zip(np.floor(u).astype(int),np.floor(v).astype(int))],bool); r=l['s']/p['step']
            if q.any(): h[q]+=tri(p['D'],(u[q]-p['a'])*r,(v[q]-p['b'])*r)
        out[m]=h; done|=m
    return out

# ---- which blocks: 20 m, west of x = -40 m 40 m, so that they are whole cells of every level
arr=lambda n:json.loads(re.search(r'export const '+n+r' = (\[.*?\]);\n',geo,re.S)[1]); RAILS=arr('RAILS'); bake=open(HERE+'/../terrain-bake/bake.py').read()
YARD=json.loads(re.search(r'YARD=(\[\[.*?\]\])',bake)[1]); FLAT=eval(re.search(r'^FLAT=(.*?)(?: #.*)?$',bake,re.M)[1])
X0,Z0,NX,NZ,ST=-280,-560,46,38,2 # blocks of 20 m, steps of 2 m
cx,cz=np.meshgrid(X0+20*np.arange(NX)+10,Z0+20*np.arange(NZ)+10); far=distance(points(cx,cz),FLAT); use=np.where((cx<-40)&(cz>-320),far<48,np.where((cx>-40)&(cx<440)&(cz>-40),far<42,far<88))&(cx<560) # how far each level ran out into the real land
for j in range(0,NZ,2):
    for i in range(0,12,2): use[j:j+2,i:i+2]=use[j:j+2,i:i+2].any()
nx,nz=NX*10+1,NZ*10+1; X,Z=np.meshgrid(X0+ST*np.arange(nx),Z0+ST*np.arange(nz)); mask=np.kron(use,np.ones((10,10),bool))
inn=np.zeros((nz,nx),bool)
for a in(0,1):
    for b in(0,1): inn[a:nz-1+a,b:nx-1+b]|=mask
out=np.zeros((nz,nx),bool)
for a in(0,1):
    for b in(0,1): out[a:nz-1+a,b:nx-1+b]|=~mask
out[0]=out[-1]=True; out[:,0]=out[:,-1]=True; rim=inn&out
E,N=utm(X,Z); land=np.mean([survey('dgm1',E+a,N+b) for a in(-.7,.7) for b in(-.7,.7)],0)-Y0; old=drawn(X,Z)
def way(name,X,Z): # a course of bode-data.js: metres from the middle of the water, half width, level and depth at the nearest point
    v=unpack(re.search(r"export const "+name+r" = '([^']+)'",bode)[1]).reshape(5,-1).cumsum(1)*np.array([[.1],[.1],[.1],[.05],[.05]]); q=np.r_[0,np.cumsum(np.hypot(*np.diff(v[:2],axis=1)))]; s=np.arange(0,q[-1],.5); on=[np.interp(s,q,k) for k in v]; d,i=cKDTree(np.column_stack(on[:2])).query(np.column_stack([X.ravel(),Z.ravel()])); return [d.reshape(X.shape)]+[k[i].reshape(X.shape) for k in on[2:]]
far3=[LineString(RAILS[i]) for i in(0,3,4)]; pt=points(X,Z); dist=np.array([distance(pt,l) for l in far3]); plat=((X>118)&(X<300)&(dist.min(0)<9))|contains_xy(Polygon([(146,66),(150,38),(272,30),(272,49),(230,53),(230,61),(162,69)]),X,Z) # the scan shows the tops of the platforms, which station.js builds on the level of the tracks
x3=np.arange(100,321,2.); bed=[]
for l in far3: q=[l.interpolate(t) for t in np.linspace(0,l.length,600)]; q=np.array([(p.x,p.y) for p in q]); q=q[np.argsort(q[:,0])]; zz=np.interp(x3,q[:,0],q[:,1]); bed.append(survey('dgm1',*utm(x3,zz))-Y0)
bed=gaussian_filter(np.min(bed,0),4); land=np.where(plat,np.interp(X,x3,bed),land); print('tracks at the station',bed[[10,55,100]].round(2))
real=e=None # bed as in river-bake, of the river and its side arm
for d,w,y,t in(way('LINE',X,Z),way('ARM',X,Z)):
    f=d-w; h=np.where(f<0,y-.08-t*np.clip(1-(d/np.maximum(w,.1))**2,0,1)**.7,np.where(f<.9,y-.08,np.where(f<3,np.maximum(land,y+.15+.12*f),land)))
    real,e=(h,f) if real is None else (np.where((f<.9)&(e<.9),np.minimum(real,h),np.where(f<e,h,real)),np.minimum(e,f))
k=cKDTree(np.column_stack([X[rim],Z[rim]])).query(np.column_stack([X.ravel(),Z.ravel()]))[0].reshape(X.shape); q=smooth(k/16); H=np.where(inn,real*q+old*(1-q),0)
# 4 m between points where that is as good, 2 m along the river, on steep ground and beside the river's own patches
def coarse(H): u,v=(X-X0)/4,(Z-Z0)/4; return tri(H[::2,::2],u,v)
c=coarse(H); bad=np.abs(H-c)>.22; fine=np.zeros((NZ,NX),bool)
for b in range(NZ):
    for a in range(NX):
        o=np.s_[b*10:b*10+11,a*10:a*10+11]; fine[b,a]=use[b,a] and (bad[o].mean()>.02 or (e[o]<8).any())
fine&=use; fm=np.kron(fine,np.ones((10,10),bool)); rough=np.zeros((nz,nx),bool)
for a in(0,1):
    for b in(0,1): rough[a:nz-1+a,b:nx-1+b]|=~fm&mask
Q4=np.round(H[::2,::2]*20).astype(int); c=coarse(np.kron(Q4,np.ones((2,2)))[:nz,:nx]/20); ok=inn&~rough; res=np.where(ok,np.round((H-c)*20),0).astype(int); res[::2,::2]=0; Hq=c+res/20
print('blocks',use.sum(),'fine',fine.sum(),'triangles',int(fine.sum()*200+(use&~fine).sum()*50)); v=(Hq-real)[inn&(k>16)]; print('against the laser scan: median',np.median(abs(v)).round(3),'99 %',np.percentile(abs(v),99).round(2),'largest',abs(v).max().round(2)); print('at the rim',np.abs(Hq-old)[rim].max().round(2)); print('step to the old ground',np.percentile((real-old)[inn],[0,5,50,95,100]).round(1))
dif=lambda q:(lambda o:(o.__setitem__((slice(None),slice(1,None)),q[:,1:]-q[:,:-1]),o.__setitem__((slice(1,None),0),q[1:,0]-q[:-1,0]),o)[2])(q.copy())
G4=np.where(inn[::2,::2],Q4,0)

# ---- trees: tops in the surface model of 2024, where terrain.js and park.js place none, and along the river
gx,gz=np.meshgrid(np.arange(X0,X0+NX*20),np.arange(Z0,Z0+NZ*20)); gx,gz=gx+.5,gz+.5; E,N=utm(gx,gz); g1=survey('dgm1',E,N); high=survey('dom1',E,N)-g1; high=np.where(np.isfinite(high),high,0)
B=[]
for f in json.load(open(D+'ov/building.geojson'))['features']:
    for r in(f['geometry']['coordinates'] if f['geometry']['type']=='MultiPolygon' else [f['geometry']['coordinates']]): B.append(Polygon(np.column_stack(xz(*np.array(r[0])[:,:2].T))).buffer(1.5))
B=unary_union([b for b in B if b.intersects(box(X0,Z0,X0+NX*20,Z0+NZ*20))]); house=contains_xy(B,gx,gz)
rgb=np.zeros(gx.shape+(3,),np.uint8)
for a in np.unique(E//2000).astype(int)*2:
    for b in np.unique(N//2000).astype(int)*2:
        f=f'{PHOTO}32{a}{b}_2026-05-29_rgb'
        if not os.path.exists(f+'.jpg'): continue
        im=Image.open(f+'.jpg'); px,_,_,py,ox,oy=[float(v) for v in open(f+'.jgw').read().split()]; m=(E//2000*2==a)&(N//2000*2==b); u,v=((E-ox)/px),((N-oy)/py); lo=(max(0,int(u[m].min())-5),max(0,int(v[m].min())-5)); part=np.asarray(im.crop((*lo,min(im.width,int(u[m].max())+6),min(im.height,int(v[m].max())+6))).reduce(5)); # one pixel a metre
        rgb[m]=part[np.clip(((v[m]-lo[1])/5).astype(int),0,part.shape[0]-1),np.clip(((u[m]-lo[0])/5).astype(int),0,part.shape[1]-1)]
f=rgb.astype(float); green=f[...,1]*2-f[...,0]-f[...,2]; soft=gaussian_filter(np.where(house,0,high),1); top=np.zeros(soft.shape,bool)
for r,a,b in((2,3,10),(3,10,18),(4,18,60)): yy,xx=np.mgrid[-r:r+1,-r:r+1]; top|=(soft==maximum_filter(soft,footprint=xx**2+yy**2<=r*r+1))&(soft>=a)&(soft<b)
flat=(np.abs(drawn(gx,gz,False))<.01); TENDED=Polygon([[-160,40],[-160,110],[-95,175],[-85,270],[-40,360],[95,370],[175,345],[210,245],[290,245],[290,20]]); wet=np.min([(lambda q:q[0]-q[1])(way(n,gx,gz)) for n in('LINE','ARM')],0)
may=(flat&~contains_xy(TENDED,gx,gz)&(wet>1.5)|(wet>1.5)&(wet<12)&np.kron(use,np.ones((20,20),bool)))&(uniform_filter(green,3)>0)&~house; top&=may
grow=(soft>3.2)&may; rn=np.random.default_rng(3) # closed young wood shows few tops: fill it up to one tree in about 5 m
for j in range(2,top.shape[0]-5,5):
    for i in range(2,top.shape[1]-5,5): b,a=j+rn.integers(0,4),i+rn.integers(0,4); top[b,a]|=grow[b,a] and not top[max(0,b-4):b+5,max(0,a-4):a+5].any()
T=[(x,z,h) for x,z,h in zip(gx[top],gz[top],np.maximum(high,soft)[top])]; print('trees',len(T),'median height',np.median([t[2] for t in T]).round(1))

# ---- colours of the ground: 16 tones of the aerial photo, with the haze taken out, points of 2 m; what trees, houses and cars hide is filled in from beside
hide=house|(maximum_filter(high,3)>1.2); lum=f.mean(-1); hide|=(f.max(-1)-f.min(-1)>70); hide|=lum<62; ok=~hide; W=gaussian_filter(ok.astype(float),1.2); W2=gaussian_filter(ok.astype(float),7)+1e-9; W3=gaussian_filter(ok.astype(float),40)+1e-9
col=np.dstack([np.where(W>.25,gaussian_filter(np.where(ok,f[...,k],0),1.2)/(W+1e-6),np.where(W2>.02,gaussian_filter(np.where(ok,f[...,k],0),7)/W2,gaussian_filter(np.where(ok,f[...,k],0),40)/W3)) for k in range(3)]); m=col.mean(-1,keepdims=True); col=np.clip(m*.93+(col-m)*2.1+np.array([2,0,-4]),0,255); wood=gaussian_filter(((high>4)&~house).astype(float),2); col=col*(1-wood[...,None]*.8)+np.array([84,92,58])*wood[...,None]*.8
col=(col[::2,::2]+col[1::2,::2]+col[::2,1::2]+col[1::2,1::2])/4; hh=col.shape[:2]; from scipy.cluster.vq import kmeans2
flatc=col.reshape(-1,3); use2=np.kron(use,np.ones((10,10),bool)).ravel(); np.random.seed(1); pal,_=kmeans2(flatc[use2],16,minit='++',seed=1); idx=cKDTree(pal).query(flatc)[1].reshape(hh).astype(np.uint8); idx=np.where(use2.reshape(hh),idx,0).astype(np.uint8); print('tones',pal.round().astype(int).tolist())
Image.fromarray(pal[idx].astype(np.uint8)).save('/tmp/yard-tones.png')
tr=np.round(np.array(T)*10).astype(int); tr=tr[np.lexsort((tr[:,0],tr[:,1]//200))]; td=np.diff(tr,axis=0,prepend=0)
o=dict(x0=X0,z0=Z0,nx=NX,nz=NZ,use=b64((use.astype(np.uint8)+fine).tobytes()),h=b64(dif(G4).astype('<i2').tobytes()),r=b64(res[inn&~rough].astype('<i2').tobytes()),trees=b64(td.T.astype('<i2').tobytes()),tones=[int(a)<<16|int(b)<<8|int(c) for a,b,c in pal.round().tolist()],paint=b64(idx.tobytes()))
t='''// Baked by tools/yard-bake/bake.py: the works yard and the station as they are today. Heights: laser scan (DGM1), trees: surface model (DOM1),
// colours of the ground: aerial photo of 29 May 2026, all (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0, changed.
// Blocks of 20 m (use: 1 = points every 4 m, 2 = every 2 m), h: heights every 4 m, r: what the points in between differ, in 0.05 m.
export default '''+json.dumps(o,separators=(',',':'))+';\n'; open(SITE+'yard-data.js','w').write(t); print('KB',len(t)//1024,{k:len(v)//1024 for k,v in o.items() if isinstance(v,str)})
