# Model input: ground, buildings, land cover, roughness, area and culverts. Usage: python prep.py <cell m> <E0> <E1> <N0> <N1> <out.npz>
import os; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/')
import sys,json,numpy as np,rasterio,pyproj,os
from rasterio.features import rasterize
from rasterio.warp import reproject,Resampling
from scipy.ndimage import distance_transform_edt,binary_dilation,label
from shapely.geometry import shape
from shapely import transform as tr
from affine import Affine
R=int(sys.argv[1]); X0,X1,Y0,Y1=[int(v) for v in sys.argv[2:6]]; OUT=sys.argv[6]
f=np.load(D+'dgm.npz'); E0,N0=int(f['e0']),int(f['n0']); H1,W1=f['h'].shape
W,H=(X1-X0)//R,(Y1-Y0)//R; T=Affine(R,0,X0,0,-R,Y1)
z=f['h'][N0+H1-Y1:N0+H1-Y0,X0-E0:X1-E0].reshape(H,R,W,R).mean((1,3))
P=pyproj.Transformer.from_crs(4326,25832,always_xy=True); 
def load(n): return [(tr(shape(q['geometry']),lambda c:np.column_stack(P.transform(c[:,0],c[:,1]))),q['properties']) for q in json.load(open(D+n+'.geojson'))['features']]
ras=lambda L,at=False:rasterize([(g,v) for g,v in L],(H,W),transform=T,all_touched=at,dtype='uint8',fill=255) if L else np.full((H,W),255,'u1')
from bridges import burn
z=burn(z,X0,Y1,R,D,(X0,X1,Y0,Y1))
# land cover: WorldCover, then OSM on top
wc=rasterio.open(D+'wc.tif'); a=np.zeros((H,W),'u1'); reproject(rasterio.band(wc,1),a,dst_transform=T,dst_crs='EPSG:25832',resampling=Resampling.nearest)
cls=np.full((H,W),3,'u1')
for k,v in {10:4,20:4,30:3,40:2,50:1,60:6,80:5,90:3,95:4,100:3}.items(): cls[a==k]=v
def put(L,at=False):
    m=ras(L,at); cls[m!=255]=m[m!=255]
LU=load('land_use'); LA=load('land'); W_=load('water'); S=load('segment'); B=load('building')
poly=lambda L,ks,v:[(g,v) for g,p in L if p['class'] in ks and 'Polygon' in g.geom_type]
put(poly(LU,{'farmland'},2)+poly(LU,{'meadow','grass','park','village_green','pitch','cemetery','grave_yard','orchard','allotments','garden','playground'},3))
put(poly(LU,{'residential','farmyard'},1)); put(poly(LU,{'industrial','commercial','garages','retail'},7)); put(poly(LU,{'allotments','park','pitch','cemetery','grass','village_green'},3))
put(poly(LA,{'forest','wood','scrub'},4)+poly(LA,{'bare_rock','scree'},6))
RW={'primary':8,'secondary':7.5,'tertiary':6.5,'residential':5.5,'unclassified':5,'living_street':5,'service':3.5,'pedestrian':4,'track':2.5,'footway':1.8,'cycleway':2,'path':1.2}
def tunnel(p): return any(f and ('is_tunnel' in (f.get('values') or [])) for f in (p.get('road_flags') or []))
roads=[(g.buffer(max(RW[p['class']],R)/2,cap_style='flat'),8 if p['class'] in('track','path') else 0) for g,p in S if p['subtype']=='road' and p['class'] in RW and not tunnel(p)]
put(sorted(roads,key=lambda q:-q[1]))
put([(g,5) for g,p in W_ if 'Polygon' in g.geom_type and p['class'] not in('swimming_pool','wastewater')]+[(g.buffer(9 if p['class']=='river' else max(1.2,R/2)),5) for g,p in W_ if 'Line' in g.geom_type and (p['level'] or 0)>=0])
solid=ras([(g,1) for g,p in B if g.area>12])==1
# cells enclosed by one building's walls (light wells) become part of the building
lab,n=label(~solid); s=np.bincount(lab.ravel()); solid|=(s[lab]<40/R**2)&(lab>0)
#        sealed .02 garden  field meadow forest water rock yard track
MAN=np.array([.018,.05,.05,.06,.12,.035,.05,.025,.03],'f4'); CN=np.array([98,79,81,74,70,100,90,90,85.])
n_=MAN[cls]
c=np.load(D+'catch.npz')['m']; t=5//1; yy=((N0+H1-Y1)+(np.arange(H)+.5)*R)//5; xx=((X0-E0)+(np.arange(W)+.5)*R)//5
mask=binary_dilation(c[yy.astype(int)][:,xx.astype(int)]>0,iterations=12//R); mask[[0,-1]]=0; mask[:,[0,-1]]=0
# roof water runs to the nearest open cell
gain=np.ones((H,W),'f4'); i=distance_transform_edt(solid,return_distances=False,return_indices=True); gain=np.bincount((i[0]*W+i[1])[solid],minlength=H*W).reshape(H,W).astype('f4'); roof=gain
# culverts from OSM (tunnel=culvert); diameters are assumed
cul=[]; BIG={'Steinbach':1.2,'Silberbach':1.0,'Kottbach':1.0,'Reinickenbach':1.0,'Wurmbach':1.2}
def low(pt,rad):
    x,y=(pt[0]-X0)/R,(Y1-pt[1])/R; j,i=int(y),int(x); r=max(1,int(round(rad/R)))
    if not(r<j<H-r-1 and r<i<W-r-1): return None
    q=np.where(solid,9e9,z)[j-r:j+r+1,i-r:i+r+1]; a,b=np.unravel_index(q.argmin(),q.shape); return j-r+a,i-r+b
from shapely.ops import linemerge
G={}
for g,p in W_:
    if any(k=='tunnel' for k,_ in (p['source_tags'] or [])) and 'Line' in g.geom_type: G.setdefault(p['names'],[]).append(g)
for nm,L in G.items():
    m=linemerge(L) if len(L)>1 else L[0]
    for g in (m.geoms if hasattr(m,'geoms') else [m]):
        a,b=low(g.coords[0],5),low(g.coords[-1],5)
        if a is None or b is None or a==b: continue
        if z[a]<z[b]: a,b=b,a
        d=BIG.get(nm,.8 if g.length>40 else .6); cul.append((*a,*b,np.pi*d*d/4,g.length,d)) 
        if g.length>40 and mask[a]: print('culvert',nm,round(g.length),'m, inlet',round(float(z[a]),1),'outlet',round(float(z[b]),1),'d',d)
cul=np.array(cul,'f8'); cul=cul[[mask[int(q[0]),int(q[1])] and mask[int(q[2]),int(q[3])] for q in cul]]
np.savez(OUT,z=z.astype('f4'),solid=solid,cls=cls,n=n_.astype('f4'),cn=CN[cls].astype('f4'),mask=mask,roof=roof,cul=cul,x0=X0,y1=Y1,r=R)
print((H,W),'active',int((mask&~solid).sum()),'solid',int((solid&mask).sum()),'culverts',len(cul),'classes %',np.round(np.bincount(cls[mask],minlength=9)/mask.sum()*100,1))
