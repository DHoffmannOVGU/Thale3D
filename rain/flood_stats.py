# Figures of the flood run: rise at the inn Königsruhe, water in the town. Usage: python flood_stats.py [name of the result]
import os,sys,json,numpy as np
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/'); tag=sys.argv[1] if len(sys.argv)>1 else 'F'
q=np.load(D+tag+'.npz'); z,X0,Y1=q['z'],int(q['x0']),int(q['y1']); n=z.size; K=os.path.getsize(D+tag+'.bin')//(4*n); M=np.memmap(D+tag+'.bin','f4','r',shape=(K,*z.shape))
def low(E,N,r=20): j,i,k=(Y1-N)//2,(E-X0)//2,r//2; a=z[j-k:j+k+1,i-k:i+k+1]; b=np.unravel_index(a.argmin(),a.shape); return j-k+b[0],i-k+b[1]
for nm,E,N in(('Bode at Königsruhe',639270,5733335),('Bode 100 m above',639184,5733384),('Bode at the ironworks',639904,5735152)): c=low(E,N); print(nm,'depth in m every 15 min',[round(float(M[k][c]),1) for k in range(0,K,3)])
f=np.load(D+'in2.npz'); a,b=(int(f['y1'])-Y1)//2,(X0-int(f['x0']))//2; s=(slice(a,a+z.shape[0]),slice(b,b+z.shape[1])); land=~f['solid'][s]&(f['cls'][s]!=5); W=(slice((Y1-5736300)//2,(Y1-5734000)//2),slice((639200-X0)//2,(642700-X0)//2))
for t in(.1,.3,1): print('land in the town at or above',t,'m:',round(float(((q['hm'][W]>=t)&land[W]).sum()*4/1e4)),'ha')
