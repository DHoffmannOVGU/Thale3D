# Turns mapped streets into a road network for the cars of ehw/site/mini-traffic.js. Usage: python bake.py <data folder>
# <data folder>: segment.geojson and infrastructure.geojson, see README.md
import sys,os,json,math,re,zlib,base64,numpy as np
from collections import defaultdict
from shapely.geometry import LineString,Polygon,Point,box
from shapely.ops import unary_union
from shapely.strtree import STRtree
D=sys.argv[1]+'/'; HERE=os.path.dirname(os.path.abspath(__file__)); SITE=HERE+'/../../site/'
LON,LAT=11.028333,51.745556; KX=111320*math.cos(math.radians(LAT)); KY=111240; C,S=math.cos(math.pi/6),math.sin(math.pi/6)
def xz(p): e=(p[0]-LON)*KX; n=(p[1]-LAT)*KY; return (e*C+n*S,e*S-n*C)
CLASSES=['secondary','tertiary','unclassified','residential','living_street']; T=3200
squares=json.loads(re.search(r'export default (\[.*\])',open(SITE+'streets/squares.js').read())[1]); AREA=unary_union([box(i*T,j*T,i*T+T,j*T+T) for i,j in (map(int,q.split('_')) for q in squares)]).buffer(-20)
YARD=Polygon([[-158,58],[-150,-60],[-112,-150],[-60,-235],[15,-330],[110,-440],[230,-470],[400,-432],[490,-345],[480,-240],[405,-130],[400,5],[150,12],[22,56],[-50,95],[-96,90]]) # has its own roads

roads=[]
for f in json.load(open(D+'segment.geojson'))['features']:
    q=f['properties']; c={'primary':'secondary'}.get(q['class'],q['class'])
    if q['subtype']!='road' or c not in CLASSES: continue
    P=[xz(p) for p in f['geometry']['coordinates']]; L=LineString(P)
    if not AREA.contains(L) or YARD.contains(L.centroid): continue
    one=0
    for a in q['access_restrictions'] or []:
        w=a.get('when') or {}
        if a['access_type']=='denied' and not a.get('between') and not w.get('mode') and not w.get('using') and not w.get('during'): one={'backward':1,'forward':-1}.get(w.get('heading'),one)
    if one<0: P=P[::-1]
    roads.append(dict(c=CLASSES.index(c),one=abs(one),L=LineString(P),at=[(k['connector_id'],1-k['at'] if one<0 else k['at']) for k in q['connectors']]))
use=defaultdict(int)
for r in roads:
    for k,_ in r['at']: use[k]+=1
nodes={}; edges=[]
def node(k,p): return nodes.setdefault(k,(len(nodes),p))[0]
for r in roads: # cut at the connectors that another street shares
    L=r['L']; n=L.length; cuts=sorted((a,k) for k,a in r['at'] if use[k]>1 or a in(0,1))
    along=[L.project(Point(p)) for p in L.coords]; along[0],along[-1]=0,n
    for (a,k),(b,m) in zip(cuts,cuts[1:]):
        s,e=a*n,b*n
        if e-s<1: s,e=s,s+1
        g=[L.interpolate(s)]+[Point(p) for p,d in zip(L.coords,along) if s+.5<d<e-.5]+[L.interpolate(e)]; g=LineString(g).simplify(.25); edges.append([r['c'],r['one'],k,m,list(g.coords)])
# streets that only go on are joined again, so that fewer pieces remain
deg=defaultdict(list)
for i,e in enumerate(edges):
    for k in e[2:4]: deg[k].append(i)
for k,l in list(deg.items()):
    if len(l)!=2 or l[0]==l[1]: continue
    a,b=edges[l[0]],edges[l[1]]
    if a is None or b is None or a[0]!=b[0] or a[1]!=b[1]: continue
    if a[3]!=k and not a[1]: a[2],a[3],a[4]=a[3],a[2],a[4][::-1]
    if b[2]!=k and not b[1]: b[2],b[3],b[4]=b[3],b[2],b[4][::-1]
    if b[3]==k and a[2]==k: a,b,l=b,a,l[::-1]
    if a[3]!=k or b[2]!=k or a[2]==b[3] : continue
    a[4]=a[4]+b[4][1:]; a[3]=b[3]; edges[l[1]]=None; deg[b[3]]=[l[0] if i==l[1] else i for i in deg[b[3]]]
edges=[e for e in edges if e]
# the largest connected parts only: no car should circle in a yard
up={}; 
def top(k):
    while up.setdefault(k,k)!=k: k=up[k]
    return k
for e in edges: up[top(e[2])]=top(e[3])
size=defaultdict(float)
for e in edges: size[top(e[2])]+=LineString(e[4]).length
edges=[e for e in edges if size[top(e[2])]>1500]
# people walk in the middle of the footway that streets.js draws: its usual distance from the line of the street, on the side that has more of it
def footways():
    for f in os.listdir(SITE+'streets'):
        if f in('squares.js','yard.js'): continue
        i,j=map(int,f[:-3].split('_')); a=np.frombuffer(zlib.decompress(base64.b64decode(json.loads(open(SITE+'streets/'+f).read()[15:].rstrip(';\n'))['f'])),'<i2').tolist(); n=0
        while n<len(a):
            l=[]; k=a[n]; n+=1
            for _ in range(k): m=a[n]; l.append(np.cumsum(np.array(a[n+1:n+1+2*m]).reshape(-1,2),0)/10+[(i+.5)*T,(j+.5)*T]); n+=1+2*m
            if len(l[0])>2: yield Polygon(l[0],[h for h in l[1:] if len(h)>2]).buffer(0)
