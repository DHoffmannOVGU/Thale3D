import math,json,numpy as np
from PIL import Image,ImageDraw
C={1930:[-188.58,139.5,748.67,-1.22,-0.12,-0.02,2.01],1985:[-593.11541,182.48256,244.7831,-0.53969,-0.21081,-0.02542,1.73447],1994:[-641.17999,201.29863,102.19708,-0.31691,-0.25156,0.01001,2.15795]}
def pr(y,p,S):
    x0,y0,z0,yaw,pit,rol,f=C[y]; d=np.array([math.cos(yaw)*math.cos(pit),math.sin(pit),math.sin(yaw)*math.cos(pit)]); r=np.cross(d,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,d); c,s=math.cos(rol),math.sin(rol); R=r*c+u*s; U=u*c-r*s
    v=np.array(p)-[x0,y0,z0]; k=f*1000/(v@d); return S[0]/2+k*(v@R),S[1]/2-k*(v@U)
W=json.load(open('/tmp/w/west.json'))
B={'zehn':(194,160),'admin':(-32,64),'hbf':(190,70),'museum':(-76,69),'church':(-86,124),'petri':(39,292),'long':(-98,24),'sheet':(88,-25)}
if __name__=='__main__':
    for y,L in {1930:[('zehn',120,130),('petri',110,170),('church',90,120),('admin',90,90),('hbf',90,70),('museum',80,80)],1985:[('zehn',90,80),('admin',110,90),('hbf',80,60),('museum',90,80),('long',110,90),('sheet',120,90)],1994:[('admin',110,100),('long',130,110),('sheet',130,100),('hbf',70,80)]}.items():
        im=Image.open(f'/tmp/geo/p{y}.jpg').convert('RGB'); o=Image.new('RGB',(1950,1300 if len(L)>3 else 650)); 
        for i,(n,a,b) in enumerate(L):
            u,v=pr(y,(B[n][0],8,B[n][1]),im.size); print(y,n,round(u),round(v))
            s=min(640/(2*a),640/(2*b)); q=im.crop((int(u-a),int(v-b),int(u+a),int(v+b))).resize((int(2*a*s),int(2*b*s)),3); ImageDraw.Draw(q).text((5,5),f'{y} {n}',fill='red'); o.paste(q,(i%3*650,i//3*650))
        o.save(f'/tmp/w/c{y}.jpg',quality=92)
