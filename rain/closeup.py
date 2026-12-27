# The two basins close up, and every tested place, for ehw/site/rain/: python closeup.py <case with the basins>  (first sites.py and measures.py all)
import os,sys,json,base64,zlib,numpy as np,pyproj,rasterio
from scipy.ndimage import maximum_filter,gaussian_filter,label,binary_dilation
from shapely.geometry import shape,box; from shapely import transform
from affine import Affine; from rasterio.features import rasterize,shapes
from shapely.ops import unary_union
from measures import DAMS
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/'); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../ehw/site/rain/')
WINDOW=[(637330,5736420,400,360),(638330,5736170,400,300)]  # west, south, width, height in m
DOM=[None,D+'dom1_32_638_5736_2_st_2024.tif']               # surface model of 2024, where we have it; elsewhere the woods of WorldCover
ll=pyproj.Transformer.from_crs(25832,4326,always_xy=True); P=pyproj.Transformer.from_crs(4326,25832,always_xy=True).transform
pos=lambda E,N:[round(v,7) for v in ll.transform(E,N)]; pack=lambda a:base64.b64encode(zlib.compress(np.asarray(a).tobytes(),9)).decode()
def delta(q): d=q.copy(); d[:,1:]-=q[:,:-1]; d[1:,0]-=q[:-1,0]; return d.astype('<i2')
def main(tag):
    f=np.load(D+'in2.npz'); q=np.load(D+'in2_all.npz'); X0,Y1=int(f['x0']),int(f['y1']); hm=np.load(D+tag+'.npz')['hm']; F=np.memmap(D+tag+'.bin','f4','r').reshape(-1,*f['z'].shape); rng=np.random.default_rng(5); out=[]
    seg=json.load(open(D+'segment.geojson'))['features']; wat=json.load(open(D+'water.geojson'))['features']
    for k,((nm,Ea,Na,Eb,Nb,hi,d),(E0,N0,w,h),dom) in enumerate(zip(DAMS,WINDOW,DOM)):
        nx,nz=w//2,h//2; s=(slice((Y1-N0-h)//2,(Y1-N0)//2),slice((E0-X0)//2,(E0+w-X0)//2)); a,b=f['z'][s],q['z'][s]; T=Affine(2,0,E0,0,-2,N0+h); cul=q['cul'][k-len(DAMS)]; top=float(q['dams'][k][4]); j,i=int(cul[0])-s[0].start,int(cul[1])-s[1].start
        x,y=E0+(np.arange(nx)+.5)*2,N0+h-(np.arange(nz)+.5)*2; X,Y=np.meshgrid(x,y); peak=float(hm[int(cul[0]),int(cul[1])]+q['z'][int(cul[0]),int(cul[1])]); lab,_=label(b<peak); lake=lab==lab[j,i]; dam=b-a>.1
        def lines(fs,ok,wide): g=[(transform(shape(v['geometry']),P,interleaved=False).buffer(wide),1) for v in fs if ok(v['properties'])]; g=[v for v in g if v[0].intersects(box(E0,N0,E0+w,N0+h))]; return rasterize(g,(nz,nx),transform=T,dtype='u1',all_touched=False)>0 if g else np.zeros((nz,nx),bool)
        road=lines(seg,lambda p:p['subtype']=='road',1.4); brook=lines(wat,lambda p:p['subtype'] in('stream','river','canal') and ['tunnel','culvert'] not in (p['source_tags'] or []),1.1); cls=f['cls'][s].copy(); cls[(cls==5)|(cls==0)]=3; cls[brook]=5; cls[road]=0; cls[f['solid'][s]]=1
        # trees: tops in the surface model at least 3 m above the ground; else about one for every 45 m² of mapped wood
        if dom:
            r=rasterio.open(dom); c=r.read(1,window=rasterio.windows.from_bounds(E0,N0,E0+w,N0+h,r.transform)); g=np.kron(a,np.ones((2,2))); t=gaussian_filter(np.where(c>0,c,g)-g,.8); m=(t==maximum_filter(t,5))&(t>3)&(t<40)&~np.kron(binary_dilation(f['solid'][s],iterations=2),np.ones((2,2),bool)); v,u=np.nonzero(m); tree=[(E0+u_+.5,N0+h-v_-.5,min(30,float(t[v_,u_])*1.05)) for v_,u_ in zip(v,u)]
        else:
            v,u=np.nonzero((f['cls'][s]==4)&~road&~brook); pick=rng.random(len(v))<4/45; tree=[(x[u_]+rng.uniform(-1,1),y[v_]+rng.uniform(-1,1),float(rng.uniform(8,17))) for v_,u_ in zip(v[pick],u[pick])]
        cell=lambda e,n:(int((N0+h-n)/2),int((e-E0)/2)); foot=binary_dilation(dam,iterations=2); fell=[int(foot[cell(e,n)]) for e,n,_ in tree]; wet=sum(1 for e,n,_ in tree if lake[cell(e,n)] and not foot[cell(e,n)])
        area=unary_union([shape(g) for g,v in shapes((lake|dam).astype('u1'),transform=T) if v])
        lv=[float(m[int(cul[0]),int(cul[1])]) for m in F]; hrs=sum(v>1 for v in lv)*5/60
        ln=np.hypot(Eb-Ea,Nb-Na); t=np.arange(0,ln,1); prof=np.array([f['z'][int((Y1-(Na+(Nb-Na)*v/ln))/2),int((Ea+(Eb-Ea)*v/ln-X0)/2)] for v in t]); ok=np.nonzero(prof<top)[0]; lo=hi_=prof.argmin()
        while lo>0 and prof[lo-1]<top: lo-=1
        while hi_<len(prof)-1 and prof[hi_+1]<top: hi_+=1
        at=lambda v:pos(Ea+(Eb-Ea)*v/ln,Na+(Nb-Na)*v/ln); earth=float((b-a)[dam].sum()*4)
        o=dict(corners=[pos(E0+1,N0+h-1),pos(E0+w-1,N0+h-1),pos(E0+1,N0+1)],nx=nx,nz=nz,dam=[at(lo),at(hi_)],top=round(top-171,2),peak=round(peak-171,2),inlet=pos(X0+(cul[1]+.5)*2,Y1-(cul[0]+.5)*2),outlet=pos(X0+(cul[3]+.5)*2,Y1-(cul[2]+.5)*2),length=int(hi_-lo+1),high=hi,pipe=d,earth=round(earth),foot=int(dam.sum()*4),holds=int(q['dams'][k][5]),held=round(float((peak-b)[lake].sum()*4)),wet=int(lake.sum()*4),felled=sum(fell),wettrees=wet,path=round(sum(transform(shape(v['geometry']),P,interleaved=False).intersection(area).length for v in seg if v['properties']['subtype']=='road')),measured=int(bool(dom)),houses=int((f['solid'][s]&(lake|dam)).sum()))
        print(nm,o,'hours over 1 m so far',round(hrs,1),'trees',len(tree)); o.update(z=pack(delta(np.round((a-171)*20).astype('i4'))),up=pack(delta(np.round((b-a).clip(0)*20).astype('i4'))),cls=pack(cls.astype('u1')),lake=pack(np.packbits(lake)),trees=pack(np.array([[round((e-E0)*10),round((N0+h-n)*10),round(z_*10),fl] for (e,n,z_),fl in zip(tree,fell)],'<i2'))); out.append(o)
    s=np.load(D+'sites.npz'); W=s['vin'].shape[1]; pt=[[round((c%W+.5)*4),round((c//W+.5)*4),int(st),round(float(e)*10)] for c,(st,e) in zip(s['pt'],s['state'])]
    cor=[pos(X0,Y1),pos(X0+10000,Y1),pos(X0,Y1-10000)]
    open(OUT+'sites.js','w').write('// Made by rain/closeup.py. BASINS: the two assumed basins close up: ground today (z) and what the dam adds (up), both in steps of 5 cm above 171 m, land cover, the flooded cells and the trees; the other values in metres, m² and m³.\n// TESTED: every place where rain/sites.py tried a dam: metres east and south of the first corner in FRAME, 1 = a basin fits (then m³ of water held for each m³ of earth, times ten), -1 = a house, -2 = a road or railway in the way, -3 = the valley does not close.\n// Heights: laser-scan ground model (DGM1) of LVermGeo Sachsen-Anhalt via Mapterhorn; trees at the lower dam: surface model (DOM1) of 2024, © GeoBasis-DE / LVermGeo ST, dl-de/by-2-0. Paths and streams: OpenStreetMap contributors (ODbL).\n'+f'export const SITES = {json.dumps(out)};\nexport const FRAME = {json.dumps(cor)};\nexport const TESTED = {json.dumps(pt,separators=(",",":"))};\n'); print('sites.js',os.path.getsize(OUT+'sites.js')//1000,'kB')
if __name__=='__main__': main(sys.argv[1])
