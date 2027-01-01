import pandas as pd, numpy as np
a=pd.read_pickle('mine_a.pkl'); a=a[a.category!='Outcome lost'].copy()
def thanks(y): d=pd.Timestamp(y,11,1); return d+pd.Timedelta(days=(3-d.weekday())%7+21)
def memorial(y): d=pd.Timestamp(y,5,31); return d-pd.Timedelta(days=d.weekday())
def labor(y): d=pd.Timestamp(y,9,1); return d+pd.Timedelta(days=(7-d.weekday())%7)
H=set()
for y in range(2017,2027): H|={pd.Timestamp(y,1,1),pd.Timestamp(y,7,4),pd.Timestamp(y,12,25),thanks(y),memorial(y),labor(y)}
a['hol']=a.t.dt.normalize().isin(H)
a['day']=(a.dow<=5)&a.hour.between(8,19)&~a.hol
a['night']=(a.dow<=5)&a.hour.isin([22,23,0,1,2,3,4])&~a.hol
a['sun']=(a.dow==6)&~a.hol
a['nextday']=a.c.dt.normalize()>a.t.dt.normalize()
a['app']=a.intake_channel=='Resident app'
a.to_pickle('/tmp/claude-0/-home-claude/237c073d-d1ae-50f5-892c-95f33912d44a/scratchpad/rel.pkl')
a=a[a.t>='2022-01-01']
q=a.assign(q=a.t.dt.to_period('Q'))
rows=[]
for p,g in q.groupby('q'):
    d=g[g.day]; n=g[g.night]; s=g[g.sun]
    rows.append(dict(q=str(p),day_n=len(d),day_medwait=round(d.wait.median(),1),day_tk=round(100*d.tk.mean(),1),
      night_n=len(n),night_tk=round(100*n.tk.mean(),1),night_nextday=round(100*n.nextday.mean(),0) if len(n) else None,
      sun_n=len(s),sun_tk=round(100*s.tk.mean(),1),sun_nextday=round(100*s.nextday.mean(),0) if len(s) else None,all_tk=round(100*g.tk.mean(),1)))
print(pd.DataFrame(rows).to_string())
import pandas as pd, numpy as np
a=pd.read_pickle('rel.pkl')
a['seg']=np.select([a.sun,a.night,a.day],['sun','night','day'],'other')
a['P']=np.where(a.y<=2023,'2022-23',a.y.astype(str))
b=a[a.y>=2022]
t=b.groupby(['P','seg']).agg(n=('tk','size'),r=('tk','mean')).reset_index()
t['share']=t.n/t.groupby('P').n.transform('sum')
print(t.assign(r=lambda x:(100*x.r).round(1),share=lambda x:(100*x.share).round(1)).pivot(index='P',columns='seg',values=['share','r']).to_string())
print(b.groupby('P').tk.mean().mul(100).round(1).to_dict())
# counterfactual: base 2023 -> 2025, 2026
base=t[t.P=='2022-23'].set_index('seg')
for P in ['2024','2025','2026']:
    c=t[t.P==P].set_index('seg')
    act=(c.share*c.r).sum()
    cf=act-(c.share*c.r)[['sun','night']].sum()+(c.share*base.r)[['sun','night']].sum()
    # also hold shares at base (volume shift away from off-hours)
    cf2=(base.share*c.r).sum()
    print(P,'actual',round(100*act,1),'if sun/night kept 22-23 rates',round(100*cf,1),'| base mix w/ current rates',round(100*cf2,1),'| base overall',round(100*(base.share*base.r).sum(),1))
# daytime within wait bands
d=b[b.day&(b.wait>=0)].copy()
d['wb']=pd.cut(d.wait,[0,5,10,20,30,60,120,1e9],include_lowest=True)
print((100*d.pivot_table(index='wb',columns='P',values='tk',aggfunc='mean',observed=True)).round(1).to_string())
print((100*d.groupby('P').wb.value_counts(normalize=True).unstack()).round(1).to_string())
# daytime capacity: daily median wait vs daily volume, by period
dd=d.groupby('date').agg(n=('tk','size'),mw=('wait','median'))
dd['P']=np.where(dd.index<'2024-01-01','A 22-23',np.where(dd.index<'2024-10-01','B 24Jan-Sep',np.where(dd.index<'2026-01-01','C 24Q4-25','D 2026')))
dd['vb']=pd.cut(dd.n,[0,40,55,70,85,200])
print(dd.pivot_table(index='vb',columns='P',values='mw',aggfunc='median',observed=True).round(1).to_string())
print(dd.pivot_table(index='vb',columns='P',values='mw',aggfunc='size',observed=True).to_string())
import pandas as pd, numpy as np
a=pd.read_pickle('rel.pkl')
n=a[a.night&(a.t>='2024-06-01')&(a.t<'2025-02-01')]
print(n.groupby(n.t.dt.to_period('M')).agg(n=('tk','size'),tk=('tk','mean'),nd=('nextday','mean')).round(2).to_string())
s=a[a.sun&(a.t>='2023-10-01')&(a.t<'2024-04-01')]
print(s.groupby(s.t.dt.to_period('M')).agg(n=('tk','size'),tk=('tk','mean'),nd=('nextday','mean')).round(2).to_string())
# Monday share of Mon-Sat volume
b=a[(a.dow<=5)&~a.hol&(a.y>=2022)]
print((100*b.groupby('y').dow.value_counts(normalize=True).unstack()).round(1).to_string())
# daytime: 2026/2025 within-band rates on 22-23 wait mix
d=a[a.day&(a.wait>=0)&(a.y>=2022)].copy(); d['P']=np.where(d.y<=2023,'base',d.y.astype(str))
d['wb']=pd.cut(d.wait,[0,5,10,20,30,60,120,1e9],include_lowest=True)
r=d.pivot_table(index='wb',columns='P',values='tk',aggfunc='mean',observed=True)
w=d.groupby('P').wb.value_counts(normalize=True).unstack().T
for P in ['2024','2025','2026']: print(P,'actual',round(100*(r[P]*w[P]).sum(),1),'with 22-23 waits',round(100*(r[P]*w['base']).sum(),1))
print('over 1h share',(100*w.loc[w.index[-2:]].sum()).round(1).to_dict())
# Mon-Sat median wait app vs phone
print(d.pivot_table(index='P',columns='app',values='wait',aggfunc='median').round(1))
