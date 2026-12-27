import json,math,runpy,io,contextlib,numpy as np
with contextlib.redirect_stdout(io.StringIO()): m=runpy.run_path('s/cam.py')
c,s=math.cos(math.pi/6),math.sin(math.pi/6)
def xf(p): e=(p[0]-11.028333)*111320*math.cos(math.radians(51.745556)); n=(p[1]-51.745556)*111240; return (e*c+n*s,-(-e*s+n*c))
P=[xf(p) for p in [[11.026565,51.7464397],[11.0263831,51.7464045],[11.0264755,51.7462214],[11.0266574,51.7462566]]]; print('engine house',np.round(P,1))
G=[(x,h,z) for x,z in P for h in (0,9)]
print('in 1985',np.round(m['proj'](m['p85'],G,1200,895))[::2].tolist()); print('in 1994',np.round(m['proj'](m['p94'],G,1200,847))[::2].tolist())
C=[((-86,124),(232,525)),((40,297),(848,612)),((-32,78),(370,490)),((-52,72),(320,478)),((30,-12),(405,408)),((145,8),(693,405)),((155,77),(858,440)),((229,72),(942,430)),((-76,75),(285,497))]
P=[(a,0,b) for (a,b),_ in C]; Q=np.array([q for _,q in C],float); best=None; proj=m['proj']
for X in (-100,0,150):
  for yaw in (-1.0,-1.5,-1.9):
    for f in (1.2,2.2):
      r=m['least_squares'](lambda p:(proj(p,P,1200,621)-Q).ravel(),[X,150,600,yaw,-.2,0,f],loss='soft_l1',f_scale=10,x_scale=[100,50,100,.1,.1,.05,.5],bounds=([-1500,50,200,-3,-1.2,-.12,.6],[1500,500,2500,0,0,.12,6]))
      if best is None or r.cost<best.cost: best=r
p=best.x; print('1930 cam',np.round(p,2),round(best.cost)); print(np.round(proj(p,P,1200,621)-Q).tolist())
json.dump([list(m['p94']),list(m['p85']),list(p)],open('cams.json','w'))
