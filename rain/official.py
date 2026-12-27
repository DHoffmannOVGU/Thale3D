# Loads the federal heavy rain map (BKG, Hinweiskarte Starkregengefahren, 1 m, dl-de/by-2-0) for the comparison
import os,urllib.request
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/rain/')
for s in ('kostra','100mm'):
    for e in (32630,32640):
        n=f'starkregen_maxdepth_{s}_{e}_5730_10_st.tif'; urllib.request.urlretrieve(f'https://daten.gdz.bkg.bund.de/produkte/sonstige/starkregen/aktuell/st/maxdepth_{s}/s{e}/{n}',D+n); print(n)
