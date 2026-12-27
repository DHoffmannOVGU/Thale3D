cd /tmp/w; M="let r=document.querySelector('input[type=range]');r.value=r.min;r.dispatchEvent(new Event('input',{bubbles:true}));for(const i of ['panel','tools'])document.getElementById(i).style.visibility='hidden';window.__r=JSON.stringify([...document.querySelectorAll('#pic')].map(e=>[e.style.left,e.style.top,e.style.width,e.style.height]));console.error(window.__r+document.getElementById('stage').getBoundingClientRect().top)"
timeout 110 node shot.mjs 2400 1500 "photo-1930,4,light,$M" "photo-1985,4,light,$M" "photo-1994,4,light,$M" | tee cmp.txt
python3 - <<'P'
import re,json
from PIL import Image
R=re.findall(r'ERR \[\[(.*?)\]\]([\d.]+)',open('/tmp/w/cmp.txt').read())
P=[]
for y,(r,t) in zip((1930,1985,1994),R):
    l,tp,w,h=[float(v) for v in re.findall(r'([\d.]+)px',r)]; t=float(t)
    m=Image.open(f'/tmp/w/2400-photo-{y}-light-a.jpg').crop((int(l),int(t+tp),int(l+w),int(t+tp+h))); p=Image.open(f'/tmp/geo/p{y}.jpg').convert('RGB'); m=m.resize((p.width*2,p.height*2)); m.save(f'/tmp/w/m{y}.png'); P.append((y,p.resize((p.width*2,p.height*2),3),m))
V=[(1930,(880,390,1200,560)),(1930,(700,390,960,621)),(1930,(60,340,430,560)),(1985,(760,480,1100,700)),(1994,(780,380,1200,700))]
o=Image.new('RGB',(1900,3300)); yy=0
for y,b in V:
    _,p,m=[q for q in P if q[0]==y][0]; c=tuple(v*2 for v in b); s=940/(c[2]-c[0]); H=int((c[3]-c[1])*s)
    for i,q in enumerate((p,m)): o.paste(q.crop(c).resize((940,H)),(i*950,yy))
    yy+=H+8
o.crop((0,0,1900,yy)).save('/tmp/w/n.jpg',quality=88)
P
