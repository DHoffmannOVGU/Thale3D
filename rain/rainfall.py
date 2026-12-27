import numpy as np
# KOSTRA-DWD-2020, grid cell 123158 (Thale), mm for 5,10,15,30,60 min
K={'100':{5:18.7,15:30.0,30:37.4,60:45.2},'30':{15:23.8,30:29.7,60:35.9}}
def euler2(k):
    "Euler type II: 12 five-minute steps, the most intense at the end of the first third"
    d=K[k]; t=np.array(sorted(d)); lt,lh=np.log(t),np.log([d[i] for i in t]); cum=np.exp(np.interp(np.log(np.arange(5,61,5)),lt,lh)); inc=np.sort(np.diff(np.r_[0,cum]))[::-1]
    return np.r_[inc[:4][::-1],inc[4:]]
def series(name): return np.full(12,100/12) if name=='extreme' else euler2('100')
CN=np.array([98,79,81,74,70,100,90,90,85.])   # per land cover class
def eff(P,soil):
    "effective rain in m/s per class: all of it, or SCS curve number losses"
    if not soil: return np.repeat(P[:,None],len(CN),1)/1000/300
    c=np.r_[0,np.cumsum(P)][:,None]; S=25.4*(1000/CN-10)[None]; Ia=.2*S; e=np.where(c>Ia,(c-Ia)**2/np.maximum(c+.8*S,1e-9),0); return np.diff(e,axis=0)/1000/300
if __name__=='__main__':
    for n in('100','extreme'): P=series(n); print(n,P.round(1),P.sum().round(1)); print(' runs off',(eff(P,1).sum(0)*3e5).round(1))
