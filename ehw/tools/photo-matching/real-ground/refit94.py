# 1994 camera with clear sight lines: the plain fit in refit.py puts a ridge in front of the camera.
import os; D=os.path.dirname(os.path.abspath(__file__))
_s=open(os.path.join(D,'shift.py')).read(); exec(_s[:_s.index("NEW[1985]=")])
def block(p,C): # worst height by which the ground rises into the sight lines
    out=[]
    for (a,b),_ in C:
        t=np.linspace(.02,.93,60); x=p[0]+(a-p[0])*t; z=p[2]+(b-p[2])*t; y=p[1]+(G(a,b)-p[1])*t; g=laser('near',*ll(x,z))-Y0; out.append((g-y).max())
    return max(out)
def go(y,C,st):
    P=[(a,G(a,b),b) for (a,b),_ in C]; Q=np.array([q for _,q in C],float); best=None; o=OLD[y]
    def res(p): return np.r_[(proj(p,P,*SZ[y])-Q).ravel(),max(0,G(p[0],p[2])+2-p[1])*3,max(0,block(p,C)+1)*3]
    for x,z in st:
        for f in (1.6,2,2.4):
            r=least_squares(res,[x,G(x,z)+15,z,o[3],o[4],0,f],loss='soft_l1',f_scale=8,x_scale=[50,20,50,.1,.1,.05,.3],bounds=([-1500,20,-600,-1.2,-1,-.15,.8],[-250,500,900,.6,.1,.15,5]),max_nfev=100)
            if best is None or r.cost<best.cost: best=r
    p=best.x; e=proj(p,P,*SZ[y])-Q; print(y,np.round(p,4).tolist(),'cost',round(best.cost),'rms %.1f'%np.sqrt((e**2).sum(1).mean()),'above ground %.1f'%(p[1]-G(p[0],p[2])),'sight blocked %.1f'%block(p,C)); print('   ',np.round(e).astype(int).tolist())
for y,p in {1930:NEW[1930],1985:[-595.1596,189.6681,242.1931],1994:[-674.4116,218.5281,107.0267]}.items(): print(y,'sight blocked by %.1f m'%block(p,CP[y]))
go(1994,c94,[(-600,100),(-560,80),(-520,60),(-600,160)]); go(1985,c85,[(-595,242)])
print('slope along the view', [(x,round(G(x,100))) for x in range(-760,-300,40)])
