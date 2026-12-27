# The same model input with measures against heavy rain: python measures.py <all|basins|town>  writes data/rain/in2_<name>.npz
# Basins: earth dams across five valleys above the town, each with a pipe as throttled outlet. Town: green flat roofs, rain gardens,
# opened ground and swales. Fields: ploughing along the slope with stubble left on. Sizes and shares are our own assumptions, not a plan of the town.
import os,sys,re,gzip,glob,numpy as np
from rasterio.features import rasterize
from affine import Affine
from scipy.ndimage import distance_transform_edt,label
from shapely.geometry import Polygon,LineString
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/')
# name, dam from E, N to E, N, height of the crest above the bed in m, diameter of the outlet in m
DAMS=[('Silberbach',637300,5736350,637500,5736900,6,.3),('stream from the south to the Silberbach',637250,5735700,637600,5735700,6,.25),
      ('Silberbach west of the town',638550,5736000,638750,5736500,5,.3),('Steinbach',639900,5732250,640250,5732250,3.5,.3),('stream in the east',641800,5734520,642060,5734380,5,.3)]
GREEN=.5    # share of the flat roofs over 200 m² that are green; they shed 30 % of the rain (runoff coefficient 0.3)
GARDEN=.5   # share of the other roofs whose water goes to rain gardens or cisterns, which keep 30 of the 45 mm
OPEN=1/3    # share of streets, yards and car parks that drain into swales or are opened; they then take in water like a lawn
def flat_roofs(shape,T):
    "cells of flat roofs over 200 m² in the state survey's 3D buildings (LoD2), files in data/rain/lod2/"
    out=[]
    for p in glob.glob(D+'lod2/*.gml.gz'):
        for b in re.split(r'<bldg:Building ',gzip.open(p,'rt',encoding='utf8').read())[1:]:
            if not re.search(r'roofType[^>]*>1000<',b): continue
            for g in re.findall(r'<bldg:GroundSurface.*?</bldg:GroundSurface>',b,re.S):
                for q in re.findall(r'<gml:posList[^>]*>([^<]+)<',g)[:1]:
                    c=np.array(q.split(),float).reshape(-1,3)[:,:2]; s=Polygon(c)
                    if s.is_valid and s.area>200: out.append((s,1))
    print('flat roofs over 200 m²:',len(out),round(sum(s.area for s,_ in out)/1e4,1),'ha'); return rasterize(out,shape,transform=T,dtype='u1')>0
def dams(z,solid,mask,cul,X0,Y1,R):
    z=z.copy(); cul=[*cul]; info=[]
    for nm,E0,N0,E1,N1,hi,d in DAMS:
        L=LineString([(E0,N0),(E1,N1)]); n=int(L.length); pt=[L.interpolate(t) for t in range(n)]; prof=np.array([z[int((Y1-p.y)/R),int((p.x-X0)/R)] for p in pt]); k=int(prof.argmin()); bed=float(prof[k]); top=bed+hi
        # dam: crest 4 m wide, slopes 1 in 2.5
        jj,ii=np.mgrid[0:z.shape[0],0:z.shape[1]][:, int((Y1-max(N0,N1))/R)-20:int((Y1-min(N0,N1))/R)+20, int((min(E0,E1)-X0)/R)-20:int((max(E0,E1)-X0)/R)+20]
        x,y=X0+(ii+.5)*R,Y1-(jj+.5)*R; l=L.length; ux,uy=(E1-E0)/l,(N1-N0)/l; t=np.clip((x-E0)*ux+(y-N0)*uy,0,l); r=np.hypot(x-E0-t*ux,y-N0-t*uy)
        side=np.sign((x-E0)*uy-(y-N0)*ux); old=z[jj,ii].copy(); new=np.maximum(old,top-np.maximum(0,r-2)/2.5); z[jj,ii]=new
        # upstream side: the higher ground 40 m from the lowest point of the dam
        nx,ny=uy,-ux; p=pt[k]; lo=lambda s:(lambda j,i:(z[j-9:j+10,i-9:i+10].min(),j-9+z[j-9:j+10,i-9:i+10].argmin()//19,i-9+z[j-9:j+10,i-9:i+10].argmin()%19))(int((Y1-(p.y+s*ny*(hi*2.5+16)))/R),int((p.x+s*nx*(hi*2.5+16)-X0)/R))
        a,b=lo(1),lo(-1); up,dn=(a,b) if a[0]>b[0] else (b,a)
        # the lake when full
        j,i=up[1],up[2]; bx=(slice(max(0,j-450),j+450),slice(max(0,i-450),i+450)); w=(z[bx]<top-.3)&mask[bx]; lab,_=label(w); lake=lab==lab[j-bx[0].start,i-bx[1].start]; vol=float((top-.3-z[bx])[lake].sum()*R*R)
        cul.append((up[1],up[2],dn[1],dn[2],np.pi*d*d/4,2*hi*2.5+10,d)); wall=int((new-old>.2).sum()*R*R); 
        info.append((nm,E0,N0,E1,N1,top,round(vol),int(lake.sum()*R*R))); print(nm,'bed',round(bed,1),'crest',round(top,1),'length',round(float((prof<top).sum())),'m, holds',round(vol),'m³ on',round(lake.sum()*R*R/1e4,2),'ha, houses in it',int((solid[bx]&lake).sum()*R*R),'m², dam covers',wall,'m²; inlet',round(float(up[0]),1),'outlet',round(float(dn[0]),1),'touches edge',bool(lake[0].any() or lake[-1].any() or lake[:,0].any() or lake[:,-1].any()))
    return z,np.array(cul),info
if __name__=='__main__':
    name=sys.argv[1]; f=dict(np.load(D+'in2.npz')); X0,Y1,R=int(f['x0']),int(f['y1']),int(f['r']); z,solid,mask=f['z'],f['solid'],f['mask']; H,W=z.shape
    share=dict(open=0.,field=0.)
    if name in('all','basins'): f['z'],f['cul'],info=dams(z,solid,mask,f['cul'],X0,Y1,R); f['dams']=np.array([i[1:] for i in info]); share['field']=1.
    if name in('all','town'):
        flat=flat_roofs((H,W),Affine(R,0,X0,0,-R,Y1))&solid; w=np.where(flat,1-GREEN*.7,1-GARDEN*30/45)[solid]; i=distance_transform_edt(solid,return_distances=False,return_indices=True)
        f['roof']=np.bincount((i[0]*W+i[1])[solid],weights=w,minlength=H*W).reshape(H,W).astype('f4'); share['open']=OPEN; print('share of roof water left',round(float(w.mean()),2),'flat',round(float(flat.sum()/solid.sum()),2))
    np.savez(D+f'in2_{name}.npz',**f,**share)
