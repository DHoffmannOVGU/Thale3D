# How many finds lie inside the finished maps. Usage: python check.py <data folder>
import os,re,zlib,base64; from model import *
SITE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../site/ranges/')
for id,sp in (('butterbur','Petasites hybridus'),('feather','Stipa capillata'),('adonis','Adonis vernalis'),('pink','Dianthus gratianopolitanus'),('yew','Taxus baccata'),('lime','Tilia platyphyllos'),('kite','Milvus milvus'),('dipper','Cinclus cinclus')):
    d=re.search(r'"d": "([^"]+)"',open(SITE+id+'.js').read())[1]; v=np.frombuffer(zlib.decompress(base64.b64decode(d)),np.uint8); r=[q for q in PL+BI if q['species']==sp]; c=cells(r); print(id,len(r),'finds',len(c),'squares inside',(v[c]>0).sum())
