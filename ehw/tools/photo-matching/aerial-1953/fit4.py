exec(open('/tmp/a/ov.py').read())
import cv2
from scipy.optimize import least_squares
CFG=json.load(open(sys.argv[1])); im=cv2.imread(CFG['src'],0); s=CFG['s']; PP=np.array(CFG['pp']); Hf=CFG['H']
g=cv2.GaussianBlur(im,(0,0),1.2).astype(np.float32); gx=cv2.Sobel(g,cv2.CV_32F,1,0)/8; gy=cv2.Sobel(g,cv2.CV_32F,0,1)/8
e0,n0=en(-31.5,63); B={b['id']:b for b in D['B']}; GH=json.load(open('gh.json'))
its=[('h%d'%i,P,GH[i]+6) for i,P in enumerate(D['geo']['HOUSES'])]+[(k,rect(B[k]),h) for k,h in(('museum',7),('zehn',24),('church',10),('admin',18))]
def E(x,z): e,n=en(x,z); return np.array([(e-e0)/500,(n-n0)/500])
def proj(p,xy): X=np.atleast_2d(xy); w=1+X[:,0]*p[6]+X[:,1]*p[7]; return np.c_[(X[:,0]*p[0]+X[:,1]*p[1]+p[2])/w,(X[:,0]*p[3]+X[:,1]*p[4]+p[5])/w]
def lean(q,h): return PP+(q-PP)*(1+np.asarray(h).reshape(-1,1)/Hf)
A=np.array(CFG['A']); p=np.array([A[0,0]*500,A[0,1]*500,A[0,2],A[1,0]*500,A[1,1]*500,A[1,2],0,0])
man=CFG['man']; mx=np.array([E(*rect(B[k])[i]) if isinstance(k,str) else E(k,i) for k,i,h,u,v in man]).reshape(-1,2); mh=np.array([m[2] for m in man]); mq=np.array([m[3:] for m in man],float).reshape(-1,2)
def solve(p,X,h,Y,sw):
    f=lambda p:np.r_[((lean(proj(p,X),h)-Y)*sw[:,None]).ravel(),p[6:]*CFG.get('pen',150)]
    return least_squares(f,p,loss='soft_l1',f_scale=1.5,x_scale=[800]*6+[.1,.1]).x
p=solve(p,mx,mh,mq,np.ones(len(mq))); 
for it,rad in enumerate(CFG['rad']):
    M=[]
    for nm,P,h in its:
        X=np.array([E(*a) for a in P])*500; area=.5*abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(X,np.roll(X,-1,0))))
        if area<90: continue
        q=lean(proj(p,X/500),h); pts=[];nn=[]
        for a,b in zip(q,np.roll(q,-1,0)):
            L=np.hypot(*(b-a)); k=max(2,int(L)); t=(np.arange(k)+.5)/k; pts.append(a+(b-a)*t[:,None]); nn.append(np.tile([-(b-a)[1]/L,(b-a)[0]/L],(k,1)))
        q=np.vstack(pts); nn=np.vstack(nn)
        if q.min()<rad+3 or q[:,0].max()>im.shape[1]-rad-3 or q[:,1].max()>im.shape[0]-rad-3: continue
        best=sorted(((np.minimum(np.abs(gx[(q[:,1]+dy).astype(int),(q[:,0]+dx).astype(int)]*nn[:,0]+gy[(q[:,1]+dy).astype(int),(q[:,0]+dx).astype(int)]*nn[:,1]),25).mean(),dx,dy) for dy in range(-rad,rad+1) for dx in range(-rad,rad+1)),reverse=True)
        far=next(b for b in best if math.hypot(b[1]-best[0][1],b[2]-best[0][2])>3)
        if best[0][0]/far[0]>1.06: M.append((nm,X.mean(0)/500,h,lean(proj(p,X.mean(0)/500),h)[0]+best[0][1:]))
    X=np.array([m[1] for m in M]);h=np.array([m[2] for m in M]);Y=np.array([m[3] for m in M])
    p=solve(p,np.r_[X,mx],np.r_[h,mh],np.r_[Y,mq],np.r_[np.full(len(X),.5),np.full(len(mx),1.5)])
    r=np.linalg.norm(lean(proj(p,X),h)-Y,axis=1); rm=np.linalg.norm(lean(proj(p,mx),mh)-mq,axis=1); ok=r*s<3
    print(it,len(M),'within 3 m',ok.sum(),'rms',round(float(np.sqrt((r[ok]**2).mean())*s),2),'manual m',(rm*s).round(1))
json.dump({**CFG,'p':p.tolist()},open(sys.argv[2],'w'))
u=X[ok]*500; print('checked range e',u[:,0].min().round(),u[:,0].max().round(),'n',u[:,1].min().round(),u[:,1].max().round())
