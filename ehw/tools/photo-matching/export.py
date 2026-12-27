import json,runpy,io,contextlib,math
from shapely.geometry import Polygon,Point,LineString,shape
with contextlib.redirect_stdout(io.StringIO()): m=runpy.run_path('s/cam.py')
c,s=math.cos(math.pi/6),math.sin(math.pi/6)
def xf(p): e=(p[0]-11.028333)*111320*math.cos(math.radians(51.745556)); n=(p[1]-51.745556)*111240; return (e*c+n*s,-(-e*s+n*c))
R=lambda L:[[round(a),round(b)] for a,b in L]
print('works track 1985',[m['unproj'](m['p85'],q,1200,895) for q in ((292,488),(205,440),(165,385),(150,345),(110,325))])
Z=Polygon([(-158,58),(-150,-60),(-105,-170),(-20,-300),(110,-450),(230,-480),(400,-440),(490,-345),(480,-240),(405,-130),(400,5),(150,12),(20,56),(-50,95),(-96,90)])
houses=[];new=[]
for f in json.load(open('building.geojson'))['features']:
    g=shape(f['geometry']); g=max(g.geoms,key=lambda q:q.area) if g.geom_type=='MultiPolygon' else g
    P=Polygon([xf(p) for p in g.exterior.coords]).simplify(.8); n=f['properties']['names'] or ''
    if P.area<25 or P.is_empty: continue
    ce=P.centroid
    if any(k in n for k in ('Dampfmaschine','Thaletec','Hüttenmuseum','Bahnhof','Herz-Jesu')): continue
    if any(abs(ce.x-x)<14 and abs(ce.y-z)<14 for x,z in ((81,-35),(-88,25),(-109,-40),(-30,64),(258,-390),(366,-379),(418,-336),(210,158),(-164,-91),(206,40))): continue
    (new if Z.contains(ce) else houses).append(R(P.exterior.coords[:-1]))
river=None
for f in json.load(open('water.geojson'))['features']:
    if f['properties']['class']=='river' and 'Polygon' in f['geometry']['type']:
        g=shape(f['geometry']); g=max(g.geoms,key=lambda q:q.area) if g.geom_type=='MultiPolygon' else g; river=Polygon([xf(p) for p in g.exterior.coords]).simplify(1); print('river',river.bounds,len(river.exterior.coords))
rail=[]
for f in json.load(open('segment.geojson'))['features']:
    if f['properties']['subtype']=='rail':
        L=LineString([xf(p) for p in f['geometry']['coordinates']]).simplify(.5); q=f['properties']['class']; print('rail',q,round(L.length),R(L.coords)[:2],R(L.coords)[-1])
        if q in('standard_gauge','unknown',None) and L.length>20: rail.append(R(L.coords))
print(len(houses),len(new))
D=lambda o:json.dumps(o,separators=(',',':'))
open('/home/user/ehw/geo.js','w').write('// Outlines of today, in the works frame. © OpenStreetMap contributors (ODbL), via Overture Maps, December 2026.\nexport const HOUSES = '+D(houses)+';\nexport const NEW = '+D(new)+';\nexport const RIVER = '+D(R(river.exterior.coords[:-1]))+';\nexport const RAILS = '+D(rail)+';\n')
