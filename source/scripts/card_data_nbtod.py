# Time-of-day bands for the neighborhood card; run after card_data_ward.py.
#  x_nbt: {band: rows like nb_out [year, intake, nb index, n, tickets]}, x_nbt_unp: {band: {year: [app, phone]}} (all days of the week)
import sys, json, pandas as pd
SP=sys.argv[1]; a=pd.read_pickle(SP+'/mine_a.pkl'); a=a[a.category!='Outcome lost'].copy(); X=json.load(open(SP+'/card_data_extra.json'))
a['ic']=(a.intake_channel!='Resident app').astype(int); a['nb']=a.block_location.map(pd.read_pickle(SP+'/loc_nbhd.pkl').set_index('block_location').nb); a['tk']=(a.category=='Tickets').astype(int)
B={'early':[5,6,7],'am':[8,9,10,11],'mid':[12,13,14,15],'pm':[16,17,18,19],'eve':[20,21],'late':[22,23,0,1,2,3,4]}
ix={n:i for i,n in enumerate(X['nb_names'])}; X['x_nbt']={}; X['x_nbt_unp']={}
for k,h in B.items():
    z=a[a.hour.isin(h)]; g=z[z.nb.notna()].groupby(['y','ic','nb']).tk.agg(['size','sum']).reset_index()
    X['x_nbt'][k]=[[int(r.y),int(r.ic),ix[r.nb],int(r['size']),int(r['sum'])] for _,r in g.iterrows()]
    X['x_nbt_unp'][k]={int(y):[int(((q.ic==i)&q.nb.isna()).sum()) for i in (0,1)] for y,q in z.groupby('y')}
for j in (3,4): assert sum(r[j] for v in X['x_nbt'].values() for r in v)==sum(r[j] for r in X['nb_out'])
json.dump(X,open(SP+'/card_data_extra.json','w'),separators=(',',':'))
