# Turns mapped streets and their measured widths into surfaces for ehw/site/streets.js. Usage: python bake.py <data folder>
# <data folder>: segment.geojson, infrastructure.geojson, building.geojson (README.md), widths.json (measure.py)
import sys,os,json,math,base64,zlib,re,numpy as np
from collections import defaultdict
from pyproj import Transformer
from scipy.ndimage import median_filter,uniform_filter1d
from shapely.geometry import shape,Polygon,LineString,Point,box
from shapely import line_merge,set_precision
from shapely.ops import unary_union
from multiprocessing import Pool
from shapely.strtree import STRtree
D=sys.argv[1]+'/'; HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../../site/streets/'
LON,LAT=11.028333,51.745556; KX=111320*math.cos(math.radians(LAT)); KY=111240; C,S=math.cos(math.pi/6),math.sin(math.pi/6)
def xz(lo,la): e=(np.asarray(lo)-LON)*KX; n=(np.asarray(la)-LAT)*KY; return np.column_stack([e*C+n*S,e*S-n*C])
B=Transformer.from_crs(25832,4326,always_xy=True); parts=lambda g:[] if g.is_empty else list(g.geoms) if hasattr(g,'geoms') else [g]
T,CELL=3200,160 # squares as in areas.js, and pieces inside them
CLASSES={'secondary':(6.5,3.2),'tertiary':(6,3),'unclassified':(5,2.6),'residential':(5,2.6),'living_street':(4.6,2.4),'service':(3.4,1.8)} # width without a measurement, half of it at the ends
TOWN={'secondary','tertiary','residential','unclassified'} # can have footways, lamps
# The works yard has its own roads in the past (life.js) and a file of its own for today (yard.js); friedensbruecke.js draws the junction and the roundabout at the bridge
YARD=Polygon([[-158,58],[-150,-60],[-112,-150],[-60,-235],[15,-330],[110,-440],[230,-470],[400,-432],[490,-345],[480,-240],[405,-130],[400,5],[150,12],[22,56],[-50,95],[-96,90]])
PUBLIC={'Walther-Rathenau-Straße','An der Hütte'} # across the corner of the yard between the Bode and the church, and up to the works. Both are on the state's aerial photo of 1953 too, so they are streets for all years and not works roads
src=open(HERE+'/../../site/friedensbruecke.js').read(); pick=lambda n:json.loads(re.search(r'\b'+n+r' = (\[\[.*?\]\])[,;]',src)[1])
CROSS=unary_union([Polygon(pick('NORTH')).buffer(0),Polygon(pick('SOUTH')).buffer(0),Point(592.3,-291.3).buffer(13.6)]) # its carriageways on the land: footways lead around them
DECK=unary_union([Polygon(pick('WEST')+pick('EAST')[::-1]).buffer(.05),*[Polygon(w).buffer(.05) for w in json.loads(re.search(r'\bwalks = (\[\[\[.*?\]\]\]);',src)[1])]]) # has footways of its own
PEACE=unary_union([Polygon(pick('NORTH')).buffer(0),Polygon(pick('SOUTH')).buffer(0),Polygon(pick('KERB_W')+pick('KERB_E')[::-1]).buffer(3),Point(592.3,-291.3).buffer(13.6)])

AREA=[tuple(map(int,f[:-3].replace('town_','').split('_'))) for f in os.listdir(HERE+'/../../site/areas') if re.match(r'(town_)?-?\d+_-?\d+\.js$',f)] # the squares of the wider town
W=json.load(open(D+'widths.json')); by=defaultdict(list); parks=[]; houses=[]
for e in W:
    e['p']=xz(*B.transform(*np.array(e['line']).T)); e['o']=None
    if e['l']:
        q=np.array(e['q']).reshape(2,-1); o=np.array([e['l'],e['r']]); o[q<2]=np.nan; e['o']=o # weak finds do not count
        v=np.sum(o,0); v=v[~np.isnan(v)].tolist(); by[e['name'],e['class']]+=v; by[e['class']]+=v if e['class']!='service' else []
YARD=YARD.difference(unary_union([LineString(e['p']).buffer(9) for e in W if e['name'] in PUBLIC])); OUTSIDE=YARD.union(PEACE)
def usual(e):
    if e['class']=='service': return CLASSES['service'][0]
    a,b=by[e['name'],e['class']],by[e['class']]; return float(np.median(a if e['name'] and len(a)>8 else b if len(b)>50 else [CLASSES[e['class']][0]]))
