_s=open('shift.py').read(); exec(_s[:_s.index("for y,CC in")])
p=(613,560); w=un(NEW[1985],p,SZ[1985]); w0=unproj(OLD[1985],p,*SZ[1985]); print('1985 brick stack', w0, np.round(w).tolist())
for n,(x,z,h) in {'brick stack (-37,-76)':(-37,-76,45)}.items():
    for m,c,g in (('old',OLD[1930],0),('new',NEW[1930],G(x,z))): print(n,m,'1930 base',np.round(proj(c,[(x,g,z)],1200,621)[0]).tolist(),'top',np.round(proj(c,[(x,g+h,z)],1200,621)[0]).tolist())
for y in (1985,1994):
    for m,c,f in (('old',OLD[y],0),('new',NEW[y],0),('new real',NEW[y],1)): e=proj(c,[(a,G(a,b)*f,b) for (a,b),_ in CP[y]],*SZ[y])-np.array([q for _,q in CP[y]]); print(y,m,'on flat' if not f else '', round(float(np.sqrt((e**2).sum(1).mean())),1),'px; above ground %.1f'%(c[1]-G(c[0],c[2])))
