# Heights and simple roofs from the survey's surface model, for houses that its 3D buildings lack.
# Reads <data folder>/surface/*dom1*.tif or bdom20*.tif (surface, from aerial images of 2024) and *dgm1*.tif (ground).
import glob,math,numpy as np,rasterio
from rasterio.features import geometry_mask
from rasterio.windows import from_bounds,Window
from shapely.geometry import Polygon,box
from pyproj import Transformer
TO=Transformer.from_crs(4326,25832,always_xy=True)
def key(b): return round(b.left/2000)*2,round(b.bottom/2000)*2
class Surface:
    def __init__(self,folder,ll):
        self.ll=ll; self.top={}; self.low={}
        for f in sorted(glob.glob(folder+'surface/*.tif'),key=lambda f:'bdom20' in f): # the 20 cm model wins where there is one
            r=rasterio.open(f); (self.low if 'dgm1' in f else self.top)[key(r.bounds)]=r
    def points(self,P): # points on the roof as x, z (model metres) and height above the ground, or None without data
        c=np.array(P.exterior.coords); lo,la=self.ll(c[:,0],c[:,1]); U=np.column_stack(TO.transform(lo,la)); m=U[:-1].mean(0); k=(int(m[0]//2000)*2,int(m[1]//2000)*2)
        if k not in self.top or k not in self.low: return None
        inner=Polygon(U).buffer(-.8); inner=inner if inner.area>4 else Polygon(U).buffer(0)
        def cut(r,G,pad):
            x0,y0,x1,y1=G.bounds; w=from_bounds(x0-pad,y0-pad,x1+pad,y1+pad,r.transform).round_offsets().round_lengths().intersection(Window(0,0,r.width,r.height)); a=r.read(1,window=w).astype(float); a[a==r.nodata]=np.nan
            if r.dtypes[0]=='int16': a=a*r.scales[0]+r.offsets[0]
            t=r.window_transform(w); mask=geometry_mask([G],a.shape,t,invert=True)&np.isfinite(a); j,i=np.nonzero(mask); return np.column_stack([t.c+(i+.5)*t.a,t.f+(j+.5)*t.e,a[mask]])
        a=cut(self.top[k],inner,1); g=cut(self.low[k],Polygon(U),2)
        if len(a)<4 or len(g)<4: return None
        # back to model metres: affine from the corners, exact enough over one house
        A=np.linalg.lstsq(np.column_stack([U-m,np.ones(len(U))]),c,rcond=None)[0]; return np.column_stack([np.column_stack([a[:,:2]-m,np.ones(len(a))])@A,a[:,2]-np.median(g[:,2])])
def fit(P,q):
    """Simplest roof that explains the points q: level or leaning, gable, hip. Returns shape, eaves, top, typical error, faces."""
    r=np.array(P.minimum_rotated_rectangle.exterior.coords); e=[r[1]-r[0],r[2]-r[1]]; l=[np.hypot(*v) for v in e]; i=int(l[1]>l[0]); u=e[i]/l[i]; v=np.array([-u[1],u[0]]); L,W=l[i]/2,l[1-i]/2; c=r[:4].mean(0)
    s,t,z=(q[:,:2]-c)@u,(q[:,:2]-c)@v,q[:,2]; inside=max(0,L-W)
    def solve(M):
        w=np.ones(len(z),bool)
        for _ in range(4): b=np.linalg.lstsq(M[w],z[w],rcond=None)[0]; d=abs(M@b-z); w=d<=max(.3,2.5*np.median(d))
        return b,float(np.mean(np.minimum(d,2)))
    one=np.ones(len(z)); T=dict(plane=np.column_stack([one,s,t]),gable=np.column_stack([one,-abs(t)]),cross=np.column_stack([one,-abs(s)]),hip=np.column_stack([one,-np.maximum(abs(t),abs(s)-inside)]))
    F={k:solve(M) for k,M in T.items()}; b,err=F['plane']
    if math.hypot(b[1],b[2])>.35: b=np.array([np.median(z),0,0])
    if math.hypot(b[1],b[2])<.06: b=np.array([np.median(z),0,0])
    name='plane'; big=P.area
    for k,span in(('gable',W),('cross',L),('hip',W)):
        g,er=F[k]
        if .15<g[1]<1.7 and g[0]-g[1]*span>1.6 and g[1]*span>.7 and er<err*(.75 if name=='plane' else .85): name,b,err=k,g,er
    far=1e3; at=lambda s,t:c+s*u+t*v; poly=lambda *k:Polygon([at(*p) for p in k])
    if name=='plane': cells=[(P,lambda s,t:b[0]+b[1]*s+b[2]*t)]
    elif name=='gable': cells=[(poly((-far,0),(far,0),(far,k*far),(-far,k*far)),lambda s,t:b[0]-b[1]*abs(t)) for k in(1,-1)]
    elif name=='cross': cells=[(poly((0,-far),(0,far),(k*far,far),(k*far,-far)),lambda s,t:b[0]-b[1]*abs(s)) for k in(1,-1)]
    else: h=lambda s,t:b[0]-b[1]*max(abs(t),abs(s)-inside); cells=[(poly((-inside,0),(inside,0),(inside+far,k*far),(-inside-far,k*far)),h) for k in(1,-1)]+[(poly((k*inside,0),(k*(inside+far),far),(k*(inside+far),-far)),h) for k in(1,-1)]
    faces=[]
    for C,h in cells:
        G=C.buffer(0).intersection(P)
        for g in(getattr(G,'geoms',[G])):
            if g.geom_type!='Polygon' or g.area<.5: continue
            k=np.array(g.exterior.coords)[:-1]; faces.append(np.column_stack([k,[h(*(((p-c)@u),((p-c)@v))) for p in k]]))
    zs=np.concatenate([f[:,2] for f in faces]) if faces else np.array([0]); return name,float(zs.min()),float(zs.max()),err,faces
