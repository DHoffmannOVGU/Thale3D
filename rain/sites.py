# Every place along the streams above the town where a dam could stand, tested with the same rules: python sites.py  writes data/rain/sites.npz
# Water that arrives: rain of the case "45 mm, normal soil" on the land above (flow directions by priority flood, 4 m cells).
import os,json,heapq,numpy as np,numba as nb,pyproj
from rasterio.features import rasterize
from affine import Affine
from shapely.geometry import shape
from shapely import transform
from scipy.ndimage import binary_dilation
import rainfall
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/'); K=4
HEIGHTS=[2,3,4,5,6]     # crest above the bed in m; higher dams would be large structures with rules of their own
REACH=130               # longest half of a dam in m
LEAST=2000              # m³ that must arrive
STEP=40                 # distance between tested places along a stream in m
FREE=.5                 # the lake stays this far below the crest
def load():
    f=np.load(D+'in2.npz'); H,W=f['z'].shape; q=lambda a:a.reshape(H//2,2,W//2,2)
    z=q(f['z']).mean((1,3)).astype('f8'); mask=q(f['mask']).all((1,3)); house=q(f['solid']).any((1,3)); X0,Y1=int(f['x0']),int(f['y1'])
    e=rainfall.eff(rainfall.series('100'),1).sum(0)*300; e=np.where(f['solid'],e[-1],e[f['cls']])*f['mask']; return z,mask,house,q(e).sum((1,3))*4,q(f['cls'])[:,0,:,0],X0,Y1
def layer(name,ok,shp,T,wide=0):
    P=pyproj.Transformer.from_crs(4326,25832,always_xy=True).transform; g=[transform(shape(q['geometry']),P,interleaved=False) for q in json.load(open(name))['features'] if ok(q['properties'])]
    g=[(a.buffer(wide) if wide else a,1) for a in g]; return rasterize(g,shp,transform=T,dtype='u1',all_touched=True)>0 if g else np.zeros(shp,bool)
@nb.njit(cache=True)
def flow(z,mask):
    H,W=z.shape; rec=np.full(H*W,-1,np.int64); done=np.zeros(H*W,np.bool_); order=np.empty(H*W,np.int64); n=0; q=[(0.,0)]; q.pop()
    for j in range(H):
        for i in range(W):
            c=j*W+i
            if not mask[j,i]: done[c]=True; continue
            if j in(0,H-1) or i in(0,W-1) or not(mask[j-1,i] and mask[j+1,i] and mask[j,i-1] and mask[j,i+1]): heapq.heappush(q,(z[j,i],c)); done[c]=True
    while q:
        w,c=heapq.heappop(q); order[n]=c; n+=1; j,i=c//W,c%W
        for a in(-1,0,1):
            for b in(-1,0,1):
                y,x=j+a,i+b
                if 0<=y<H and 0<=x<W and not done[y*W+x]: done[y*W+x]=True; rec[y*W+x]=c; heapq.heappush(q,(max(z[y,x],w+1e-4),y*W+x))
    return rec,order[:n]
@nb.njit(cache=True)
def gather(rec,order,v):
    a=v.copy()
    for k in range(len(order)-1,-1,-1):
        c=order[k]
        if rec[c]>=0: a[rec[c]]+=a[c]
    return a
@nb.njit(cache=True)
def places(rec,order,a,least,step):
    "cells along the streams, about step cells apart; the largest feeder carries the count on"
    d=np.zeros(len(a)); best=np.full(len(a),-1); out=[]
    for k in range(len(order)-1,-1,-1):
        c=order[k]; r=rec[c]
        if a[c]>=least and r>=0 and (best[r]<0 or a[c]>a[best[r]]): best[r]=c
    for k in range(len(order)-1,-1,-1):
        c=order[k]
        if a[c]<least: continue
        d[c]=d[best[c]]+1 if best[c]>=0 else 0
        if d[c]>=step: out.append(c); d[c]=0
    return np.array(out),best
def dam(z,j,i,h,top,ang):
    "cells of the dam line on both sides until the ground reaches the crest, and its cross-section areas; None when it does not close"
    out=[]; earth=0; ends=[]
    for s in(1,-1):
        for t in range(0 if s>0 else 1,int(REACH/K*2)+1):
            y,x=j+s*np.sin(ang)*t*.5,i+s*np.cos(ang)*t*.5; y,x=int(round(y)),int(round(x))
            if not(1<=y<z.shape[0]-1 and 1<=x<z.shape[1]-1): return None
            g=top-z[y,x]
            if g<=0: ends.append(t*.5*K); break
            if g>h+1: return None      # runs downhill, not across the valley
            earth+=(4*g+2.5*g*g)*K*.5; out.append((y,x))
        else: return None
    return earth,sum(ends),out
@nb.njit(cache=True)
def lake(z,mask,wall,s,level,stop,seen,tag,cells):
    H,W=z.shape; n=0; cells[n]=s; n+=1; seen[s]=tag; k=0
    while k<n:
        c=cells[k]; k+=1; j,i=c//W,c%W
        if j<1 or i<1 or j>=H-1 or i>=W-1 or not mask[j,i] or n>120000: return -1
        for e in(-W,W,-1,1):
            d=c+e
            if seen[d]!=tag and wall[d]!=tag and z[d//W,d%W]<level:
                if d==stop: return -1
                seen[d]=tag; cells[n]=d; n+=1
    return n
def search():
    z,mask,house,rain,cls,X0,Y1=load(); H,W=z.shape; T=Affine(K,0,X0,0,-K,Y1); rec,order=flow(z,mask); vin=gather(rec,order,rain.ravel()); pt,best=places(rec,order,vin,LEAST,STEP/K)
    road=layer(D+'segment.geojson',lambda p:p['subtype']=='rail' or p['class'] in('motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street'),(H,W),T,3)
    path=layer(D+'segment.geojson',lambda p:p['subtype']=='road' and p['class'] in('track','path','footway','service','cycleway','bridleway'),(H,W),T)
    P=os.environ.get('PROTECTED',''); nsg,ffh=[layer(P+n,lambda p:1,(H,W),T) if P else np.zeros((H,W),bool) for n in('naturschutzgebiete.geojson','ffh_gebiete.geojson')]
    keep=binary_dilation(house,iterations=3); print('places along streams',len(pt),'land',mask.sum()*K*K/1e6,'km²')
    seen=np.zeros(H*W,'i8'); wall=np.zeros(H*W,'i8'); cells=np.empty(130000,'i8'); tag=0; out=[]; state=np.zeros((len(pt),2)); why=dict(none=0,house=0,road=0,open=0)
    for n0,c in enumerate(pt):
        j,i=c//W,c%W; got=False; bad='open'
        up=c
        for _ in range(8): up=best[up] if best[up]>=0 else up
        dn=c
        for _ in range(8): dn=rec[dn] if rec[dn]>=0 else dn
        for h in HEIGHTS:
            bed=z[j-1:j+2,i-1:i+2].min(); top=bed+h; line=min((d for d in(dam(z,j,i,h,top,a) for a in np.arange(0,np.pi,np.pi/18)) if d),key=lambda d:d[0],default=None)
            if not line or not line[2]: continue
            tag+=1; earth,length,cl=line
            for y,x in cl: wall[[y*W+x,y*W+x+1,(y+1)*W+x]]=tag
            if wall[up]==tag: continue
            n=lake(z,mask,wall,up,top-FREE,dn,seen,tag,cells)
            if n<0: continue
            L=cells[:n]; vol=float((top-FREE-z.ravel()[L]).sum()*K*K); y=np.array([q[0]*W+q[1] for q in cl],dtype="i8"); al=np.r_[L,y]
            if keep.ravel()[al].any(): bad='house'; continue
            if road.ravel()[al].any(): bad='road' if bad!='house' else bad; continue
            got=True; out.append((c,X0+(i+.5)*K,Y1-(j+.5)*K,h,length,earth,vol,vin[c],n*K*K/1e4,(cls.ravel()[L]==4).mean(),path.ravel()[al].sum()*K,nsg.ravel()[al].mean(),ffh.ravel()[al].mean(),cl[0][1],cl[0][0],cl[-1][1],cl[-1][0]))
        if got: b=[min(o[6],max(0,o[7]-2500))/o[5] for o in out if o[0]==c]; state[n0]=1,max(b)
        else: why[bad]+=1; state[n0]=dict(house=-1,road=-2).get(bad,-3),0
    print('no site:',why,'places with a site',len({o[0] for o in out}),'variants',len(out)); np.savez(D+'sites.npz',s=np.array(out),pt=pt,state=state,vin=vin.reshape(H,W).astype('f4'),rec=rec); return np.array(out)
if __name__=='__main__': search()
