# Summonses and complaints per calendar day filed; run after card_data_nbtod.py.
#  x_pd: {start, n:[app[],phone[]], t:[app[],phone[]], gap:[days with no records since Apr 2018], lost:[days when the city lost most outcomes, Oct 31-Nov 6 2025], hol:[[day index, name]]}
# City holidays: closure days on the city's calendar (2023_Holiday Calendar.pdf). Saturday holidays are observed Friday, Sunday ones Monday.
# New Year's Day, July 4 and Christmas are marked on the actual date too. Juneteenth from 2020; Lincoln's Birthday from 2023 (no sign of it in earlier data).
import sys, json, pandas as pd
SP=sys.argv[1]; a=pd.read_pickle(SP+'/mine_a.pkl'); o=pd.read_pickle(SP+'/opra_all.pkl'); X=json.load(open(SP+'/card_data_extra.json'))
d=a.t.dt.normalize(); D=pd.date_range(d.min(),d.max()); ic=(a.intake_channel!='Resident app').astype(int); tk=(a.category=='Tickets').astype(int)
have=set(pd.to_datetime(o.received_at,format='mixed').dt.normalize()); ix={x:i for i,x in enumerate(D)}
f=lambda s:s.reindex(D,fill_value=0).astype(int).tolist()
ls=(a.category=='Outcome lost').groupby(d).mean()
def nth(y,m,w,k): r=[q for q in pd.date_range(f'{y}-{m}-01',periods=31) if q.month==m and q.dayofweek==w]; return r[k]
def easter(y):
    A=y%19;b=y//100;c=y%100;dd=b//4;e=b%4;g=(b-(b+8)//25+1)//3;h=(19*A+b-dd-g+15)%30;i=c//4;k=c%4;l=(32+2*e+2*i-h-k)%7;m=(A+11*h+22*l)//451;q=h+l-7*m+114;return pd.Timestamp(y,q//31,q%31+1)
H={}
for y in range(2017,2028):
    T=nth(y,11,3,3); el=nth(y,11,0,0)+pd.Timedelta(days=1)
    L=[("New Year's Day",pd.Timestamp(y,1,1)),('Martin Luther King Jr. Day',nth(y,1,0,2)),("Presidents' Day",nth(y,2,0,2)),('Good Friday',easter(y)-pd.Timedelta(days=2)),('Memorial Day',nth(y,5,0,-1)),('Independence Day',pd.Timestamp(y,7,4)),('Labor Day',nth(y,9,0,0)),('Columbus Day',nth(y,10,0,1)),('Election Day',el),('Veterans Day',pd.Timestamp(y,11,11)),('Thanksgiving',T),('Day after Thanksgiving',T+pd.Timedelta(days=1)),('Christmas',pd.Timestamp(y,12,25))]
    if y>=2020: L.append(('Juneteenth',pd.Timestamp(y,6,19)))
    if y>=2023: L.append(("Lincoln's Birthday",pd.Timestamp(y,2,12)))
    for n,q in L:
        ob=q-pd.Timedelta(days=1) if q.dayofweek==5 else q+pd.Timedelta(days=1) if q.dayofweek==6 else q
        if ob!=q: H[ob]=n+' (observed)'
        if ob==q or n in ("New Year's Day",'Independence Day','Christmas'): H[q]=n
X['x_pd']={'start':str(D[0].date()),'n':[f(d[ic==i].value_counts()) for i in (0,1)],'t':[f(d[(ic==i)&(tk==1)].value_counts()) for i in (0,1)],'gap':[i for i,x in enumerate(D) if x>=pd.Timestamp('2018-04-02') and x not in have],'lost':[ix[x] for x in ls[ls>.5].index],'hol':[[ix[q],H[q]] for q in sorted(H) if q in ix]}
p=X['x_pd']; assert sum(map(sum,p['n']))==len(a) and sum(map(sum,p['t']))==tk.sum()
json.dump(X,open(SP+'/card_data_extra.json','w'),separators=(',',':'))
s=pd.DataFrame({'n':[x+y for x,y in zip(*p['n'])],'t':[x+y for x,y in zip(*p['t'])]},index=D); s['h']=''; 
for i,n in p['hol']: s.iloc[i,2]=n
s['ok']=True; s.loc[D[p['gap']+p['lost']],'ok']=False; s=s['2018-04-09':]; s=s[s.ok&(s.index.dayofweek<6)]
print('lost',[str(D[i].date()) for i in p['lost']]); print(s.groupby([s.index.year,s.h!='']).t.agg(['mean','median','size']).round(1).unstack().to_string())
q=s[s.h!=''];q=q.assign(k=q.h.str.replace(' (observed)','',regex=False));print(q.pivot_table(index='k',columns=q.index.year,values='t').to_string())
