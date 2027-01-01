import sys, pandas as pd, numpy as np
SP=sys.argv[1]
p=lambda x:f'{x*100:.1f}%'
a=pd.read_pickle(SP+'/mine_a.pkl')
o=pd.read_pickle(SP+'/opra_all.pkl'); o=o[~o.resolution.str.startswith('DEMO')&(o.complaint_category=='VEHICLE')].copy()
o['t']=pd.to_datetime(o.received_at); o['y']=o.t.dt.year
print('=== 8. Volume and channel by year (resolved vehicle, deduped)')
v=a.groupby('y').agg(n=('tk','size'),app=('intake_channel',lambda s:(s=='Resident app').mean()),tk=('tk','mean'))
print(v.assign(app=v.app.map(p),tk=v.tk.map(p)).to_string())
print('\n=== 9. Cancellations (all vehicle complaints incl. canceled)')
c=o.groupby('y').agg(n=('status','size'),canc=('status',lambda s:(s=='CANCELED').mean()))
print(c.assign(canc=c.canc.map(p)).to_string())
print('canceled_by:',o[o.status=='CANCELED'].canceled_by.value_counts().to_dict())
cc=o[o.status=='CANCELED'].copy(); cc['cl']=pd.to_datetime(cc.closed_at.replace('',None)); cc['mins']=(cc.cl-cc.t).dt.total_seconds()/60
print(cc.groupby('canceled_by').mins.median().round(0).to_dict(),'median minutes to cancel')
o['dow']=o.t.dt.weekday
print('cancel rate by period: Sun pre-2024 %s, Sun 2024+ %s, Mon-Sat 2024+ %s'%(p((o[(o.dow==6)&(o.y<2024)].status=='CANCELED').mean()),p((o[(o.dow==6)&(o.y>=2024)].status=='CANCELED').mean()),p((o[(o.dow<=5)&(o.y>=2024)].status=='CANCELED').mean())))
print('complainant cancels by year:',o[o.status=='CANCELED'].groupby('y').canceled_by.apply(lambda s:(s=='COMPLAINANT').mean()).round(2).to_dict())
print('\n=== 10. Concentration of complaints by block')
bc=a.block_location.value_counts(); cs=bc.cumsum()/bc.sum()
print('blocks:',len(bc),'| top 1%% of blocks = %s of complaints | top 10%% = %s'%(p(cs.iloc[int(len(bc)*0.01)-1]),p(cs.iloc[int(len(bc)*0.1)-1])))
print('\n=== 11. Chronic blocks: does enforcement respond to repeat complaints?')
yb=a.groupby(['block_location','y']).agg(n=('tk','size'),t=('tk','sum')).reset_index()
top=bc.head(50).index
early=yb[yb.block_location.isin(top)&yb.y.between(2019,2021)].groupby('block_location')[['n','t']].sum()
late=yb[yb.block_location.isin(top)&yb.y.between(2024,2026)].groupby('block_location')[['n','t']].sum()
j=early.join(late,lsuffix='_e',rsuffix='_l'); j['r_e']=j.t_e/j.n_e; j['r_l']=j.t_l/j.n_l
print('top-50 blocks: rate 2019-21 %s -> 2024-26 %s (city %s -> %s)'%(p(j.t_e.sum()/j.n_e.sum()),p(j.t_l.sum()/j.n_l.sum()),p(a[a.y.between(2019,2021)].tk.mean()),p(a[a.y.between(2024,2026)].tk.mean())))
# same-day repeat at same block after a non-summons outcome (before dedupe -> use all vehicle resolved incl dupes? use a)
a=a.sort_values(['block_location','complaint_type','t'])
nxt=a.groupby(['block_location','complaint_type']).t.shift(-1)
a['rerep_2h']=((nxt-a.t).dt.total_seconds()/60<=120)
print('\n=== 12. Re-reports within 2 hours at same block & type, by outcome of first report')
print(a.groupby('category').rerep_2h.mean().map(p).to_dict())
print('\n=== 13. Outcome mix by year (share of resolved)')
mx=pd.crosstab(a.y,a.resolution,normalize='index')*100
cols=[c for c in mx.columns if mx[c].max()>2]
print(mx[cols].round(1).to_string())
print('\n=== 14. Police district summons rate by year')
print((pd.crosstab(a.y,a.police_district,values=a.tk,aggfunc='mean')*100).round(0).to_string())
print('\n=== 15. Type mix: summons rate trend for top types (2019-23 vs 2024-26)')
for ty in a.complaint_type.value_counts().head(6).index:
    s=a[a.complaint_type==ty]; print(f'  {ty:30s} {p(s[s.y.between(2019,2023)].tk.mean())} -> {p(s[s.y>=2024].tk.mean())}')
a.to_pickle(SP+'/mine_a.pkl')
