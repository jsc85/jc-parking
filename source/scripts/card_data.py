# Builds the yearly data the interactive card page computes from.
import sys, json, math, re, pandas as pd, numpy as np
SP=sys.argv[1]
a=pd.read_pickle(SP+'/analysis.pkl')
a['y']=a.t.dt.year; a['tk']=(a.category=='Tickets').astype(int)
a['dow']=a.t.dt.weekday; a['hour']=a.t.dt.hour
YEARS=list(range(int(a.y.min()),int(a.y.max())+1))
CAT={'Tickets':'t','Failure to arrive on time':'f','Refusing to write tickets':'r','Outcome lost':'l'}
D={'years':YEARS,'last_month':a.t.max().strftime('%b %Y'),'first_month':a.t.min().strftime('%b %Y')}
# outcomes rows: [year, type, intake(0 app/1 dispatch), ward, n, t, f, r, l]
types=a.complaint_type.value_counts().index.tolist(); wards=sorted(a.ward.unique())
D['types']=types; D['wards']=wards
g=a.groupby(['y','complaint_type','intake_channel','ward','category']).size().unstack('category',fill_value=0)
rows=[]
for (y,ty,ic,w),r in g.iterrows():
    v=[int(r.get(c,0)) for c in CAT]; rows.append([y,types.index(ty),0 if ic=='Resident app' else 1,wards.index(w),sum(v)]+v)
D['out']=rows
# response histograms (minutes) on bin edges
edges=list(range(0,121))+list(range(125,721,5))+list(range(750,4321,30))
D['edges']=edges
def hist(s):
    s=s[s>=0]; h=np.histogram(s.clip(upper=edges[-1]+1),bins=edges+[1e18])[0]; return h.tolist()
resp=a[a.category!='Outcome lost']
a['ic']=(a.intake_channel!='Resident app').astype(int); resp=a[a.category!='Outcome lost']
IC=[0,1]
D['hist_tk']={int(y):[hist(g[(g.tk==1)&(g.ic==i)].resp_min) for i in IC] for y,g in resp.groupby('y')}
D['hist_any']={int(y):[hist(g[g.ic==i].resp_min) for i in IC] for y,g in resp.groupby('y')}
D['unknown_close']={int(y):[int((g[g.ic==i].resp_min<0).sum()+(g[g.ic==i].category=='Outcome lost').sum()) for i in IC] for y,g in a.groupby('y')}
# day of week: per year per dow n,t, sunday closed Mon 6-10, plus histograms for median
D['dow']={int(y):[[[int(len(d)),int(d.tk.sum()),int(((d.c.dt.weekday==0)&(d.c.dt.hour>=6)&(d.c.dt.hour<10)).sum()),int((d.complaint_type=='Parking in crosswalk').sum()),int((d.complaint_type=='Blocked fire hydrant').sum())] for k,d in [(k,g[(g.dow==k)&(g.ic==i)]) for k in range(7)]] for i in IC] for y,g in a.groupby('y')}
D['dow_hist']={int(y):[[hist(g[(g.dow==k)&(g.ic==i)&(g.category!='Outcome lost')].resp_min) for k in range(7)] for i in IC] for y,g in a.groupby('y')}
# hour blocks Mon-Sat
BL=[[5,6,7],[8,9,10],[11,12,13],[14,15,16],[17,18,19],[20,21],[22,23,0,1,2,3,4]]
ms=a[a.dow<=5]
D['hours']={int(y):[[[int(gi.hour.isin(b).sum()),int(gi[gi.hour.isin(b)].tk.sum()),int(((gi.hour.isin(b))&(gi.c.dt.normalize()>gi.t.dt.normalize())).sum())] for b in BL] for gi in [g[g.ic==i] for i in IC]] for y,g in ms.groupby('y')}
base=ms[(ms.y>=2018)&(ms.y<=2023)]
if len(base)<500: base=ms
D['hours_base']=[[float(bs[bs.hour.isin(b)].tk.mean()) for b in BL] for bs in [base, base[base.ic==0], base[base.ic==1]]]
D['sun_jan24']=float(a[(a.dow==6)&(a.t.dt.strftime('%Y-%m')=='2024-01')].tk.mean())
# map cells
pts=pd.read_pickle(SP+'/geo_back/points.pkl')
bb=a.groupby(['block_location','y','ic']).agg(n=('tk','size'),t=('tk','sum')).reset_index()
bb=bb[bb.block_location.isin(pts.index)]
bb['lat']=bb.block_location.map(pts.lat); bb['lon']=bb.block_location.map(pts.lon)
import os
GRID=int(os.environ.get('GRID',175))  # meters
MINC=int(os.environ.get('MINC',25))
bb['cell']=list(zip(np.floor((bb.lon+74.07)*84300/GRID).astype(int),np.floor((bb.lat-40.70)*111000/GRID).astype(int)))
cells=[]
for cell,g in bb.groupby('cell'):
    if g.n.sum()<MINC: continue
    top=g.groupby('block_location').n.sum().sort_values(ascending=False)
    per={int(y):[int(gg[gg.ic==0].n.sum()),int(gg[gg.ic==0].t.sum()),int(gg[gg.ic==1].n.sum()),int(gg[gg.ic==1].t.sum())] for y,gg in g.groupby('y')}
    w=g.n/g.n.sum()
    cells.append({'lat':float((g.lat*w).sum()),'lon':float((g.lon*w).sum()),'name':top.index[0],'nb':int(len(top)),'y':per})
D['grid_m']=GRID
D['cells']=cells
D['N']=int(len(a))
json.dump(D,open(SP+'/card_data.json','w'),separators=(',',':'),default=int)
import os
print('years',YEARS,'| out rows',len(rows),'| cells',len(cells),'| json KB',os.path.getsize(SP+'/card_data.json')//1024)
