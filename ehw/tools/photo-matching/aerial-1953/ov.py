import json,math,sys
from PIL import Image,ImageDraw
import numpy as np
D=json.load(open('/tmp/a/geo.json')); C,S=math.cos(math.pi/6),.5
en=lambda x,z:(x*C+z*S,x*S-z*C)
def rect(b):
    if not b.get('wdh'): return None
    t=math.radians(b.get('rot') or 0); c,s=math.cos(t),math.sin(t); w,d=b['wdh'][0]/2,b['wdh'][1]/2
    return [(b['p'][0]+u*c+v*s,b['p'][1]-u*s+v*c) for u,v in((-w,-d),(w,-d),(w,d),(-w,d))]
