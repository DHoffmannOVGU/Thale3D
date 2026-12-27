# Ground heights on the 20 m grid, for the inner level "near" (relevel.py) and the squares of the wider town (../area-bake/bake.py).
# Both use the same rule, so they meet along x, z = ±3200 m without a step.
import json,math,numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
from shapely.geometry import LineString
LON,LAT=11.028333,51.745556; KX=111320*math.cos(math.radians(LAT)); KY=111240; C,S=math.cos(math.pi/6),math.sin(math.pi/6); Y0=171.0
def xz(lo,la): e=(np.asarray(lo)-LON)*KX; n=(np.asarray(la)-LAT)*KY; return e*C+n*S, e*S-n*C
def ll(x,z): e=x*C+z*S; n=x*S-z*C; return LON+e/KX, LAT+n/KY
smooth=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
class Land:
    # D: folder with dgm_area.npz (../area-bake/fetch.py) and ov/water.geojson; mid: heights of the 80 m level
    def __init__(self,D,mid):
        f=np.load(D+'/dgm_area.npz'); self.a=(f['a'],2**int(f['z']),int(f['x0']),int(f['y0']),int(f['s'])); self.mid=mid
        L=[LineString(np.column_stack(xz(*np.array(f['geometry']['coordinates'])[:,:2].T))) for f in json.load(open(D+'/ov/water.geojson'))['features'] if f['properties']['names']=='Bode' and f['geometry']['type']=='LineString']
        P=np.array([l.interpolate(s).coords[0] for l in L for s in np.arange(0,l.length,10)]); t=np.linspace(0,2*np.pi,12,endpoint=False)
        self.low=np.min([self.laser(P[:,0]+R*np.cos(a),P[:,1]+R*np.sin(a)) for R in(0,4,8) for a in t],0); self.river=cKDTree(P)
    def laser(self,x,z):
        a,n,tx,ty,s=self.a; lo,la=ll(x,z); X=(lo+180)/360*n; Y=(1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n
        return map_coordinates(a,[(Y-ty)*s-.5,(X-tx)*s-.5],order=1,mode='nearest')-Y0
    def bil(self,X,Z): return map_coordinates(self.mid,[Z/80+160,X/80+160],order=1,mode='nearest')
    def heights(self,X,Z):
        h=sum(self.laser(X+a,Z+b) for a in(-7.5,-2.5,2.5,7.5) for b in(-7.5,-2.5,2.5,7.5))/16 # mean over each cell
        d,i=self.river.query(np.column_stack([X.ravel(),Z.ravel()])); d,q=d.reshape(X.shape),self.low[i].reshape(X.shape) # river bed: lowest height across the stream
        u=smooth((d-14)/12); h=np.where(d<26,np.minimum(h,q*(1-u)+h*u),h)
        # north-west of Thale (x < 0, z < -3200) no finer square follows, so there the land runs out into the 80 m level
        e=smooth(np.hypot(np.maximum(X,0)+np.maximum(-3200-X,0),Z+3200)/160); return h*e+self.bil(X,Z)*(1-e)
