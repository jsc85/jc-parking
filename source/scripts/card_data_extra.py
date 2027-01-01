# Data for the draft cards built from the mined findings. Merged into card_data.json.
import sys, json, re, pandas as pd, numpy as np
SP=sys.argv[1]
a=pd.read_pickle(SP+'/mine_a.pkl'); a=a[a.category!='Outcome lost'].copy()
a['ic']=(a.intake_channel!='Resident app').astype(int)
a['rt']=(a.resolution=='Condition confirmed, report taken').astype(int)
a['rtq']=((a.rt==1)&(a.work<1)&(a.c.dt.normalize()>a.t.dt.normalize())).astype(int)  # report taken, closed a later day, under a minute after assignment
IC=[0,1]; YS=sorted(a.y.unique())
def thanks(y): d=pd.Timestamp(y,11,1); return d+pd.Timedelta(days=(3-d.weekday())%7+21)
def memorial(y): d=pd.Timestamp(y,5,31); return d-pd.Timedelta(days=d.weekday())
def labor(y): d=pd.Timestamp(y,9,1); return d+pd.Timedelta(days=(7-d.weekday())%7)
H=set()
for y in range(2017,2027): H|={pd.Timestamp(y,1,1),pd.Timestamp(y,7,4),pd.Timestamp(y,12,25),thanks(y),memorial(y),labor(y)}
a['hol']=a.t.dt.normalize().isin(H)
day=(a.dow<=5)&a.hour.between(8,19)&~a.hol
night=(a.dow<=5)&a.hour.isin([22,23,0,1,2,3,4])&~a.hol
sun=(a.dow==6)&~a.hol
X={}
# 1. assignment wait histogram (1-minute bins 0..180, then overflow), Mon-Sat 8am-8pm non-holiday
WB=181
def wh(s):
    s=s[s>=0]; return np.bincount(np.minimum(np.floor(s).astype(int),WB),minlength=WB+1).tolist()
d=a[day]
X['x_wait']={int(y):[wh(g[g.ic==i].wait) for i in IC] for y,g in d.groupby('y')}
# 2. outcome by wait band, same window
BND=[0,2,5,10,20,30,60,120,1e12]
d=d[d.wait>=0].assign(b=lambda x:pd.cut(x.wait,BND,right=True,include_lowest=True,labels=False))
X['x_waitb']={int(y):[[[int(len(q)),int(q.tk.sum()),int(q.goa.sum())] for q in [g[(g.ic==i)&(g.b==k)] for k in range(len(BND)-1)]] for i in IC] for y,g in d.groupby('y')}
# 3. report taken: periods 0 Mon-Sat daytime, 1 Mon-Sat overnight, 2 Sunday
X['x_report']={int(y):[[[int(len(q)),int(q.rt.sum()),int(q.tk.sum()),int(q.rtq.sum())] for q in [g[(g.ic==i)&m.loc[g.index]] for m in (day,night,sun)]] for i in IC] for y,g in a.groupby('y')}
# 4. holidays vs Mon-Sat non-holiday
X['x_hol']={int(y):[[int(len(g[(g.ic==i)&g.hol])),int(g[(g.ic==i)&g.hol].tk.sum()),int(((g.ic==i)&(g.dow<=5)&~g.hol).sum()),int(g[(g.ic==i)&(g.dow<=5)&~g.hol].tk.sum()),
                     int(((g.ic==i)&g.hol&(g.c.dt.normalize()>g.t.dt.normalize())).sum())] for i in IC] for y,g in a.groupby('y')}
