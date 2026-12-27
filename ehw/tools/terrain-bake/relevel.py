# Last step of the bake: works out the 20 m heights again, for the level "near" of terrain-data.js, what the finer levels take over
# from it, and the squares of the wider town in areas/. Everything else in these files stays. Then bake the river again (../river-bake).
# Usage: python relevel.py <data folder of ../area-bake> <folder with H.npz of bake.py>
# FLAT in bake.py says what stays level: 0 up to 30 m away from it, the real land from 70 m on.
import sys,os,re,json,glob,zlib,base64,numpy as np
from shapely.geometry import Point,Polygon,LineString,box
from shapely.ops import unary_union
from scipy.ndimage import map_coordinates
from land import Land,smooth
HERE=os.path.dirname(os.path.abspath(__file__)); SITE=HERE+'/../../site/'
def unpack(s,n): d=np.frombuffer(zlib.decompress(base64.b64decode(s)),'<i2').astype(int).reshape(n,n).copy(); d[:,0]=np.cumsum(d[:,0]); return np.cumsum(d,1)/5
def pack(h): q=np.round(h*5).astype(int); o=q.copy(); o[:,1:]-=q[:,:-1]; o[1:,0]-=q[:-1,0]; return base64.b64encode(zlib.compress(o.astype('<i2').tobytes(),9)).decode()
def tell(k,new,old): d=new-old; print(k,'changed by more than 1 m:',(abs(d)>1).sum(),'of',d.size,'points, from',d.min().round(1),'to',d.max().round(1))
land=Land(sys.argv[1],np.load(sys.argv[2]+'/H.npz')['mid'])
geo,bake,src=(open(f).read() for f in(SITE+'geo.js',HERE+'/bake.py',SITE+'terrain-data.js')); arr=lambda n:json.loads(re.search(r'export const '+n+r' = (\[.*?\]);\n',geo,re.S)[1])
YARD=json.loads(re.search(r'YARD=(\[\[.*?\]\])',bake)[1]); RAILS=arr('RAILS'); FLAT=eval(re.search(r'^FLAT=(.*)$',bake,re.M)[1])
LV={m[1]:dict(cx=int(m[2]),cz=int(m[3]),n=int(m[4]),s=int(m[5]),h=m[6]) for m in re.finditer(r"\{name:'(\w+)',cx:(-?\d+),cz:(-?\d+),n:(\d+),s:(\d+),m:\d+,h:'([^']+)'",src)}
def posts(l): v=(np.arange(l['n'])-(l['n']-1)/2)*l['s']; return np.meshgrid(l['cx']+v,l['cz']+v)
near=LV['near']; X,Z=posts(near); old=unpack(near['h'],near['n']); new=land.heights(X,Z)
a=(X<1000)&(X>-600)&(abs(Z)<1000); d=np.full(X.shape,1e4); d[a]=[FLAT.distance(Point(*p)) for p in zip(X[a],Z[a])]; new=np.round(new*smooth((d-30)/40)*5)/5
out=src.replace(near['h'],pack(new)); tell('near',new,old)
for k in('gorge','park'): # both run out into "near" over their outer 8 cells
    l=LV[k]; n=l['n']; x,z=posts(l); i=np.minimum(np.arange(n),np.arange(n)[::-1]); e=np.clip(np.minimum(i[None],i[:,None])/8,0,1); h=unpack(l['h'],n); at=lambda H:map_coordinates(H,[z/20+160,x/20+160],order=1)
    q=h+(at(new)-at(old))*(1-e); out=out.replace(l['h'],pack(q)); tell(k,q,h)
open(SITE+'terrain-data.js','w').write(out)
for f in glob.glob(SITE+'areas/*_*.js'):
    k=os.path.basename(f)[:-3]; s=open(f).read(); m=re.search(r'"h":"([^"]+)"',s)
    if k.startswith('town') or not m: continue
    i,j=map(int,k.split('_')); v=np.arange(161)*20.; X,Z=np.meshgrid(i*3200+v,j*3200+v); h=land.heights(X,Z); tell(k,h,unpack(m[1],161)); open(f,'w').write(s[:m.start(1)]+pack(h)+s[m.end(1):])
