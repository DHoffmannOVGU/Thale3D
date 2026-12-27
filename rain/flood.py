# High water of the Bode, as on 30 December 1925: python flood.py [peak in m3/s] [Manning's n of the bed in the gorge] [name of the result] [seconds until the peak]
# The river enters 0.9 km above the inn Königsruhe, rises evenly for two hours and then stays at its peak for one hour. Only the peak is
# documented (about 350 m3/s); the pace is assumed. Ground, houses and bed are those of today.
import os,sys,json,numpy as np,pyproj
from scipy.ndimage import distance_transform_edt,label
from shapely.geometry import shape
from swe import run
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/')
Q=float(sys.argv[1]) if len(sys.argv)>1 else 350; N=float(sys.argv[2]) if len(sys.argv)>2 else .06; TAG=sys.argv[3] if len(sys.argv)>3 else 'F'
R=2; BOX=(638400,643600,5732600,5736600); IN=(638640,5733576); RISE=float(sys.argv[4]) if len(sys.argv)>4 else 7200; END=RISE*1.5
f=np.load(D+'in2.npz'); X0,Y1=int(f['x0']),int(f['y1']); s=(slice((Y1-BOX[3])//R,(Y1-BOX[2])//R),slice((BOX[0]-X0)//R,(BOX[1]-X0)//R))
z,sol,man,cls=[f[k][s].copy() for k in('z','solid','n','cls')]; H,W=z.shape; at=lambda E,N:((BOX[3]-np.asarray(N))/R,(np.asarray(E)-BOX[0])/R)
P=pyproj.Transformer.from_crs(4326,25832,always_xy=True); riv=np.zeros((H,W),bool)
for q in json.load(open(D+'water.geojson'))['features']:
    if q['properties'].get('names')!='Bode': continue
    x,y=P.transform(*np.array(shape(q['geometry']).coords)[:,:2].T) if q['geometry']['type']=='LineString' else ([],[])
    if not len(x): continue
    d=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))]; t=np.arange(0,d[-1],1); j,i=at(np.interp(t,d,x),np.interp(t,d,y)); j,i=j.astype(int),i.astype(int); k=(j>=0)&(j<H)&(i>=0)&(i<W); riv[j[k],i[k]]=True
j,i=[int(v) for v in at(*IN)]; riv[:,:i-20]=False                       # the bends above the inlet are left out
dist,near=distance_transform_edt(~riv,return_indices=True); mask=(z-z[near[0],near[1]]<14)&(dist*R<1100); mask[:,:i-15]=False
lab,_=label(mask); mask=lab==np.bincount(lab[riv&mask]).argmax(); mask[[0,-1]]=False; mask[:,[0,-1]]=False
gorge=np.arange(W)*R+BOX[0]<639900; man[(cls==5)&gorge[None,:]]=N; man[(dist*R<14)&gorge[None,:]]=N   # boulders in the gorge
c=np.argwhere(mask&(np.hypot(*np.mgrid[-j:H-j,-i:W-i])<15)); c=c[np.argsort(z[c[:,0],c[:,1]])[:60]]; inc=(c[:,0]*W+c[:,1]).astype('i4')
inq=np.outer(np.interp(np.arange(0,END+600,60),[0,RISE,END+600],[5,Q,Q]),np.ones(60)/60).astype('f4')
print('cells',int(mask.sum()),'grid',mask.shape)
r=run(z-130,sol,man,mask,np.zeros_like(cls),np.zeros((1,1)),300,np.ones_like(z),np.zeros((0,7)),R,END,300,D+TAG+'.bin',inc=inc,inq=inq,idt=60.)
np.savez(D+TAG+'.npz',mask=mask,z=z,x0=BOX[0],y1=BOX[3],**{k:v for k,v in r.items() if k!='obq'})
