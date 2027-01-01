import pandas as pd, numpy as np
pd.set_option('display.width',230,'display.max_columns',40,'display.max_rows',200)
a=pd.read_pickle('a.pkl')
a['E']=np.where(a.ward=='Ward E','E',np.where(a.ward=='Ward unknown','unk','rest'))
a['P']=np.select([(a.t>='2025-03-01')&(a.t<'2025-10-01'),(a.t>='2026-03-01')&(a.t<'2026-10-01')],['25','26'],'')
d=a[(a.seg=='day')].copy();d['q']=(d.work>=0)&(d.work<1)
print('neg/na work',d[d.P!=''].work.lt(0).mean(),d[d.P!=''].work.isna().mean())
m=d[d.t>='2025-01-01'];print((100*m[m.E!='unk'].groupby([m.t.dt.to_period('M'),'E']).q.mean().unstack()).round(1).T.to_string())
D=d[d.P!=''];e=D[D.E=='E']
print('hist work E');print(pd.crosstab(e.P,pd.cut(e.work,[-1e9,-1e-9,.1,.25,.5,1,3,5,10,20,60,1e9]),normalize='index').round(3).to_string())
r=D[D.E=='rest'];print(pd.crosstab(r.P,pd.cut(r.work,[-1e9,-1e-9,.1,.25,.5,1,3,5,10,20,60,1e9]),normalize='index').round(3).to_string())
def T(k,x=e,mn=30):
    g=x.groupby([k,'P'],observed=True).agg(n=('q','size'),q=('q','mean'),tk=('tk','mean'),tk_vis=('tk',lambda s:s[~x.loc[s.index,'q']].mean())).unstack('P').round(3);g=g[g[('n','26')]>=mn];print('\n',k);print(g.to_string())
e=e.assign(ch=e.c.dt.hour,cdow=e.c.dt.dayofweek,wb=pd.cut(e.wait,[-1,5,10,20,30,60,90,120,240,1e9]),mo=e.t.dt.month)
for k in ['hour','ch','dow','complaint_type','app','nb','wb','resolution','mo']: T(k,e)
q=e[(e.P=='26')&e.q];print('quick 26',len(q));print(q.resolution.value_counts(normalize=True).round(3).head(8));print('25',e[(e.P=='25')&e.q].resolution.value_counts(normalize=True).round(3).head(6))
print(pd.crosstab(q.ch,q.cdow))
# batches: all closures anywhere, sorted by close time; a run = closures of ward-E complaints with gap<=60s
def runs(P):
    z=a[(a.P==P)&(a.E=='E')].dropna(subset=['c']).sort_values('c').copy()
    gap=z.c.diff().dt.total_seconds();z['run']=(gap.isna()|(gap>90)).cumsum();z['rn']=z.groupby('run').run.transform('size');z['q']=(z.work>=0)&(z.work<1);return z
for P in ['25','26']:
    z=runs(P);zz=z[z.seg=='day'];print(P,'share daytime closures in runs of',{k:round((zz.rn>=k).mean(),3) for k in (2,3,5,10)},'quick in runs>=3',round((zz[zz.q].rn>=3).mean(),3))
    b=z.groupby('run').agg(n=('q','size'),q=('q','mean'),start=('c','min'),nb=('nb','nunique'),bl=('block_location','nunique'),wait=('wait','median'),tk=('tk','mean'),res=('resolution',lambda s:s.mode()[0]));big=b[b.n>=5];print(' runs>=5',len(big),'complaints',big.n.sum());print(big.sort_values('n',ascending=False).head(12).to_string())
    print(big.start.dt.hour.value_counts().sort_index().to_dict(),big.start.dt.dayofweek.value_counts().sort_index().to_dict())