X['hol_names']='New Year’s Day, Memorial Day, July 4, Labor Day, Thanksgiving and Christmas'
# 5. permit parking
p=a[a.complaint_type=='Parking without valid permit']
X['x_permit']={int(y):[[int((g.ic==i).sum()),int(g[g.ic==i].tk.sum()),int(g[g.ic==i].rt.sum())] for i in IC] for y,g in p.groupby('y')}
# 6. cancellations (raw city records, vehicle complaints): [sunComplainant, sunCity, otherComplainant, otherCity, sunComplainantMedianMinutes*count helper]
o=pd.read_pickle(SP+'/opra_all.pkl'); o=o[(o.complaint_category=='VEHICLE')&(o.status=='CANCELED')&~o.resolution.fillna('').str.startswith('DEMO')].copy()
o['t']=pd.to_datetime(o.received_at); o['y']=o.t.dt.year; o['ic']=(o.intake_channel!='Resident app').astype(int)
o['sun']=o.t.dt.weekday==6; o['cmp']=o.canceled_by.str.lower().str.startswith('complainant')
print('canceled_by values', o.canceled_by.value_counts(dropna=False).to_dict())
X['x_cancel']={int(y):[[int(((g.ic==i)&g.sun&g.cmp).sum()),int(((g.ic==i)&g.sun&~g.cmp).sum()),int(((g.ic==i)&~g.sun&g.cmp).sum()),int(((g.ic==i)&~g.sun&~g.cmp).sum())] for i in IC] for y,g in o.groupby('y')}
json.dump(X,open(SP+'/card_data_extra.json','w'),separators=(',',':'))
# sanity prints
def med(h):
    t=sum(h); c=0
    for i,v in enumerate(h):
        c+=v
        if c>=t/2: return i
for y in YS:
    h=[x+z for x,z in zip(*X['x_wait'][y])] if y in X['x_wait'] else None
    r=X['x_report'][y]; s=[[r[0][k][j]+r[1][k][j] for j in range(3)] for k in range(3)]
    hh=X['x_hol'][y]; hs=[hh[0][j]+hh[1][j] for j in range(5)]
    c=X['x_cancel'].get(y,[[0]*4,[0]*4]); cs=[c[0][j]+c[1][j] for j in range(4)]
    pm=X['x_permit'].get(y,[[0,0,0],[0,0,0]]); ps=[pm[0][j]+pm[1][j] for j in range(3)]
    print(y,'wait med',med(h),'| rt day/night/sun %.0f/%.0f/%.0f'%tuple(100*s[k][1]/max(s[k][0],1) for k in range(3)),
          '| hol %d %.0f%% vs %.0f%%'%(hs[0],100*hs[1]/max(hs[0],1),100*hs[3]/hs[2]),'| permit %d %.0f%%'%(ps[0],100*ps[1]/max(ps[0],1)),'| cancel sun cmp/city',cs[0],cs[1],'other',cs[2],cs[3])
