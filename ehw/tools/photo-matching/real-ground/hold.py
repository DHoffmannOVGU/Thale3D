_s=open('shift.py').read(); exec(_s[:_s.index("for y,CC in")])
HO=[((30,-12),(405,408)),((145,8),(693,405))]
def rep(n,p,flat):
    print(n); 
    for (g,q) in HO:
        w=un(p,q,SZ[1930]) if not flat else [unproj(p,q,*SZ[1930])[0],0,unproj(p,q,*SZ[1930])[1]]; print('   held-out',g,'-> (%d, %d) off %.0f m'%(w[0],w[2],math.hypot(w[0]-g[0],w[2]-g[1])))
    for m,q in {'steel near base':(300,428),'steel far':(385,425),'stack 814':(814,393),'stack 206':(206,365),'stack 254':(254,350),'stack 413':(413,378),'stack 588':(588,335)}.items():
        w=un(p,q,SZ[1930]) if not flat else [unproj(p,q,*SZ[1930])[0],0,unproj(p,q,*SZ[1930])[1]]; print('     ',m,'(%d, %d)'%(w[0],w[2]))
rep('OLD flat',OLD[1930],True); rep('NEW',NEW[1930],False)
_t=open('refit2.py').read(); exec(_t[_t.index('def fit30'):_t.index("print('OLD on flat'")]); STARTS=[(-152,640)]
import io
p=fit30(c30+HO); rep('NEW + sheet hall',p,False)
STARTS=[(-152,640)]; p2=fit30(c30+HO,clear=8); rep('NEW + sheet hall, 8 m above ground',p2,False)
