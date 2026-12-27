# Compares the solver with cases that have a known answer
import numpy as np; from swe import run
Z=np.zeros
def go(z,h0,man=0.,rain=0.,T=10,dx=1.,fr=1e9,obs=None,obdt=1,sol=None,mask=None):
    H,W=z.shape; m=np.ones((H,W)) if mask is None else mask; m=m.copy(); m[[0,-1]]=0; m[:,[0,-1]]=0
    return run(z,Z((H,W)) if sol is None else sol,np.full((H,W),man),m,Z((H,W)),[[rain]],1e9,Z((H,W)),[],dx,T,fr,'/tmp/t.bin',h0,obs=obs,obdt=obdt)
rng=np.random.default_rng(1)
# 1 lake at rest over rough ground with a building
z=rng.random((60,80))*3; z[[0,-1]]=9; z[:,[0,-1]]=9; h=np.maximum(2-z,0); h[[0,-1]]=0; s=Z(z.shape); s[20:30,30:40]=1; h[s>0]=0
r=go(z,h,.03,T=60,sol=s); print('lake at rest: max change',abs(r['h']-h).max())
# 2 dam break on dry bed (Ritter)
W=1000; z=Z((5,W)); h=Z((5,W)); h[:,:500]=2; z[[0,-1]]=0; m=np.ones((5,W)); 
r=go(np.where(np.arange(5)[:,None]%4==0,9.,0)+z,h*(np.arange(5)[:,None]%4>0),0,T=30); x=np.arange(W)-499.5; c=np.sqrt(9.81*2); e=np.where(x<-c*30,2,np.where(x<2*c*30,(2*c-x/30)**2/(9*9.81),0)); e[x>2*c*30]=0
print('dam break: mean error m',abs(r['h'][2]-e)[200:].mean(),'at dam',r['h'][2,499],'exact',8/9)
# 3 steady rain on a slope: discharge at the foot = rain*length; depth = Manning
for S,n in((.05,.05),(.5,.12)):
    W=402; z=np.tile((W-np.arange(W))*S,(5,1)); z[[0,-1]]+=9; R=50/3.6e6; r=go(z,Z(z.shape),n,R,T=5000); L=399.5; q=R*L; print('rain on slope',S,'depth mm',r['h'][2,200]*1e3,'Manning',(q*.5*n/S**.5)**.6*1e3)
# 4 closed basin mass balance
z=rng.random((60,80))*3; z[[0,1,-1,-2]]=50; z[:,[0,1,-1,-2]]=50; r=go(z,Z(z.shape),.03,50/3.6e6,T=3600); print('mass: rain',r['log'][-1,1],'stored',r['h'].sum(dtype='f8'))
