# Data for the wardmonth and wardhour cards; run after card_data_hours.py. n includes outcome-lost, like W.out.
#  x_wm: {year: [all hours, daytime][app, phone][12 months][7 wards][n, tickets]}
#  x_wh: {year: [no Sundays, Sundays][app, phone][7 wards][24 hours][n, tickets]}
import sys, json, numpy as np, pandas as pd
SP=sys.argv[1]; a=pd.read_pickle(SP+'/mine_a.pkl'); W=json.load(open(SP+'/card_data.json')); X=json.load(open(SP+'/card_data_extra.json'))
def thanks(y): d=pd.Timestamp(y,11,1); return d+pd.Timedelta(days=(3-d.weekday())%7+21)
def memorial(y): d=pd.Timestamp(y,5,31); return d-pd.Timedelta(days=d.weekday())
def labor(y): d=pd.Timestamp(y,9,1); return d+pd.Timedelta(days=(7-d.weekday())%7)
H=set()
for y in range(2017,2027): H|={pd.Timestamp(y,1,1),pd.Timestamp(y,7,4),pd.Timestamp(y,12,25),thanks(y),memorial(y),labor(y)}
day=((a.dow<=5)&a.hour.between(8,19)&~a.t.dt.normalize().isin(H)).values
ic=(a.intake_channel!='Resident app').astype(int).values; wi=a.ward.map({w:i for i,w in enumerate(W['wards'])}).values.astype(int)
tk=(a.category=='Tickets').astype(int).values; mo=a.t.dt.month.values-1; hr=a.hour.values.astype(int); su=(a.dow==6).astype(int).values; yy=a.t.dt.year.values
wm={};wh={}
for y in W['years']:
    m=yy==y; z=np.zeros((2,2,12,7,2),int)
    for k,q in enumerate((m,m&day)): np.add.at(z[k],(ic[q],mo[q],wi[q],0),1); np.add.at(z[k],(ic[q],mo[q],wi[q],1),tk[q])
    h=np.zeros((2,2,7,24,2),int); np.add.at(h,(su[m],ic[m],wi[m],hr[m],0),1); np.add.at(h,(su[m],ic[m],wi[m],hr[m],1),tk[m])
    wm[y]=z.tolist(); wh[y]=h.tolist(); assert z[0].sum(axis=(0,1,2))[0]==m.sum()==h.sum(axis=(0,1,2,3))[0]
X['x_wm']=wm; X['x_wh']=wh; json.dump(X,open(SP+'/card_data_extra.json','w'),separators=(',',':'))
z=np.array(wm[2026])
for k in (0,1): s=z[k].sum(0); print(['all','day'][k]); print(np.round(100*s[...,1]/np.maximum(s[...,0],1))[:10].astype(int)); print(s[...,0][:10])
h=np.array(wh[2026])[0].sum(0); print('E hr',[(i,int(n),round(100*t/max(n,1))) for i,(n,t) in enumerate(h[4])]); o=h[[0,1,2,3,5]].sum(0); print('rest',[(i,round(100*t/max(n,1))) for i,(n,t) in enumerate(o)])
print(sum(int(((a.category=='Outcome lost')&(a.t.dt.year==2026)&(a.ward==w)).sum()) for w in W['wards']))
