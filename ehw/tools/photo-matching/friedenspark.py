exec(open('/tmp/w/near.py').read().split('for f in')[0])
sys=__import__('sys'); sys.path.insert(0,'/tmp/geo/v/lib/python3/site-packages')
from shapely.geometry import shape,Polygon,LineString,Point
from shapely.ops import transform
L=lambda n:json.load(open(f'/tmp/geo/{n}.geojson'))['features']
def W(g):
    return transform(lambda x,y,z=None:tuple(zip(*[xz(a,b) for a,b in zip(x,y)])) if hasattr(x,'__iter__') else xz(x,y),shape(g))
P=[W(F['geometry']) for F in L('land_use') if F['properties']['names']=='Friedenspark'][0]
R=lambda c:[[round(a,1),round(b,1)] for a,b in c]
out={'park':R(P.simplify(.5).exterior.coords)[:-1],'paths':[],'trees':[],'benches':[],'ped':[]}
print('area',round(P.area),'n',len(out['park']))
Q=P.buffer(6)
for F in L('segment'):
    g=W(F['geometry']); c=F['properties']['class']
    if g.intersects(P): print('seg',c,F['properties']['names'],round(g.intersection(P).length),R(g.coords)[:3])
    if c in('footway','path','steps','service','living_street','pedestrian','track') and g.intersects(P):
        k=g.intersection(Q)
        for l in getattr(k,'geoms',[k]):
            if l.length>3: out['paths'].append([c,R(l.simplify(.3).coords)])
for F in L('land'):
    g=W(F['geometry'])
    if F['properties']['class']=='tree' and g.within(Q): out['trees'].append(R(g.coords)[0])
for n in('infrastructure','place','water','land_use','building','land'):
  for F in L(n):
    g=W(F['geometry']); p=F['properties']
    if p.get('class')=='tree' or not g.intersects(Q): continue
    if p.get('class')=='bench': out['benches'].append(R(g.centroid.coords)[0]); continue
    if n in('building',): print(n,p.get('names'),round(g.area),R(g.centroid.coords)); continue
    print(n,g.geom_type,p.get('names'),p.get('subtype'),p.get('class'),R(g.centroid.coords),round(g.area))
print({k:len(v) for k,v in out.items()})
json.dump(out,open('/tmp/w/park.json','w'))
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
f,a=plt.subplots(figsize=(10,10)); a.plot(*zip(*out['park'],out['park'][0]),'g')
for c,l in out['paths']: a.plot(*zip(*l),label=c)
a.plot(*zip(*out['trees']),'g^'); a.plot(*zip(*out['benches']),'rs',ms=4); a.invert_yaxis(); a.set_aspect('equal'); a.grid(); f.savefig('/tmp/w/park.png',dpi=80)
print('----')
for F in L('building'):
    if F['properties']['names'] in ('St. Petri','Wasserturm Thale','Kultur- und Begegnungszentrum') : g=W(F['geometry']); print(F['properties'],R(g.simplify(.6).exterior.coords))
    elif W(F['geometry']).intersects(Q): g=W(F['geometry']); print('b',R(g.exterior.coords))
for F in L('infrastructure')+L('land_use')+L('segment')+L('water'):
    g=W(F['geometry'])
    if F['properties']['class'] in('bell_tower',) or F['properties']['names'] and 'Kaffeeloch' in F['properties']['names'] or F['properties']['class'] in('stream','retaining_wall') and g.distance(P)<30: print(F['properties']['class'],R(g.exterior.coords if g.geom_type=='Polygon' else g.coords))
