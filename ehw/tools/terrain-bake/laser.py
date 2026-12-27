# Cuts laser-scan ground heights (Mapterhorn tiles; LVermGeo Sachsen-Anhalt and neighbours) to npz in web mercator pixels
import sys,os,io,math,json,urllib.request,numpy as np
from concurrent.futures import ThreadPoolExecutor
from pmtiles.reader import Reader
from PIL import Image
D=sys.argv[1]+'/'; LAT,LON=51.745556,11.028333
def rng(u):
    def get(o,n):
        for k in range(4):
            try: return urllib.request.urlopen(urllib.request.Request(u,headers={'Range':f'bytes={o}-{o+n-1}','User-Agent':'pmtiles'}),timeout=40).read()
            except Exception as e:
                if k==3: raise
    return get
B='https://download.mapterhorn.com/'
def cut(name,z,half,u):
    r=Reader(rng(B+u)); n=2**z; dlo=half/(111320*math.cos(math.radians(LAT))); dla=half/111240
    X=lambda lo:(lo+180)/360*n; Y=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
    x0,x1,y0,y1=int(X(LON-dlo)),int(X(LON+dlo)),int(Y(LAT+dla)),int(Y(LAT-dla)); r.header(); T=[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
    def one(t):
        b=r.get(z,*t); a=np.array(Image.open(io.BytesIO(b)).convert('RGB')).astype(np.float32); return t,a[...,0]*256+a[...,1]+a[...,2]/256-32768
    with ThreadPoolExecutor(12) as e: R=list(e.map(one,T))
    s=R[0][1].shape[0]; A=np.zeros(((y1-y0+1)*s,(x1-x0+1)*s),np.float32)
    for (x,y),a in R: A[(y-y0)*s:(y-y0+1)*s,(x-x0)*s:(x-x0+1)*s]=a
    np.savez(D+'dgm_'+name,a=A,z=z,x0=x0,y0=y0,s=s); print(name,len(T),A.shape,A.min(),A.max())
if __name__=='__main__': {'near':lambda:cut('near',14,4500,'6-33-21.pmtiles'),'mid':lambda:cut('mid',12,18200,'planet.pmtiles'),'far':lambda:cut('far',10,72500,'planet.pmtiles')}[sys.argv[2]]()
