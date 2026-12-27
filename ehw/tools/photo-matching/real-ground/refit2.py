import sys,os,re,json,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); BAKE=os.path.join(HERE,'../../terrain-bake/bake.py'); __file__=BAKE; s=open(BAKE).read().split("out={}; H={}")[0]; sys.argv=['x',os.path.expanduser('~/dem'),'/dev/null']; exec(s)
from scipy.optimize import least_squares
G=lambda x,z: float(laser('near',*[np.array([v]) for v in ll(np.float64(x),np.float64(z))])[0])-Y0
src=open(os.path.join(HERE,'../cam.py')).read(); exec(src.split("def fit(")[0].replace("import numpy as np, json",""))
c94=eval(re.search(r'^c94=(.*)$',src,re.M).group(1)); c85=eval(re.search(r'^c85=(.*)$',src,re.M).group(1)); c30=eval(re.search(r'^C=(.*)$',open(os.path.join(HERE,'../f30.py')).read(),re.M).group(1))
OLD={1930:[-188.58,139.5,748.67,-1.22,-0.12,-0.02,2.01],1985:[-593.11541,182.48256,244.7831,-0.53969,-0.21081,-0.02542,1.73447],1994:[-641.17999,201.29863,102.19708,-0.31691,-0.25156,0.01001,2.15795]}
SZ={1930:(1200,621),1985:(1200,895),1994:(1200,847)}; CP={1930:c30,1985:c85,1994:c94}
def fit(y,C,real=True,above=True):
    W_,H_=SZ[y]; P=[(a,G(a,b) if real else 0,b) for (a,b),_ in C]; Q=np.array([q for _,q in C],float); best=None; o=OLD[y]
    def res(p):
        r=(proj(p,P,W_,H_)-Q).ravel()
        if above: r=np.r_[r,max(0,G(p[0],p[2])+2-p[1])*3]
        return r
    for dx in (-300,0,300):
        for dz in (-300,0,300):
            for f in (1.3,2.2,3.5):
                p0=np.array([o[0]+dx,max(o[1],G(o[0]+dx,o[2]+dz)+10),o[2]+dz,o[3],o[4],o[5],f]); lo=[-3000,20,-1500,o[3]-1,-1.2,-.15,.5]; hi=[1500,600,2500,o[3]+1,.1,.15,8]
                try: r=least_squares(res,p0,loss='soft_l1',f_scale=8,x_scale=[100,50,100,.1,.1,.05,.5],bounds=(lo,hi),max_nfev=120)
                except Exception: continue
                if best is None or r.cost<best.cost: best=r
    return best.x,best.cost,np.round(proj(best.x,P,W_,H_)-Q)

from PIL import Image
im=np.array(Image.open(os.path.join(HERE,'../../../site/photos/1930.jpg')).convert('L').resize((1200,621))).astype(float)
def sky(u): # first lasting darkening from the sky down
    c=gaussian_filter(im[:,max(0,u-3):u+4].mean(1),1.5); b=c[25:45].mean(); 
    for v in range(45,130):
        if c[v:v+6].mean()<b-14: return v
U=[5,200,320,400,493,553,603,647,773,853,933,1040,1133,1195]; V=[68,76,78.7,82,80,74,64.7,73,73,78.7,84,83,85,87]
farH=np.load(D+'H.npz')
def hgt(x,z):
    o=np.where((abs(x)<12700)&(abs(z)<12700),bil(farH['mid'],0,0,80,np.clip(x,-12800,12800),np.clip(z,-12800,12800)),bil(farH['far'],0,0,320,x,z)); return o
T=np.concatenate([np.arange(4000,12000,100),np.arange(12000,34000,300)])
def skyline(p):
    o,d,r,u,f=cam(p); out=[]
    for a in U: # by azimuth of the pixel, level rays
        q=d+r*(a-600)/f-u*(75-310)/f; q=q/np.hypot(q[0],q[2]); y=hgt(o[0]+q[0]*T,o[2]+q[2]*T)-T**2*.87/12742000; el=((y-o[1])/T).max(); w=np.array([q[0],el,q[2]]); out.append(310-f*(w@u)/(w@d))
    return np.array(out)
# summit of the Hoppelberg
gx,gz=np.meshgrid(np.arange(3400,4200,8),np.arange(-10500,-9700,8)); hh=laser('mid',*ll(gx,gz))-Y0; k=np.unravel_index(hh.argmax(),hh.shape); HB=(float(gx[k]),float(hh[k]-(gx[k]**2+gz[k]**2)*.87/12742000),float(gz[k])); print('Hoppelberg',HB,'asl',hh[k]+Y0)
def fit30(C,flat=False,w=.6,clear=2,fs=8):
    P=[(a,0 if flat else G(a,b),b) for (a,b),_ in C]; Q=np.array([q for _,q in C],float); good=np.array([v is not None for v in V]); VV=np.array([v or 0 for v in V],float); best=None; o=OLD[1930]
    def res(p): return np.r_[(proj(p,P,1200,621)-Q).ravel(),((skyline(p)-VV)*good)*w,(proj(p,[HB],1200,621)-np.array([[603,64.5]])).ravel()*1.5,max(0,G(p[0],p[2])+clear-p[1])*3]
    for x,z in STARTS:
        for _ in (0,):
            for f in (2,3.2):
                p0=[x,G(x,z)+20,z,-1.3+(x>0)*-.2,-.12,0,f]
                r=least_squares(res,p0,loss='soft_l1',f_scale=fs,x_scale=[100,50,100,.1,.1,.05,.5],bounds=([-1500,20,350,-2.4,-1,-.15,.6],[1200,600,2600,-.4,.1,.15,8]),max_nfev=40)
                if best is None or r.cost<best.cost: best=r
    p=best.x; e=proj(p,P,1200,621)-Q; print(' cam',np.round(p,3).tolist(),'cost',round(best.cost),'rms',round(float(np.sqrt((e**2).sum(1).mean())),1),'above ground',round(p[1]-G(p[0],p[2]),1)); print('  err',np.round(e).tolist(),'\n  sky err',np.round(skyline(p)-VV).astype(int).tolist(),'hill',np.round(proj(p,[HB],1200,621)-[[603,64.5]]).tolist()); return p
print('OLD on flat', np.round(proj(OLD[1930],[(a,0,b) for (a,b),_ in c30],1200,621)-np.array([q for _,q in c30])).tolist(),'\nold sky',np.round(skyline(OLD[1930])-np.array([v or np.nan for v in V])).tolist(),np.round(proj(OLD[1930],[HB],1200,621)).tolist())
print('OLD on real', np.round(proj(OLD[1930],[(a,G(a,b),b) for (a,b),_ in c30],1200,621)-np.array([q for _,q in c30])).tolist()); print('ground',[(a,round(G(*a),1)) for a,_ in c30])
STARTS=[(-190,750)]; N={}
if __name__=='__main__':
    which=sys.argv0 if hasattr(sys,'argv0') else os.environ.get('Q','a')
    J={'a':dict(C=c30),'b':dict(C=c30,clear=8,w=.6),'flat':dict(C=c30,flat=True),'no2':dict(C=[c for c in c30 if c[0]!=(-52,72)])}
    for st in ([(-190,750)],[(-100,1000)],[(-300,620)]): STARTS[:]=st; fit30(**J[which])
