"""Step 2: reads area, slope and direction of every roof face from the state survey's 3D buildings (LoD2 CityGML, DATA/lod2/*.gz).

python lod2.py addresses    writes DATA/addresses.pkl instead: street and house number of every building that has them

Source: (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0.
"""
import os
import sys

DATA = os.path.expanduser(os.environ.get("ENERGY_DATA", "~/energy-data")) + "/"  # working folder, see energy/README.md
import glob,gzip,pickle,sys,numpy as np
from lxml import etree
from multiprocessing import Pool
B='{http://www.opengis.net/citygml/building/1.0}';G='{http://www.opengis.net/gml}';N='{http://www.opengis.net/citygml/generics/1.0}'
def one(f):
    out=[]
    for ev,b in etree.iterparse(gzip.open(f),tag=B+'Building'):
        key=''
        for a in b.findall(N+'stringAttribute'):
            if a.get('name')=='Gemeindeschluessel': key=a[0].text
        fu=b.findtext(B+'function'); faces=[];ground=0;rt=[r.text for r in b.iter(B+'roofType')]; h=max([float(x.text) for x in b.iter(B+'measuredHeight')] or [0])
        for tag in('RoofSurface','GroundSurface'):
            for s in b.iter(B+tag):
                for poly in s.iter(G+'Polygon'):
                    rings=[]
                    for k in (G+'exterior',G+'interior'):
                        for r in poly.findall(k):
                            t=' '.join(x.text for x in r.iter(G+'posList')) or ' '.join(x.text for x in r.iter(G+'pos'))
                            rings.append(np.array(t.split(),float).reshape(-1,3))
                    if not rings: continue
                    n=np.zeros(3)
                    for i,p in enumerate(rings):
                        v=.5*np.cross(p[:-1]-p[0],p[1:]-p[0]).sum(0)
                        n=v if i==0 else n-np.sign(v@n)*v
                    if tag=='GroundSurface': ground+=abs(n[2]); continue
                    if n[2]<0: n=-n
                    A=np.linalg.norm(n)
                    if A<.5: continue
                    faces.append((A,np.degrees(np.arccos(n[2]/A)),np.degrees(np.arctan2(n[0],n[1]))%360,rings))
        out.append(dict(id=b.get(G+'id'),key=key,fn=fu,rt=rt,h=h,ground=ground,faces=faces)); b.clear()
    return out
X='{urn:oasis:names:tc:ciq:xsdschema:xAL:2.0}'
def address(f):
    out={}
    for ev,b in etree.iterparse(gzip.open(f),tag=B+'Building'):
        street,number=(next((x.text.strip() for x in b.iter(X+k) if x.text),'') for k in('ThoroughfareName','ThoroughfareNumber'))
        if street and number: out[b.get(G+'id')]=(street,number)
        b.clear()
    return out
if __name__=='__main__' and sys.argv[1:]==['addresses']:
    with Pool(4) as p: A={k:v for d in p.map(address,sorted(glob.glob(DATA+'lod2/*.gz')),chunksize=1) for k,v in d.items()}
    pickle.dump(A,open(DATA+'addresses.pkl','wb')); print(len(A),'addresses'); sys.exit()
if __name__=='__main__':
    with Pool(4) as p: R=sum(p.map(one,sorted(glob.glob(DATA+'lod2/*.gz')),chunksize=1),[])
    d={}; 
    for r in R: d.setdefault(r['id'],r)
    R=list(d.values()); pickle.dump(R,open(DATA+'roofs.pkl','wb'))
    import collections as C
    T=[r for r in R if r['key'].startswith('15085330')]; print(len(R),len(T),C.Counter(r['key'] for r in R).most_common(5))
    print(C.Counter(r['fn'] for r in T).most_common(15)); print(C.Counter(x for r in T for x in r['rt']).most_common(12))
    g=np.array([r['ground'] for r in T]); print('ground',g.sum(),'>50:',(g>50).sum(),g[g>50].sum(),'town rule GWh',g[g>50].sum()*.11/1000)
    a=np.array([f[:3] for r in T for f in r['faces']]); print('faces',len(a),'area',a[:,0].sum()); print(np.histogram(a[:,1],[0,5,15,25,35,45,55,65,91],weights=a[:,0]))
