# Measures the land in squares of 25 m (UTM 32N): height, slope, sun, land cover, trees, distance to rock and water; tree species of 2022.
# Usage: python grid.py <data folder>, after ../area-bake/fetch.py and fetch.py for the same folder
import sys,numpy as np,json,math,rasterio
from rasterio.warp import reproject,Resampling as R,transform_bounds
from rasterio.transform import from_origin,from_bounds
from rasterio.features import rasterize
from scipy import ndimage as nd
from pyproj import Transformer
from shapely.geometry import shape
from shapely.ops import transform
from concurrent.futures import ThreadPoolExecutor as P
D=sys.argv[1]+'/'; S=25; T=Transformer.from_crs(4326,25832,always_xy=True); b=T.transform(10.87,51.67),T.transform(11.18,51.82)
X0=math.floor(b[0][0]/100)*100; Y1=math.ceil(b[1][1]/100)*100; W=int((math.ceil(b[1][0]/100)*100-X0)/S); H=int((Y1-math.floor(b[0][1]/100)*100)/S); tr=from_origin(X0,Y1,S,S); print(X0,Y1,W,H)
def warp(a,t,c,rs,shape=(H,W),tt=tr):
    o=np.zeros(shape,np.float32); reproject(a.astype(np.float32),o,src_transform=t,src_crs=c,dst_transform=tt,dst_crs='EPSG:25832',resampling=rs); return o
g=np.load(D+'dgm_area.npz'); n=2**int(g['z']); s=int(g['s']); M=20037508.342789244; px=2*M/n/s; a=g['a'][::1]; t=from_origin(-M+int(g['x0'])*2*M/n,M-int(g['y0'])*2*M/n,px,px)
f5=from_origin(X0,Y1,5,5); z5=warp(a,t,'EPSG:3857',R.average if px<5 else R.bilinear,(H*5,W*5),f5); del a
gy,gx=np.gradient(z5,5); sl=np.degrees(np.arctan(np.hypot(gx,gy))); asp=np.arctan2(gy,-gx) # math angle of the downhill direction, north = +90
# yearly heat on a slope: angle to a sun 38 degrees high in the south-south-west
ns=np.stack([-gx,gy,np.ones_like(gx)])/np.sqrt(gx**2+gy**2+1); az,el=math.radians(195),math.radians(38); sun=(ns[0]*math.sin(az)+ns[1]*math.cos(az))*math.cos(el)+ns[2]*math.sin(el)
ds=lambda a,f=np.mean:f(a.reshape(H,5,W,5),axis=(1,3))
L={'z':ds(z5),'slope':ds(sl),'steep':ds(sl,np.max),'sun':ds(sun),'north':ds(np.sin(asp)*np.minimum(sl,45)/45)}
z=L['z']; L['tpi150']=z-nd.uniform_filter(z,13); L['tpi600']=z-nd.uniform_filter(z,49)
w=np.load(D+'wc_area.npz'); wt=from_bounds(*w['b'],w['a'].shape[1],w['a'].shape[0])
for k,v in {'tree':[10],'grass':[30],'crop':[40],'built':[50],'bare':[60],'water':[80]}.items(): L[k]=warp(np.isin(w['a'],v),wt,'EPSG:4326',R.average)
for k in ('tree','grass','crop','built'): L[k+'300']=nd.uniform_filter(L[k],25); L[k+'1k']=nd.uniform_filter(L[k],81)
c=np.load(D+'chm.npz'); L['canopy']=warp(c['a'],from_bounds(*c['b'],c['a'].shape[1],c['a'].shape[0]),'EPSG:3857',R.average)
def feats(n): return [(transform(T.transform,shape(f['geometry'])),f['properties']) for f in json.load(open(D+n+'.geojson'))['features']]
with P(3) as p: wa,la=p.map(feats,('water','land'))
def ras(gs): return rasterize([(q,1) for q in gs],(H,W),transform=tr,all_touched=True) if gs else np.zeros((H,W),np.uint8)
riv=ras([q for q,p in wa if p['class']=='river' or p['subtype']=='river']); st=ras([q for q,p in wa if p['class'] in('river','stream') or p['subtype'] in('river','stream')]); rock=ras([q for q,p in la if p['class'] in('bare_rock','rock','cliff','scree','stone')])
for k,m in (('river',riv),('stream',st),('rock',rock)):
    d,i=nd.distance_transform_edt(m==0,return_indices=True); L['d_'+k]=np.minimum(d*S,3000); 
    if k!='rock': L['h_'+k]=z-z[i[0],i[1]]
bo=ras([q for q,p in wa if (p['names'] or '')=='Bode']); L['d_bode']=np.minimum(nd.distance_transform_edt(bo==0)*S,9999)
np.savez(D+'grid',**{k:v.astype(np.float32) for k,v in L.items()},meta=[X0,Y1,W,H,S],bode=bo,stream=st)
for k,v in L.items(): print(k,[round(float(q),2) for q in np.percentile(v,[0,10,50,90,100])])
# tree species: share of each square, and wood lost from 2017 to 2023
q=np.load(D+'dlr.npz'); out={}
for k,v in dict(pine=0,spruce=1,douglas=2,larch=3,beech=5,oak=6,birch=7,alder=8,other=9,loss=666).items():
    out[k]=warp(q['a']==v,rasterio.transform.Affine(*q['t']),str(q['crs']),R.average); print(k,round(out[k].sum()*S*S/1e4),'ha')
np.savez(D+'species',**out)
