import sys, re, pandas as pd
from collections import Counter, defaultdict
SP=sys.argv[1]
SUF={'AVENUE':'AVE','AV':'AVE','STREET':'ST','BOULEVARD':'BLVD','BLV':'BLVD','PLACE':'PL','DRIVE':'DR','ROAD':'RD','TERRACE':'TER','TERR':'TER','COURT':'CT','LANE':'LN','PARKWAY':'PKWY','PKY':'PKWY','SQUARE':'SQ','HIGHWAY':'HWY','PLAZA':'PLZ','WAY':'WAY','CIRCLE':'CIR','ALLEY':'ALY','EXTENSION':'EXT','PIKE':'PIKE'}
ALIAS={'JOHN FITZGERALD KENNEDY BLVD':'KENNEDY BLVD','M L KING DR':'MLK DR','ML KING DR':'MLK DR','C COLUMBUS DR':'CHRISTOPHER COLUMBUS DR','JOURNAL SQ PLZ':'JOURNAL SQ','ST PAULS AVE':'ST PAULS AVE','JOHN F KENNEDY BLVD':'KENNEDY BLVD','JFK BLVD':'KENNEDY BLVD','JF KENNEDY BLVD':'KENNEDY BLVD','JOHN F KENNEDY BLVD WEST':'KENNEDY BLVD','MARTIN LUTHER KING DR':'MLK DR','MARTIN LUTHER KING JR DR':'MLK DR','DR MARTIN LUTHER KING JR DR':'MLK DR','MC ADOO AVE':'MCADOO AVE','MC GINLEY SQ':'MCGINLEY SQ','SAINT PAULS AVE':'ST PAULS AVE','ST PAULS AVE':'ST PAULS AVE','WESTSIDE AVE':'WEST SIDE AVE','CHRIS COLUMBUS DR':'CHRISTOPHER COLUMBUS DR','COLUMBUS DR':'CHRISTOPHER COLUMBUS DR','PAMRAPO AVE':'PAMRAPO AVE'}
ORD={'1ST':'FIRST','2ND':'SECOND','3RD':'THIRD','4TH':'FOURTH','5TH':'FIFTH','6TH':'SIXTH','7TH':'SEVENTH','8TH':'EIGHTH','9TH':'NINTH','10TH':'TENTH','11TH':'ELEVENTH','12TH':'TWELFTH','13TH':'THIRTEENTH','14TH':'FOURTEENTH','15TH':'FIFTEENTH','16TH':'SIXTEENTH','17TH':'SEVENTEENTH','18TH':'EIGHTEENTH'}
def norm_street(s):
    s=re.sub(r'\(.*?\)','',s.upper()).replace("'",'').replace('.',' ')
    s=re.sub(r'[^A-Z0-9 ]',' ',s); toks=s.split()
    toks=[ORD.get(t,SUF.get(t,t)) for t in toks]
    if len(toks)>2 and toks[0] in ('MC','DE') : toks=[toks[0]+toks[1]]+toks[2:]
    # leading SAINT->ST handled via alias
    s=' '.join(toks)
    s=re.sub(r'^SAINT ','ST ',s)
    return ALIAS.get(s,s)
p=pd.read_csv(SP+'/geo_raw/blocks.csv',dtype=str,keep_default_na=False)
p=p[p.ward!='']
m=p.address.str.extract(r'^(\d+)(?:\.\d+)?[A-Z]?(?:-[\d.]+[A-Z]?)?\s+(.*)$')
p['num']=pd.to_numeric(m[0],errors='coerce'); p['street']=m[1].fillna(p.address).map(norm_street)
by_hund=defaultdict(Counter); by_street=defaultdict(Counter); by_street_nb=defaultdict(Counter); taxblocks=defaultdict(set); tb_ward={}
for r in p.itertuples():
    by_street[r.street][r.ward]+=1
    by_street_nb[(r.street,r.neighborhood.upper())][r.ward]+=1
    if pd.notna(r.num): by_hund[(r.street,int(r.num)//100)][r.ward]+=1
    taxblocks[r.street].add(r.block); tb_ward.setdefault(r.block,Counter())[r.ward]+=1
streets=set(by_street)
def best(c):
    if not c: return None,0,0
    w,n=c.most_common(1)[0]; return w,n/sum(c.values()),sum(c.values())
def resolve(loc):
    m=re.match(r'^(\d+) block of (.+)$',loc)
    if m:
        h=int(m.group(1))//100; st=norm_street(m.group(2))
        if st not in streets: return None,'street not found',0
        c=by_hund.get((st,h))
        if c: w,sh,n=best(c); return w,'exact block',sh
        return None,'no parcels on that block',0
    m=re.match(r'^(.+?) at (.+)$',loc)
    if m:
        a,b=norm_street(m.group(1)),norm_street(m.group(2))
        common=taxblocks.get(a,set())&taxblocks.get(b,set())
        c=sum((tb_ward[t] for t in common),Counter())
        if c: w,sh,n=best(c); return w,'intersection',sh
        return None,'intersection not found',0
    # street + neighborhood/city suffix
    for st in sorted(streets,key=len,reverse=True):
        nl=norm_street(loc)
        if nl==st or nl.startswith(st+' '):
            nb=loc.upper()[len(st):].strip()
            w,sh,n=best(by_street[st])
            return None,'no block number',sh
    return None,'unparsed',0
o=pd.read_pickle(SP+'/opra_all.pkl')
locs=pd.Series(o.block_location.unique())
res=locs.map(resolve)
L=pd.DataFrame({'block_location':locs,'ward':[r[0] for r in res],'method':[r[1] for r in res],'share':[r[2] for r in res]})
cnt=o.block_location.value_counts()
L['complaints']=L.block_location.map(cnt)
print('by method (complaints):'); print(L.groupby('method').complaints.sum().sort_values(ascending=False).to_string())
print('assigned share of complaints: %.1f%%'%(L[L.ward.notna()].complaints.sum()/len(o)*100))
print('\nunassigned top locations:'); print(L[L.ward.isna()].sort_values('complaints',ascending=False).head(15)[['block_location','method','complaints']].to_string(index=False))
L.to_pickle(SP+'/loc_ward.pkl')
# Hand-checked wards (data/ward_fix/fix.csv) were then applied as ward_final in data/loc_ward.pkl.
