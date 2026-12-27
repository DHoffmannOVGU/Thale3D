# Bakes the wider town of Thale into squares of 3.2 km that the page loads one by one. Usage: python bake.py <data folder> <old data folder>
# <data folder>: dgm_area.npz (fetch.py), wc_area.npz (fetch.py), ov/*.geojson (terrain-bake/ov.py with the box in README.md), gml/*.gz (LoD2 buildings)
# <old data folder>: H.npz, written by terrain-bake/bake.py
import sys,os,json,math,glob,gzip,base64,zlib,numpy as np
from multiprocessing import Pool
from lxml import etree
from pyproj import Transformer
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
from shapely.geometry import shape,Polygon,LineString,Point,box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import contains_xy
D=sys.argv[1]+'/'; OLD=sys.argv[2]+'/'; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../site/areas/')
LON,LAT=11.028333,51.745556; KX=111320*math.cos(math.radians(LAT)); KY=111240; C,S=math.cos(math.pi/6),math.sin(math.pi/6); Y0=171.0
def xz(lo,la): e=(np.asarray(lo)-LON)*KX; n=(np.asarray(la)-LAT)*KY; return e*C+n*S, e*S-n*C
def ll(x,z): e=x*C+z*S; n=x*S-z*C; return LON+e/KX, LAT+n/KY
T=3200; N=161; STEP=20; M=320 # square, height posts, distance between them, land cover cells
f=np.load(D+'dgm_area.npz'); A,tz,tx,ty,ts=f['a'],int(f['z']),int(f['x0']),int(f['y0']),int(f['s'])
def laser(x,z):
    lo,la=ll(x,z); n=2**tz; X=(lo+180)/360*n; Y=(1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n
    return map_coordinates(A,[(Y-ty)*ts-.5,(X-tx)*ts-.5],order=1,mode='nearest')-Y0
w=np.load(D+'wc_area.npz'); WC,wb=w['a'],w['b']
def world(x,z): lo,la=ll(x,z); return map_coordinates(WC,[(wb[3]-la)/(wb[3]-wb[1])*WC.shape[0]-.5,(lo-wb[0])/(wb[2]-wb[0])*WC.shape[1]-.5],order=0,mode='nearest')
mid=np.load(OLD+'H.npz')['mid']; bil=lambda X,Z:map_coordinates(mid,[Z/80+160,X/80+160],order=1,mode='nearest')
ov=lambda n:json.load(open(D+'ov/'+n+'.geojson'))['features']
line=lambda c:LineString(np.column_stack(xz(*np.array(c)[:,:2].T)))
ring=lambda c:np.column_stack(xz(*np.array(c)[:,:2].T))
def polys(g): return [Polygon(ring(p[0]),[ring(h) for h in p[1:]]).buffer(0) for p in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates'])]
parts=lambda g:[] if g.is_empty else list(g.geoms) if hasattr(g,'geoms') else [g]
z64=lambda b:base64.b64encode(zlib.compress(b,9)).decode(); js=lambda o:json.dumps(o,separators=(',',':'))
flat=lambda c:[round(v) for p in c for v in p]

# the town with all its villages
town=unary_union([p for f in ov('division_area') if f['properties']['names']=='Thale' and f['properties']['class']=='land' for p in polys(f['geometry'])]); print('town km2',town.area/1e6)
KEYS=[(i,j) for i in range(-4,3) for j in range(-4,3) if not(i in(-1,0) and j in(-1,0)) and box(i*T,j*T,i*T+T,j*T+T).intersection(town).area>.02*T*T]

# state survey buildings: roof faces with real heights
B='{http://www.opengis.net/citygml/building/1.0}';G='{http://www.opengis.net/gml}'
def read(f):
    tr=Transformer.from_crs(25832,4326,always_xy=True); out=[]
    for _,b in etree.iterparse(gzip.open(f),tag=B+'Building'):
        R={'RoofSurface':[],'GroundSurface':[]}
        for tag in R:
            for s in b.iter(B+tag):
                for p in s.iter(G+'Polygon'):
                    e=p.find(G+'exterior'); t=' '.join(x.text for x in e.iter(G+'posList')) or ' '.join(x.text for x in e.iter(G+'pos')); q=np.array(t.split(),float).reshape(-1,3)[:-1]
                    if len(q)>2: lo,la=tr.transform(q[:,0],q[:,1]); R[tag].append(np.column_stack([*xz(lo,la),q[:,2]]))
        if R['RoofSurface'] and R['GroundSurface']: out.append((b.get(G+'id'),b.findtext(B+'function') or '',R['RoofSurface'],R['GroundSurface']))
        b.clear()
    return out
def area(q): return abs(np.dot(q[:,0],np.roll(q[:,1],-1))-np.dot(q[:,1],np.roll(q[:,0],-1)))/2
def slope(q): n=np.cross(q[:-1]-q[0],q[1:]-q[0]).sum(0); return math.degrees(math.acos(min(1,abs(n[2])/(np.linalg.norm(n)+1e-9))))
KIND=lambda fn,a:3 if fn.split('_')[-1] in('3041','3042') else 1 if a<42 or fn.split('_')[-1] in('1313','2463') else 2 if a>420 else 0 # church, shed or garage, large, house
def rect(P): # turned rectangle of the same area: x, z, width, depth, turn
    r=np.array(P.minimum_rotated_rectangle.exterior.coords); e1,e2=r[1]-r[0],r[2]-r[1]; a,b=np.hypot(*e1),np.hypot(*e2); g=e1 if a>=b else e2; a,b=max(a,b),min(a,b); k=math.sqrt(P.area/(a*b)); c=P.centroid; return c.x,c.y,a*k,b*k,math.atan2(-g[1],g[0])
def simple(q): # drops points on straight edges
    k=[]; n=len(q)
    for i in range(n):
        a,b,c=q[i-1],q[i],q[(i+1)%n]; u,v=b-a,c-b
        if np.linalg.norm(np.cross(u,v))>.12*max(np.linalg.norm(c-a),.1): k.append(b)
    return np.array(k) if len(k)>2 else q
def dam(p,lake): # gravity dam: points along its crest (water side) and its foot, and the height of the crest
    q=np.array(p.exterior.coords); y=np.percentile(laser(q[:,0],q[:,1]),97); m=np.array(p.minimum_rotated_rectangle.exterior.coords); a,b=m[1]-m[0],m[2]-m[1]
    if np.hypot(*a)<np.hypot(*b): m=m[1:]; a,b=b,-a
    out=[round(float(y),1)]
    for t in np.linspace(.01,.99,25):
        c=LineString([m[0]+a*t-b,m[0]+a*t+b*2]).intersection(p)
        if c.is_empty: continue
        c=np.array([c.bounds[:2],c.bounds[2:]]) if c.geom_type!='LineString' else np.array(c.coords); out+=[round(float(v),1) for k in sorted([c[0],c[-1]],key=lambda k:lake.distance(Point(k))) for v in k]
    return out
def main():
    with Pool(4) as p: raw=sum(p.map(read,sorted(glob.glob(D+'gml/*.gz')),chunksize=1),[])
    seen=set(); H=[]
    for i,fn,roofs,ground in raw:
        if i in seen: continue
        seen.add(i); a=sum(area(q) for q in ground); 
        if a<9: continue
        P=unary_union([Polygon(q[:,:2]).buffer(.05) for q in ground if area(q)>.5]); P=max(parts(P),key=lambda q:q.area)
        y=np.average([q[:,2].mean() for q in ground],weights=[area(q)+.01 for q in ground]); H.append((P,KIND(fn,a),[simple(q-[0,0,y]) for q in roofs if area(q)>.3]))
    print('survey buildings',len(H)); tree=STRtree([h[0] for h in H]); extra=0; box_=box(-12800,-12800,9600,9600)
    for f in ov('building'):
        for P in polys(f['geometry']):
            if P.area<20 or P.geom_type!='Polygon' or not box_.contains(P) or len(tree.query(P,predicate='intersects')): continue
            x,zz,a,b,t=rect(P); e=2.5 if P.area<42 else 4.8; r=e+min(b*.42,5); c,s=math.cos(t),-math.sin(t); q=lambda u,v,h:[x+u*a/2*c-v*b/2*s,zz+u*a/2*s+v*b/2*c,h] # outline mapped, height and gable roof assumed
            H.append((P,KIND('',P.area),[np.array([q(-1,-1,e),q(1,-1,e),q(1,0,r),q(-1,0,r)]),np.array([q(-1,1,e),q(1,1,e),q(1,0,r),q(-1,0,r)])] if P.area<420 else [np.array([[*v,6.] for v in np.array(P.exterior.coords)[:-1]])])); extra+=1
    print('added from OpenStreetMap',extra)
    rn=np.random.default_rng(7); H=[H[i] for i in rn.permutation(len(H))] # random order: earlier years show only the first part of the list
    inner=town.buffer(250)
    key=lambda c:(math.floor(c.x/T),math.floor(c.y/T)); at={}
    for h in H:
        c=h[0].centroid; k=key(c)
        if k in KEYS or k==(0,0) and c.x>2150 and c.y>2350: at.setdefault(k,[]).append(h) # the second: Stecklenberg, which lies across the edge
    seg=ov('segment'); RW={'primary':8,'secondary':7.5,'tertiary':6.5,'residential':5.5,'unclassified':5,'living_street':5,'track':2.5}
    roads=[(RW[f['properties']['class']],line(f['geometry']['coordinates'])) for f in seg if f['properties']['subtype']=='road' and f['properties']['class'] in RW]
    rails=[line(f['geometry']['coordinates']) for f in seg if f['properties']['subtype']=='rail' and f['properties']['class'] in('standard_gauge','unknown')]
    W=ov('water'); lakes=[(int(f['properties']['class']=='river'),p) for f in W if 'Polygon' in f['geometry']['type'] and f['properties']['class'] in('river','reservoir','water','pond','lake') for p in polys(f['geometry'])]
    wet=unary_union([p.buffer(1) for r,p in lakes if r]); bode=[line(f['geometry']['coordinates']) for f in W if f['properties']['names']=='Bode' and f['geometry']['type']=='LineString']; brooks=[line(f['geometry']['coordinates']) for f in W if f['properties']['names'] and f['properties']['names']!='Bode' and f['properties']['class']=='stream']
    rock=[p for f in ov('land') if f['properties']['class']=='bare_rock' and 'Polygon' in f['geometry']['type'] for p in polys(f['geometry'])]
    lake=unary_union([p for f in W if f['properties']['names'] in('Rappbodestausee','Talsperre Wendefurth') and f['properties']['class']=='reservoir' for p in polys(f['geometry'])]); dams=[p for f in ov('infrastructure') if f['properties']['class']=='dam' and 'Polygon' in f['geometry']['type'] for p in polys(f['geometry']) if p.area>3000 and p.distance(lake)<30]; print('dams',len(dams))
    far=[]; total=0
    for k in [*KEYS,(0,0)]:
        i,j=k; x0,z0=i*T,j*T; B=box(x0,z0,x0+T,z0+T); near=k==(0,0); hs=at.get(k,[]); rec=[]; rows=[[],[]] # houses of the town, houses beyond its border: only as boxes
        for P,kind,faces in hs:
            c=P.centroid; own=inner.contains(c); r=[round((c.x-x0)*10),round((c.y-z0)*10),kind,len(faces)]
            for q in faces: r+=[len(q)]+[round(v*10) for p in q for v in (p[0]-c.x,p[1]-c.y,p[2])]
            if own: rec+=r
            if P.area>(45 if own else 80): x,zz,a,b,t=rect(P); e=min(q[:,2].min() for q in faces); top=np.average([q[:,2].max() for q in faces],weights=[area(q)+.1 for q in faces]); pitched=np.average([slope(q) for q in faces],weights=[area(q)+.1 for q in faces])>9; rows[not own]+=[round(x),round(zz),round(a*10),round(b*10),round(t*1000),round(max(2.2,e)*10),round(max(0,top-max(2.2,e))*10) if pitched else 0]
        assert max(map(abs,rec),default=0)<32768
        o=dict(b=z64(np.array(rec,'<i2').tobytes()))
        clip=lambda l,tol,least:[q.simplify(tol) for q in parts(l.intersection(B)) if q.geom_type=='LineString' and q.length>least]
        main_=[[w]+flat(q.coords) for w,l in roads if w>=6 and not near for q in clip(l,5,40)]
        if not near:
            v=np.arange(N)*STEP; X,Z=np.meshgrid(x0+v,z0+v); h=sum(laser(X+a,Z+b) for a in(-7.5,-2.5,2.5,7.5) for b in(-7.5,-2.5,2.5,7.5))/16
            P=[q for l in bode for q in parts(l.intersection(B.buffer(60)))] # river bed: lowest height across the stream
            pts=np.array([l.interpolate(s).coords[0] for l in P for s in np.arange(0,l.length,10)]) if P else np.zeros((0,2))
            if len(pts):
                t=np.linspace(0,2*np.pi,12,endpoint=False); low=np.min([laser(pts[:,0]+R*np.cos(a),pts[:,1]+R*np.sin(a)) for R in(0,4,8) for a in t],0); d,n=cKDTree(pts).query(np.column_stack([X.ravel(),Z.ravel()])); d=d.reshape(X.shape); u=np.clip((d-14)/22,0,1); u=u*u*(3-2*u); q=low[n.reshape(X.shape)]; h=np.where(d<36,np.minimum(h,q*(1-u)+h*u),h)
            e=np.clip((np.maximum(abs(X),abs(Z))-3200)/160,0,1); h=h*e+bil(X,Z)*(1-e) # joins the inner square, whose edge follows the coarse level
            q=np.round(h*5).astype(np.int32); pd=q.copy(); pd[:,1:]-=q[:,:-1]; pd[1:,0]-=q[:-1,0]
            c=(np.arange(M)+.5)*T/M; X,Z=np.meshgrid(x0+c,z0+c); cl=world(X,Z); code=np.zeros(cl.shape,np.uint8)
            for a,b in {10:1,20:2,30:2,40:3,50:4,60:5,70:5,80:6,90:2,95:1,100:2}.items(): code[cl==a]=b
            free=unary_union([l.intersection(B).buffer(w/2+3) for w,l in roads]+[l.intersection(B).buffer(6) for l in rails]+[l.intersection(B).buffer(11) for l in bode]+[p.intersection(B).buffer(3) for _,p in lakes]+[P.buffer(5) for P,*_ in hs]); code[(code==1)&contains_xy(free,X,Z)]=2 # no trees on roads, water and houses
            o.update(d=[dam(p,lake) for p in dams if B.contains(p.centroid)],h=z64(pd.astype('<i2').tobytes()),c=z64(code.tobytes()),r=[[w]+flat(q.coords) for w,l in roads for q in clip(l,1.2 if w>3 else 3,25)],t=[flat(q.coords) for l in rails for q in clip(l,1,30)],
                w=[[r]+flat(q.exterior.coords[:-1]) for r,p in lakes for q in parts(p.simplify(1.2).intersection(B)) if q.geom_type=='Polygon' and q.area>90],l=[[15]+flat(q.coords) for l in bode for q in parts(l.intersection(B).difference(wet)) if q.geom_type=='LineString' and q.length>4 for q in [q.simplify(2)]]+[[3]+flat(q.coords) for l in brooks for q in clip(l,2,60)],
                s=[[round(v,1) for p in q.exterior.coords[:-1] for v in p] for g in rock if B.contains(g.centroid) and g.area>25 for q in [g.simplify(.7)]])
        s='// Baked by area-bake/bake.py. Heights and buildings (LoD2): © GeoBasis-DE / LVermGeo ST. Land cover: ESA WorldCover 2021. Roads, water, rock: OpenStreetMap contributors (ODbL).\nexport default '+js(o)+';\n'
        open(f'{OUT}{i}_{j}.js','w').write(s); total+=len(s); river=[[15]+flat(q.simplify(5).coords) for l in bode if not near for q in parts(l.intersection(B)) if q.geom_type=='LineString' and q.length>20]
        far.append(dict(i=i,j=j,b=z64(np.array(rows[0],'<i2').tobytes()),o=z64(np.array(rows[1],'<i2').tobytes()),r=main_,l=river)); print(k,len(hs),'houses','boxes',len(rows[0])//7,len(rows[1])//7,len(rec)*2//1024,'KB raw, file',len(s)//1024,'KB','rock',len(o.get('s',[])),'water',len(o.get('w',[])))
    s='// Baked by area-bake/bake.py. The wider town from afar: main roads, river and larger houses as x, z, width, depth, turn, eaves, roof height. Buildings: © GeoBasis-DE / LVermGeo ST; roads, river: OpenStreetMap contributors (ODbL).\nexport default '+js(far)+';\n'; open(OUT+'far.js','w').write(s); print('far',len(s)//1024,'KB, all',(total+len(s))//1024,'KB')
if __name__=='__main__': main()
