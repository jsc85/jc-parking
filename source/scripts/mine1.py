import sys, pandas as pd, numpy as np
SP=sys.argv[1]
a=pd.read_pickle(SP+'/analysis.pkl')
a['tk']=(a.category=='Tickets').astype(int); a['goa']=(a.category=='Failure to arrive on time').astype(int)
a['y']=a.t.dt.year; a['dow']=a.t.dt.weekday; a['hour']=a.t.dt.hour
a['asg']=pd.to_datetime(a.assigned_at.replace('',None))
a['wait']=(a.asg-a.t).dt.total_seconds()/60; a['work']=(a.c-a.asg).dt.total_seconds()/60
ok=a[(a.resp_min>=0)&(a.category!='Outcome lost')]
p=lambda x:f'{x*100:.1f}%'
print('=== 1. Delay vs outcome (closing time bins)')
b=pd.cut(ok.resp_min,[0,15,30,45,60,90,120,240,720,1e9],include_lowest=True)
g=ok.groupby(b,observed=True).agg(n=('tk','size'),tk=('tk','mean'),goa=('goa','mean'))
print(g.assign(tk=g.tk.map(p),goa=g.goa.map(p)).to_string())
print('\n=== 2. Assignment wait vs on-scene work (minutes, median), by year')
w=ok[ok.wait.notna()&(ok.wait>=0)&(ok.work>=0)]
print('assigned_at filled:',ok.wait.notna().mean().round(3))
print(w.groupby('y').agg(n=('wait','size'),wait_med=('wait','median'),work_med=('work','median'),wait_p90=('wait',lambda s:s.quantile(.9))).round(1).to_string())
print('summons rate by assignment wait:')
bw=pd.cut(w.wait,[0,2,5,10,20,30,60,1e9],include_lowest=True)
gw=w.groupby(bw,observed=True).agg(n=('tk','size'),tk=('tk','mean'),goa=('goa','mean')); print(gw.assign(tk=gw.tk.map(p),goa=gw.goa.map(p)).to_string())
print('\n=== 3. Day of month (summons rate), quota check')
a['dom']=a.t.dt.day; a['last3']=a.t.dt.is_month_end|(a.t+pd.Timedelta(days=1)).dt.is_month_end|(a.t+pd.Timedelta(days=2)).dt.is_month_end
d=a.groupby('dom').tk.mean(); print('min %.1f%% (day %d) max %.1f%% (day %d)'%(d.min()*100,d.idxmin(),d.max()*100,d.idxmax()))
print('last 3 days of month %s vs rest %s'%(p(a[a.last3].tk.mean()),p(a[~a.last3].tk.mean())))
print('first 3 days %s'%p(a[a.dom<=3].tk.mean()))
print('\n=== 4. Hour of day, all days (summons rate, n) -- shift boundaries?')
h=a.groupby('hour').agg(n=('tk','size'),tk=('tk','mean'))
print(' '.join(f'{i}:{r.tk*100:.0f}%' for i,r in h.iterrows()))
print('\n=== 5. Month of year')
mo=a.groupby(a.t.dt.month).agg(n=('tk','size'),tk=('tk','mean'))
print(' '.join(f'{i}:{r.tk*100:.0f}%/{r.n/1000:.1f}k' for i,r in mo.iterrows()))
print('\n=== 6. Holidays (summons rate)')
import datetime as dt
hol=[]
for y in range(2017,2027):
    for md in [(1,1),(7,4),(12,25),(12,24),(12,31),(11,11)]: hol.append(pd.Timestamp(y,*md))
    hol.append(pd.Timestamp(y,11,1)+pd.offsets.WeekOfMonth(week=3,weekday=3))  # thanksgiving approx 4th thu
    hol.append(pd.Timestamp(y,5,31)-pd.offsets.Week(weekday=0) if pd.Timestamp(y,5,31).weekday()!=0 else pd.Timestamp(y,5,31))  # memorial
    hol.append(pd.Timestamp(y,9,1)+pd.offsets.Week(weekday=0) if pd.Timestamp(y,9,1).weekday()!=0 else pd.Timestamp(y,9,1))  # labor
a['date']=a.t.dt.normalize()
hd=a[a.date.isin(hol)]; nd=a[~a.date.isin(hol)&(a.dow<=5)]
print('holidays n=%d %s vs non-holiday Mon-Sat %s'%(len(hd),p(hd.tk.mean()),p(nd.tk.mean())))
for nm,(m_,d_) in {'Jul 4':(7,4),'Christmas':(12,25),'New Year':(1,1)}.items():
    s=a[(a.t.dt.month==m_)&(a.t.dt.day==d_)]; print(f'  {nm}: n={len(s)} {p(s.tk.mean())}')
print('\n=== 7. COVID (Mar 15 - Jun 30 2020) vs same months 2019 & 2021')
for lab,s0,s1 in [('2019',"2019-03-15","2019-06-30"),('2020',"2020-03-15","2020-06-30"),('2021',"2021-03-15","2021-06-30")]:
    s=a[(a.t>=s0)&(a.t<=s1)]; print(f'  {lab}: n={len(s)} summons {p(s.tk.mean())} median close {s.resp_min[s.resp_min>=0].median():.0f} min')
a.to_pickle(SP+'/mine_a.pkl')
