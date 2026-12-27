# Laser-scan ground heights (DGM1) from Mapterhorn, zoom 16 (0.74 m per pixel), resampled to a 1 m grid in UTM 32N
import urllib.request,math,io,sys,numpy as np
from concurrent.futures import ThreadPoolExecutor
from pmtiles.reader import Reader
from PIL import Image
from rasterio.warp import transform
from scipy.ndimage import map_coordinates
E0,N0,W,H=[int(v) for v in sys.argv[1:5]]; OUT=sys.argv[5]   # lower-left corner, size m
def g(o,n):
    for k in range(5):
        try: return urllib.request.urlopen(urllib.request.Request('https://download.mapterhorn.com/6-33-21.pmtiles',headers={'Range':f'bytes={o}-{o+n-1}','User-Agent':'pmtiles'}),timeout=40).read()
        except Exception:
            if k==4: raise
cache={}
def gc(o,n):
    if (o,n) not in cache: cache[(o,n)]=g(o,n)
    return cache[(o,n)]
Z=16;n=2**Z;S=512
def px(E,N):
    lo,la=transform('EPSG:25832','EPSG:4326',E.ravel(),N.ravel()); lo=np.array(lo);la=np.radians(np.array(la))
    return ((lo+180)/360*n*S).reshape(E.shape),((1-np.arcsinh(np.tan(la))/np.pi)/2*n*S).reshape(E.shape)
ce,cn=np.meshgrid([E0,E0+W],[N0,N0+H]); X,Y=px(ce.astype(float),cn.astype(float))
x0,x1=int(X.min()//S),int(X.max()//S); y0,y1=int(Y.min()//S),int(Y.max()//S)
T=[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]; print(len(T),'tiles')
r=Reader(gc); r.get(Z,*T[0])
def one(t):
    b=r.get(Z,*t); a=np.array(Image.open(io.BytesIO(b)).convert('RGB')); return t,a[...,0].astype(np.float32)*256+a[...,1]+a[...,2].astype(np.float32)/256-32768
A=np.zeros(((y1-y0+1)*S,(x1-x0+1)*S),np.float32)
with ThreadPoolExecutor(24) as e:
    for (x,y),a in e.map(one,T): A[(y-y0)*S:(y-y0+1)*S,(x-x0)*S:(x-x0+1)*S]=a
out=np.zeros((H,W),np.float32)
# projection is smooth: evaluate every 50 m, interpolate
gx=np.arange(0,W+51,50.);gy=np.arange(0,H+51,50.); GX,GY=np.meshgrid(E0+gx,N0+H-gy); PX,PY=px(GX,GY)
def row(b):
    i=np.arange(b,min(b+200,H)); c=np.array(np.meshgrid((i+.5)/50,(np.arange(W)+.5)/50,indexing='ij'))
    out[i]=map_coordinates(A,[map_coordinates(PY,c,order=1)-y0*S-.5,map_coordinates(PX,c,order=1)-x0*S-.5],order=1)
with ThreadPoolExecutor(4) as e: list(e.map(row,range(0,H,200)))
np.savez(OUT,h=out,e0=E0,n0=N0); print(out.shape,out.min(),out.max())
