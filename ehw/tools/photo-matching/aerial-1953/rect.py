sys_argv=__import__('sys').argv
import sys
exec(open('/tmp/a/z2.py').read().split("if __name__")[0])
def ortho(x0,x1,z0,z1,m,h=8):
    X,Z=np.meshgrid(np.arange(x0,x1,m),np.arange(z0,z1,m)); e=X*C+Z*S; n=X*S-Z*C; a,b=(e-e0)/500,(n-n0)/500; w=1+a*p[6]+b*p[7]
    u=(a*p[0]+b*p[1]+p[2])/w; v=(a*p[3]+b*p[4]+p[5])/w; k=1+h/C_['H']; u=PP[0]+(u-PP[0])*k; v=PP[1]+(v-PP[1])*k
    return cv2.remap(im,u.astype(np.float32),v.astype(np.float32),cv2.INTER_CUBIC)
if __name__=='__main__':
    x0,x1,z0,z1=map(float,sys.argv[4].split(',')); m=float(sys.argv[2]); o=cv2.cvtColor(ortho(x0,x1,z0,z1,m),8); mode=sys.argv[5]
    st=int(sys.argv[6]) if len(sys.argv)>6 else 20
    for x in range(int(math.ceil(x0/st))*st,int(x1),st): i=int((x-x0)/m); cv2.line(o,(i,0),(i,o.shape[0]),(0,190,0),1); cv2.putText(o,str(x),(i+2,11),0,.42,(0,0,255),1)
    for z in range(int(math.ceil(z0/st))*st,int(z1),st): i=int((z-z0)/m); cv2.line(o,(0,i),(o.shape[1],i),(0,190,0),1); cv2.putText(o,str(z),(2,i-2),0,.42,(0,0,255),1)
    if mode!='g':
        for b in D['B']:
            r=rect(b)
            if not r or b['id']=='park' or b['y'][1]<1953 or b['y'][0]>1953: continue
            cv2.polylines(o,[np.array([((x-x0)/m,(z-z0)/m) for x,z in r],np.int32)],True,(255,120,0) if b['cert']=='a' else (0,150,255),2); cv2.putText(o,b['id'],(int((b['p'][0]-x0)/m),int((b['p'][1]-z0)/m)),0,.6,(0,0,255),2)
            for s in b.get('st') or []:
                if s[3]<=1953<=s[4]: cv2.circle(o,(int((s[0]-x0)/m),int((s[1]-z0)/m)),7,(255,0,255),2)
    cv2.imwrite(sys.argv[3],o,[1,88])
