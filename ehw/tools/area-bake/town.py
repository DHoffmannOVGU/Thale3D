# Gives the houses of Thale itself their surveyed heights and roofs. Usage: python town.py <data folder> <old data folder> (see README.md)
# Writes ehw/site/town-roofs.js (houses drawn from outlines, and eaves and roof height of the simple ones) and areas/town_<column>_<row>.js (roofs of the simple ones, loaded near the camera)
import subprocess
from bake import *
from surface import Surface,fit
# Seen by eye on the aerial photos of May 2026. gone: buildings of the map that no longer stand, or never were any (pools, yards, a pylon);
# new: built after the surface model of August 2024, so their height stays assumed
SEEN=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'photo-check.json')))
SITE=OUT+'../'
def main():
    J=json.loads(subprocess.run(['node','--input-type=module','-e',"const g=await import(process.argv[1]+'geo.js'),t=await import(process.argv[1]+'terrain-data.js');console.log(JSON.stringify({p:[...g.HOUSES,...g.NEW,...g.WESTSIDE,...g.CENTRE],river:g.RIVER,more:t.MORE}))",'file://'+os.path.abspath(SITE)+'/'],capture_output=True,text=True,check=True).stdout)
    with Pool(4) as p: raw=sum(p.map(read,sorted(glob.glob(D+'gml/*.gz')),chunksize=1),[])
    seen=set(); H=[]
    for i,fn,roofs,ground in raw:
        if i in seen: continue
        seen.add(i); a=sum(area(q) for q in ground)
        if a<9: continue
        P=max(parts(unary_union([Polygon(q[:,:2]).buffer(.05) for q in ground if area(q)>.5])),key=lambda q:q.area); c=P.centroid
        if max(abs(c.x),abs(c.y))>3300: continue
        y=np.average([q[:,2].mean() for q in ground],weights=[area(q)+.01 for q in ground]); H.append((P,KIND(fn,a),[simple(q-[0,0,y]) for q in roofs if area(q)>.3]))
    T_=STRtree([h[0] for h in H]); print('survey buildings near Thale',len(H)); used=set()
    def under(P): # survey buildings that mostly stand inside an outline, and the share of it they cover
        l=[int(k) for k in T_.query(P) if H[k][0].intersection(P).area>.45*H[k][0].area]; return l,sum(H[k][0].intersection(P).area for k in l)/max(P.area,1)
    def part_of(P): # the survey buildings that this outline is only a part of: the map often splits what the survey draws as one, or the other way round
        l=[(H[k][0].intersection(P).area/P.area,int(k)) for k in T_.query(P)]; return [k for a,k in l if a>.2] if sum(a for a,_ in l)>.6 else []
    def cut(P,l): # their roof faces, cut to the outline
        out=[]
        for q in (q for k in l for q in H[k][2]):
            (a,b,c),*_=np.linalg.lstsq(np.column_stack([q[:,:2]-q[0,:2],np.ones(len(q))]),q[:,2],rcond=None)
            for g in parts(Polygon(q[:,:2]).buffer(0).intersection(P)):
                if g.geom_type!='Polygon' or g.area<.5: continue
                r=np.array(g.exterior.coords)[:-1]; out.append(simple(np.column_stack([r,(r-q[0,:2])@[a,b]+c])))
        return out
    def size(l): # eaves, height of the roof above them
        F=[q for k in l for q in H[k][2]]; w=[area(q)+.1 for q in F]; top=np.average([q[:,2].max() for q in F],weights=w); low=np.average([q[:,2].min() for q in F],weights=w)
        return (low,top-low) if np.average([slope(q) for q in F],weights=w)>9 else (np.average([q[:,2].mean() for q in F],weights=w),0)
    top=Surface(D,ll); near={}; tally={}
    def note(k): tally[k]=tally.get(k,0)+1
    def measured(P,l): # a house without a match: its roof from the surface model where no survey building l stands, and those roofs cut to it. None: no data; []: gone
        c=P.centroid
        at=lambda k:any(math.hypot(c.x-x,c.y-z)<3 for x,z in SEEN[k])
        if at('gone'): note('gone'); return []
        if at('new'): note('new'); return None
        F=cut(P,l) if l else []; rest=P.difference(unary_union([H[k][0].buffer(.4) for k in l])).buffer(-.7).buffer(.7) if l else P; done=0
        for g in parts(rest):
            if g.area<max(9,.12*P.area): continue
            q=top.points(g)
            if q is None: note('no data' if not F else 'part'); return F or None
            n,lo,hi,err,f=fit(g,q)
            if hi<1.3: continue
            if err>1.2 or hi>5 and g.area<30 or lo<.8: note('unclear'); return F or None # mostly tree crowns
            F+=[simple(k) for k in f]; done+=1
        note('surface' if done else 'survey, in part' if F else 'gone'); done or F or print('no height above ground',round(c.x),round(c.y)); return F
    over=lambda P:[int(k) for k in T_.query(P) if H[k][0].intersection(P).area>max(4,.08*P.area)]
    # houses drawn from outlines (build.js town())
    rec=[]; own=[]; n=split=0; outl=[Polygon(p).buffer(0) for p in J['p']]
    for p,P in zip(J['p'],outl):
        l,cov=under(P); F=[q for k in l for q in H[k][2]]
        if cov<.5: l=part_of(P); F=cut(P,l); split+=len(F)>0
        if not F:
            F=measured(P,over(P))
            if F is None: continue
        else: n+=1
        used|=set(l); cx,cz=np.mean([q[0] for q in p]),np.mean([q[1] for q in p]); rec+=[*p[0],*p[1],len(F)]
        for q in F: rec+=[len(q)]+[round(v*10) for r in q for v in (r[0]-cx,r[1]-cz,r[2])]
    print('outlines',len(outl),'with survey roofs',n,'of them cut from a larger building',split)
    # simple houses (terrain.js outskirts()): same order as MORE; -1: not in the survey
    M_=np.frombuffer(zlib.decompress(base64.b64decode(J['more'])),'<i2').reshape(-1,5); hs=[]; m=0
    for x,z,w_,d_,t in M_:
        c,s=math.cos(t/1000),-math.sin(t/1000); w_,d_=w_/20,d_/20; P=Polygon([(x+u*w_*c-v*d_*s,z+u*w_*s+v*d_*c) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))]); l,cov=under(P.buffer(1))
        if cov<.5: l=part_of(P)
        if x>2150 and z>2350: hs+=[-1,-1]; continue
        if not l:
            l=over(P); F=measured(P,l)
            if F is None: hs+=[-1,-1]; continue
            if not F: hs+=[0,0]; continue
            w=[area(q)+.1 for q in F]; hi=np.average([q[:,2].max() for q in F],weights=w); lo=np.average([q[:,2].min() for q in F],weights=w); flat_=np.average([slope(q) for q in F],weights=w)<9; hs+=[round((hi+lo)*5) if flat_ else round(lo*10),0 if flat_ else round((hi-lo)*10)]
            own.append((P,F)); continue
        m+=1; e,r=size(l); hs+=[round(e*10),round(r*10)]
        near.setdefault((math.floor(x/T),math.floor(z/T)),set()).update(set(l)-used)
    print('simple houses',len(M_),'with survey heights',m); print('without a match',tally)
    for P,F in own: H.append((P,1 if P.area<42 else 2 if P.area>420 else 0,F)); near.setdefault((math.floor(P.centroid.x/T),math.floor(P.centroid.y/T)),set()).add(len(H)-1)
    all_=unary_union(outl); mm=set().union(*near.values()); lone=0
    for k,(P,kind,F) in enumerate(H): # sheds and garages that the simple houses leave out
        c=P.centroid; q=(math.floor(c.x/T),math.floor(c.y/T))
        if k in mm or k in used or P.area>60 or q not in near or c.x>2150 and c.y>2350 or -420<c.x<760 and -620<c.y<420 or P.distance(all_)<2: continue
        near[q].add(k); lone+=1
    print('sheds added',lone); head='// Baked by area-bake/town.py from the survey\'s 3D buildings (LoD2), simplified: © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0.\n'
    parts_=[f'{i}_{j}' for i,j in sorted(near) if near[i,j]]; s=head+'// ROOFS: first two corners of the outline as its key, faces, points in decimetres from the middle of the outline and the ground. HEIGHTS: eaves and roof of each house in MORE (terrain-data.js), decimetres; -1: unknown, 0: gone.\nexport const ROOFS = '+json.dumps(z64(np.array(rec,'<i2').tobytes()))+';\nexport const HEIGHTS = '+json.dumps(z64(np.array(hs,'<i2').tobytes()))+';\n// Squares with a file areas/town_<square>.js\nexport const PARTS = '+js(parts_)+';\n'; open(SITE+'town-roofs.js','w').write(s); print('town-roofs.js',len(s)//1024,'KB')
    for (i,j),l in sorted(near.items()):
        rec=[]
        for k in sorted(l):
            P,kind,F=H[k]; c=P.centroid; rec+=[round((c.x-i*T)*10),round((c.y-j*T)*10),kind,len(F)]
            for q in F: rec+=[len(q)]+[round(v*10) for p in q for v in (p[0]-c.x,p[1]-c.y,p[2])]
        rec=np.clip(rec,-32768,32767); s=head+'export default '+js(dict(b=z64(np.array(rec,'<i2').tobytes())))+';\n'; open(f'{OUT}town_{i}_{j}.js','w').write(s); print((i,j),len(l),'houses',len(s)//1024,'KB')
    e=np.array(hs).reshape(-1,2); e=e[e[:,0]>0]/10; print('eaves',np.percentile(e[:,0],[5,25,50,75,95]),'roof',np.percentile(e[:,1],[5,50,95]))
if __name__=='__main__': main()