ring=lambda c:Polygon(xz(*np.array(c)[:,:2].T)).buffer(0)
for f in json.load(open(D+'building.geojson'))['features']:
    g=f['geometry']; houses+=[ring(p[0]) for p in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates'] if g['type']=='MultiPolygon' else [])]
for f in json.load(open(D+'infrastructure.geojson'))['features']:
    if f['properties']['class']=='parking' and f['geometry']['type']=='Polygon': parks.append((ring(f['geometry']['coordinates'][0]),str(f['properties'].get('surface'))))
if 'yard' in sys.argv[2:]: parks=[p for p in parks if p[0].area<3e4] # the largest one in the yard is a dry meadow on the aerial photo, used when the others are full
def solid(g): g=set_precision(g if hasattr(g,'geom_type') else unary_union(g),.01); return unary_union([p for p in parts(g) if 'Polygon' in p.geom_type]) # areas only, on a grid of 1 cm, so that cutting them stays exact
HT,LT,PT=STRtree(houses),STRtree([LineString(e['p']) for e in W]),STRtree([p for p,_ in parks])
def band(u,v): # the strip between two lines, whole in tight bends too
    q=[Polygon([u[i],u[i+1],v[i+1],v[i]]) for i in range(len(u)-1)]; return unary_union([(h if h.is_valid else h.convex_hull).buffer(.02) for h in q])

WIDE,CORNER=1.8,16 # metres: width of a footway, and the longest piece that is added around a corner or across a gap between two footways
def runs(g,s,L): # where a footway runs along one side: holes of up to 28 m are closed, and it goes on to the end of the street if it comes within 16 m of it
    i=np.flatnonzero(g); g=g.copy()
    if not len(i): return g
    for a,b in zip(i,i[1:]):
        if b-a>1 and s[b]-s[a]<=28: g[a:b]=True
    if s[i[0]]<=16: g[:i[0]]=True
    if L-s[i[-1]]<=16: g[i[-1]:]=True
    return g
def join(F,road,free): # leads footways around the corners: pieces of the strip beside the carriageways whose two ends meet footways. road: carriageways, free: where nothing may be paved
    strip=solid(road.buffer(WIDE,quad_segs=6).difference(road.buffer(.01)).difference(F.buffer(.02)).difference(free)); near=F.buffer(.15); add=[]
    for p in parts(strip):
        if p.area<.3 or p.area>WIDE*CORNER: continue
        ends=[q for q in parts(p.intersection(near)) if q.area>.02]
        if len(ends)>1 or p.area<WIDE*2.5 and ends: add.append(p.buffer(.03)) # a short rest beside one footway only rounds off its end
    return solid([F,*add]) if add else F

def surfaces(sq,yard=False):
    road={'a':[],'s':[],'g':[]}; foot=[]; bridge=[]; mark=[]; lamps=[]; ends=defaultdict(list); wide=sq.buffer(40)
    for n in sorted(LT.query(wide,predicate='intersects')):
        e=W[n]; p=e['p']; line=LineString(p); L=line.length; c=e['class']; w=usual(e)/2; surf=e['surface'][0] if e['surface'] else 'paved'
        kind='s' if surf=='paving_stones' else 'g' if surf in('gravel','unpaved','dirt') else 'a'; at=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; s=np.unique(np.r_[np.arange(0,L,4),at,L]); on=lambda q:np.column_stack([np.interp(q,at,p[:,0]),np.interp(q,at,p[:,1])])
        off=np.full((2,len(s)),w)
        if e['l']:
            q=np.arange(len(e['l']))*4+2
            for k in(0,1):
                v=e['o'][k]; ok=~np.isnan(v)&((q>7)&(q<L-7)|(L<22)) # close to a junction the side street hides the edge
                if ok.sum()>1 or ok.any() and L<22: v=np.interp(q,q[ok],v[ok]); v=uniform_filter1d(median_filter(v,9,mode='nearest'),3,mode='nearest'); off[k]=np.interp(s,q,v)
        P=on(s); t=on(np.minimum(s+1,L))-on(np.maximum(s-1,0)); t/=np.hypot(*t.T)[:,None]+1e-9; left=np.column_stack([-t[:,1],t[:,0]]); a=P+left*off[0][:,None]; b=P-left*off[1][:,None]
        road[kind]+=[band(a,b),line.buffer(off.min(),cap_style='flat'),Point(p[0]).buffer(off[:,0].min()),Point(p[-1]).buffer(off[:,-1].min())]
        for k in(0,-1): ends[tuple(np.round(p[k],1))].append(c)
        for v,btw in e['flags']:
            if 'is_bridge' in v: u=btw or [0,1]; q=on(np.array(u)*L); bridge.append([*q[0],*q[1],float(np.median(off.sum(0))/2)+2.4])
        if c in('secondary','tertiary') and usual(e)>=5.4 and kind=='a': mark.append(LineString(P+left*((off[0]-off[1])/2)[:,None]))
        if c not in TOWN or kind=='g' or L<12: continue
        built=np.array([[len(HT.query(LineString([P[i]+left[i]*sg*2,P[i]+left[i]*sg*22]),predicate='intersects'))>0 for i in range(len(s))] for sg in(1,-1)]); town=uniform_filter1d(built.any(0).astype(float),15,mode='nearest')>.4
        for k,sg in((0,1),(1,-1)):
            g=built[k].astype(float) # a footway: paved and not green beside the kerb; where trees hide it, wherever houses stand
            if e['green']:
                x=np.array([np.nan if v is None else v[k] for v in e['green']]); ok=~np.isnan(x); q=np.arange(len(x))*4+2
                if ok.any(): g=(np.interp(s,q[ok],x[ok])<.045).astype(float)
            g=runs((median_filter(g,7,mode='nearest')>.5)&town,s,L); i=0
            while i<len(s):
                j=i
                while g[i] and j+1<len(s) and g[j+1]: j+=1
                if g[i] and s[j]-s[i]>9:
                    u=slice(i,j+1); foot.append(band(P[u]+left[u]*sg*(off[k][u]-.3)[:,None],P[u]+left[u]*sg*(off[k][u]+WIDE)[:,None])); lamps+=[(*(P[m]+left[m]*sg*(off[k][m]+.45)),math.atan2(-left[m][1]*sg,-left[m][0]*sg)) for m in range(i,j+1) if (m-i)%8==4 and k==n%2]
                i=j+1
    R={k:solid(v) for k,v in road.items()}; al=solid(list(R.values())); done=al.buffer(3.2,quad_segs=4).buffer(-3.2,quad_segs=4).union(al); R['a']=solid(R['a'].union(done.difference(al))) # rounded corners at junctions
    block=solid([houses[i] for i in HT.query(wide) if houses[i].area>12]); R['s']=solid(R['s'].difference(R['a'])); R['g']=solid(solid(R['g'].difference(R['a'])).difference(R['s'])); al=solid(list(R.values()))
    R['p']=solid(solid([parks[i][0] for i in PT.query(wide)]).difference(al)); al=solid(list(R.values())) # car parks
    cars=al if yard else al.union(CROSS); free=unary_union([block.buffer(.05),YARD if not yard else OUTSIDE,DECK,R['p'],*[Polygon(h) for p in parts(cars) for h in p.interiors if Polygon(h).area<150]]) # traffic islands get no footway
    F=join(solid(foot).difference(cars).difference(free).buffer(-.3).buffer(.3),cars,free).difference(cars)
    F=solid([p for p in parts(solid(F.buffer(.12,join_style='mitre').buffer(-.12,join_style='mitre')).difference(cars)) if p.area>WIDE*5]).intersection(sq); kerb=(cars.boundary or Point()).intersection(F.buffer(.15)).intersection(sq) # no crumbs
    for k in R: R[k]=solid(R[k].difference(OUTSIDE)).difference(block).intersection(sq)
    BUSY=unary_union([Point(k).buffer(7) for k,v in ends.items() if sum(c in('secondary','tertiary') for c in v)>2]).union(OUTSIDE); M=[g.difference(BUSY).intersection(sq) for g in mark]
    good=[]; near=F.buffer(.2)
    for x,y,a in lamps:
        if sq.contains(Point(x,y)) and not any(abs(x-q[0])+abs(y-q[1])<24 for q in good) and near.contains(Point(x,y)) and not al.contains(Point(x,y)): good.append((x,y,a))
    return R,F,kerb,M,good,[b for b in bridge if LineString([b[:2],b[2:4]]).buffer(8).intersects(sq)]

def pack(l): # rings or lines in decimetres from the middle of the square, as differences
    out=[]
    for rings in l:
        out.append(len(rings))
        for r in rings: d=np.vstack([r[0],np.diff(r,axis=0)]); out.append(len(r)); out+=d.ravel().tolist()
    return base64.b64encode(zlib.compress(np.array(out,'<i2').tobytes(),9)).decode()
def square(ij,yard=False): # in pieces of 800 m, which is much quicker than all at once. yard: only the works yard as it is today
    global OUTSIDE
    i,j=ij; OUTSIDE=PEACE.union(box(-900,-900,900,900).difference(YARD)) if yard else OUTSIDE; mid=np.array([(i+.5)*T,(j+.5)*T]); dm=lambda c:np.round((np.array(c)-mid)*10).astype(int); poly={k:[] for k in'asgpf'}; edge=[]; mid_=[]; lamps=[]; bridge=set(); sums=np.zeros(4)
    for u in range(2 if yard else 4):
        for v in range(1 if yard else 4):
            x0,z0=(u*800-800,-640) if yard else (i*T+u*800,j*T+v*800); R,F,kerb,M,l,b=surfaces(box(x0,z0,x0+800,z0+800),yard); lamps+=l; bridge|={tuple(round(q,1) for q in o) for o in b}; sums+=[sum(g.area for g in R.values()),F.area,kerb.length,sum(g.length for g in M)]
            for c in [box(x0+a*CELL,z0+b*CELL,x0+(a+1)*CELL,z0+(b+1)*CELL) for a in range(800//CELL) for b in range(800//CELL)]:
                for k,g in [*R.items(),('f',F)]: poly[k]+=[[dm(r.coords)[:-1] for r in [p.exterior,*[h for h in p.interiors if Polygon(h).area>1]]] for p in parts(g.intersection(c).simplify(.2 if k=='g' else .12)) if p.geom_type=='Polygon' and p.area>.8]
                q=[l for l in parts(kerb.intersection(c)) if l.geom_type=='LineString']
                if q: edge+=[[dm(l.simplify(.12).coords)] for l in parts(line_merge(unary_union(q))) if l.length>1]
            mid_+=[[dm(l.simplify(.1).coords)] for g in M for l in parts(g) if l.geom_type=='LineString' and l.length>3]
    if sums[0]<300: return None
    o={**{k:pack(v) for k,v in poly.items()},'k':pack(edge),'m':pack(mid_),'l':[round(v,k) for l in lamps for v,k in zip(l,(1,1,2))],'b':sorted(bridge)}
    t='export default '+json.dumps(o,separators=(',',':'))+';\n'; open(OUT+(f'{i}_{j}' if not yard else 'yard')+'.js','w').write(t); return f'{i}_{j}',len(t),*sums,len(lamps),len(bridge)
if __name__=='__main__' and len(sys.argv)>2: print(square((0,-1),True) if sys.argv[2]=='yard' else [square(tuple(map(int,k.split('_')))) for k in sys.argv[2:]]) # python bake.py <data folder> yard, or some squares only: -1_0 0_0
elif __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); [os.remove(OUT+f) for f in os.listdir(OUT) if f!='yard.js']
    with Pool(4) as P: r=[x for x in P.imap(square,sorted(set(AREA)),1) if x]
    a=np.array([x[1:] for x in r]); print(len(r),'squares',a[:,0].sum()//1024,'KB, largest',a[:,0].max()//1024); print('carriageway m2, footway m2, kerb m, centre line m, lamps, bridges',a[:,1:].sum(0).round())
    inside=[e for e in W if (math.floor(e['p'][0][0]/T),math.floor(e['p'][0][1]/T)) in set(AREA)]; L=[LineString(e['p']).length for e in inside]; print('streets',round(sum(L)/1000),'km, measured',round(sum(l*(~np.isnan(e['o']).any(0)).mean() for e,l in zip(inside,L) if e['l'])/1000),'km; without service roads',round(sum(l for e,l in zip(inside,L) if e['class']!='service')/1000),round(sum(l*(~np.isnan(e['o']).any(0)).mean() for e,l in zip(inside,L) if e['l'] and e['class']!='service')/1000))
    open(OUT+'squares.js','w').write('// Squares of 3.2 km with streets, written by tools/street-bake/bake.py\nexport default '+json.dumps([x[0] for x in r],separators=(',',':'))+';\n')
