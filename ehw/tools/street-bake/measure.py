# Carriageway and footway widths from the state's aerial photos: for every street a straightened strip per flight, then the
# offsets left and right of the mapped line where the colour of the carriageway ends.
import sys,json,re,glob,os,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
from shapely.geometry import LineString
from pyproj import Transformer
DATA,PHOTOS=sys.argv[1:3]; T=Transformer.from_crs(4326,25832,always_xy=True); cv2.setNumThreads(1)
KIND={'secondary':6.5,'tertiary':6,'unclassified':5,'residential':5,'living_street':4.6,'service':3.6}
W=np.arange(-9,9.01,.1); STEP=4; CARVE=1.2
def streets():
    out=[]
    for f in json.load(open(DATA+'/segment.geojson'))['features']:
        p=f['properties']; k=p['class']
        if k not in KIND or p.get('subclass') in('driveway','parking_aisle') or f['geometry']['type']!='LineString': continue
        g=LineString([T.transform(*q) for q in f['geometry']['coordinates']])
        if g.length>4: out.append((p,g))
    return out
TILES={}
for f in glob.glob(PHOTOS+'/*_rgb.jpg'):
    m=re.search(r'32(\d{3})(\d{4})_(\S+)_rgb',f); TILES.setdefault((int(m[1]),int(m[2])),[]).append((m[3],f))
def tile(key):
    E0,N0=key[0]*1000,key[1]*1000; S=streets(); jobs=[]
    for n,(p,g) in enumerate(S):
        x0,y0,x1,y1=g.bounds
        if x1<E0 or x0>E0+2000 or y1<N0 or y0>N0+2000: continue
        c=np.array(g.coords); at=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; on=lambda q:np.c_[np.interp(q,at,c[:,0]),np.interp(q,at,c[:,1])]
        s=np.arange(0,g.length,.4); P=on(s); t=on(np.minimum(s+1.5,at[-1]))-on(np.maximum(s-1.5,0)); t/=np.hypot(*t.T)[:,None]+1e-9
        X=P[:,0,None]+W*-t[:,1,None]; Y=P[:,1,None]+W*t[:,0,None]; ok=(P[:,0]>E0+10)&(P[:,0]<E0+1990)&(P[:,1]>N0+10)&(P[:,1]<N0+1990)
        if ok.any(): jobs.append((n,g.length,((X-E0)/.2-.5).astype(np.float32),((N0+2000-Y)/.2-.5).astype(np.float32),ok))
    acc={n:[] for n,*_ in jobs}
    for d,f in sorted(TILES[key]):
        if not jobs: break
        im=cv2.imread(f)
        for n,L,u,v,ok in jobs:
            c=cv2.remap(im,u,v,cv2.INTER_LINEAR).astype(np.float32)/255; lab=cv2.cvtColor(c,cv2.COLOR_BGR2LAB); green=2*c[...,1]-c[...,0]-c[...,2]
            row=[]
            for q in np.arange(STEP/2,max(L,STEP),STEP):
                i0,i1=int(max(0,(q-8)/.4)),int(min(len(ok),(q+8)/.4)+1)
                if not ok[min(len(ok)-1,int(q/.4))]: row.append(None); continue
                row.append((np.median(lab[i0:i1],0),np.median(green[i0:i1],0)))
            acc[n].append(row)
        del im
    out={}
    for n,rows in acc.items():
        m=len(rows[0]); sc=np.zeros((m,2,len(W))); cnt=np.zeros(m); gr=np.full((m,len(W)),np.nan); G=[[] for _ in range(m)]; hi=[[] for _ in range(m)]
        for row in rows:
            for i,x in enumerate(row):
                if x is None: continue
                P,g=x; mid=np.median(P[np.abs(W)<CARVE],0); D=np.linalg.norm(P-mid,axis=1); k=7; c=np.cumsum(np.r_[0,D]); 
                right=lambda j,a,b:(c[np.clip(j+b,0,len(W))]-c[np.clip(j+a,0,len(W))])/(b-a); j=np.arange(len(W)); up,lo=right(j,1,1+k),right(j,-k,0)
                if g[np.abs(W)<CARVE].mean()>.09: continue # a crown hides the street
                sc[i,1]+=np.clip(up-lo,-12,12); sc[i,0]+=np.clip(lo-up,-12,12); cnt[i]+=1; G[i].append(g); b=P[:,0]; r=np.abs(W)<1; o=(np.abs(W)>1.2)&(np.abs(W)<1.9); hi[i].append(float(b[r].max()-np.median(b[o])))
        out[n]=(sc,cnt,[None if not g else np.median(g,0).tolist() for g in G],hi)
    return out
