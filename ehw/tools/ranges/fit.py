# One map learned from finds: where do squares with this plant differ from other squares in which people recorded plants?
# Tested on hidden blocks of 1.25 km. Usage: python fit.py <data folder> "Hepatica nobilis"
import sys; from model import *
sp=sys.argv[2]; rs=[x for x in PL if x['species']==sp]; p=cells(rs); bg=np.setdiff1d(PC,p); F=np.stack([G[k].ravel() for k in FT],1)
lo,hi=np.percentile(F[np.r_[p,bg]],[2,98],0); F=np.clip(F,lo,hi)
g=lambda k:G[k]
OKAY=((g('tree')>.5)&(g('tree300')>.4) if sp!='Calluna vulgaris' else (g('crop')<.5)&(g('built300')<.3)&(g('water')<.3)).ravel()
idx=np.r_[p,bg]; y=np.r_[np.ones(len(p)),np.zeros(len(bg))]; X=F[idx]; bl=(idx//W//50)*100+(idx%W)//50; ub=np.unique(bl); rng=np.random.default_rng(3); R=[]
def full(tr):
    a=LR().fit(X[tr],y[tr]); b=RF(); b.n_estimators=60; b.fit(X[tr],y[tr]); m=np.mean([a.predict_proba(F)[:,1],b.predict_proba(F)[:,1]],0).reshape(H,W); m=nd.gaussian_filter(m,1).ravel(); m[~OKAY]-=9; o=np.empty(W*H); o[np.argsort(-m)]=np.arange(W*H)/(W*H); return o
for rep in range(2):
    fo=dict(zip(ub,rng.permutation(len(ub))%5)); f=np.array([fo[b] for b in bl])
    for k in range(5):
        tp=(f==k)&(y>0)
        if tp.any(): R+=list(full(f!=k)[idx[tp]])
R=np.array(R); np.save(D+'r_'+sp.split()[0],full(np.ones(len(y),bool)).reshape(H,W).astype(np.float32))
print('inside mask',OKAY[p].mean().round(2),'land',OKAY.mean().round(2)); print(sp,len(rs),len(p),{a:round(float((R<=a).mean()),2) for a in(.03,.05,.1,.15,.2,.25)},flush=True)