import pandas as pd, numpy as np
pd.set_option('display.width',230,'display.max_columns',40,'display.max_rows',200)
exec(open('f1.py').read().split("print('neg/na")[0].replace("print","#"))
D=d[(d.P!='')&d.asg.notna()].copy();D['ah']=D.asg.dt.hour;D['hh']=D.asg.dt.hour*2+D.asg.dt.minute//30
for g in ['E','rest']:
    x=D[D.E==g];print(g,'assigned by half hour: n / quick share')
    t=x[x.hh.between(16,42)].groupby(['hh','P']).agg(n=('q','size'),q=('q','mean'),tk=('tk','mean')).unstack('P').round(2);t.index=[f'{i//2}:{"30" if i%2 else "00"}' for i in t.index];t['sh25']=(t[('n','25')]/t[('n','25')].sum()*100).round(1);t['sh26']=(t[('n','26')]/t[('n','26')].sum()*100).round(1);print(t.to_string())
e=D[D.E=='E']
w=e.groupby(['hour','P']).wait.median().unstack().round(0);w['r26']=D[(D.E=='rest')&(D.P=='26')].groupby('hour').wait.median().round(0);print(w.T)
# filed noon-3, 2026
for g in ['E','rest']:
  for P in ['25','26']:
    x=D[(D.E==g)&(D.P==P)&D.hour.between(12,14)];after=x.asg.dt.hour*60+x.asg.dt.minute>=900
    print(g,P,'filed 12-3pm n',len(x),'not assigned until >=3pm',round((after).mean(),3),'quick if after3',round(x[after].q.mean(),3),'quick if before',round(x[~after].q.mean(),3),'tk',round(x[after].tk.mean(),3),round(x[~after].tk.mean(),3))
# decomposition of drop
p,c=e[e.P=='25'],e[e.P=='26'];q0,q1=p.q.mean(),c.q.mean();v0,v1=p[~p.q].tk.mean(),c[~c.q].tk.mean();k0,k1=p[p.q].tk.mean(),c[c.q].tk.mean()
print('rates',p.tk.mean(),c.tk.mean(),'q',q0,q1,'vis',v0,v1,'quick tk',k0,k1);print('visited-rate effect',(1-(q0+q1)/2)*(v1-v0),'quick-tk effect',(q0+q1)/2*(k1-k0),'share effect',(q1-q0)*((k0+k1)/2-(v0+v1)/2))
for P,x in (('25',p),('26',c)):
    v=x[~x.q];print(P,'non-quick outcomes',v.resolution.value_counts(normalize=True).round(3).head(5).to_dict())
    print('   count nonquick',len(v),'tickets',v.tk.sum(), 'per day',len(v)/x.date.nunique())
