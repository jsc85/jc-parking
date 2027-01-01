# Adds the "Hours" filter data to card_data_extra.json (run after card_data_extra.py).
#  x_trend_day: {year: [[n,t,f,r] app, [n,t,f,r] phone]} for Mon-Sat 8 AM-8 PM non-holiday complaints (n includes outcome lost, like W.out)
#  x_wait_all : {year: [hist app, hist phone]} assignment-wait histogram over all days and hours (same bins as x_wait)
import sys, json, numpy as np, pandas as pd
SP=sys.argv[1]
a=pd.read_pickle(SP+'/mine_a.pkl')
a['ic']=(a.intake_channel!='Resident app').astype(int)
def thanks(y): d=pd.Timestamp(y,11,1); return d+pd.Timedelta(days=(3-d.weekday())%7+21)
def memorial(y): d=pd.Timestamp(y,5,31); return d-pd.Timedelta(days=d.weekday())
def labor(y): d=pd.Timestamp(y,9,1); return d+pd.Timedelta(days=(7-d.weekday())%7)
H=set()
for y in range(2017,2027): H|={pd.Timestamp(y,1,1),pd.Timestamp(y,7,4),pd.Timestamp(y,12,25),thanks(y),memorial(y),labor(y)}
hol=a.t.dt.normalize().isin(H)
day=(a.dow<=5)&a.hour.between(8,19)&~hol
X=json.load(open(SP+'/card_data_extra.json'))
C=['Tickets','Failure to arrive on time','Refusing to write tickets']
X['x_trend_day']={int(y):[[int((g.ic==i).sum())]+[int(((g.ic==i)&(g.category==c)).sum()) for c in C] for i in (0,1)] for y,g in a[day].groupby('y')}
WB=181
def wh(s):
    s=s[s>=0]; return np.bincount(np.minimum(np.floor(s).astype(int),WB),minlength=WB+1).tolist()
b=a[a.category!='Outcome lost']
X['x_wait_all']={int(y):[wh(g[g.ic==i].wait) for i in (0,1)] for y,g in b.groupby('y') if y>=2018}
json.dump(X,open(SP+'/card_data_extra.json','w'),separators=(',',':'))
for y,v in X['x_trend_day'].items():
    n=v[0][0]+v[1][0]; t=v[0][1]+v[1][1]; print(y,n,round(100*t/n,1))
def med(h):
    t=sum(h); c=0
    for i,v in enumerate(h):
        c+=v
        if c>=t/2: return i
for y,v in X['x_wait_all'].items(): print(y,'all-hours wait median',med([p+q for p,q in zip(*v)]),'| daytime',med([p+q for p,q in zip(*X['x_wait'][str(y)])]) if str(y) in X['x_wait'] else '')
