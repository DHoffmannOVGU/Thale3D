# Runs one case: python simulate.py <input.npz> 100|extreme <soil takes in water 0|1> <seconds> <name>
import os; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/')
import sys,numpy as np; from swe import run; from rainfall import *
inp,rn,soil,T,tag=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4]),sys.argv[5]; wall=float(sys.argv[6]) if len(sys.argv)>6 else 0
f=np.load(inp); r=int(f['r']); 
R=eff(series(rn),soil,**{k:float(f[k]) for k in('open','field') if k in f.files}); r_=run(f['z']-250,f['solid'],f['n'],f['mask'],f['cls'],R,300,f['roof'],f['cul'],r,T,300,D+f'{tag}.bin',wall=wall)
np.savez(D+f'{tag}.npz',**{k:v for k,v in r_.items() if k!='obq'})
