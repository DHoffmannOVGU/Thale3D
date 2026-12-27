import sys; sys.path.insert(0,'/tmp/w')
from cr import *
def G(y,u,v,S,h=0):
    x0,y0,z0,yaw,pit,rol,f=C[y]; d=np.array([math.cos(yaw)*math.cos(pit),math.sin(pit),math.sin(yaw)*math.cos(pit)]); r=np.cross(d,[0,1,0]); r/=np.linalg.norm(r); U0=np.cross(r,d); c,s=math.cos(rol),math.sin(rol); R=r*c+U0*s; U=U0*c-r*s
    q=d+R*(u-S[0]/2)/(f*1000)-U*(v-S[1]/2)/(f*1000); t=(h-y0)/q[1]; return [round(x0+q[0]*t,1),round(z0+q[2]*t,1)]
S=(1200,621)
for n,u,v,h in [('hall gable L',208,430,0),('hall gable R',255,427,0),('eave far L',204,372,7),('ridge far',232,370,11),('small L',158,433,0),('small R',188,433,0)]: print(n,G(1930,u,v-4,S,h))
o=Image.open('/tmp/geo/p1930.jpg').convert('RGB').crop((60,340,330,520)).resize((1620,1080),3)
d=ImageDraw.Draw(o)
for u in range(80,330,20): d.text(((u-60)*6,0),str(u),fill='red')
for v in range(360,520,20): d.text((0,(v-340)*6),str(v),fill='red')
m=Image.open('/tmp/w/m1930.png').crop((120,680,660,1040)).resize((1620,1080))
w=Image.new('RGB',(1620,2160)); w.paste(o,(0,0)); w.paste(m,(0,1080)); w.save('/tmp/w/n2.jpg',quality=88)
print('---')
for n,u,v,h in [('hall L',208,437,0),('hall R',256,435,0),('hall far ridge',225,381,12),('hall near ridge',231,413,12),('villa L',106,432,0),('villa R',154,433,0),('cottage L',172,433,0),('cottage R',192,433,0),('shed L',161,415,0),('shed R',191,412,0),('timber L',178,392,0),('timber R',206,392,0),('timber far',168,385,0),('wall L',60,437,0),('wall R',300,434,0)]: print(n,[float(q) for q in G(1930,u,v,S,h)])
