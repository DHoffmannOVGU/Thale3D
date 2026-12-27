import numpy as np, json
from scipy.optimize import least_squares
def cam(p):
    X,Y,Z,yaw,pit,rol,f=p; cy,sy,cp,sp=np.cos(yaw),np.sin(yaw),np.cos(pit),np.sin(pit)
    d=np.array([cy*cp,sp,sy*cp]); r=np.cross(d,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,d)
    c,s=np.cos(rol),np.sin(rol); return np.array([X,Y,Z]),d,c*r+s*u,-s*r+c*u,f*1000
def proj(p,P,W,H):
    o,d,r,u,f=cam(p); v=np.array(P,float)-o; z=v@d; return np.c_[W/2+f*(v@r)/z, H/2-f*(v@u)/z]
def unproj(p,q,W,H,h=0):
    o,d,r,u,f=cam(p); v=d+r*(q[0]-W/2)/f-u*(q[1]-H/2)/f; t=(h-o[1])/v[1]; w=o+v*t; return round(w[0]),round(w[2])
def fit(C,W,H):
    P=[(a,0,b) for (a,b),_ in C]; Q=np.array([q for _,q in C],float); best=None
    for yaw in (-.4,0,.4):
        for f in (1.2,2):
            r=least_squares(lambda p:(proj(p,P,W,H)-Q).ravel(),[-600,200,-100,yaw,-.25,0,f],loss='soft_l1',f_scale=8,x_scale=[100,50,100,.1,.1,.05,.5],bounds=([-3000,60,-1500,-2,-1.2,-.12,.5],[-160,600,1500,2,0,.12,6]))
            if best is None or r.cost<best.cost: best=r
    print('cam',np.round(best.x,2),'cost',round(best.cost)); e=proj(best.x,P,W,H)-Q
    for (g,q),k in zip(C,e): print('  ',g,q,'err px',np.round(k), '-> ground', unproj(best.x,q,W,H))
    return best.x
c94=[((-148,0),(815,712)),((-114,-64),(628,632)),((-122,-18),(783,662)),((38,-56),(775,493)),((30,-12),(903,512)),((224,-343),(258,322)),((326,-341),(360,287)),((293,-5),(1035,345)),((277,-332),(345,303)),((-42,40),(1052,600))]
c85=[((-148,0),(672,690)),((-42,40),(920,603)),((-52,72),(990,625)),((-24,86),(1048,605)),((-86,124),(1130,675)),((326,-341),(553,376)),((337,-416),(463,352)),((293,-5),(1060,425)),((350,-2),(1098,400)),((165,45),(1088,490)),((-114,-64),(545,612)),((-122,-18),(655,655))]
p94=fit(c94,1200,847); p85=fit(c85,1200,895); json.dump([list(p94),list(p85)],open('cams.json','w'))
U=lambda n,p,H,*qs: print(n,[unproj(p,q,1200,H) for q in qs])
print('1994'); w=(p94,847)
U('long shed w/ arches: front-left, front-right, back-right',*w,(450,425),(730,458),(805,403)); U('black box',*w,(380,398),(440,413),(462,395)); U('brick house',*w,(412,548),(485,560)); U('office block',*w,(500,335),(633,358),(645,345))
U('white hall',*w,(755,350),(868,375),(890,355)); U('sawtooth hall',*w,(480,285),(715,318),(800,290)); U('glass hall',*w,(800,290),(1035,345),(1052,318)); U('brick W of saw',*w,(435,280),(480,288)); U('white1',*w,(150,300),(258,322),(345,303)); U('riverside shed',*w,(350,640),(600,765),(655,740))
print('1985'); w=(p85,895)
U('stacks tall-red, blue-steel, dark, brick',*w,(403,404),(470,468),(402,520),(611,565)); U('stack far-left',*w,(214,345)); U('office',*w,(603,430),(700,440),(718,432)); U('white hall',*w,(785,425),(895,445),(925,425)); U('glass hall',*w,(880,390),(1065,425),(1098,400)); U('saw hall',*w,(670,360),(840,385),(945,360)); U('2nd admin wing',*w,(825,550),(920,590)); U('steelhall dark (400-600,440-520)',*w,(355,500),(500,520),(620,495)); U('white-roof block',*w,(600,590),(790,615),(840,560),(620,540)); U('small office',*w,(475,585),(530,592)); U('gable W',*w,(570,630),(655,655))
