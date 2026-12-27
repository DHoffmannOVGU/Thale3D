# Reads the marked bays of the big car park and the cars that stood there from the aerial photo of 29 May 2026 (20 cm a pixel).
# Usage: python parking.py <folder with the aerial photos (DOP20)>   writes ehw/site/yard-parking.js and a picture to check, /tmp/parking.jpg
# The rows below were read off the photo by eye, to about half a metre. The script moves them onto the painted lines and finds the bays.
import sys,os,math,json,zlib,base64,numpy as np,cv2
from pyproj import Transformer
PHOTO=sys.argv[1]+'/'; SITE=os.path.dirname(os.path.abspath(__file__))+'/../../site/'
X0,Z0,X1,Z1,R=-100,-275,60,20,.1
LON,LAT=11.028333,51.745556; KX=111320*math.cos(math.radians(LAT)); KY=111240; C,S=math.cos(math.pi/6),.5
x,z=np.meshgrid(np.arange(X0,X1,R)+R/2,np.arange(Z0,Z1,R)+R/2); e,n=x*C+z*S,x*S-z*C; E,N=Transformer.from_crs(4326,25832,always_xy=True).transform(LON+e/KX,LAT+n/KY); img=np.zeros(x.shape+(3,),np.uint8)
for t in('326385734','326405734'):
    im=cv2.imread(f'{PHOTO}{t}_2026-05-29_rgb.jpg'); a,_,_,d,cx,cy=[float(v) for v in open(f'{PHOTO}{t}_2026-05-29_rgb.jgw').read().split()]; tx,ty=int(t[2:5])*1000,int(t[5:])*1000; m=(E>=tx)&(E<tx+2000)&(N>=ty)&(N<ty+2000); img[m]=cv2.remap(im,((E-cx)/a).astype(np.float32),((N-cy)/d).astype(np.float32),cv2.INTER_CUBIC)[m]
f=img.astype(np.float32); L=f.min(-1); base=cv2.medianBlur(img.min(-1).astype(np.uint8),21).astype(np.float32); white=np.clip(L-base,0,60) # painted lines: brighter than their surroundings
at=lambda a,x,z:cv2.remap(a,((np.asarray(x)-X0)/R-.5).astype(np.float32),((np.asarray(z)-Z0)/R-.5).astype(np.float32),cv2.INTER_LINEAR)
# line along which bays lie, side (1: left when walking along it, -1: right), from and to as part of its length
ROWS=[([(-64,-92),(-52.8,-147),(-47,-170),(-44.6,-178.5)],-1),([(-44.6,-178.5),(-41,-186),(-31,-200)],-1),([(-31,-200),(-9.5,-230.5),(9,-255)],-1),([(9,-255),(14.5,-259.8),(21,-262),(30,-261.6),(36.5,-260),(41,-256),(43.5,-250)],-1),([(43.5,-250),(40,-230),(33.6,-200.5)],-1),([(31.8,-192),(22.6,-150),(9.3,-89)],-1),
 ([(-24.6,-188.5),(-46,-92)],1),([(-29.3,-171),(-46.4,-91)],-1),([(2.5,-226),(-27.4,-87)],1),([(-1.1,-213.6),(-28.2,-87)],-1),([(26,-247.5),(-8.6,-87)],1),([(25.2,-247.5),(-9.4,-87)],-1),
 ([(-85.2,-77.5),(-87,-50),(-88.4,-14.5)],1),([(-78.5,-4.9),(-18.5,7.4)],1),([(4,-64),(-6.8,-6.5)],-1),([(-67.3,-74),(-75.1,-35.5)],1),([(-49.2,-75.5),(-62.3,-14)],1),([(-50,-75.5),(-63.1,-14)],-1),([(-30.2,-73.5),(-43.8,-10)],1),([(-31,-73.5),(-44.6,-10)],-1),([(-11.6,-73),(-25.6,-6)],1),([(-12.4,-73),(-26.4,-6)],-1)]
