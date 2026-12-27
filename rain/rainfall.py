import numpy as np
# KOSTRA-DWD-2020, grid cell 123158 (Thale), mm for 5,10,15,30,60 min
K={'100':{5:18.7,15:30.0,30:37.4,60:45.2},'30':{15:23.8,30:29.7,60:35.9}}
def euler2(k):
    "Euler type II: 12 five-minute steps, the most intense at the end of the first third"
    d=K[k]; t=np.array(sorted(d)); lt,lh=np.log(t),np.log([d[i] for i in t]); cum=np.exp(np.interp(np.log(np.arange(5,61,5)),lt,lh)); inc=np.sort(np.diff(np.r_[0,cum]))[::-1]
    return np.r_[inc[:4][::-1],inc[4:]]
def series(name): return np.full(12,100/12) if name=='extreme' else euler2('100')
CN=np.array([98,79,81,74,70,100,90,90,85.])   # per land cover class
LAWN,STUBBLE=74,77   # opened ground and swales; fields ploughed along the slope, stubble left on (TR-55, table 2-2, soil group C)
def eff(P,soil,open=0,field=0):
    """effective rain in m/s per class, and for roofs in the last column: all of it, or SCS curve number losses.
    open: share of streets and yards that take in water like a lawn; field: share of the fields that are ploughed along the slope"""
    if not soil: return np.repeat(P[:,None],len(CN)+1,1)/1000/300
    def run(cn): c=np.r_[0,np.cumsum(P)][:,None]; S=25.4*(1000/np.asarray(cn,float)-10)[None]; Ia=.2*S; return np.diff(np.where(c>Ia,(c-Ia)**2/np.maximum(c+.8*S,1e-9),0),axis=0)
    e=run(np.r_[CN,CN[0]]); lawn=run([LAWN])[:,0]; stub=run([STUBBLE])[:,0]
    for k in(0,7): e[:,k]+=(lawn-e[:,k])*open
    e[:,2]+=(stub-e[:,2])*field; return e/1000/300
if __name__=='__main__':
    for n in('100','extreme'): P=series(n); print(n,P.round(1),P.sum().round(1)); print(' runs off',(eff(P,1).sum(0)*3e5).round(1))
