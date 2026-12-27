import sys
from PIL import Image,ImageDraw
def pair(y,b,out,s):
    p=Image.open(f'/tmp/geo/p{y}.jpg').convert('RGB').crop(b).resize(((b[2]-b[0])*s,(b[3]-b[1])*s),3); m=Image.open(f'/tmp/w/m{y}.png').crop(tuple(v*2 for v in b)).resize(p.size)
    for q in (p,m):
        d=ImageDraw.Draw(q)
        for u in range(b[0]//50*50+50,b[2],50): d.line([((u-b[0])*s,0),((u-b[0])*s,8)],fill='red'); d.text(((u-b[0])*s+2,0),str(u),fill='yellow')
        for v in range(b[1]//25*25+25,b[3],25): d.line([(0,(v-b[1])*s),(8,(v-b[1])*s)],fill='red'); d.text((10,(v-b[1])*s-5),str(v),fill='yellow')
    o=Image.new('RGB',(p.width,p.height*2+6)); o.paste(p,(0,0)); o.paste(m,(0,p.height+6)); o.save(out,quality=90)
if __name__=='__main__':
    pair(1930,(150,240,680,450),'/tmp/w/h1.jpg',3); pair(1930,(640,240,1170,430),'/tmp/w/h2.jpg',3)
    pair(1985,(300,290,800,660),'/tmp/w/h3.jpg',3); pair(1985,(620,290,1120,560),'/tmp/w/h4.jpg',3)
    pair(1994,(150,180,680,440),'/tmp/w/h5.jpg',3); pair(1994,(560,180,1160,480),'/tmp/w/h6.jpg',3)
