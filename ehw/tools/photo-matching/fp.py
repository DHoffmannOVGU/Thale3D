exec(open('/tmp/w/near.py').read().split('for f in')[0])
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
T={'zehn':(194,160,60),'admin':(-32,64,45),'hbf':(190,70,55),'museum':(-76,69,35),'church':(-86,124,35),'chapel':(-113,103,25),'long':(-98,24,70),'sheet':(88,-25,75),'petri':(39,292,28)}
f,ax=plt.subplots(3,3,figsize=(18,18)); ax=ax.flat
Bs=[]
for F in json.load(open('/tmp/geo/building.geojson'))['features']:
    G=F['geometry']; 
    if G['type']!='Polygon': continue
    Bs.append((F['properties']['names'],[xz(*c[:2]) for c in G['coordinates'][0]],len(G['coordinates'])))
for a,(n,(x,z,r)) in zip(ax,T.items()):
    for nm,P,k in Bs:
        cx=sum(p[0] for p in P)/len(P);cz=sum(p[1] for p in P)/len(P)
        if abs(cx-x)<r and abs(cz-z)<r:
            a.fill(*zip(*P),alpha=.3); a.plot(*zip(*P),'k.-',lw=.7)
            if abs(cx-x)<r*.5 and abs(cz-z)<r*.5: print(n,nm,k,[[round(p[0],1),round(p[1],1)] for p in P])
    a.set_xlim(x-r,x+r);a.set_ylim(z+r,z-r);a.set_aspect('equal');a.grid();a.set_title(n)
f.tight_layout();f.savefig('/tmp/w/fp.png',dpi=65)
