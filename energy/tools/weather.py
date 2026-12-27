"""Step 1: hourly sun, temperature and wind from station records, and what a solar panel makes of them.

Sun: Harzgerode (station 02044, 18 km away), 2010 to 2021, scaled to the DWD 1 km grid at the works.
Wind (10 m) and temperature: Quedlinburg (04032). Files from opendata.dwd.de, Climate Data Center, in DATA/dwd/:
10minutenwerte_SOLAR_02044_*, stundenwerte_FF_04032_*, stundenwerte_TU_04032_*.
Source: Deutscher Wetterdienst, CC BY 4.0. Times are UTC.
"""
import os
import sys

DATA = os.path.expanduser(os.environ.get("ENERGY_DATA", "~/energy-data")) + "/"  # working folder, see energy/README.md
import zipfile,glob,pandas as pd,numpy as np
def rd(p):
    z=zipfile.ZipFile(p); n=[x for x in z.namelist() if x.startswith('produkt')][0]; d=pd.read_csv(z.open(n),sep=';',skipinitialspace=True,na_values=[-999]); d.columns=[c.strip() for c in d.columns]
    s=d['MESS_DATUM'].astype(str); d.index=pd.to_datetime(s,format='%Y%m%d%H%M' if len(s[0])==12 else '%Y%m%d%H'); return d
s=pd.concat([rd(p) for p in sorted(glob.glob(DATA+'dwd/*SOLAR*zip'))]); print(s.columns.tolist(),s.index[0],s.index[-1])
J=1e4/600 # J/cm2 per 10 min -> W/m2
q=pd.DataFrame({'ghi':s.GS_10*J,'dhi':s.DS_10*J}).resample('10min').asfreq()
h=q.resample('1h').mean().where(q.resample('1h').count()>=4)
w=rd(glob.glob(DATA+'dwd/stundenwerte_FF*')[0]); t=rd(glob.glob(DATA+'dwd/stundenwerte_TU*')[0]); print(w.columns.tolist())
h['ws']=w['F'].reindex(h.index); h['wd']=w['D'].reindex(h.index); h['t']=t['TT_TU'].reindex(h.index)
h=h[~h.index.duplicated()]; h.to_pickle(DATA+'met.pkl')
y=h.groupby(h.index.year); print(pd.DataFrame({'ghi':y.ghi.sum()/1000,'ghi_n':y.ghi.count(),'dhi_n':y.dhi.count(),'dhi':y.dhi.sum()/1000,'ws':y.ws.mean(),'ws_n':y.ws.count(),'t_n':y.t.count()}).round(1))

import numpy as np,pandas as pd,pvlib,pickle
h=pd.read_pickle(DATA+'met.pkl'); h=h[(h.index.year>=2010)&(h.index.year<=2021)]
ok=h.ghi.notna()&h.dhi.notna(); loc=pvlib.location.Location(51.75,11.03,'UTC',200)
mid=h.index.tz_localize('UTC')+pd.Timedelta('30min'); sp=loc.get_solarposition(mid); sp.index=h.index
el=sp.apparent_elevation.values; az=sp.azimuth.values; ghi=h.ghi.clip(lower=0).values.copy(); dhi=np.minimum(h.dhi.clip(lower=0).values,ghi)
mu=np.sin(np.radians(np.clip(el,2,90))); I0=pvlib.irradiance.get_extra_radiation(h.index).values
dni=np.where(el>1.5,(ghi-dhi)/mu,0); dni=np.nan_to_num(np.clip(dni,0,.85*I0)); 
yrs=12; mon=h.index.month.values; good=ok.values
gridmean=np.mean([1010,1069,1029,981,1014,1109,1066,1024,1191,1135,1135,1046]) # DWD 1 km grid, works cell, 2010-2021
sm=np.array([ghi[good&(mon==m)].mean() for m in range(1,13)]); days=np.array([31,28.25,31,30,31,30,31,31,30,31,30,31]); tot=(sm*24*days).sum()/1000
k=gridmean/tot; print('Harzgerode',round(tot),'Thale grid',round(gridmean),'scale',round(k,3)); 
wm=np.array([24*days[m-1]/ (good&(mon==m)).sum() for m in range(1,13)]) # hours per average year per valid sample
w=np.where(good,wm[mon-1],0)*k/1000 # kWh per W
A=dni/np.maximum(I0,1); circ=dhi*A/ mu; iso=dhi*(1-A)
b=(np.clip(el,0,69.9)//2).astype(int)*36+(az//10).astype(int)
W=np.zeros((12,36*35)); m=good&(el>1.5); np.add.at(W,(mon[m]-1,b[m]),((dni+circ)*w)[m]); np.add.at(W,(mon[~m&good]-1,b[~m&good]),0)
ISO=np.array([(iso*w)[good&(mon==i)].sum() for i in range(1,13)]); GHI=np.array([(ghi*w)[good&(mon==i)].sum() for i in range(1,13)])
use=W.sum(0)>0; idx=np.where(use)[0]
R={'W':W[:,use],'el':(idx//36)*2+1.,'az':(idx%36)*10+5.,'iso':ISO,'ghi':GHI,'scale':k}
print('ghi',GHI.sum(),'check beam+diff horiz',(R['W']*np.sin(np.radians(R['el']))).sum()+ISO.sum(), len(idx))
# hourly PV per kWp: temperature (Faiman) and reflection losses, other losses 12 %
def pv(t,a,G=ghi*k,D=dhi*k,N=dni*k):
    p=pvlib.irradiance.get_total_irradiance(t,a,sp.apparent_zenith.values,az,N,G,D,I0,model='haydavies',albedo=.2)
    aoi=pvlib.irradiance.aoi(t,a,sp.apparent_zenith.values,az); eff=p['poa_direct']*pvlib.iam.physical(aoi)+p['poa_diffuse']*.95
    tc=pvlib.temperature.faiman(p['poa_global'],h.t.ffill().values,np.nan_to_num(h.ws.values,nan=2.5)*.7,u0=22,u1=5)
    return np.nan_to_num(eff/1000*(1-.0035*(tc-25))*.88),np.nan_to_num(p['poa_global']/1000)
T=np.arange(0,95,10);Z=np.arange(0,360,30); rat=np.zeros((len(T),len(Z)));Y=rat.copy()
for i,t in enumerate(T):
    for j,a in enumerate(Z):
        e,g=pv(t,a); ww=np.where(good,wm[mon-1],0); rat[i,j]=(e*ww).sum()/(g*ww).sum(); Y[i,j]=(e*ww).sum()
R.update(T=T,Z=Z,ratio=rat); pickle.dump(R,open(DATA+'sun.pkl','wb')); print(pd.DataFrame(Y,T,Z).round(0)); print(pd.DataFrame(rat,T,Z).round(3))
e,_=pv(35,180); print('35S',(e*np.where(good,wm[mon-1],0)).sum())
