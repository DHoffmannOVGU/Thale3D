"""Step 3: lays real module sizes on every roof face and calculates shade and yearly yield.

python roofs.py dom     two tiles in the centre: shade from the measured surface (DOM1), so trees count
python roofs.py lod2    all of Thale: shade from buildings and hills only

Modules of 1.134 x 1.762 m with 440 W, 0.3 m from the roof edge. Roofs under 8 degrees: 1 m from the edge, 10 degree
racks to the east and west, a fifth of the grid left free for lanes. Shade: horizon in 36 directions at up to 16 modules
per face. Hills up to 14 km come from DATA/dem/dgm_mid.npz (ehw/tools/terrain-bake/laser.py <DATA>/dem mid).
Not included: chimneys, windows, load limits, monuments.
"""
import os
import sys

DATA = os.path.expanduser(os.environ.get("ENERGY_DATA", "~/energy-data")) + "/"  # working folder, see energy/README.md
import pickle,sys,numpy as np,shapely,rasterio,time
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy.ndimage import map_coordinates
from multiprocessing import Pool
from pyproj import Transformer
S=pickle.load(open(DATA+'sun.pkl','rb')); W=S['W'].astype(np.float32); EL=np.radians(S['el']);AZ=np.radians(S['az'])
sv=np.stack([np.sin(AZ)*np.cos(EL),np.cos(AZ)*np.cos(EL),np.sin(EL)]) # e,n,up
R=[r for r in pickle.load(open(DATA+'roofs.pkl','rb'))]
MW,MH,KWP=1.134,1.762,.44
D=np.load(DATA+'dem/dgm_mid.npz'); DA=D['a'];dz,dx0,dy0,ds=int(D['z']),int(D['x0']),int(D['y0']),int(D['s'])
TR=Transformer.from_crs(25832,3857,always_xy=True)
def ground(e,n):
    x,y=TR.transform(e,n); C=20037508.342789244; px=((x+C)/(2*C)*2**dz-dx0)*ds-.5; py=((C-y)/(2*C)*2**dz-dy0)*ds-.5
    return map_coordinates(DA,[py,px],order=1,mode='nearest')
def pack(P,ins,maxoff=3):
    Q=P.buffer(-ins); best=None
    if Q.is_empty or Q.area<8: return np.zeros((0,2))
    x0,y0,x1,y1=Q.bounds; shapely.prepare(Q); nb=[0]
    k=1 if Q.area>1500 else maxoff
    for w,h in((MW,MH),(MH,MW)):
        for ox in range(k):
            for oy in range(k):
                X,Y=np.meshgrid(np.arange(x0+ox*w/k,x1-w+1e-6,w),np.arange(y0+oy*h/k,y1-h+1e-6,h))
                X=X.ravel();Y=Y.ravel()
                if not len(X): continue
                m=shapely.contains(Q,shapely.box(X,Y,X+w,Y+h))
                if best is None or m.sum()>len(best): best=np.c_[X[m]+w/2,Y[m]+h/2]
    return best if best is not None else np.zeros((0,2))
def face(f):
    A,t,a,rings=f; o=rings[0][0]; flat=t<8
    if flat:
        p=rings[0][:-1,:2]; d=np.diff(np.r_[p,p[:1]],axis=0); i=np.argmax((d**2).sum(1)); u=np.r_[d[i]/np.linalg.norm(d[i]),0]; v=np.array([-u[1],u[0],0]); 
    else:
        ar=np.radians(a); u=np.array([np.cos(ar),-np.sin(ar),0]); tr=np.radians(t); v=np.array([-np.sin(ar)*np.cos(tr),-np.cos(ar)*np.cos(tr),np.sin(tr)])
    pr=[np.c_[(r-o)@u,(r-o)@v] for r in rings]; P=shapely.make_valid(shapely.Polygon(pr[0],pr[1:]))
    c=pack(P,1. if flat else .3)
    n=np.cross(u,v); n=n if n[2]>0 else -n
    pts=o+c[:,:1]*u+c[:,1:]*v
    if flat: # keep lanes: 80 % of the grid
        pts=pts[np.arange(len(pts))%5!=4]; 
        ar=np.degrees(np.arctan2(u[0],u[1]))%180; ar=ar if 45<=ar<135 else (ar+90)%180; return pts,[(10.,(ar+90)%360 if False else ar),(10.,(ar+180)%360)]
    return pts,[(t,a)]
