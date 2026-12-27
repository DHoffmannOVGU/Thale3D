# Which land drains into the town without passing the Bode first? Priority flood on 5 m cells
import os; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/')
import numpy as np,json,heapq,numba as nb
f=np.load(D+'dgm.npz'); h=f['h']; E0,N0=int(f['e0']),int(f['n0']); k=5
z=h.reshape(1900,k,2100,k).min((1,3)).astype(np.float64)
@nb.njit
def pf(z):
    H,W=z.shape; rec=np.full((H,W),-1,np.int64); done=np.zeros((H,W),np.bool_); order=np.empty(H*W,np.int64); n=0; q=[(0.0,0)]; q.pop()
    for j in range(H):
        for i in range(W):
            if j in(0,H-1) or i in(0,W-1): heapq.heappush(q,(z[j,i],j*W+i)); done[j,i]=True
    while q:
        w,c=heapq.heappop(q); order[n]=c; n+=1; j,i=c//W,c%W
        for a in(-1,0,1):
            for b in(-1,0,1):
                y,x=j+a,i+b
                if 0<=y<H and 0<=x<W and not done[y,x]: done[y,x]=True; rec[y,x]=c; heapq.heappush(q,(max(z[y,x],w+1e-4),y*W+x))
    return rec,order[:n]
rec,order=pf(z)
import json
from rasterio.warp import transform
from shapely.geometry import shape
from shapely.ops import transform as tr
from rasterio.features import rasterize
from affine import Affine
T=Affine(k,0,E0,0,-k,N0+9500)
W=json.load(open(D+'water.geojson'))['features']
import pyproj
P=pyproj.Transformer.from_crs(4326,25832,always_xy=True).transform
bode=[tr(P,shape(f['geometry'])).buffer(9) for f in W if f['properties']['names']=='Bode']
B=rasterize([(g,1) for g in bode],(1900,2100),transform=T).astype(bool)
# core town box
tx0,tx1,ty0,ty1=[int(v) for v in ((638900-E0)/k,(642900-E0)/k,(N0+9500-5736500)/k,(N0+9500-5733500)/k)]
@nb.njit
def up(rec,order,B,x0,x1,y0,y1):
    H,W=rec.shape; m=np.zeros((H,W),np.uint8)   # 1 = drains into the town box, without passing the Bode first
    for c in order:
        j,i=c//W,c%W
        if y0<=j<y1 and x0<=i<x1: m[j,i]=2
        elif B[j,i]: m[j,i]=0
        else:
            r=rec[j,i]
            if r>=0 and m[r//W,r%W]: m[j,i]=1
    return m
@nb.njit
def acc(rec,order):
    H,W=rec.shape; a=np.ones(H*W)
    for q in range(len(order)-1,-1,-1):
        c=order[q]; r=rec[c//W,c%W]
        if r>=0: a[r]+=a[c]
    return a.reshape(H,W)
m=up(rec,order,B,tx0,tx1,ty0,ty1); A=acc(rec,order)
print('town box km2',(m==2).sum()*25/1e6,'upstream km2',(m==1).sum()*25/1e6); y,x=np.where(m); print('bbox E',E0+x.min()*k,E0+x.max()*k,'N',N0+9500-y.max()*k,N0+9500-y.min()*k)
np.savez(D+'catch.npz',m=m,A=A)
