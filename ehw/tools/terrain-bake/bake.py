# Bakes terrain levels for the EHW model. Usage: python bake.py <data folder> <output js>
import sys,os,json,math,base64,zlib,numpy as np,rasterio
from scipy.ndimage import map_coordinates,gaussian_filter,percentile_filter,distance_transform_edt,minimum_filter
from shapely.geometry import shape,Polygon,LineString,Point,box
from shapely.ops import linemerge
D=sys.argv[1]+'/'; OUT=sys.argv[2]
LON,LAT=11.028333,51.745556; KX=111320*math.cos(math.radians(LAT)); KY=111240; C,S=math.cos(math.pi/6),math.sin(math.pi/6)
def xz(lo,la): e=(np.asarray(lo)-LON)*KX; n=(np.asarray(la)-LAT)*KY; return e*C+n*S, e*S-n*C
def ll(x,z): e=x*C+z*S; n=x*S-z*C; return LON+e/KX, LAT+n/KY
Y0=171.0
dem={}
def tile(la,lo):
    k=(la,lo)
    if k not in dem: r=rasterio.open(f'{D}Copernicus_DSM_COG_10_N{la}_00_E0{lo}_00_DEM.tif'); dem[k]=(r.read(1),~r.transform)
    return dem[k]
def cop(lo,la,order=1):
    o=np.zeros(lo.shape); I=np.floor(la).astype(int); J=np.floor(lo).astype(int)
    for i in np.unique(I):
        for j in np.unique(J):
            m=(I==i)&(J==j)
            if m.any(): a,t=tile(i,j); c,r=t*(lo[m],la[m]); o[m]=map_coordinates(a,[r-.5,c-.5],order=order,mode='nearest')
    return o
