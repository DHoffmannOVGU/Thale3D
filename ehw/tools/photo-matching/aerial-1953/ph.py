import sys,re; exec(open('/tmp/a/ov.py').read()); import cv2
exec(open('/home/user/thale3d/ehw/tools/photo-matching/cam.py').read().split('def fit(')[0].replace('import numpy as np, json',''))
CAM={1930:[-152.293,147.9,640.131,-1.22,-.146,.01,1.657],1985:[-595.1596,189.6681,242.1931,-.5358,-.2208,-.0086,1.7394],1994:[-625.2027,198.6826,93.6279,-.3123,-.2553,.0326,2.1155]}
def draw(y,js,out,crop=None,Z=2,only=None):
    im=cv2.imread(f'/tmp/geo/p{y}.jpg'); H,W=im.shape[:2]; im=cv2.resize(im,None,fx=Z,fy=Z,interpolation=2)
    for b in json.load(open(js)):
        if only and b['id'] not in only: continue
        r=rect(b); h=b['wdh'][2]
        for k in (0,1):
            q=proj(CAM[y],np.array([[x,h*k,z] for x,z in r],float),W,H)*Z
            cv2.polylines(im,[q.round().astype(np.int32)],True,(0,255,255) if k else (0,120,255),2 if k else 1)
        q=q.mean(0); cv2.putText(im,b['id'],(int(q[0])-10,int(q[1])),0,.5,(255,255,0),2)
    if crop: x,y0,w,h=[int(v*Z) for v in crop]; im=im[y0:y0+h,x:x+w]
    cv2.imwrite(out,im)
if __name__=='__main__': draw(int(sys.argv[1]),sys.argv[2],sys.argv[3],tuple(map(int,sys.argv[4].split(','))) if len(sys.argv)>4 else None,float(sys.argv[5]) if len(sys.argv)>5 else 2,sys.argv[6].split(',') if len(sys.argv)>6 else None)