def path(S,off,prior): # best offset along the street, changes cost
    m=len(S); w=len(off); C=S-1.1*np.abs(off-prior); pen=5*np.abs(off[:,None]-off[None])**.7; A=C[0].copy(); back=[]
    for i in range(1,m): q=A[None]-pen; b=q.argmax(1); back.append(b); A=q[np.arange(w),b]+C[i]
    j=int(A.argmax()); r=[j]
    for b in reversed(back): j=int(b[j]); r.append(j)
    return r[::-1]
if __name__=='__main__':
    S=streets(); M={}
    with ProcessPoolExecutor(3) as ex:
        for o in ex.map(tile,TILES):
            for n,(sc,cnt,G,hi) in o.items():
                if n not in M: M[n]=[sc,cnt,G,hi]
                else: a=M[n]; new=(a[1]==0)&(cnt>0); a[0][new]=sc[new]; a[1][new]=cnt[new]; a[2]=[y if q else x for x,y,q in zip(a[2],G,new)]; a[3]=[y if q else x for x,y,q in zip(a[3],hi,new)]
    res=[]
    for n,(p,g) in enumerate(S):
        w0=KIND[p['class']]/2; e={'id':n,'class':p['class'],'name':p['names'],'surface':[r['value'] for r in p.get('road_surface') or []],'flags':[[r['values'],r['between']] for r in p.get('road_flags') or []],'osm':[r['value'] for r in p.get('width_rules') or []],'line':[[round(x,2),round(y,2)] for x,y in g.coords],'l':[],'r':[],'q':[],'green':[]}
        if n in M and M[n][1].any():
            sc,cnt,G,hi=M[n]; av=sc/np.maximum(cnt,1)[:,None,None]; side={}
            for k,sg in((0,-1),(1,1)):
                off=np.arange(1.3 if p['class']=='service' else 1.7,6.6,.1); j=np.round((sg*off+9)/.1).astype(int); s=av[:,k][:,j]; r=path(s,off,w0); side[k]=[float(off[x]) for x in r]; e['lr'[k]]=[round(v,1) for v in side[k]]; e['q'].append([round(float(s[i,x]),1) for i,x in enumerate(r)])
            e['n']=cnt.astype(int).tolist(); e['mark']=[round(float(np.median(h)),1) if h else 0 for h in hi]
            for i,g_ in enumerate(G): e['green'].append(None if g_ is None else [round(float(np.mean([g_[int(round((sg*(o+d)+9)/.1))] for d in(.4,.7,1,1.3,1.6) if o+d<9])),3) for sg,o in((-1,e['l'][i]),(1,e['r'][i]))])
        res.append(e)
    json.dump(res,open(DATA+'/widths.json','w')); k=[e for e in res if e['l']]; print(len(res),'streets',len(k),'seen')
    for c in KIND: a=np.concatenate([np.array(e['l'])+np.array(e['r']) for e in k if e['class']==c]); q=np.concatenate([np.min(e['q'],0) for e in k if e['class']==c]); print(c,len(a),'width',np.percentile(a,[10,50,90]).round(1),'score',np.percentile(q,[10,30,50,90]).round(1))
