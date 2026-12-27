# Python access to swe.c, which is compiled on first use
import ctypes,numpy as np,os,subprocess
here=os.path.dirname(os.path.abspath(__file__)); so=here+'/libswe.so'
if not os.path.exists(so) or os.path.getmtime(so)<os.path.getmtime(here+'/swe.c'):
    subprocess.check_call(['gcc','-O3','-march=native','-mprefer-vector-width=512','-ffast-math','-fopenmp','-shared','-fPIC','-w','-o',so,here+'/swe.c','-lm'])
L=ctypes.CDLL(so); f4=np.float32
def run(z,sol,man,mask,ci,rain,rdt,roof,cul,dx,tend,tframe,out,h0=None,roofi=1.,inc=None,inq=None,idt=1.,obs=None,obdt=60.,wall=0):
    H,W=z.shape; p=lambda a:a.ctypes.data_as(ctypes.c_void_p); d=ctypes.c_double
    C=lambda a,t:np.ascontiguousarray(a,t)
    z,sol,man,roof=C(z,f4),C(sol,f4),C(man,f4),C(roof,f4); mask,ci=C(mask,'u1'),C(ci,'u1'); rain=C(rain,'f8'); cul=C(np.array(cul,'f8').reshape(-1,7),'f8').copy()
    h=np.zeros((H,W),f4) if h0 is None else C(h0,f4).copy(); hm,um=np.zeros((H,W),f4),np.zeros((H,W),f4); ta=np.full((H,W),-1,f4); fu,fv=np.zeros((H,W),f4),np.zeros((H,W),f4); log=np.zeros((2000,6))
    inc=np.zeros(0,'i4') if inc is None else C(inc,'i4'); inq=np.zeros((1,0),f4) if inq is None else C(inq,f4); obs=np.zeros((0,2),'i4') if obs is None else C(obs,'i4'); obq=np.zeros((int(tend/obdt)+3,len(obs)),f4)
    n=L.run(H,W,ctypes.c_float(dx),p(z),p(sol),p(man),p(mask),p(ci),rain.shape[1],p(rain),d(rdt),rain.shape[0],p(roof),d(roofi),len(cul),p(cul),d(tend),d(tframe),out.encode(),p(h),p(hm),p(um),p(ta),p(fu),p(fv),p(log),2000,len(inc),p(inc),p(inq),d(idt),inq.shape[0],len(obs),p(obs),p(obq),d(obdt),d(wall))
    return dict(h=h,hm=hm,um=um,ta=ta,fu=fu,fv=fv,log=log[:n],obq=obq,culq=cul[:,5])