print('KB',len(json.dumps(X))//1024)
# 7. neighborhoods (MAYNARD outlines): rows [year, intake, neighborhood index, resolved n, summonses]
ln=pd.read_pickle(SP+'/loc_nbhd.pkl').set_index('block_location').nb
a['nb']=a.block_location.map(ln)
NB=sorted(json.load(open(SP+'/nbhd_raw/jc_neighborhood_map/jc_neighborhoods.geojson'))['features'], key=lambda f:f['properties']['name'])
X['nb_names']=[f['properties']['name'] for f in NB]
def wtxt(w):
    parts=re.findall(r'([A-F]) \((\d+)%\)',w)
    return 'Ward '+parts[0][0] if len(parts)==1 else 'Wards '+', '.join(f'{l} ({p}%)' for l,p in parts)+' by homes'
X['nb_ward']=[wtxt(f['properties']['wards_by_homes']) for f in NB]
g=a[a.nb.notna()].groupby(['y','ic','nb']).tk.agg(['size','sum']).reset_index()
X['nb_out']=[[int(r.y),int(r.ic),X['nb_names'].index(r.nb),int(r['size']),int(r['sum'])] for _,r in g.iterrows()]
X['nb_unplaced']={int(y):[int(((gg.ic==i)&gg.nb.isna()).sum()) for i in IC] for y,gg in a.groupby('y')}
json.dump(X,open(SP+'/card_data_extra.json','w'),separators=(',',':'))
print('nb rows',len(X['nb_out']),'KB',len(json.dumps(X))//1024)
# 8. population per neighborhood (2020 Census, mid-2026 middle estimate) and the share of each year the data covers
pp=pd.read_csv(SP+'/pop_raw/jc_population_by_neighborhood_2020_2026.csv').set_index('neighborhood')
X['nb_pop']=[[int(pp.loc[n,'pop_2020']),int(pp.loc[n,'pop_2026_middle'])] for n in X['nb_names']]
t0,t1=a.t.min(),a.t.max()
X['yr_frac']={int(y):round(float((min(t1,pd.Timestamp(y+1,1,1))-max(t0,pd.Timestamp(y,1,1)))/(pd.Timestamp(y+1,1,1)-pd.Timestamp(y,1,1))),4) for y in YS}
json.dump(X,open(SP+'/card_data_extra.json','w'),separators=(',',':'))
print('yr_frac',X['yr_frac'])
# 9. 100 block of New York Avenue
NYB='100 block of New York Avenue'
nyb=a[a.block_location==NYB]
def nyrow(g):
    pm=g[g.complaint_type=='Parking without valid permit']
    return [int(len(g)),int(g.tk.sum()),int(len(pm)),int(pm.tk.sum()),int(g.rt.sum()),int((g.dow<=4).sum()),int(((g.dow<=4)&(g.hour.between(8,10)|g.hour.between(19,20))).sum())]
X['x_ny']={int(y):[nyrow(g[g.ic==i]) for i in IC] for y,g in nyb.groupby('y')}
top=a.block_location.value_counts().head(40).index.tolist()
X['x_topblocks']={int(y):[[int(((g.ic==i)&(g.block_location==b)).sum()) for b in top] for i in IC] for y,g in a.groupby('y')}
X['ny_top_idx']=top.index(NYB); X['topblock_names']=top
wv=X['nb_names'].index('Waverly'); X['ny_nb']=wv
print('NY rows',X['x_ny'])
json.dump(X,open(SP+'/card_data_extra.json','w'),separators=(',',':'))
# 10. concentration of complaints among blocks
vc=a.block_location.value_counts(); k=max(1,int(round(len(vc)*0.01)))
X['conc']={'blocks':int(len(vc)),'top1_n':k,'top1_share':round(float(vc.head(k).sum()/len(a)),3),'top30_share':round(float(vc.head(30).sum()/len(a)),3)}
# 11. January 25, 2026 snowstorm: complaints Jan 25 - Feb 1 (storm day and the week after) vs Nov 1 - Jan 24, adjusted by the usual seasonal change (2023-2025)
def win(y):
    S=(a.t>=f'{y}-01-25')&(a.t<f'{y}-02-02'); B=(a.t>=f'{y-1}-11-01')&(a.t<f'{y}-01-25')
    return S,B,(pd.Timestamp(f'{y}-02-02')-pd.Timestamp(f'{y}-01-25')).days,(pd.Timestamp(f'{y}-01-25')-pd.Timestamp(f'{y-1}-11-01')).days
season=np.mean([(lambda S,B,dS,dB:(S.sum()/dS)/(B.sum()/dB))(*win(y)) for y in (2023,2024,2025)])
S,B,dS,dB=win(2026); cw=a.complaint_type=='Parking in crosswalk'
st=[]
for i,n in enumerate(X['nb_names']):
    s=int((S&(a.nb==n)).sum()); b=int((B&(a.nb==n)).sum())
    st.append([s,round(b/dB*dS*season,1),int((S&cw&(a.nb==n)).sum()),round(float((B&cw&(a.nb==n)).sum())/dB*dS,1),b])
X['storm']={'nb':st,'season':round(float(season),3),'days':dS,'city':[int(S.sum()),round(float(B.sum()/dB*dS*season),1)],
  'cw':[int((S&cw).sum()),round(float((B&cw).sum()/dB*dS),1)],'tk':[round(float(a[S].tk.mean()),3),round(float(a[B].tk.mean()),3)]}
wk=a[(a.t>='2025-12-01')&(a.t<'2026-03-02')&cw]; wk=wk.groupby(wk.t.dt.to_period('W')).size()
X['storm']['cw_weeks']=[[str(p.start_time.date()),int(v)] for p,v in wk.items()]
json.dump(X,open(SP+'/card_data_extra.json','w'),separators=(',',':'))
print(X['conc'], 'season',season, X['storm']['city'], X['storm']['cw'], X['storm']['tk'])
