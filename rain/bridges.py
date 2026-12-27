# Opens the ground under bridges: the laser-scan ground model squeezes narrow openings in dams, so roads and streams that pass under a mapped bridge get their mapped width back
import json,numpy as np,pyproj
from shapely.geometry import shape,LineString,Point
from shapely import transform as tr
from shapely.ops import substring
from shapely.strtree import STRtree
P=pyproj.Transformer.from_crs(4326,25832,always_xy=True); utm=lambda g:tr(g,lambda c:np.column_stack(P.transform(c[:,0],c[:,1])))
WID={'primary':8,'secondary':7.5,'tertiary':6.5,'residential':5.5,'unclassified':5,'living_street':5,'service':4,'track':3.5,'footway':2.5,'cycleway':3,'path':2.5,'standard_gauge':5,'river':18}
def burn(z,X0,Y1,R,D,box,log=True):
    bridges=[]; lines=[]
    for q in json.load(open(D+'segment.geojson'))['features']:
        p=q['properties']; g=shape(q['geometry'])
        if g.geom_type!='LineString': continue
        fl=(p.get('road_flags') or [])+(p.get('rail_flags') or []); g=utm(g); rail=p['subtype']=='rail'; L=g.length
        cut=[f.get('between') or [0,1] for f in fl if 'is_bridge' in (f.get('values') or [])]
        for a,b in cut: bridges.append((substring(g,a*L,b*L),p['names'] or p['class']))
        if not cut and not any('is_tunnel' in (f.get('values') or []) for f in fl): lines.append((g,WID.get(p['class'],3),p['names'] or p['class']))
    for q in json.load(open(D+'water.geojson'))['features']:
        g=shape(q['geometry'])
        if g.geom_type=='LineString' and not any(k=='tunnel' for k,_ in q['properties']['source_tags'] or []): lines.append((utm(g),WID.get(q['properties']['class'],4),q['properties']['names'] or 'stream'))
    T=STRtree([l[0] for l in lines]); out=z.copy(); H,W=z.shape; n=0
    at=lambda p,r:z[max(0,int((Y1-p.y-r)/R)):int((Y1-p.y+r)/R)+1,max(0,int((p.x-X0-r)/R)):int((p.x-X0+r)/R)+1].min()
    for b,nm in bridges:
        c=b.centroid
        if not(box[0]<c.x<box[1] and box[2]<c.y<box[3]) or b.length<2: continue
        for i in T.query(b,predicate='intersects'):
            g,w,ln=lines[i]; x=g.intersection(b); x=x.centroid
            if x.distance(Point(b.coords[0]))<.5 or x.distance(Point(b.coords[-1]))<.5: continue
            s=g.project(x); 
            for reach in(9,14,20,28):      # walk out until both sides are at the level of the passage
                p0,p1=g.interpolate(max(0,s-reach)),g.interpolate(min(g.length,s+reach)); a,e=at(p0,2),at(p1,2)
                if abs(a-e)<1.2: break
            sec=substring(g,max(0,s-reach),min(g.length,s+reach)); 
            if sec.length<4: continue
            m=sec.buffer(w/2,cap_style='flat').bounds; j0,j1,i0,i1=int((Y1-m[3])/R)-1,int((Y1-m[1])/R)+2,int((m[0]-X0)/R)-1,int((m[2]-X0)/R)+2
            if j0<0 or i0<0 or j1>H or i1>W: continue
            before=out[j0:j1,i0:i1].copy()
            for j in range(j0,j1):
                for k in range(i0,i1):
                    q=Point(X0+(k+.5)*R,Y1-(j+.5)*R)
                    if q.distance(sec)<=w/2: t=sec.project(q)/sec.length; out[j,k]=min(out[j,k],a+(e-a)*t)
            d=(before-out[j0:j1,i0:i1]); 
            if d.max()>.3: n+=1; log and d.max()>1 and print(f'{ln} under {nm}: {w} m wide, lowered by up to {d.max():.1f} m, at E{x.x:.0f} N{x.y:.0f}, floor {a:.1f} to {e:.1f}')
    print('openings widened:',n); return out
