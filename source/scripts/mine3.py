import sys, pandas as pd, numpy as np
from scipy import stats
SP=sys.argv[1]
p=lambda x:f'{x*100:.1f}%'
a=pd.read_pickle(SP+'/mine_a.pkl')
LATE=[22,23,0,1,2,3,4]
core=a[(a.dow<=5)&a.hour.between(8,19)]   # Mon-Sat 8am-8pm: no Sunday/overnight holds
print('=== A. Assignment wait, Mon-Sat 8am-8pm only (median / 90th pct minutes) and summons rate')
cw=core[core.wait>=0]
print(cw.groupby('y').agg(n=('wait','size'),wait_med=('wait','median'),wait_p90=('wait',lambda s:s.quantile(.9)),tk=('tk','mean')).assign(tk=lambda d:d.tk.map(p)).round(1).to_string())
print('\n=== B. Does the longer wait explain the decline? (Mon-Sat 8am-8pm)')
bins=[0,2,5,10,20,30,60,120,1e9]
cw=cw.assign(wb=pd.cut(cw.wait,bins,include_lowest=True))
E=cw[cw.y.between(2019,2021)]; L=cw[cw.y.between(2024,2026)]
rE=E.groupby('wb',observed=True).tk.mean(); rL=L.groupby('wb',observed=True).tk.mean()
mixE=E.wb.value_counts(normalize=True); mixL=L.wb.value_counts(normalize=True)
print('rate by wait bin 2019-21 vs 2024-26:'); print(pd.DataFrame({'2019-21':rE.map(p),'2024-26':rL.map(p),'share 19-21':mixE.map(p),'share 24-26':mixL.map(p)}).to_string())
actual_E=E.tk.mean(); actual_L=L.tk.mean(); cf=(rL*mixE).sum()
print(f'actual {p(actual_E)} -> {p(actual_L)}; 2024-26 rates at 2019-21 wait mix: {p(cf)} -> waits explain {(cf-actual_L)/(actual_E-actual_L)*100:.0f}% of the drop')
print('\n=== C. "Report taken" growth: Mon-Sat 8am-8pm vs Sunday/overnight')
rt=lambda s:(s.resolution=='Condition confirmed, report taken').mean()
for lab,s in [('Mon-Sat 8a-8p',core),('Sunday',a[a.dow==6]),('Mon-Sat 10p-5a',a[(a.dow<=5)&a.hour.isin(LATE)])]:
    print(f'  {lab:15s}',' '.join(f'{y}:{rt(g)*100:.0f}%' for y,g in s[s.y>=2019].groupby('y')))
print('  report-taken by type 2026:',a[(a.y==2026)].groupby('complaint_type').apply(rt).sort_values(ascending=False).head(6).map(p).to_dict())
print('\n=== D. Holidays by year (Jul 4, Christmas, New Year, Thanksgiving, Memorial, Labor) vs Mon-Sat')
import datetime as dt
def thanks(y): d=pd.Timestamp(y,11,1); return d+pd.Timedelta(days=(3-d.weekday())%7+21)
def memorial(y): d=pd.Timestamp(y,5,31); return d-pd.Timedelta(days=d.weekday())
def labor(y): d=pd.Timestamp(y,9,1); return d+pd.Timedelta(days=(7-d.weekday())%7)
H=set()
for y in range(2017,2027): H|={pd.Timestamp(y,1,1),pd.Timestamp(y,7,4),pd.Timestamp(y,12,25),thanks(y),memorial(y),labor(y)}
a['hol']=a.date.isin(H)
for y,g in a[a.y>=2018].groupby('y'):
    h=g[g.hol]; print(f'  {y}: holidays n={len(h):4d} {p(h.tk.mean())} (next-day close {p((h.c.dt.normalize()>h.t.dt.normalize()).mean())}) vs Mon-Sat {p(g[(g.dow<=5)&~g.hol].tk.mean())}')
print('\n=== E. Permit parking by year'); s=a[a.complaint_type=='Parking without valid permit']
print(s.groupby('y').agg(n=('tk','size'),tk=('tk','mean'),rt=('resolution',lambda r:(r=='Condition confirmed, report taken').mean()),nolll=('resolution',lambda r:(r=='Condition located, no illegal conduct').mean())).assign(tk=lambda d:d.tk.map(p),rt=lambda d:d.rt.map(p),nolll=lambda d:d.nolll.map(p)).to_string())
print('\n=== F. Midday dip by year (summons rate 11am-3pm vs 6-10am, Mon-Sat)')
for y,g in a[(a.y>=2018)&(a.dow<=5)].groupby('y'):
    print(f'  {y}: 6-10am {p(g[g.hour.between(6,9)].tk.mean())}  11am-3pm {p(g[g.hour.between(11,14)].tk.mean())}  wait med 11-3 {g[g.hour.between(11,14)&(g.wait>=0)].wait.median():.0f} vs 6-10 {g[g.hour.between(6,9)&(g.wait>=0)].wait.median():.0f} min')
print('\n=== G. Who cancels on Sundays (2024+ vs before)')
o=pd.read_pickle(SP+'/opra_all.pkl'); o=o[(o.complaint_category=='VEHICLE')&(o.status=='CANCELED')].copy(); o['t']=pd.to_datetime(o.received_at)
o['sun']=o.t.dt.weekday==6; o['post']=o.t>='2024-01-01'
print(pd.crosstab([o.post,o.sun],o.canceled_by).to_string())
