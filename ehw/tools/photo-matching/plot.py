import json,math; import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
c,s=math.cos(math.pi/6),math.sin(math.pi/6)
def xf(p):
    e=(p[0]-11.028333)*111320*math.cos(math.radians(51.745556)); n=(p[1]-51.745556)*111240
    return (e*c+n*s, -(-e*s+n*c))
def lines(g):
    t=g['type']; k=g['coordinates']
    if t=='LineString': return [k]
    if t=='MultiLineString' or t=='Polygon': return k
    if t=='MultiPolygon': return [r for q in k for r in q]
    return []
fig,ax=plt.subplots(figsize=(17,11))
big=[]
for f in json.load(open('building.geojson'))['features']:
    for r in lines(f['geometry'])[:1]:
        P=[xf(p) for p in r]; a=abs(sum(P[i][0]*P[i-1][1]-P[i-1][0]*P[i][1] for i in range(len(P))))/2
        ax.fill(*zip(*P),color='#b55' if a>400 else '#caa'); x=sum(p[0] for p in P)/len(P); z=sum(p[1] for p in P)/len(P)
        if -350<x<900 and -550<z<350 and (a>400 or f['properties']['names']): big.append((round(x),round(z),round(a),f['properties']['names'],f['properties']['class'],[(round(p[0]),round(p[1])) for p in P])); ax.text(x,z,f"{round(x)},{round(z)}",fontsize=6)
for f in json.load(open('water.geojson'))['features']:
    for r in lines(f['geometry']): ax.plot(*zip(*[xf(p) for p in r]),color='b',lw=2)
    print('W',f['properties']['names'],f['properties']['class'],f['geometry']['type'])
rail=[]
for f in json.load(open('segment.geojson'))['features']:
    q=f['properties']
    for r in lines(f['geometry']):
        P=[xf(p) for p in r]; ax.plot(*zip(*P),color='k' if q['subtype']=='rail' else '#aaa',lw=1.6 if q['subtype']=='rail' else .7)
        if q['names'] and q['subtype']!='rail':
            m=P[len(P)//2]
            if -350<m[0]<900 and -550<m[1]<350: ax.text(*m,q['names'],fontsize=5,color='g',clip_on=True)
ax.set_xlim(-350,900); ax.set_ylim(350,-550); ax.set_aspect('equal'); ax.grid(alpha=.3); plt.tight_layout(); plt.savefig('map.png',dpi=90)
for b in sorted(big,key=lambda b:-b[2])[:45]: print(b[:5], b[5] if len(b[5])<14 else '..%d'%len(b[5]))