# contribution of quick excess by filed hour
g=e.groupby(['hour','P']).q.agg(['sum','size']).unstack();print('excess quick by hour',(g[('sum','26')]-g[('sum','25')]).to_dict())
# dow x received-hour band
e['b']=pd.cut(e.hour,[7,11,14,17,19],labels=['8-11','12-2','3-5','6-7'])
print((e.pivot_table(index='dow',columns=['P','b'],values='q',observed=True)*100).round(0).to_string());print((e.pivot_table(index='dow',columns=['P','b'],values='q',aggfunc='size',observed=True)).to_string())
# day concentration
z=c.groupby('date').agg(n=('q','size'),q=('q','sum'),tk=('tk','mean'));z=z.sort_values('q',ascending=False);print('days',len(z),'top10% days share of quick',z.q[:len(z)//10].sum()/z.q.sum());print(z.head(10));print('days with 0-1 quick',(z.q<=1).mean())
b=c.groupby('block_location').agg(n=('q','size'),q=('q','mean'),tk=('tk','mean'),wait=('wait','median')).query('n>=40').sort_values('q',ascending=False);print(b.round(2).head(10));print(b.round(2).tail(5))
# app adj; mix-adjust
print(c.groupby(['app','b'],observed=True).q.agg(['mean','size']).round(2))
# week
s=a[(a.E=='E')&(a.t>='2026-01-01')&(a.seg=='day')].copy();s['q']=(s.work>=0)&(s.work<1);s['aft']=s.hour.between(12,14)
print(s.groupby([s.t.dt.to_period('M'),'aft']).agg(n=('q','size'),q=('q','mean'),tk=('tk','mean')).unstack().round(2))
import pandas as pd, numpy as np
exec(open('f1.py').read().split("print('neg/na")[0])
D=d[(d.P!='')&d.asg.notna()].copy()
D['am']=D.asg.dt.hour*60+D.asg.dt.minute
D['s']=np.select([D.am<900,D.am<1020],['a before 3pm','b 3-5pm'],'c after 5pm')
def S(x,k):
    return x.groupby(k+['P']).agg(n=('q','size'),q=('q','mean'),tk=('tk','mean'),wait=('wait','median'),goa=('category',lambda s:(s=='Failure to arrive on time').mean()),rep=('resolution',lambda s:s.eq('Condition confirmed, report taken').mean())).unstack('P').round(3)
for g in ['E','rest']: print(g);print(S(D[D.E==g],['s']).to_string())
e=D[D.E=='E'];p,c=e[e.P=='25'],e[e.P=='26']
# lost tickets by assigned shift: change contributions
for s in ['a before 3pm','b 3-5pm','c after 5pm']:
    w0,w1=(p.s==s).mean(),(c.s==s).mean();r0,r1=p[p.s==s].tk.mean(),c[c.s==s].tk.mean();b0,b1=p.tk.mean(),c.tk.mean();print(s,round(100*((w0+w1)/2*(r1-r0)+(w1-w0)*((r0+r1)/2-(b0+b1)/2)),1))
x=c[c.date!='2026-04-03'];print('ex Good Friday tk',x.tk.mean(),'q',x.q.mean())
for y in ('2025-04-18','2026-04-03'): z=a[(a.date==y)&(a.hour.between(8,19))];print(y,z.groupby('E').agg(n=('tk','size'),tk=('tk','mean'),next=('c',lambda s:(s.dt.date>pd.Timestamp(y).date()).mean())))
f=c[c.dow==4];print('Fri',f.q.mean(),'ex GF',f[f.date!='2026-04-03'].q.mean(),f[f.date!='2026-04-03'].tk.mean())
c=c.assign(aft=c.s=='b 3-5pm')
print(c.groupby(['aft','app']).agg(n=('q','size'),q=('q','mean'),tk=('tk','mean')))
print(c[c.aft].groupby('nb').agg(n=('q','size'),q=('q','mean'),tk=('tk','mean')).query('n>30').round(2))
print(c[c.aft].groupby('complaint_type').agg(n=('q','size'),q=('q','mean'),tk=('tk','mean')).query('n>20').round(2))
print(c[c.aft].groupby('dow').agg(n=('q','size'),q=('q','mean'),tk=('tk','mean')).round(2))
al=d[(d.E=='E')&(d.t>='2026-01-01')&d.asg.notna()].copy();al['q3']=(al.asg.dt.hour.isin([15,16]));print(al[al.q3].groupby(al.t.dt.to_period('M')).agg(n=('q','size'),q=('q','mean'),tk=('tk','mean'),w=('wait','median')).round(2))
al['ev']=al.asg.dt.hour>=17;print(al[al.ev].groupby(al.t.dt.to_period('M')).agg(n=('q','size'),q=('q','mean'),tk=('tk','mean'),w=('wait','median')).round(2))
al['mo']=al.asg.dt.hour<15;print(al[al.mo].groupby(al.t.dt.to_period('M')).agg(n=('q','size'),q=('q','mean'),tk=('tk','mean'),w=('wait','median')).round(2))
nq=c[~c.q];print('evening nonquick',nq[nq.s=='c after 5pm'].resolution.value_counts(normalize=True).head(5).round(3).to_dict());npq=p[~p.q];print(npq[npq.s=='c after 5pm'].resolution.value_counts(normalize=True).head(5).round(3).to_dict())
