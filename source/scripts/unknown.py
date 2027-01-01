import sys, re, pandas as pd
from collections import Counter
SP=sys.argv[1]
exec(open(SP+'/scripts/wardmatch.py').read().split("o=pd.read_pickle")[0].replace("SP=sys.argv[1]",""))  # reuse parcel index + resolve()
L=pd.read_pickle(SP+'/loc_ward.pkl')
a=pd.read_pickle(SP+'/analysis.pkl')
cnt=a.block_location.value_counts()
L['complaints']=L.block_location.map(cnt).fillna(0).astype(int)
u=L[L.ward_final.isna()&(L.complaints>0)].copy()
def reason(r):
    if r.method=='exact block': return 'Block split between wards'
    return {'street not found':'Street name not in parcel list','no block number':'No block number (street + area only)',
            'no parcels on that block':'No parcels on that block','unparsed':'Could not read location','intersection not found':'Intersection not matched'}.get(r.method,r.method)
u['reason']=u.apply(reason,axis=1)
def split(loc):
    m=re.match(r'^(\d+) block of (.+)$',loc)
    if not m: 
        m2=re.match(r'^(.+?) at (.+)$',loc)
        st=norm_street(loc if not m2 else m2.group(1))
        for s in sorted(streets,key=len,reverse=True):
            if st==s or st.startswith(s+' '):
                c=by_street[s]; t=sum(c.values()); return ' / '.join(f'{w} {n/t:.0%}' for w,n in c.most_common(4))+' (whole street)'
        return ''
    st=norm_street(m.group(2)); c=by_hund.get((st,int(m.group(1))//100))
    if not c: 
        c=by_street.get(st)
        if not c: return ''
        t=sum(c.values()); return ' / '.join(f'{w} {n/t:.0%}' for w,n in c.most_common(4))+' (whole street)'
    t=sum(c.values()); return ' / '.join(f'{w} {n/t:.0%}' for w,n in c.most_common(4))
u['parcel_wards']=u.block_location.map(split)
u=u.sort_values('complaints',ascending=False)
tot=int(u.complaints.sum())
print('Ward unknown complaints:',tot,'| distinct locations:',len(u))
print(u.groupby('reason').agg(locations=('block_location','size'),complaints=('complaints','sum')).sort_values('complaints',ascending=False).to_string())
for r,g in u.groupby('reason',sort=False):
    pass
for r in u.groupby('reason').complaints.sum().sort_values(ascending=False).index:
    g=u[u.reason==r].head(10)
    print(f'\n== {r} ==')
    print(g[['block_location','complaints','parcel_wards']].to_string(index=False))
# coverage: how many complaints in top N locations
print('\ntop 25 locations cover',int(u.head(25).complaints.sum()),'| top 100 cover',int(u.head(100).complaints.sum()),'| top 300 cover',int(u.head(300).complaints.sum()))
u['ward (fill in A-F)']=''
u[['block_location','complaints','reason','parcel_wards','ward (fill in A-F)']].to_csv('opra_ward_unknown.csv',index=False)
