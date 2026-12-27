# Turns model input and results into the files the page loads: python export.py base | case <tag> <name>
import sys,json,base64,zlib,numpy as np,pyproj
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter,uniform_filter
from shapely.geometry import shape
from shapely import transform as tr
import os; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/'); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../ehw/site/rain/'); os.makedirs(OUT,exist_ok=True)
f=np.load(D+'in2.npz'); R=2; X0,Y1=int(f['x0']),int(f['y1']); W,H=2048,1752; E0,N1=638650,5736500; j0,i0=(Y1-N1)//R,(E0-X0)//R; S=(slice(j0,j0+H),slice(i0,i0+W)); shp=f['z'].shape
z=f['z'][S]; solid=f['solid'][S]; mask=f['mask'][S]; cls=f['cls'][S]
near=distance_transform_edt(solid,return_distances=False,return_indices=True)   # nearest open cell, so that water reaches the walls
DMAX=6.
enc=lambda h:np.where(h<.04,0,1+6*np.round(254/6*np.sqrt(np.clip(h,0,DMAX)/DMAX)).clip(0,42)).astype('u1')   # 42 steps, finer where shallow
def webp(a,name,**k): Image.fromarray(a).save(OUT+name,'WEBP',**k); print(name,round(os.path.getsize(OUT+name)/1e3),'kB')
def base():
    # painted ground: land cover, roads and water with shading from the 1 m laser scan
    dg=np.load(D+'dgm.npz'); a=dg['h'][int(dg['n0'])+dg['h'].shape[0]-N1:][:H*2,E0-int(dg['e0']):E0-int(dg['e0'])+W*2]
    gy,gx=np.gradient(a); n=np.sqrt(1+gx**2+gy**2); az,al=np.radians(315),np.radians(45); 
    sh=(-gx*np.sin(az)+gy*np.cos(az))*np.cos(al); sh=(sh+np.sin(al))/n; sh=sh.reshape(H,2,W,2).mean((1,3)); sh=np.clip(sh/np.sin(al),0.15,1.5)
    C=np.array([[205,203,196],[206,205,178],[214,203,160],[186,198,142],[140,158,112],[112,160,184],[176,170,158],[196,192,180],[196,184,150]],float); im=C[cls]
    im=np.dstack([gaussian_filter(im[...,k],.6) for k in range(3)])*(.32+.68*sh)[...,None]
    webp(im.clip(0,255).astype('u1'),'ground.webp',quality=86,method=6)
    # heights every 8 m at the corners of the mesh, in cm steps of 5
    s=4; g=uniform_filter(np.pad(np.where(solid,z[near[0],near[1]],z),((0,1),(0,1)),mode='edge'),3)[::s,::s]; q=np.round((g-171)*20).astype('i4'); pd=q.copy(); pd[:,1:]-=q[:,:-1]; pd[1:,0]-=q[:-1,0]
    # buildings: outline, ground, height
    P=pyproj.Transformer.from_crs(4326,25832,always_xy=True); B=[]
    for b in json.load(open(D+'building.geojson'))['features']:
        G=shape(b['geometry'])
        for p in (G.geoms if G.geom_type=='MultiPolygon' else [G]):
            p=tr(p,lambda c:np.column_stack(P.transform(c[:,0],c[:,1]))).simplify(.4); A=p.area
            if A<12: continue
            c=np.array(p.exterior.coords)[:-1]-[E0,N1]; c[:,1]*=-1; m=c.mean(0)
            if not(4<c[:,0].min() and c[:,0].max()<W*R-4 and 4<c[:,1].min() and c[:,1].max()<H*R-4): continue
            k=(c/R).astype(int); gz=z[near[0][k[:,1],k[:,0]],near[1][k[:,1],k[:,0]]].min()
            h=b['properties']['height'] or (3*float(b['properties']['num_floors']) if b['properties']['num_floors'] else 2.8 if A<55 else 7 if A<350 else 8.5)
            B+=[len(c),round((gz-171)*10),round(float(h)*10)]+np.round(c*4).astype(int).ravel().tolist()
    pack=lambda v:base64.b64encode(zlib.compress(np.array(v,'<i2').tobytes(),9)).decode()
    # corners of the patch in degrees, to place it in the landscape
    ll=pyproj.Transformer.from_crs(25832,4326,always_xy=True); cor=[[round(v,7) for v in ll.transform(E0+a*W*R,N1-b*H*R)] for a,b in((0,0),(1,0),(0,1),(1,1))]
    src='// Made by rain/export.py. Heights: laser-scan ground model (DGM1) of LVermGeo Sachsen-Anhalt via Mapterhorn. Buildings: OpenStreetMap contributors (ODbL) via Overture Maps.\n'
    open(OUT+'base.js','w').write(src+f"export const CORNERS = {json.dumps(cor)}, NX = {q.shape[1]}, NZ = {q.shape[0]}, SX = {W*R}, SZ = {H*R};\nexport const HEIGHTS = '{pack(pd)}';\nexport const HOUSES = '{pack(B)}';\n"); print('base.js',os.path.getsize(OUT+'base.js')//1000,'kB',q.shape,q.min()/20,q.max()/20)
TIMES=[*range(0,61,5),*range(70,181,10)]   # minutes; the results hold one frame every five
def case(tag,name):
    S,shp=globals()['S'],globals()['shp']
    if os.path.exists(D+f'{tag}.npz') and 'x0' in (q:=np.load(D+f'{tag}.npz')).files: shp=q['h'].shape; a,b=(int(q['y1'])-N1)//R,(E0-int(q['x0']))//R; S=(slice(a,a+H),slice(b,b+W))   # the flood has a grid of its own
    n=shp[0]*shp[1]; K=os.path.getsize(D+f'{tag}.bin')//(4*n); M=np.memmap(D+f'{tag}.bin','f4','r',shape=(K,*shp)); fr=[enc(np.array(M[k][S])[near[0],near[1]]*1.) for k in (m//5 for m in TIMES) if k<K]
    fr+=[fr[-1]]*(-len(fr)%3)
    for k in range(0,len(fr),3): webp(np.dstack(fr[k:k+3]),f'{name}{k//3}.webp',lossless=True,quality=60,method=4)
    if os.path.exists(D+f'{tag}.npz'):
        q=np.load(D+f'{tag}.npz'); hm=q['hm'][S]; u,v=q['fu'][S],q['fv'][S]; s=np.maximum(gaussian_filter(np.maximum(hm,0),1),1e-6)
        u,v=[gaussian_filter(a,1.5)[::2,::2] for a in(u,v)]; l=np.hypot(u,v)+1e-9; sp=gaussian_filter(q['um'][S],1)[::2,::2]; g=np.sqrt(np.clip(sp/4,0,1)) # direction x speed
        webp(np.dstack([127.5+127.5*u/l*g,127.5+127.5*v/l*g,0*g]).clip(0,255).astype('u1'),name+'flow.webp',quality=80,method=6)
        webp(np.dstack([enc(hm[near[0],near[1]])]*3),name+'max.webp',lossless=True,quality=80,method=6)
if sys.argv[1]=='base': base()
else: case(*sys.argv[2:4])