dgm={}
def laser(name,lo,la):
    if name not in dgm: f=np.load(D+'dgm_'+name+'.npz'); dgm[name]=(f['a'],int(f['z']),int(f['x0']),int(f['y0']),int(f['s']))
    a,z,x0,y0,s=dgm[name]; n=2**z; X=(lo+180)/360*n; Y=(1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n
    return map_coordinates(a,[(Y-y0)*s-.5,(X-x0)*s-.5],order=1,mode='nearest')
def grid(name):
    f=np.load(D+name+'.npz'); a,b=f['a'],f['b']
    def get(lo,la,order=0,arr=None):
        q=a if arr is None else arr; return map_coordinates(q,[(b[3]-la)/(b[3]-b[1])*q.shape[0]-.5,(lo-b[0])/(b[2]-b[0])*q.shape[1]-.5],order=order,mode='nearest')
    return a,get
def mesh(cx,cz,n,s): v=(np.arange(n)-(n-1)/2)*s; X,Z=np.meshgrid(cx+v,cz+v); return X,Z
def bil(H,cx,cz,s,X,Z): n=H.shape[0]; return map_coordinates(H,[(Z-cz)/s+(n-1)/2,(X-cx)/s+(n-1)/2],order=1,mode='nearest')
LV=[('far',0,0,321,320),('mid',0,0,321,80),('near',0,0,321,20),('gorge',-1000,640,241,8),('park',200,200,97,5)]
ov=lambda n:json.load(open(D+'ov/'+n+'.geojson'))['features']
line=lambda g:LineString(np.column_stack(xz(*np.array(g.coords)[:,:2].T)))
def poly(g): g=max(g.geoms,key=lambda q:q.area) if g.geom_type=='MultiPolygon' else g; return Polygon(np.column_stack(xz(*np.array(g.exterior.coords)[:,:2].T)))
# zone that stays level (FLAT): works yard, station, railway. The powder hall north of the Bode stands on its real ground, 10 m lower.
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../site/geo.js')).read(); import re
def arr(n): m=re.search(r'export const '+n+r' = (\[.*?\]);\n',src,re.S); return json.loads(m.group(1))
RAILS=[[p for p in l if p[0]<1700] for l in arr('RAILS')]
YARD=[[-158,58],[-150,-60],[-112,-150],[-60,-235],[15,-330],[110,-440],[230,-470],[400,-432],[490,-345],[480,-240],[405,-130],[400,5],[150,12],[22,56],[-50,95],[-96,90]]
flat=[Point(-125,-20).buffer(50),Point(-60,110).buffer(45),Polygon(YARD).buffer(30),box(150,20,260,215),Polygon([[-125,80],[-95,150],[-70,260],[-20,330],[90,335],[150,320],[180,200],[180,60]]).buffer(15),box(355,-700,620,-455)]+[LineString(l).buffer(14) for l in RAILS if len(l)>1]
from shapely.ops import unary_union
CLEAR=unary_union(flat) # no filled-in houses here
FLAT=unary_union([Polygon(YARD).buffer(6),Point(-125,-20).buffer(50),box(60,20,290,85)]+[LineString(l).buffer(8) for l in ([p for p in l if p[0]<600] for l in RAILS) if len(l)>1]) # the line falls towards Quedlinburg from there on
# river
W=ov('water'); bode=linemerge([line(shape(f['geometry'])) for f in W if f['properties']['names']=='Bode' and f['geometry']['type']=='LineString'])
bode=max(bode.geoms,key=lambda g:g.length) if bode.geom_type!='LineString' else bode
co=np.array(bode.coords)
if math.hypot(*co[0])<0 or cop(*[np.array([v]) for v in ll(*co[0])])[0]<cop(*[np.array([v]) for v in ll(*co[-1])])[0]: bode=LineString(co[::-1])
print('bode',round(bode.length),bode.bounds)
out={}; H={}
for name,cx,cz,n,s in LV:
    X,Z=mesh(cx,cz,n,s); lo,la=ll(X,Z); wa,wg=grid('wc_'+('near' if s<=20 else name))
    k=8 if s>30 else 4; h=np.zeros(X.shape); lz='near' if s<=20 else name # mean over each cell
    for i in range(k):
        for j in range(k): h+=laser(lz,*ll(X+(i-(k-1)/2)*s/k,Z+(j-(k-1)/2)*s/k))/k/k
    h-=Y0
    if s<=20:
        st=np.arange(0,bode.length,20); P=np.array([bode.interpolate(t).coords[0] for t in st]); ins=(abs(P)<3200).all(1); P=P[ins]
        a=np.linspace(0,2*np.pi,12,endpoint=False); q=np.min([laser('near',*ll(P[:,0]+R*np.cos(t),P[:,1]+R*np.sin(t))) for R in (0,4,8) for t in a],0)-Y0; q=np.minimum.accumulate(q); q=gaussian_filter(q,2)
        print('river y',np.round(q[::25],1))
        from scipy.spatial import cKDTree
        d,i=cKDTree(P).query(np.column_stack([X.ravel(),Z.ravel()])); d=d.reshape(X.shape); i=i.reshape(X.shape); w0,w1=(20,35) if s==20 else (10,14); t=np.clip((d-w0)/w1,0,1); t=t*t*(3-2*t); h=np.where(d<w0+w1,q[i]*(1-t)+np.maximum(h,q[i])*t,h)
        if name=='near': print('real height in yard',np.percentile(h[[[Polygon(YARD).contains(Point(a,b)) for a,b in zip(r,w)] for r,w in zip(X,Z)]],[5,25,50,75,95]))
        dist=np.array([[FLAT.distance(Point(a,b)) if abs(a)<2200 and abs(b)<1200 else 1e4 for a,b in zip(r,w)] for r,w in zip(X,Z)]); m0,m1={20:(30,40),8:(12,22),5:(7.5,20)}[s]; t=np.clip((dist-m0)/m1,0,1); t=t*t*(3-2*t); h=h*t
    if H:
        pc=LV[2] if s<20 else LV[list(H).index(list(H)[-1])]; e=np.minimum(np.minimum(np.arange(n),np.arange(n)[::-1])[None],np.minimum(np.arange(n),np.arange(n)[::-1])[:,None])/8; e=np.clip(e,0,1); h=h*e+bil(H[pc[0]],pc[1],pc[2],pc[4],X,Z)*(1-e)
    H[name]=h
    m={8:192,5:48}.get(s,640); ts=(n-1)*s/m; XX,ZZ=mesh(cx,cz,m,ts); cl=wg(*ll(XX,ZZ),0)
    code=np.zeros(cl.shape,np.uint8)
    for k,v in {10:1,20:2,30:2,40:3,50:4,60:5,70:5,80:6,90:2,95:1,100:2}.items(): code[cl==k]=v
    q=np.round(h*5).astype(np.int32); print(name,h.min(),h.max(),'classes',np.bincount(code.ravel()))
    pd=q.copy(); pd[:,1:]-=q[:,:-1]; pd[1:,0]-=q[:-1,0]
    out[name]=dict(cx=cx,cz=cz,n=n,s=s,m=m,h=pd.astype('<i2').tobytes(),c=code.tobytes())
np.savez(D+'H.npz',**H)
# vectors in the near square
B=box(-3190,-3190,3190,3190); hb=(-3190,-3190,3190,3190)
old=arr('HOUSES')+arr('NEW'); oc=[Polygon(p).buffer(0).representative_point() for p in old]
from shapely.strtree import STRtree
ot=STRtree([Polygon(p).buffer(2) for p in old]); clear=unary_union([Polygon(YARD),CLEAR]); rec=[]
for f in ov('building'):
    p=poly(shape(f['geometry'])); a=p.area; c=p.centroid
    if a<32 or not B.contains(c) or clear.contains(c) or len(ot.query(p,predicate='intersects')): continue
    r=np.array(p.minimum_rotated_rectangle.exterior.coords); e1,e2=r[1]-r[0],r[2]-r[1]; w,d=np.hypot(*e1),np.hypot(*e2); g=e1 if w>=d else e2; w,d=max(w,d),min(w,d); k=math.sqrt(a/(w*d)); rec.append((round(c.x),round(c.y),round(w*k*10),round(d*k*10),round(math.atan2(-g[1],g[0])*1000)))
print('more houses',len(rec))
roads=[]; RW={'primary':8,'secondary':7.5,'tertiary':6.5,'residential':5.5,'unclassified':5,'living_street':5,'track':2.5}
for f in ov('segment'):
    p=f['properties']; w=RW.get(p['class'])
    if p['subtype']!='road' or not w: continue
    g=line(shape(f['geometry'])).intersection(B).difference(Polygon(YARD))
    for q in (g.geoms if hasattr(g,'geoms') else [g]):
        if q.length>25: q=q.simplify(1.2 if w>3 else 3); roads.append([w]+[round(v) for c in q.coords for v in c])
print('roads',len(roads),sum(len(r)//2 for r in roads))
R2=[]
for f in ov('segment'):
    if f['properties']['subtype']=='rail' and f['properties']['class']in('standard_gauge','unknown'):
        g=line(shape(f['geometry'])).intersection(box(1690,-3190,3190,3190))
        for q in (g.geoms if hasattr(g,'geoms') else [g]):
            if q.length>60: R2.append([round(v) for c in q.simplify(1).coords for v in c])
wat=[]
for f in W:
    if 'Polygon' in f['geometry']['type'] and f['properties']['class'] in('river','reservoir','water','pond'):
        p=poly(shape(f['geometry'])).simplify(1.5).intersection(B)
        for q in (p.geoms if hasattr(p,'geoms') else [p]):
            if q.area>400: wat.append([int(f['properties']['class']=='river')]+[round(v) for c in q.exterior.coords[:-1] for v in c])
rp=unary_union([poly(shape(f['geometry'])).buffer(1) for f in W if f['properties']['class']=='river' and 'Polygon' in f['geometry']['type']]); gaps=bode.intersection(B).difference(rp)
bl=[[round(v) for c in q.simplify(2).coords for v in c] for q in (gaps.geoms if hasattr(gaps,'geoms') else [gaps]) if q.length>5]
rock=[]
for f in ov('land'):
    if f['properties']['class'] in('bare_rock',) and 'Polygon' in f['geometry']['type']:
        p=poly(shape(f['geometry'])).simplify(.7)
        if max(map(abs,p.bounds))<5200 and p.area>25: rock.append([round(v,1) for c in p.exterior.coords[:-1] for v in c])
print('rail2',len(R2),'water',len(wat),'gaps',len(bl),'rock',len(rock))
z=lambda b:base64.b64encode(zlib.compress(b,9)).decode()
houses=z(np.array(rec,'<i2').tobytes())
j=lambda o:json.dumps(o,separators=(',',':'))
s="// Baked by terrain-bake/bake.py. Heights: laser-scan ground model (DGM1) of LVermGeo Sachsen-Anhalt and its neighbours, via Mapterhorn. Land cover: ESA WorldCover 2021.\n// Buildings, roads, water, rock: OpenStreetMap contributors (ODbL) via Overture Maps.\n// Heights are in 0.2 m steps above the works level (about 171 m above sea level), row-wise differences, deflate + base64.\nexport const LEVELS = ["
s+=','.join("{name:'%s',cx:%d,cz:%d,n:%d,s:%d,m:%d,h:'%s',c:'%s'}"%(k,v['cx'],v['cz'],v['n'],v['s'],v['m'],z(v['h']),z(v['c'])) for k,v in out.items())
s+=f"];\nexport const MORE = '{houses}';\nexport const ROADS = {j(roads)};\nexport const RAILS2 = {j(R2)};\nexport const WATERS = {j(wat)};\nexport const BODEGAP = {j(bl)};\nexport const ROCKS = {j(rock)};\n"
open(OUT,'w').write(s); print('size',len(s))
for k,(la,lo) in {'Hexentanzplatz':(51.7328,11.0252),'Rosstrappe':(51.7355,11.0170),'Berghotel R':(51.7399,11.02),'Brocken':(51.7991,10.6156),'Königstein':(51.7577,11.0830),'Viktorshöhe':(51.6836,11.0689),'cam85':ll(-593,245)[::-1],'cam94':ll(-641,102)[::-1],'cam30':ll(-189,749)[::-1],'petri':(51.74346,11.03094)}.items():
    x,zz=xz(lo,la); L=[l for l in LV if abs(x-l[1])<(l[3]-1)*l[4]/2 and abs(zz-l[2])<(l[3]-1)*l[4]/2][-1]; print(k,'laser',round(float(laser('mid',np.array([lo]),np.array([la]))[0])),round(float(x)),round(float(zz)),L[0],round(float(bil(H[L[0]],L[1],L[2],L[4],np.array([x]),np.array([zz]))[0]+Y0)))

for n,(x,zz) in {'park centre':(45,193),'St. Petri':(39,292),'water tower':(128,293),'Zehnpfund':(212,160),'Herz-Jesu':(-88,128),'chapel':(-113,103),'Bodetal stn':(-62,190),'path':(-40,120),'station':(194,67),'forecourt S':(194,84),'museum':(-76,69),'admin':(-31,63),'z95':(150,95),'z105':(150,105),'z115':(150,115)}.items():
    L=[l for l in LV if abs(x-l[1])<=(l[3]-1)*l[4]/2 and abs(zz-l[2])<=(l[3]-1)*l[4]/2][-1]; print(n,(x,zz),L[0],'model %.1f laser %.1f'%(bil(H[L[0]],L[1],L[2],L[4],np.array([x]),np.array([zz]))[0],laser('near',*[np.array([v]) for v in ll(np.float64(x),np.float64(zz))])[0]-Y0))
