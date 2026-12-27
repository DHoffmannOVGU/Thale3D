# Turns model input and results into the files the page loads: python export.py base | case <tag> <name> | measures <tag>
import sys,json,base64,zlib,numpy as np,pyproj
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter,uniform_filter,label
from shapely.geometry import shape
from shapely import transform as tr
import os; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/'); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../ehw/site/rain/'); os.makedirs(OUT,exist_ok=True)
f=np.load(D+'in2.npz'); R=2; X0,Y1=int(f['x0']),int(f['y1']); W,H=2048,1752; E0,N1=638650,5736500; j0,i0=(Y1-N1)//R,(E0-X0)//R; S=(slice(j0,j0+H),slice(i0,i0+W)); shp=f['z'].shape
z=f['z'][S]; solid=f['solid'][S]; mask=f['mask'][S]; cls=f['cls'][S]
near=distance_transform_edt(solid,return_distances=False,return_indices=True)   # nearest open cell, so that water reaches the walls
DMAX=6.
enc=lambda h:np.where(h<.04,0,1+6*np.round(254/6*np.sqrt(np.clip(h,0,DMAX)/DMAX)).clip(0,42)).astype('u1')   # 42 steps, finer where shallow
def webp(a,name,**k): Image.fromarray(a).save(OUT+name,'WEBP',**k); print(name,round(os.path.getsize(OUT+name)/1e3),'kB')
def buildings():
    "outline in metres from the corner of the patch, and height"
    P=pyproj.Transformer.from_crs(4326,25832,always_xy=True)
    for b in json.load(open(D+'building.geojson'))['features']:
        G=shape(b['geometry'])
        for p in (G.geoms if G.geom_type=='MultiPolygon' else [G]):
            p=tr(p,lambda c:np.column_stack(P.transform(c[:,0],c[:,1]))).simplify(.4); A=p.area
            if A<12: continue
            c=np.array(p.exterior.coords)[:-1]-[E0,N1]; c[:,1]*=-1; m=c.mean(0)
            if not(4<c[:,0].min() and c[:,0].max()<W*R-4 and 4<c[:,1].min() and c[:,1].max()<H*R-4): continue
            yield c,b['properties']['height'] or (3*float(b['properties']['num_floors']) if b['properties']['num_floors'] else 2.8 if A<55 else 7 if A<350 else 8.5)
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
    B=[]
    for c,h in buildings():
        k=(c/R).astype(int); gz=z[near[0][k[:,1],k[:,0]],near[1][k[:,1],k[:,0]]].min(); B+=[len(c),round((gz-171)*10),round(float(h)*10)]+np.round(c*4).astype(int).ravel().tolist()
    pack=lambda v:base64.b64encode(zlib.compress(np.array(v,'<i2').tobytes(),9)).decode()
    # corners of the patch in degrees, to place it in the landscape
    ll=pyproj.Transformer.from_crs(25832,4326,always_xy=True); cor=[[round(v,7) for v in ll.transform(E0+a*W*R,N1-b*H*R)] for a,b in((0,0),(1,0),(0,1),(1,1))]
    src='// Made by rain/export.py. Heights: laser-scan ground model (DGM1) of LVermGeo Sachsen-Anhalt via Mapterhorn. Buildings: OpenStreetMap contributors (ODbL) via Overture Maps.\n'
    open(OUT+'base.js','w').write(src+f"export const CORNERS = {json.dumps(cor)}, NX = {q.shape[1]}, NZ = {q.shape[0]}, SX = {W*R}, SZ = {H*R};\nexport const HEIGHTS = '{pack(pd)}';\nexport const HOUSES = '{pack(B)}';\n"); print('base.js',os.path.getsize(OUT+'base.js')//1000,'kB',q.shape,q.min()/20,q.max()/20)
def measures(tag):
    "basins with their water level at every picture, and the houses with a green roof"
    from measures import DAMS,flat_roofs,GREEN
    from affine import Affine
    q=np.load(D+'in2_all.npz'); Z=q['z']; K=os.path.getsize(D+tag+'.bin')//(4*Z.size); F=np.memmap(D+tag+'.bin','f4','r',shape=(K,*Z.shape)); ll=pyproj.Transformer.from_crs(25832,4326,always_xy=True); pos=lambda E,N:[round(v,7) for v in ll.transform(E,N)]; out=[]
    for n,((nm,Ea,Na,Eb,Nb,hi,d),(j,i),dm) in enumerate(zip(DAMS,q['cul'][-len(DAMS):,:2].astype(int),q['dams'])):
        top=float(dm[4]); a,b,l=lake(q,n); jj,ii=np.nonzero(l); j0,j1,i0,i1=(jj.min()-2)//2*2,jj.max()+3,(ii.min()-2)//2*2,ii.max()+3
        bed=np.where(l,Z[a:a+l.shape[0],b:b+l.shape[1]],top+3)[j0:j1,i0:i1][::2,::2]; h,wd=bed.shape; x=lambda c:X0+(b+i0+c*2+.5)*R; y=lambda r:Y1-(a+j0+r*2+.5)*R
        lv=[float(Z[j,i]+F[m//5][j,i]) if F[m//5][j,i]>.05 else 0 for m in TIMES if m//5<K]; hm=float(np.load(D+tag+'.npz')['hm'][j,i]+Z[j,i])
        ln=np.hypot(Eb-Ea,Nb-Na); t=np.arange(0,ln,2); prof=np.array([f['z'][int((Y1-(Na+(Nb-Na)*s/ln))/R),int((Ea+(Eb-Ea)*s/ln-X0)/R)] for s in t]); k=np.nonzero(prof<top)[0]; k0=prof.argmin(); lo=hi_=k0
        while lo>0 and prof[lo-1]<top: lo-=1
        while hi_<len(prof)-1 and prof[hi_+1]<top: hi_+=1
        E=lambda s:pos(Ea+(Eb-Ea)*s/ln,Na+(Nb-Na)*s/ln)
        vol=float(np.maximum(0,hm-Z[a:a+l.shape[0],b:b+l.shape[1]])[l].sum()*R*R)
        out.append(dict(inside=int(E0<X0+i*R<E0+W*R and N1-H*R<Y1-j*R<N1),dam=[E(t[lo]),E(t[hi_])],top=round(top-171,1),bed=round(float(prof[k0])-171,1),corners=[pos(x(0),y(0)),pos(x(wd-1),y(0)),pos(x(0),y(h-1))],nx=wd,nz=h,beds=base64.b64encode(zlib.compress(np.round((bed-171)*20).astype('<i2').tobytes(),9)).decode(),levels=[round(v-171,2) if v else -999 for v in lv],peak=round(hm-171,2))); print(nm,'dam',(hi_-lo)*2,'m, highest water',round(hm-prof[k0],1),'m of',hi,'; most held',round(vol),'m³ of',int(dm[5]),'on',round(float(dm[6])/1e4,2),'ha')
    fl=flat_roofs(f['z'].shape,Affine(R,0,X0,0,-R,Y1))[S]; g=[]
    from PIL import ImageDraw
    for k,(c,h) in enumerate(buildings()):
        x0,y0=np.maximum(0,(c.min(0)/R).astype(int)); x1,y1=(c.max(0)/R).astype(int)+1; im=Image.new('1',(int(x1-x0),int(y1-y0))); ImageDraw.Draw(im).polygon([tuple(p) for p in (c/R-[x0,y0])],fill=1); m=np.array(im)
        if m.sum()>40 and fl[y0:y1,x0:x1][m].mean()>.6: g.append((int(m.sum()),k))
    g=sorted(k for r,(a,k) in enumerate(sorted(g,reverse=True)) if r%round(1/GREEN)==0)
    open(OUT+'measures.js','w').write('// Made by rain/export.py from rain/measures.py: the assumed basins (heights in metres from 171 m above sea level, water level at the minutes in TIMES) and the numbers of the houses in base.js whose flat roof is shown green. The basins are ideas for a calculation, not plans.\n// Heights: laser-scan ground model (DGM1) of LVermGeo Sachsen-Anhalt via Mapterhorn. Flat roofs: 3D buildings (LoD2), © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0.\n'+f"export const BASINS = {json.dumps(out)};\nexport const GREEN = {json.dumps(g)};\n"); print('green roofs shown',len(g),os.path.getsize(OUT+'measures.js')//1000,'kB')
TIMES=[*range(0,61,5),*range(70,181,10)]   # minutes; the results hold one frame every five
def lake(q,k):
    "full basin number k: first row and column of a window, and its cells in it"
    j,i=q['cul'][k-len(q['dams']),:2].astype(int); top=float(q['dams'][k,4]); a,b=max(0,j-400),max(0,i-400); w=(q['z'][a:j+400,b:i+400]<top-.3)&q['mask'][a:j+400,b:i+400]; lab,_=label(w); return a,b,lab==lab[j-a,i-b]
def hide(frames):
    "without the water in the basins, which the page draws on its own"
    q=np.load(D+'in2_all.npz'); m=np.zeros(shp,bool)
    for k in range(len(q['dams'])): a,b,l=lake(q,k); m[a:a+l.shape[0],b:b+l.shape[1]]|=l
    return [np.where(m[S],0,x).astype('u1') for x in frames]
def case(tag,name):
    S,shp=globals()['S'],globals()['shp']
    if os.path.exists(D+f'{tag}.npz') and 'x0' in (q:=np.load(D+f'{tag}.npz')).files: shp=q['h'].shape; a,b=(int(q['y1'])-N1)//R,(E0-int(q['x0']))//R; S=(slice(a,a+H),slice(b,b+W))   # the flood has a grid of its own
    n=shp[0]*shp[1]; K=os.path.getsize(D+f'{tag}.bin')//(4*n); M=np.memmap(D+f'{tag}.bin','f4','r',shape=(K,*shp)); fr=[enc(np.array(M[k][S])[near[0],near[1]]*1.) for k in (m//5 for m in TIMES) if k<K]
    if name=='m': fr=hide(fr)
    fr+=[fr[-1]]*(-len(fr)%3)
    for k in range(0,len(fr),3): webp(np.dstack(fr[k:k+3]),f'{name}{k//3}.webp',lossless=True,quality=60,method=4)
    if os.path.exists(D+f'{tag}.npz'):
        q=np.load(D+f'{tag}.npz'); hm=q['hm'][S]; u,v=q['fu'][S],q['fv'][S]; s=np.maximum(gaussian_filter(np.maximum(hm,0),1),1e-6)
        u,v=[gaussian_filter(a,1.5)[::2,::2] for a in(u,v)]; l=np.hypot(u,v)+1e-9; sp=gaussian_filter(q['um'][S],1)[::2,::2]; g=np.sqrt(np.clip(sp/4,0,1)) # direction x speed
        webp(np.dstack([127.5+127.5*u/l*g,127.5+127.5*v/l*g,0*g]).clip(0,255).astype('u1'),name+'flow.webp',quality=80,method=6)
        top=enc(hm[near[0],near[1]]); webp(np.dstack([hide([top])[0] if name=='m' else top]*3),name+'max.webp',lossless=True,quality=80,method=6)
if sys.argv[1]=='base': base()
elif sys.argv[1]=='measures': measures(sys.argv[2])
else: case(*sys.argv[2:4])
