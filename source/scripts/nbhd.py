# Assign complaints to MAYNARD neighborhoods: geocoded block point in polygon; fall back to parcel-lot majority on the street block.
import sys, json, re, pandas as pd, numpy as np
from collections import Counter
SP=sys.argv[1]; ND=SP+'/nbhd_raw/jc_neighborhood_map/'
G=json.load(open(ND+'jc_neighborhoods.geojson'))
def pip(x,y,ring):
    ins=False; n=len(ring); j=n-1
    for i in range(n):
        xi,yi=ring[i]; xj,yj=ring[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi+1e-18)+xi: ins=not ins
        j=i
    return ins
POLY=[(f['properties']['name'],f['geometry']['coordinates']) for f in G['features']]
def which(lon,lat):
    for nm,mp in POLY:
        for poly in mp:
            if pip(lon,lat,poly[0]) and not any(pip(lon,lat,h) for h in poly[1:]): return nm
    return None
pts=pd.read_pickle(SP+'/geo_back/points.pkl')
pts['nb_pt']=[which(lo,la) for la,lo in zip(pts.lat,pts.lon)]
# parcel-majority fallback using same street-block parser as wards
sys.argv=[sys.argv[0],SP]
src=open(SP+'/scripts/wardmatch.py').read().split("o=pd.read_pickle(SP+'/opra_all.pkl')")[0]
src=src.replace("p=p[p.ward!='']","lt=pd.read_csv(ND+'lot_neighborhood.csv',dtype=str,keep_default_na=False)[['block_lot','neighborhood']]\np=p.drop(columns=['neighborhood']).merge(lt,on='block_lot',how='left').fillna({'neighborhood':''})\np=p[p.neighborhood!='']\np['ward']=p.neighborhood")
ns={'ND':ND,'SP':SP}; exec(src,ns)
a=pd.read_pickle(SP+'/analysis.pkl')
locs=pd.DataFrame({'block_location':a.block_location.unique()})
r=locs.block_location.map(ns['resolve']); locs['nb_parcel']=[x[0] for x in r]; locs['share']=[x[2] for x in r]
locs['nb_pt']=locs.block_location.map(pts.nb_pt)
locs['nb']=locs.nb_pt.where(locs.nb_pt.notna(), locs.nb_parcel.where(locs.share>=0.7))
cnt=a.block_location.value_counts(); locs['n']=locs.block_location.map(cnt)
both=locs[locs.nb_pt.notna()&locs.nb_parcel.notna()]
print('complaints placed: point %.1f%%, any %.1f%%'%(locs[locs.nb_pt.notna()].n.sum()/len(a)*100, locs[locs.nb.notna()].n.sum()/len(a)*100))
print('point vs parcel agree (complaint-weighted): %.1f%%'%(((both.nb_pt==both.nb_parcel)*both.n).sum()/both.n.sum()*100), 'n', both.n.sum())
print('parcel-only placed:', locs[locs.nb_pt.isna()&locs.nb_parcel.notna()].n.sum(), 'unplaced no point:', locs[locs.nb_pt.isna()].n.sum())
print(both[both.nb_pt!=both.nb_parcel].sort_values('n',ascending=False).head(8)[['block_location','nb_pt','nb_parcel','share','n']].to_string(index=False))
locs[['block_location','nb']].to_pickle(SP+'/loc_nbhd.pkl')
a['nb']=a.block_location.map(locs.set_index('block_location').nb)
print(a.nb.value_counts().head(10).to_dict()); print('unplaced',a.nb.isna().sum())
