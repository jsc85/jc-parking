import sys, json, pandas as pd, numpy as np
from scipy import stats
SP=sys.argv[1]
a=pd.read_pickle(SP+'/analysis.pkl')
a['tk']=(a.category=='Tickets').astype(int)
N=len(a); S={}
S['N']=N; S['tickets']=int(a.tk.sum()); S['rate']=a.tk.mean()
S['cats']={c:int((a.category==c).sum()) for c in ['Tickets','Failure to arrive on time','Refusing to write tickets','Outcome lost']}
S['span']=[a.t.min().strftime('%b %Y'),a.t.max().strftime('%b %Y')]
bt=a.groupby('complaint_type').agg(n=('tk','size'),t=('tk','sum')).sort_values('n',ascending=False)
bt['r']=bt.t/bt.n
S['types']=[{'type':k,'n':int(v.n),'t':int(v.t),'r':v.r} for k,v in bt.head(8).iterrows()]
cw=bt.loc['Parking in crosswalk']; S['crosswalk']={'n':int(cw.n),'t':int(cw.t),'r':cw.r}
it=a.groupby('intake_channel').agg(n=('tk','size'),t=('tk','sum')); it['r']=it.t/it.n
S['intake']={k:{'n':int(v.n),'t':int(v.t),'r':v.r} for k,v in it.iterrows()}
w=a[a.ward!='Ward unknown'].groupby('ward').agg(n=('tk','size'),t=('tk','sum')); w['r']=w.t/w.n
S['wards']={k:{'n':int(v.n),'t':int(v.t),'r':v.r} for k,v in w.iterrows()}
S['ward_unknown']=int((a.ward=='Ward unknown').sum())
# hotspots: blocks
b=a.groupby('block_location').agg(n=('tk','size'),t=('tk','sum')); b['r']=b.t/b.n
b=b.sort_values('n',ascending=False)
S['blocks']=[{'block':k,'n':int(v.n),'t':int(v.t),'r':v.r} for k,v in b.head(15).iterrows()]
big=b[b.n>=300]; S['blocks300']={'count':len(big),'min_r':big.r.min(),'max_r':big.r.max(),'lowest':[{'block':k,'n':int(v.n),'r':v.r} for k,v in big.sort_values('r').head(5).iterrows()]}
# response
ok=a[(a.category!='Outcome lost')&(a.resp_min>=0)]
tkr=ok[ok.category=='Tickets'].resp_min
S['tk_median']=tkr.median(); S['tk_within']={str(m):(tkr<=m).mean() for m in [30,60,120,360,720]}
S['tk_n']=int(len(tkr))
bins=[('<=30m',0,30),('30-60m',30,60),('1-2h',60,120),('2-6h',120,360),('6+ hr',360,1e18)]
anyr=a[a.category!='Outcome lost']
d={}
for lab,lo,hi in bins:
    d[lab]=int(((anyr.resp_min>lo)&(anyr.resp_min<=hi)).sum()) if lo>0 else int(((anyr.resp_min>=0)&(anyr.resp_min<=hi)).sum())
d['Closing time unknown']=int((anyr.resp_min<0).sum())+int((a.category=='Outcome lost').sum())
assert sum(d.values())==N
S['any_bins']=d
S['any_median']=anyr[anyr.resp_min>=0].resp_min.median()
# by year
y=a.groupby(a.t.dt.year).agg(n=('tk','size'),t=('tk','sum'),f=('category',lambda c:(c=='Failure to arrive on time').sum()),rf=('category',lambda c:(c=='Refusing to write tickets').sum()))
S['years']=[{'y':int(k),'n':int(v.n),'r':v.t/v.n,'f':v.f/v.n,'rf':v.rf/v.n} for k,v in y.iterrows()]
# day of week / hour (Eastern; received)
a['dow']=a.t.dt.weekday; a['hour']=a.t.dt.hour
dw=a.groupby('dow').agg(n=('tk','size'),t=('tk','sum'),med=('resp_min',lambda s:s[s>=0].median())); dw['r']=dw.t/dw.n
S['dow']=[{'d':['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][k],'n':int(v.n),'t':int(v.t),'r':v.r,'med':v.med} for k,v in dw.iterrows()]
ms=a[a.dow<=5]; S['monsat_rate']=ms.tk.mean()
sun=a[a.dow==6]; tab=[[sun.tk.sum(),len(sun)-sun.tk.sum()],[ms.tk.sum(),len(ms)-ms.tk.sum()]]; S['sun_p']=stats.chi2_contingency(tab)[1]
blocks=[('5–8 AM',[5,6,7]),('8–11 AM',[8,9,10]),('11 AM–2 PM',[11,12,13]),('2–5 PM',[14,15,16]),('5–8 PM',[17,18,19]),('8–10 PM',[20,21]),('10 PM–5 AM',[22,23,0,1,2,3,4])]
S['hours']=[]
for lab,hs in blocks:
    s=ms[ms.hour.isin(hs)]; S['hours'].append({'b':lab,'n':int(len(s)),'t':int(s.tk.sum()),'r':s.tk.mean(),'med':s.resp_min[s.resp_min>=0].median()})
late=ms[ms.hour.isin([22,23,0,1,2,3,4])]; day=ms[~ms.hour.isin([22,23,0,1,2,3,4])]
S['late_p']=stats.chi2_contingency([[late.tk.sum(),len(late)-late.tk.sum()],[day.tk.sum(),len(day)-day.tk.sum()]])[1]
# sunday closing day
S['sun_closed_mon']=float((sun.c.dt.weekday==0).mean()); S['sun_closed_sun']=float((sun.c.dt.weekday==6).mean())
json.dump(S,open(SP+'/card_stats.json','w'),indent=1,default=float)
def p(x): return f'{x*100:.1f}%'
print('N',N,'tickets',S['tickets'],p(S['rate']),S['span'])
print('types:',[(t['type'],t['n'],p(t['r'])) for t in S['types']])
print('crosswalk',S['crosswalk']['t'],'/',S['crosswalk']['n'],p(S['crosswalk']['r']))
print('intake',{k:(v['n'],p(v['r'])) for k,v in S['intake'].items()})
print('wards',{k:(v['n'],p(v['r'])) for k,v in S['wards'].items()},'unknown',S['ward_unknown'])
print('top blocks',[(b['block'],b['n'],p(b['r'])) for b in S['blocks'][:10]])
print('blocks>=300:',S['blocks300']['count'],p(S['blocks300']['min_r']),'-',p(S['blocks300']['max_r']),[(b['block'],b['n'],p(b['r'])) for b in S['blocks300']['lowest']])
print('tk median min',round(S['tk_median'],1),{k:p(v) for k,v in S['tk_within'].items()})
print('any bins',{k:(v,p(v/N)) for k,v in d.items()},'any median',round(S['any_median'],1))
print('years',[(r['y'],r['n'],p(r['r']),p(r['f']),p(r['rf'])) for r in S['years']])
print('dow',[(r['d'],r['n'],p(r['r']),round(r['med'])) for r in S['dow']],'monsat',p(S['monsat_rate']),'p',S['sun_p'])
print('hours',[(r['b'],r['n'],p(r['r']),round(r['med'])) for r in S['hours']],'late p',S['late_p'])
print('sunday closed Mon',p(S['sun_closed_mon']),'closed Sun',p(S['sun_closed_sun']))
