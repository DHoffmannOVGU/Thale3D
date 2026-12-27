// 2D shallow water equations, first-order finite volumes, HLL fluxes, Chen-Noelle hydrostatic reconstruction, implicit Manning friction.
// Rain on every cell, solid buildings, culverts as links, free outflow at the edge of the domain.
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdio.h>
#include <omp.h>
#define G 9.81f
typedef float F;
static inline F mx(F a,F b){return a>b?a:b;} static inline F mn(F a,F b){return a<b?a:b;}
// flux across one face; L is the lower index. Returns mass, momentum seen by L and by R, and transverse momentum
#define FACE(hL,uL,vL,sL,hR,uR,vR,sR,dz0,f0,fl,fr,ft) { \
  F hl=sL>0?hR:hL,hr=sR>0?hL:hR,ul=sL>0?-uR:uL,ur=sR>0?-uL:uR; F dz=(sL+sR)>0?0:dz0; \
  F wr=dz+hr,zs=mn(mx(0,dz),mn(hl,wr)); F a=mx(0,mn(hl-zs,hl)),b=mx(0,mn(wr-zs,hr)); \
  F ca=sqrtf(G*a),cb=sqrtf(G*b); F s0=mn(mn(ul-ca,ur-cb),0),s1=mx(mx(ul+ca,ur+cb),0); F d=s1-s0; F id=d>1e-6f?1/d:0; \
  F qa=a*ul,qb=b*ur; F f=(s1*qa-s0*qb+s0*s1*(b-a))*id; \
  F m=(s1*(qa*ul+.5f*G*a*a)-s0*(qb*ur+.5f*G*b*b)+s0*s1*(qb-qa))*id; \
  f0=f; fl=m+.5f*G*zs*(hl+a); fr=m+.5f*G*(zs-dz)*(hr+b); ft=f>0?f*vL:f*vR; }
