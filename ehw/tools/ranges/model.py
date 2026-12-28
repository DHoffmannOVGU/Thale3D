# Loads the squares of grid.py and the finds of fetch.py; the two learning methods. Used by fit.py, export.py and check.py.
import numpy as np,json,glob,sys,warnings; warnings.filterwarnings('ignore')
from pyproj import Transformer
from sklearn.pipeline import make_pipeline; from sklearn.preprocessing import StandardScaler,PolynomialFeatures
from sklearn.linear_model import LogisticRegression; from sklearn.ensemble import RandomForestClassifier
from scipy import ndimage as nd
D=sys.argv[1]+'/'; G=np.load(D+'grid.npz'); X0,Y1,W,H,S=G['meta']; T=Transformer.from_crs(4326,25832,always_xy=True)
OK=('8a86','50c9','14d5','7a36','6ff8') # data sets whose stated accuracy holds: Observation.org, iNaturalist, two of Pl@ntNet, Birda
def ld(*ps):
    r={}
    for p in ps:
        for f in glob.glob(D+'raw/'+p):
            for x in json.load(open(f)): r[x['key']]=x
    return [x for x in r.values() if x['datasetKey'][:4] in OK and (x.get('coordinateUncertaintyInMeters') or 0)<=100 and not x.get('informationWithheld') and (x.get('year') or 0)>=2000]
def cells(rs):
    x,y=T.transform([q['decimalLongitude'] for q in rs],[q['decimalLatitude'] for q in rs]); i=((np.array(x)-X0)/S).astype(int); j=((Y1-np.array(y))/S).astype(int); k=(i>=0)&(i<W)&(j>=0)&(j<H); return np.unique(j[k]*W+i[k])
PL=ld('plants_*'); BI=ld('bird*'); PC=cells(PL); BC=cells(BI)
FT=['z','slope','sun','north','tpi150','tpi600','tree','tree300','grass300','crop300','canopy','d_rock','d_stream','h_stream','d_river']
def LR(): return make_pipeline(StandardScaler(),PolynomialFeatures(2,interaction_only=False,include_bias=False),StandardScaler(),LogisticRegression(C=.01,max_iter=400,class_weight='balanced'))
def RF(): return RandomForestClassifier(100,min_samples_leaf=4,max_features='sqrt',class_weight='balanced_subsample',n_jobs=1,random_state=1)
