exec(open('refit2.py').read().split("def fit30")[0])
NEW={1930:[-152.293,147.9,640.131,-1.22,-.146,.01,1.657]}
_r=open('refit.py').read(); exec(_r[_r.index('def fit(y,C'):_r.index('for y in (1930,1985,1994):')])
NEW[1985]=[-595.1596,189.6681,242.1931,-0.5358,-0.2208,-0.0086,1.7394]; NEW[1994]=[-625.2027,198.6826,93.6279,-0.3123,-0.2553,0.0326,2.1155] # refit.py, refit94.py
def un(p,q,S):
    o,d,r,u,f=cam(p); v=d+r*(q[0]-S[0]/2)/f-u*(q[1]-S[1]/2)/f; h=0
    for _ in range(12): t=(h-o[1])/v[1]; w=o+v*t; h=.5*h+.5*G(w[0],w[2])
    return w
print({y:np.round(v,4).tolist() for y,v in NEW.items()})
for y,CC in {1930:c30,1985:c85,1994:c94}.items():
    print(y); 
    for (g,q) in CC:
        a=proj(OLD[y],[(g[0],0,g[1])],*SZ[y])[0]-q; b=proj(NEW[y],[(g[0],G(*g),g[1])],*SZ[y])[0]-q; w=un(NEW[y],q,SZ[y]); w0=unproj(OLD[y],q,*SZ[y]); print('  ',g,'ground %.1f'%G(*g),'old',np.round(a).astype(int).tolist(),'new',np.round(b).astype(int).tolist(),'| ground error m old %.0f new %.0f'%(math.hypot(w0[0]-g[0],w0[1]-g[1]),math.hypot(w[0]-g[0],w[2]-g[1])))
R=[]
for b in json.load(open('halls.json')):
    if b['c'] not in('b','st','a'): continue
    s='%-22s %s (%d, %d)'%(b['id'],b['c'],b['x'],b['z']); sh=[]
    for y in SZ:
        if not(b['y'][0]<=y<=b['y'][1]): continue
        q=proj(OLD[y],[(b['x'],0,b['z'])],*SZ[y])[0]
        if not(0<q[0]<1200 and 0<q[1]<SZ[y][1]): continue
        w=un(NEW[y],q,SZ[y]); sh.append((w[0]-b['x'],w[2]-b['z'])); s+='  %d: (%+d, %+d)'%(y,*map(round,sh[-1]))
    if sh and b['c']!='a': print(s)
