# Figures from the results, and the comparison with the federal map. Usage: python stats.py
import os,sys,json,numpy as np,rasterio,pyproj
from rasterio.windows import from_bounds
from scipy.ndimage import binary_dilation
from shapely.geometry import shape
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/')
f=np.load(D+'in2.npz'); R=2; X0,Y1=int(f['x0']),int(f['y1']); shp=f['z'].shape; n=f['z'].size
W=(639200,642700,5734000,5736300)   # the town
sl=lambda w:(slice((Y1-w[3])//R,(Y1-w[2])//R),slice((w[0]-X0)//R,(w[1]-X0)//R)); s=sl(W)
def frames(tag): K=os.path.getsize(D+tag+'.bin')//(4*n); return np.memmap(D+tag+'.bin','f4','r',shape=(K,*shp))
# road centre lines in the town, sampled every 2 m; bridges and tunnels are left out
P=pyproj.Transformer.from_crs(4326,25832,always_xy=True); pts=[]
for q in json.load(open(D+'segment.geojson'))['features']:
    p=q['properties']
    if p['class'] not in('primary','secondary','tertiary','residential','unclassified','living_street') or p.get('road_flags'): continue
    g=shape(q['geometry']); x,y=P.transform(*np.array(g.coords)[:,:2].T); d=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))]; t=np.arange(1,d[-1],2); pts.append(np.column_stack([np.interp(t,d,x),np.interp(t,d,y)]))
pts=np.concatenate(pts); pts=pts[(pts[:,0]>W[0])&(pts[:,0]<W[1])&(pts[:,1]>W[2])&(pts[:,1]<W[3])]; pi=((pts[:,0]-X0)/R).astype(int); pj=((Y1-pts[:,1])/R).astype(int); dry=~f['solid'][pj,pi]; pi,pj=pi[dry],pj[dry]
land=~f['solid'][s]&(f['cls'][s]!=5)&f['mask'][s]
# two places that show the two waves: deepest cell near the point
def gauge(E,N,r=12): j,i=(Y1-N)//R,(E-X0)//R; k=r//R; return slice(j-k,j+k+1),slice(i-k,i+k+1)
G={'Steinbach, upper town':gauge(640390,5734500),'Silberbach, railway':gauge(639960,5735940),'Silberbach, lower town':gauge(640900,5735780)}
def official(sc):
    o=np.zeros((W[3]-W[2],W[1]-W[0]),'f4')
    for e in(630000,640000):
        r=rasterio.open(D+f'starkregen_maxdepth_{sc}_32{e//1000}_5730_10_st.tif'); a,b=max(W[0],e),min(W[1],e+10000); o[:,a-W[0]:b-W[0]]=r.read(1,window=from_bounds(a,W[2],b,W[3],r.transform)).clip(0)
    h,w=o.shape; return o.reshape(h//R,R,w//R,R).mean((1,3))/100
for tag in sys.argv[1:] or 'ACB':
    M=frames(tag); q=np.load(D+tag+'.npz'); hm=q['hm']; print('==',tag,'frames',len(M),'road km',len(pi)*2/1000)
    for t in(.1,.3,.5): print(f'  roads at or above {t} m: {(hm[pj,pi]>=t).sum()*2/1000:.1f} km; land {((hm[s]>=t)&land).sum()*4/1e4:.0f} ha')
    L=q['log']; print('  rain',round(L[-1,1]),'stored at the end',round(L[-1,2]),'by minute 60',round(L[12,2]/L[12,1],2))
    for k,g in G.items():
        d=[float(m[g].max()) for m in M]; a=[i*5 for i,v in enumerate(d) if v>=.3]; print('  ',k,'peak',round(max(d),2),'m at minute',int(np.argmax(d))*5,', 0.3 m from minute',a[0] if a else '-')
    print('   land over 10 cm by minute:',{i*5:round(float(((np.array(M[i][s])>=.1)&land).sum()*4/1e4)) for i in range(0,len(M),3)})
    if tag in 'AB' and os.path.exists(D+'starkregen_maxdepth_kostra_32630_5730_10_st.tif'):
        o=official({'A':'kostra','B':'100mm'}[tag]); m2=np.max([M[i][s] for i in range(min(25,len(M)))],0)   # the federal map covers two hours
        south=np.ones_like(land); south[:(W[3]-5735560)//R,:]=False                                        # without the Silberbach valley
        for nm,ok in(('town',land),('without Silberbach',land&south)):
            for t in(.1,.3): a,b=(m2>=t)&ok,(o>=t)&ok; print(f'   official map, {nm}, {t} m: ours {a.sum()*4/1e4:.0f} ha, theirs {b.sum()*4/1e4:.0f} ha; ours within 6 m of theirs {(a&binary_dilation(b,iterations=3)).sum()/a.sum():.2f}, theirs within 6 m of ours {(b&binary_dilation(a,iterations=3)).sum()/b.sum():.2f}')
