import sys, re, pandas as pd
SP=sys.argv[1]
p=pd.read_csv(SP+'/geo_raw/blocks.csv',dtype=str,keep_default_na=False)
print('parcels',len(p)); 
for c in ['ward','ward_source','on_2026_tax_list','on_parcel_map','class_name']: print(c,p[c].value_counts().head(10).to_dict())
print('neighborhoods',p.neighborhood.nunique())
print('address samples:',p.address.sample(15,random_state=2).tolist())
num=p.address.str.match(r'^\d')
print('addresses starting with number:',num.mean().round(3))
o=pd.read_pickle(SP+'/opra_all.pkl')
bl=o.block_location
pat_block=bl.str.match(r'^\d+ block of ')
pat_at=bl.str.contains(' at ')
print('\nOPRA block_location patterns: "N block of"',pat_block.mean().round(4),'| " at " intersections',pat_at.mean().round(4),'| other',(~pat_block&~pat_at).mean().round(4))
print('other samples:',bl[~pat_block&~pat_at].value_counts().head(15).to_dict())
print('intersection samples:',bl[pat_at].value_counts().head(8).to_dict())
print('distinct blocks:',bl.nunique())