FOOT=list(footways()); FT=STRtree(FOOT)
def beside(P): # decimetres from the line, negative on the left, 0 without a footway along at least half of it
    L=LineString(P); best=(0,0)
    for sg in(1,-1):
        found=[]; q=np.arange(3,L.length-3,6)
        for s in q:
            p,t=L.interpolate(s),L.interpolate(s+.5); u,v=(t.x-p.x)/.5,(t.y-p.y)/.5; ray=LineString([(p.x-v*sg*1.5,p.y+u*sg*1.5),(p.x-v*sg*9,p.y+u*sg*9)]); w=[ray.intersection(FOOT[k]) for k in FT.query(ray,predicate='intersects')]; w=[g for g in w if g.length>.6]
            if w: found.append(min(p.distance(g.centroid) for g in w))
        if len(found)*2>=len(q) and len(found)>best[0]: best=(len(found),sg*min(120,round(float(np.median(found))*10)))
    return best[1]
out=[]
for c,one,a,b,P in edges:
    A,B=node(a,P[0]),node(b,P[-1]); x,z=nodes[a][1]; q=[round(x*10),round(z*10)]; d=[]
    for p in P[1:]:
        X,Z=round(p[0]*10),round(p[1]*10); n=max(1,math.ceil(max(abs(X-q[0]),abs(Z-q[1]))/32000))
        for i in range(1,n+1): u,v=round(q[0]+(X-q[0])/(n-i+1)),round(q[1]+(Z-q[1])/(n-i+1)); d+=[u-q[0],v-q[1]]; q=[u,v]
    out+=[c+8*one+(beside(P)+128)*16,A,B,len(d)//2]+d
pos=[v for k,(i,p) in sorted(nodes.items(),key=lambda t:t[1][0]) for q in p for v in divmod(round(q*10),100)]

# parked cars: rows of bays along the longest side of each mapped car park
rng=np.random.default_rng(27); park=[]
streets=unary_union([LineString(e[4]).buffer(3.6) for e in edges])
for f in json.load(open(D+'infrastructure.geojson'))['features']:
    if f['properties']['class']!='parking' or f['geometry']['type']!='Polygon': continue
    G=Polygon([xz(p) for p in f['geometry']['coordinates'][0]]).buffer(0)
    if G.is_empty or G.geom_type!='Polygon' or not AREA.contains(G) or G.intersects(YARD) or G.area<110: continue
    K=list(G.simplify(1).exterior.coords); a,b=max(zip(K,K[1:]),key=lambda e:math.dist(*e)); l=math.dist(a,b); u=((b[0]-a[0])/l,(b[1]-a[1])/l); n=(-u[1],u[0]); I=G.buffer(-.4)
    if not G.contains(Point((a[0]+b[0])/2+n[0]*.5,(a[1]+b[1])/2+n[1]*.5)): n=(-n[0],-n[1])
    full=rng.uniform(.3,.75); depth=max((p[0]-a[0])*n[0]+(p[1]-a[1])*n[1] for p in K); cols=[(p[0]-a[0])*u[0]+(p[1]-a[1])*u[1] for p in K]; row=0; w=2.9
    while w<depth: # two rows of 5 m share an aisle of 6 m
        for s in np.arange(min(cols)+1.6,max(cols),2.6):
            x,z=a[0]+u[0]*s+n[0]*w,a[1]+u[1]*s+n[1]*w; q=Polygon([(x+u[0]*i*1.1+n[0]*j*2.3,z+u[1]*i*1.1+n[1]*j*2.3) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))])
            if I.contains(q) and not streets.intersects(q) and rng.random()<full: t=math.atan2(n[1],n[0])+(math.pi if (row%2)^(rng.random()<.25) else 0); park.append((x,z,t%(2*math.pi)))
        w+=11 if row%2==0 else 5.1; row+=1
pk=[v for x,z,t in park for v in(round(x*2),round(z*2),round(t*1000))]
pack=lambda a:base64.b64encode(zlib.compress(np.array(a,'<i2').tobytes(),9)).decode()
with open(SITE+'mini-roads.js','w') as f: f.write('// Written by tools/traffic-bake/bake.py from OpenStreetMap: road network and places of parked cars\n'+'export default '+json.dumps(dict(n=pack(pos),e=pack(out),p=pack(pk)))+';\n')
print(len(nodes),'nodes',len(edges),'edges',round(sum(LineString(e[4]).length for e in edges)/1000),'km',len(park),'parked',os.path.getsize(SITE+'mini-roads.js')//1000,'kB', 'one-way',sum(e[1] for e in edges))
