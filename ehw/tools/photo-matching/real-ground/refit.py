import sys,os,re,json,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); BAKE=os.path.join(HERE,'../../terrain-bake/bake.py'); __file__=BAKE; s=open(BAKE).read().split("out={}; H={}")[0]; sys.argv=['x',os.path.expanduser('~/dem'),'/dev/null']; exec(s)
from scipy.optimize import least_squares
G=lambda x,z: float(laser('near',*[np.array([v]) for v in ll(np.float64(x),np.float64(z))])[0])-Y0
src=open(os.path.join(HERE,'../cam.py')).read(); exec(src.split("def fit(")[0].replace("import numpy as np, json",""))
c94=eval(re.search(r'^c94=(.*)$',src,re.M).group(1)); c85=eval(re.search(r'^c85=(.*)$',src,re.M).group(1)); c30=eval(re.search(r'^C=(.*)$',open(os.path.join(HERE,'../eng.py')).read(),re.M).group(1))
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
for y in (1930,1985,1994):
    print(y,'pts ground',[round(G(*a),1) for a,_ in CP[y]])
    for nm,(real,above) in {'flat':(0,0),'real free':(1,0),'real above':(1,1)}.items():
        p,c,e=fit(y,CP[y],real,above); print(' ',nm,np.round(p,3).tolist(),'cost',round(c),'rms',round(float(np.sqrt((e**2).sum(1).mean())),1),'cam above ground',round(p[1]-G(p[0],p[2]),1)); print('     ',e.tolist())
