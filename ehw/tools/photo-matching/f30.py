import json,runpy,io,contextlib,numpy as np
with contextlib.redirect_stdout(io.StringIO()): m=runpy.run_path('s/cam.py')
proj=m['proj']; un=m['unproj']
for f in json.load(open('building.geojson'))['features']:
    pass
C=[((-86,124),(232,525)),((40,297),(848,612)),((-52,72),(320,478)),((-32,78),(372,490)),((-12,45),(395,455)),((178,190),(1058,482)),((185,125),(992,450)),((155,77),(858,440))]
def run(C):
    P=[(a,0,b) for (a,b),_ in C]; Q=np.array([q for _,q in C],float); best=None
    for X in (-150,0,100):
      for Z in (500,900,1300):
        for yaw in (-1.2,-1.6,-1.9):
          r=m['least_squares'](lambda p:(proj(p,P,1200,621)-Q).ravel(),[X,200,Z,yaw,-.2,0,1.8*Z/700],loss='soft_l1',f_scale=10,x_scale=[100,50,100,.1,.1,.05,.5],bounds=([-1500,50,330,-3,-1.2,-.12,.6],[1500,500,2500,0,0,.12,7]))
          if best is None or r.cost<best.cost: best=r
    p=best.x; print('cam',np.round(p,2),round(best.cost)); print(np.round(proj(p,P,1200,621)-Q).tolist()); return p
p=run(C); U=lambda n,h,*q: print(n,[un(p,k,1200,621,h) for k in q])
U('front long hall base',0,(405,408),(693,405)); U('tall hall near base / far ridge',0,(300,428),(385,425)); U('tall ridge h22 near,far',22,(342,395),(348,308)); 
U('stacks L: 206,254,278,286,308,385,390,413',0,(206,365),(254,350),(280,420),(287,400),(308,355),(387,350),(413,378)); U('stacks R 590 650 685 773 814(big) 893 562',0,(588,335),(664,330),(684,340),(773,320),(814,393),(893,370),(564,320))
U('sheds behind h10',10,(460,360),(640,360),(468,318),(610,318)); U('white far hall h10',10,(820,300),(1010,296),(1000,320))
w=(m['p85'],895); V=lambda n,h,*q: print(n,[un(m['p85'],k,1200,895,h) for k in q])
V('mill hall eaves h13: L,front corner,backR',13,(352,488),(470,511),(497,500)); V('mill h13 ridge far',13,(410,460),(535,493)); V('low roof by engine h9',9,(420,540),(468,553),(530,537)); V('right hall h13',13,(500,500),(575,507),(603,480)); V('brick stack',0,(613,560)); V('dark stack',0,(404,540)); V('blue stack',0,(471,470)); V('second blue',0,(415,562)); V('E white-front hall h9',9,(780,520),(970,470))