def walk(P,step=.1):
    P=np.array(P,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
    if len(P)>2: from scipy.interpolate import PchipInterpolator as I; s=np.arange(0,d[-1],step); q=np.column_stack([I(d,P[:,0])(s),I(d,P[:,1])(s)])
    else: s=np.arange(0,d[-1],step); q=P[0]+(P[1]-P[0])*(s/d[-1])[:,None]
    t=np.gradient(q,axis=0); t/=np.hypot(*t.T)[:,None]; return s,q,t
lines,cars=[],[]; pic=img.copy(); dot=lambda p:tuple(int(round((v-o)/R)) for v,o in zip(p,(X0,Z0)))
for P,side in ROWS:
    best=None
    if len(P)==2: # onto the painted line: shift both ends
        for a in np.arange(-.9,.91,.15):
            for b in np.arange(-.9,.91,.15):
                p,q=np.array(P[0]),np.array(P[1]); t=(q-p)/np.hypot(*(q-p)); m=np.array([-t[1],t[0]]); s,o,_=walk([p+m*a,q+m*b],.5); v=at(white,*o.T).mean()-.6*(abs(a)+abs(b)); best=max(best or (v,None),(v,[tuple(p+m*a),tuple(q+m*b)]),key=lambda k:k[0])
        P=best[1]
    s,q,t=walk(P); n=np.column_stack([-t[:,1],t[:,0]])*-side # towards the bays
    r=np.arange(1.2,4.8,.2); top=(0,)
    for sk in np.arange(-.12,.121,.04): # lines may stand slightly askew
        A=np.array([at(white,*(q+n*k+t*k*sk).T) for k in r]).mean(0); A=A.ravel()
        for p in np.arange(2.35,2.8,.01):
            for o in np.arange(0,p,.1):
                k=np.arange(o,s[-1],p); v=np.interp(k,s,A).mean() if len(k)>3 else 0
                if v>top[0]: top=(v,p,o,sk,len(k))
    if P[0][1]>-8 and P[0][0]<-70: top=(*top[:2],top[2]-top[1]/2,*top[3:]) # the row by the long hall has no lines, only the gaps between its cars
    v,p,o,sk,c=top; K=np.arange(o%p,s[-1]+.01,p); g=lambda k:(np.array([np.interp(k,s,q[:,i]) for i in(0,1)]),np.array([np.interp(k,s,n[:,i]) for i in(0,1)]),np.array([np.interp(k,s,t[:,i]) for i in(0,1)])); print('row',np.round(P[0]),'bay %.2f m, %d lines, contrast %.1f, askew %.2f'%(p,len(K),v,sk),'mean contrast',round(float(A.mean()),1)); 
    for k in K: a,m,u=g(k); b=a+(m+u*sk)*5; lines.append([*a,*b]); cv2.line(pic,dot(a),dot(b),(0,0,255),1)
    cv2.polylines(pic,[np.array([dot(w) for w in q[::10]])],False,(255,0,0),1)
    for k in(K[:-1]+K[1:])/2: # a car: its paint and shadow stand out from the even asphalt
        a,m,u=g(k); d=np.arange(.6,4.7,.2); w=np.arange(-.8,.81,.2); G=a+np.array([[(m+u*sk)*i+u*j for i in d] for j in w]); px=np.dstack([at(f[...,h],G[...,0],G[...,1]) for h in range(3)]); lum=px.mean(-1); hue=(px.max(-1)-px.min(-1)); spread=lum.std()+hue.std()
        if spread>17: roof=np.median(px[2:7,6:14].reshape(-1,3),0)[::-1]; mid=a+(m+u*sk)*2.55; cars.append([*mid,math.atan2(m[1]+u[1]*sk,m[0]+u[0]*sk),*roof]); cv2.circle(pic,dot(mid),6,(0,255,255),2)
for P,_ in ROWS: lines+=[[*a,*b] for a,b in zip(walk(P)[1][::20],walk(P)[1][20::20])] # the long lines
# islands and hatched areas, read off by eye
for P in([(-34.8,-172.3),(-32.8,-177),(-19.6,-196.7),(-18.5,-197.4),(-17.4,-196.4),(-19.1,-187.8),(-24.5,-188.9),(-29.3,-171.2),(-34.8,-172.3)],[(-6.4,-214.7),(7.8,-235),(9,-235.7),(9.9,-234.7),(8,-225),(2.5,-226),(-1.1,-213.6),(-6.4,-214.7)],[(-75.6,-34.5),(-77.1,-16.3),(-72.6,-15.4),(-70.6,-33.4),(-75.6,-34.5)],[(-70,-74),(-75.2,-50),(-76.6,-34.5)]): lines+=[[*a,*b] for a,b in zip(P,P[1:])]
def hatch(P,ang,gap=1.1):
    from shapely.geometry import Polygon,LineString
    g=Polygon(P); c=np.array(g.centroid.coords[0]); u=np.array([math.cos(ang),math.sin(ang)]); v=np.array([-u[1],u[0]])
    for k in np.arange(-15,15,gap): q=g.intersection(LineString([c+v*k-u*30,c+v*k+u*30])); [lines.append([*l.coords[0],*l.coords[-1]]) for l in getattr(q,'geoms',[q]) if l.length>.4]
    e=list(g.exterior.coords); lines.extend([*a,*b] for a,b in zip(e,e[1:]))
strip=lambda a,b,w:[a,b,(b[0],b[1]+w),(a[0],a[1]+w)]
hatch([(20.2,-249),(23,-250.2),(28,-250.5),(30.6,-249),(31.7,-246.5),(26,-248)],-.45); hatch([(-83.8,-79),(-79.8,-83.5),(-79.8,-79)],-.8); hatch([(-75.6,-50),(-73,-50),(-75.2,-36),(-76.6,-36)],1.2); hatch([(-88.4,-14),(-83.5,-14),(-83.5,-7.8)],.8)
for a,b,w in(((-52,-90.2),(-40.3,-88.2),1.1),((-33.5,-87),(-22,-84.8),1.1),((-15,-85),(8,-83.5),1.8),((-79.5,-83.6),(-60.5,-81.7),1.7),((-54.2,-80),(-42.6,-78),1.4),((-36,-77.6),(-24,-75.4),1),((-17.3,-74.6),(.4,-71),.8)): hatch(strip(a,b,w),1.05)
cars=np.array(cars); print('lines',len(lines),'cars',len(cars))
TONES=np.array([[238,238,235],[176,180,184],[110,114,118],[40,43,47],[32,62,120],[168,38,34],[196,110,60]]); raw=cars[:,3:]; v=np.clip((raw-60)*1.25,0,255); tone=np.argmin(((v[:,None]-TONES[None])**2).sum(-1),1); print(np.bincount(tone))
pk=lambda a:base64.b64encode(zlib.compress(np.asarray(a).astype('<i2').T.tobytes(),9)).decode()
open(SITE+'yard-parking.js','w').write('// The big car park as on the state\'s aerial photo of 29 May 2026 (LVermGeo ST, dl-de/by-2-0), read by tools/yard-bake/parking.py.\n// lines: painted bay lines [x, z, x, z] in cm; cars: x, z in cm, direction in 1/1000, tone\nexport const TONES = '+json.dumps([int(a)<<16|int(b)<<8|int(c) for a,b,c in TONES.tolist()])+";\nexport const LINES = '"+pk(np.round(np.array(lines)*100))+"';\nexport const CARS = '"+pk(np.column_stack([np.round(cars[:,:2]*100),np.round(cars[:,2]*1000),tone]))+"';\n")
cv2.imwrite('/tmp/parking.jpg',pic[::1,::1],[1,88])