int run(int H,int W,F dx,const F*z,const F*sol,const F*man,const unsigned char*mask,
  const unsigned char*ci,int nc,const double*rain /*[nt][nc] m/s*/,double rdt,int nrt,const F*roof,double roofi,
  int ncul,const double*cul,double tend,double tframe,const char*out,F*h,F*hm,F*um,F*ta,F*fu,F*fv,double*log,int nlog,
  int nin,const int*inc,const float*inq,double idt,int nint_,int nobs,const int*obs,float*obq,double obdt,double wall){
  size_t N=(size_t)H*W; F*u=calloc(N,4),*v=calloc(N,4),*h2=calloc(N,4),*u2=calloc(N,4),*v2=calloc(N,4); F*hout=h; 
  int*r0=malloc(4*H),*r1=malloc(4*H); for(int j=0;j<H;j++){int a=W,b=-1;for(int i=0;i<W;i++)if(mask[j*(size_t)W+i]){if(i<a)a=i;b=i;} r0[j]=a;r1[j]=b+1;}
  F*act=malloc(N*4); for(size_t c=0;c<N;c++) act[c]=(mask[c]&&!(sol[c]>0))?1:0;
  FILE*fo=fopen(out,"wb"); double t=0,vr=0,vo=0,vi=0; int fr=0,st=0,il=0; F smax=4; int mstep=1; double t0=omp_get_wtime(); double*cu=calloc(ncul+1,8); double nob=0; int ob=0;
  while(t<tend){
    double dt=.85*dx/smax; if(dt>1)dt=1; double nx=(fr)*tframe; if(t<nx&&t+dt>nx)dt=nx-t; F fdt=dt,k=dt/dx;
    int rk=(int)(t/rdt); F ri[16]; for(int c=0;c<nc;c++)ri[c]=rk<nrt?rain[rk*nc+c]*dt:0; F rr=rk<nrt?rain[rk*nc+nc-1]*dt*roofi:0; // the last column is for the roofs
    F sm=0; double sr=0,so=0;
    #pragma omp parallel reduction(max:sm) reduction(+:sr,so)
    { F*fx0=malloc(4*(W+1)),*fxl=malloc(4*(W+1)),*fxr=malloc(4*(W+1)),*fxt=malloc(4*(W+1)); F*b[8]; for(int q=0;q<8;q++)b[q]=calloc(W,4);
      int nt=omp_get_num_threads(),id=omp_get_thread_num(); 
      // balance rows by active cells
      long tot=0; for(int j=1;j<H-1;j++)tot+=mx(0,r1[j]-r0[j]); long lo=tot*id/nt,hi=tot*(id+1)/nt,ac=0; int prev=-2;
      for(int j=1;j<H-1;j++){ long w=mx(0,r1[j]-r0[j]); long a0=ac; ac+=w; if(!w||a0<lo||a0>=hi)continue;
        size_t o=(size_t)j*W; int A=r0[j],B=r1[j]; 
        #pragma omp simd
        for(int i=A;i<=B;i++){size_t R=o+i,L=R-1; FACE(h[L],u[L],v[L],sol[L],h[R],u[R],v[R],sol[R],(z[R]-z[L]),fx0[i],fxl[i],fxr[i],fxt[i]);}
        // faces to the row above (b0..3) are reused from the previous row where it covered the range
        for(int s=0;s<2;s++){ if(s==0&&prev==j-1&&r0[j-1]<=A&&r1[j-1]>=B){for(int q=0;q<4;q++){F*x=b[q];b[q]=b[q+4];b[q+4]=x;}continue;}
          size_t U=s?o:o-W,D=U+W; F*p0=b[s*4],*p1=b[s*4+1],*p2=b[s*4+2],*p3=b[s*4+3];
          #pragma omp simd
          for(int i=A;i<B;i++){FACE(h[U+i],v[U+i],u[U+i],sol[U+i],h[D+i],v[D+i],u[D+i],sol[D+i],(z[D+i]-z[U+i]),p0[i],p1[i],p2[i],p3[i]);} }
        prev=j; F*t0_=b[0],*t2=b[2],*t3=b[3],*d0=b[4],*d1=b[5],*d3=b[7]; F s=0,rs=0;
        #pragma omp simd reduction(max:s) reduction(+:rs)
        for(int i=A;i<B;i++){ size_t c=o+i; F ra=ri[ci[c]]+rr*roof[c]; ra*=act[c]; rs+=ra;
          F hn=h[c]-k*(fx0[i+1]-fx0[i]+d0[i]-t0_[i])+ra; hn=mx(hn,0);
          F px=h[c]*u[c]-k*(fxl[i+1]-fxr[i]+d3[i]-t3[i]),py=h[c]*v[c]-k*(d1[i]-t2[i]+fxt[i+1]-fxt[i]);
          F ih=1/mx(hn,1e-5f); F sp=sqrtf(px*px+py*py)*ih; F c3=cbrtf(ih); F al=fdt*G*man[c]*man[c]*sp*ih*c3;
          F fac=2/(1+sqrtf(1+4*al)); fac*=act[c]*(hn>1e-5f?1:0); sp*=fac; F lim=sp>15?15/sp:1; fac*=lim;
          F un=px*fac*ih,vn=py*fac*ih; h2[c]=hn*act[c]; u2[c]=un; v2[c]=vn; s=mx(s,fabsf(un)+fabsf(vn)+2*sqrtf(G*hn)*act[c]); }
        if(mstep) 
        #pragma omp simd
        for(int i=A;i<B;i++){ size_t c=o+i; F sp=sqrtf(u2[c]*u2[c]+v2[c]*v2[c]);
          hm[c]=mx(hm[c],h2[c]); um[c]=(h2[c]>.02f)?mx(um[c],sp):um[c]; ta[c]=(ta[c]<0&&h2[c]>=.1f)?(F)t:ta[c]; F wq=h2[c]>.02f?h2[c]*fdt:0; fu[c]+=wq*u2[c]; fv[c]+=wq*v2[c]; }
        sm=mx(sm,s); sr+=rs;
      }
      free(fx0);free(fxl);free(fxr);free(fxt);for(int q=0;q<8;q++)free(b[q]); }
    {F*x=h;h=h2;h2=x;x=u;u=u2;u2=x;x=v;v=v2;v2=x;} mstep=(st%8==0);
    // culverts
    for(int c=0;c<ncul;c++){const double*q=cul+7*c; size_t a=(size_t)q[0]*W+(size_t)q[1],e=(size_t)q[2]*W+(size_t)q[3]; double A=q[4],L=q[5],D=q[6];
      double hw=h[a]; if(hw<.02)continue; double dh=(z[a]+hw)-fmax(z[e]+h[e],z[e]); if(dh<=0)continue;
      double R=D/4,loss=1.5+2*G*.015*.015*L/pow(R,4./3); double full=A*sqrt(2*G*dh/loss); double inl=.6*A*sqrt(2*G*hw)*fmin(1,hw/D); double Q=fmin(full,inl); // inlet or barrel control
      double V=Q*dt/(dx*dx); if(V>.5*hw)V=.5*hw; F m0=h[e]/(h[e]+V); h[a]-=V; h[e]+=V; u[e]*=m0; v[e]*=m0; cu[c]=fmax(cu[c],V*dx*dx/dt);}
    // inflow from the coarser run
    if(nin){double p=t/idt; int a=(int)p; F w=p-a; if(a<nint_-1){const float*q0=inq+(size_t)a*nin,*q1=q0+nin; for(int c=0;c<nin;c++){F q=(q0[c]*(1-w)+q1[c]*w)*fdt/(dx*dx); size_t e=inc[c]; F m0=h[e]/(h[e]+q+1e-9f); h[e]+=q; u[e]*=m0; v[e]*=m0; vi+=q*dx*dx;}}}
    vr+=sr*dx*dx; t+=dt; st++; smax=mx(sm,1.0f);
    if(nobs&&t>=ob*obdt){for(int c=0;c<nobs;c++){int a=obs[2*c],e=obs[2*c+1]; F ha=h[a]; F un=h[a]*(e?v[a]:u[a]); obq[(size_t)ob*nobs+c]=un*dx;} ob++;}
    if(t>=fr*tframe-1e-6||t>=tend){ fwrite(h,4,N,fo);fflush(fo); double vol=0; for(size_t c=0;c<N;c++)vol+=h[c]; vol*=dx*dx; if(fr<nlog){double*l=log+6*fr;l[0]=t;l[1]=vr;l[2]=vol;l[3]=smax;l[4]=st;l[5]=vi;} fr++;
      printf("t %.0f s step %d dt %.3f vmax %.1f rain %.0f in %.0f stored %.0f m3 wall %.0f s\n",t,st,dt,smax,vr,vi,vol,omp_get_wtime()-t0);fflush(stdout);}
    if(wall>0&&omp_get_wtime()-t0>wall)break;
  }
  fclose(fo); for(int c=0;c<ncul;c++)((double*)cul)[7*c+5]=cu[c]; if(h!=hout){memcpy(hout,h,N*4);free(h);}else free(h2); free(u);free(v);free(u2);free(v2);free(act); return fr; }