def tile(job):
    e0,n0,mode=job; buf=150; rng=np.random.default_rng(1)
    B=[(i,r) for i,r in enumerate(R) if r['faces'] and inside(r,e0,n0,0) and r['key'].startswith('15085330')]
    if not B: return []
    N=2000+2*buf; T=from_origin(e0-buf,n0+2000+buf,1,1); 
    near=[(i,j,f) for i,r in enumerate(R) if r['faces'] and inside(r,e0,n0,buf) for j,f in enumerate(r['faces'])]
    fid=rasterize([(shapely.Polygon(f[3][0][:,:2]),k+1) for k,(i,j,f) in enumerate(near) if len(f[3][0])>3],out_shape=(N,N),transform=T,dtype='int32') 
    E=e0-buf+.5+np.arange(N); No=n0+2000+buf-.5-np.arange(N); EE,NN=np.meshgrid(E,No)
    Z=ground(EE.ravel(),NN.ravel()).reshape(N,N).astype(np.float32)
    pl=np.zeros((len(near)+1,3)); 
    for k,(i,j,f) in enumerate(near):
        t,a=np.radians(f[1]),np.radians(f[2]); g=np.tan(t); o=f[3][0][0]; pl[k+1]=(g*np.sin(a),g*np.cos(a),o[2]+g*(np.sin(a)*(o[0]-e0)+np.cos(a)*(o[1]-n0)))
    m=fid>0; q=pl[fid[m]]; Z[m]=np.maximum(Z[m],q[:,2]-q[:,0]*(EE[m]-e0)-q[:,1]*(NN[m]-n0)) if mode!='dom' else Z[m]
    if mode=='dom':
        import glob
        for g in glob.glob(DATA+'height/*dom1/*.tif'):
            with rasterio.open(g) as r:
                b=r.bounds; a=r.read(1); ro=int(round((n0+2000+buf)-b.top)); co=int(round(b.left-(e0-buf)))
                r0,r1=max(0,ro),min(N,ro+2000); c0,c1=max(0,co),min(N,co+2000)
                if r1>r0 and c1>c0: s=a[r0-ro:r1-ro,c0-co:c1-co]; Z[r0:r1,c0:c1]=np.where(s>-999,s,Z[r0:r1,c0:c1])
    key={(i,j):k+1 for k,(i,j,f) in enumerate(near)}
    az36=np.radians(np.arange(5,360,10)); sa=np.sin(az36);ca=np.cos(az36)
    dn=np.r_[np.arange(2,30,1),np.arange(30,buf,3)].astype(float); far=np.geomspace(buf,14000,34)
    out=[]
    # far horizon per building
    cen=np.array([r['faces'][0][3][0][:,:2].mean(0) for i,r in B]); hz=np.array([min(f[3][0][:,2].min() for f in r['faces']) for i,r in B])
    fe=cen[:,0,None,None]+sa[None,:,None]*far; fn=cen[:,1,None,None]+ca[None,:,None]*far
    fh=((ground(fe.ravel(),fn.ravel()).reshape(fe.shape)-hz[:,None,None]-far**2/1.74e7*1)/far).max(2)
    for bi,(i,r) in enumerate(B):
        for j,f in enumerate(r['faces']):
            pts,ors=face(f)
            if len(pts)==0: continue
            n=len(pts); s=pts if n<=16 else pts[rng.choice(n,16,replace=False)]
            me=key.get((i,j),-1)
            x=s[:,0,None,None]+sa[None,:,None]*dn; y=s[:,1,None,None]+ca[None,:,None]*dn
            c=np.clip((x-(e0-buf)).astype(int),0,N-1); l=np.clip((n0+2000+buf-y).astype(int),0,N-1)
            H=(Z[l,c]-(s[:,2]+.15)[:,None,None])/dn; H=np.where(fid[l,c]==me,-9,H).max(2)
            H=np.maximum(H,fh[bi]); H=np.maximum(H,0) # tan of horizon, per point and azimuth
            ha=np.arctan(H); vis=EL[None,:]>ha[:,(S['az']//10).astype(int)]
            for t,a in ors:
                tr,ar=np.radians(t),np.radians(a); nn=np.array([np.sin(ar)*np.sin(tr),np.cos(ar)*np.sin(tr),np.cos(tr)])
                cs=np.maximum(nn@sv,0).astype(np.float32); beam=(vis*cs)@W.T; b0=cs@W.T
                # diffuse sky part of the tilted plane above the horizon
                th=np.radians(np.arange(2.5,90,5)); g=np.maximum(nn[2]*np.sin(th)[None]+(nn[0]*sa+nn[1]*ca)[:,None]*np.cos(th)[None],0)*np.cos(th)
                d=(g[None]*(th[None,None]>ha[:,:,None])).sum((1,2))*np.radians(5)*np.radians(10)/np.pi; d0=(1+np.cos(tr))/2
                gr=.2*(1-np.cos(tr))/2*S['ghi']
                poa=(beam+d[:,None]*S['iso']+gr).mean(0); p0=b0+d0*S['iso']+gr
                ti=min(t,90)/10;  rt=np.interp(ti,np.arange(10),S['ratio'][:,int(round(a/30))%12])
                out.append((i,j,n*KWP/len(ors),t,a,float(poa.sum()*rt),float(p0.sum()*rt),(poa*rt).astype(np.float32),f[0],float(d.mean()/d0)))
    return out
CE=[np.r_[r['faces'][0][3][0][:,:2].mean(0)] if r['faces'] else np.array([0,0]) for r in R]
def inside(r,e,n,b): 
    c=r.setdefault('c',r['faces'][0][3][0][:,:2].mean(0)); return e-b<=c[0]<e+2000+b and n-b<=c[1]<n+2000+b
if __name__=='__main__':
    mode=sys.argv[1]; Tl=sorted({(int(c[0]//2000*2000),int(c[1]//2000*2000)) for r,c in zip(R,CE) if c[0]>0 and r['key'].startswith('15085330')})
    if mode=='dom' or len(sys.argv)>2: Tl=[(640000,5734000),(638000,5734000)]
    t=time.time()
    with Pool(4) as p: X=p.map(tile,[(e,n,mode) for e,n in Tl],chunksize=1)
    X=sum(X,[]); pickle.dump(X,open(DATA+f'sol_{mode}.pkl','wb'))
    k=np.array([x[2] for x in X]); y=np.array([x[5] for x in X]); y0=np.array([x[6] for x in X])
    print(mode,len(Tl),'tiles',len(X),'faces MWp',k.sum()/1000,'GWh',(k*y).sum()/1e6,'unshaded',(k*y0).sum()/1e6,'time',round(time.time()-t))
    for c in(500,650,750,850): m=y>=c; print(c,round(k[m].sum()/1000,1),'MWp',round((k*y)[m].sum()/1e6,1),'GWh')
