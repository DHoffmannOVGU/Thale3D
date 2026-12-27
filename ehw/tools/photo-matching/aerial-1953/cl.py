# python3 cl.py params m out x0,x1,z0,z1 step [rects json]
import sys; av=sys.argv; exec(open('/tmp/a/rect.py').read().split("\nif __name__")[0])
x0,x1,z0,z1=map(float,av[4].split(',')); m=float(av[2]); st=int(av[5]); o=ortho(x0,x1,z0,z1,m)
f=o.astype(np.float32)/255; hi=np.clip((f-.75)/.25,0,1); lo=np.clip(f/.75,0,1); o=(255*(.45*lo+.55*hi**1.5)).astype(np.uint8); o=cv2.cvtColor(cv2.createCLAHE(2,(6,6)).apply(o),8)
for x in range(int(math.ceil(x0/st))*st,int(x1)+1,st):
    for z in range(int(math.ceil(z0/st))*st,int(z1)+1,st): i,j=int((x-x0)/m),int((z-z0)/m); cv2.circle(o,(i,j),2,(0,220,0),-1)
for x in range(int(math.ceil(x0/st))*st,int(x1)+1,st): cv2.putText(o,str(x),(int((x-x0)/m)+2,12),0,.45,(0,0,255),1)
for z in range(int(math.ceil(z0/st))*st,int(z1)+1,st): cv2.putText(o,str(z),(2,int((z-z0)/m)-2),0,.45,(0,0,255),1)
if len(av)>6:
    for b in json.load(open(av[6])):
        cv2.polylines(o,[np.array([((x-x0)/m,(z-z0)/m) for x,z in rect(b)],np.int32)],True,(0,140,255),2); q=(int((b['p'][0]-x0)/m)-20,int((b['p'][1]-z0)/m)); cv2.putText(o,b['id'],q,0,.55,(255,60,0),2)
cv2.imwrite(av[3],o,[1,90])
