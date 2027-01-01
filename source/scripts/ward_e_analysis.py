import pandas as pd, numpy as np
pd.set_option('display.width',220,'display.max_columns',40,'display.max_rows',200)
nb=pd.read_pickle('loc_nbhd.pkl'); print(type(nb), (nb.head() if hasattr(nb,'head') else list(nb.items())[:4]))
a=pd.read_pickle('mine_a.pkl')
nb=nb if isinstance(nb,dict) else (nb.to_dict() if isinstance(nb,pd.Series) else None)
a['nb']=a.block_location.map(nb) if nb else None
def H():
    th=lambda y:(lambda d:d+pd.Timedelta(days=(3-d.weekday())%7+21))(pd.Timestamp(y,11,1))
    me=lambda y:(lambda d:d-pd.Timedelta(days=d.weekday()))(pd.Timestamp(y,5,31))
    la=lambda y:(lambda d:d+pd.Timedelta(days=(7-d.weekday())%7))(pd.Timestamp(y,9,1))
    s=set()
    for y in range(2017,2027): s|={pd.Timestamp(y,1,1),pd.Timestamp(y,7,4),pd.Timestamp(y,12,25),th(y),me(y),la(y)}
    return s
a['hol']=a.date.isin(H())
a['seg']=np.select([a.hol,a.dow==6,a.hour.isin([22,23,0,1,2,3,4]),a.hour.between(8,19)],['holiday','sunday','night','day'],'shoulder')
a['app']=a.intake_channel=='Resident app'
a=a[a.category!='Outcome lost']
a.to_pickle('/home/claude/warde/a.pkl')
a['E']=np.where(a.ward=='Ward E','E',np.where(a.ward=='Ward unknown','?','rest'))
p=lambda s:(100*s).round(1)
print(pd.concat([p(a.groupby('ward').tk.mean()),a.groupby('ward').size()],axis=1))
print(p(a.pivot_table(index='y',columns='ward',values='tk')))
r=a[a.y>=2023]
print('--23+ ward',pd.concat([p(r.groupby('ward').tk.mean()),r.groupby('ward').size(),r[r.seg=='day'].groupby('ward').wait.median(),p(r.groupby('ward').app.mean())],axis=1))
print(r[r.E=='E'].nb.value_counts(dropna=False))
print(p(r.pivot_table(index='ward',columns='seg',values='tk')));print(p(r.groupby('ward').seg.value_counts(normalize=True).unstack()))
print(p(r.pivot_table(index='ward',columns='app',values='tk')))
for e in ['E','rest']:
  g=r[r.E==e];x=g.groupby('complaint_type').agg(n=('tk','size'),tk=('tk','mean'),goa=('category',lambda s:(s=='Failure to arrive on time').mean()),ref=('category',lambda s:(s=='Refusing to write tickets').mean()));x['sh']=x.n/len(g);print(e);print(x.sort_values('n',ascending=False).head(9).round(3))
import pandas as pd, numpy as np
pd.set_option('display.width',230,'display.max_columns',40,'display.max_rows',200)
a=pd.read_pickle('a.pkl'); nb=pd.read_pickle('/tmp/claude-0/-home-claude/237c073d-d1ae-50f5-892c-95f33912d44a/scratchpad/work/loc_nbhd.pkl').set_index('block_location').nb
a['nb']=a.block_location.map(nb); a.to_pickle('a.pkl')
p=lambda s:(100*s).round(1)
r=a[a.y>=2023]
print(r[r.ward=='Ward E'].nb.value_counts(dropna=False).head(20))
en=[k for k,v in r[r.ward=='Ward E'].nb.value_counts().items() if v>100]
print('ward mix of those nbs');print(r[r.nb.isin(en)].groupby('nb').ward.value_counts().unstack(fill_value=0))
d=a[a.nb.isin(en)]
def tab(g):return pd.Series(dict(n=len(g),tk=100*g.tk.mean(),goa=100*(g.category=='Failure to arrive on time').mean(),ref=100*(g.category=='Refusing to write tickets').mean(),app=100*g.app.mean(),daywait=g[g.seg=='day'].wait.median(),day_tk=100*g[g.seg=='day'].tk.mean(),over1h=100*(g[g.seg=='day'].wait>60).mean()))
print('23-26 by nb');print(d[d.y>=2023].groupby('nb').apply(tab,include_groups=False).round(1))
print('by nb yr');print(p(d[d.y>=2018].pivot_table(index='nb',columns='y',values='tk')));print(d[d.y>=2018].pivot_table(index='nb',columns='y',values='tk',aggfunc='size'))
print('daywait by ward yr');q=a[a.seg=='day'];print(q[q.y>=2019].pivot_table(index='ward',columns='y',values='wait',aggfunc='median').round(1));print(p(q.pivot_table(index='ward',columns='y',values='tk')))
e=a[(a.ward=='Ward E')&(a.t>='2024-01-01')]
print(e.groupby(e.t.dt.to_period('M')).apply(tab,include_groups=False).round(1))
o=a[(a.ward!='Ward E')&(a.ward!='Ward unknown')&(a.t>='2025-01-01')]
print(o.groupby(o.t.dt.to_period('M')).apply(tab,include_groups=False).round(1))
import pandas as pd, numpy as np
pd.set_option('display.width',230,'display.max_columns',40,'display.max_rows',200,'display.max_colwidth',45)
a=pd.read_pickle('a.pkl'); p=lambda s:(100*s).round(1)
a['E']=(a.ward=='Ward E')
a['wb']=pd.cut(a.wait,[-1e9,-1e-9,10,30,60,120,1e9],labels=['neg','0-10','10-30','30-60','60-120','120+']).astype(str)
top=['Other illegal parking','Car blocking my driveway','Blocked fire hydrant','Illegal handicapped parking','Parking in crosswalk','Parking without valid permit']
a['ty']=a.complaint_type.where(a.complaint_type.isin(top),'misc')
P=[('2023',a.y==2023),('2024',a.y==2024),('2025-Feb26',(a.t>='2025-01-01')&(a.t<'2026-03-01')),('Mar26+',a.t>='2026-03-01'),('all 23+',a.y>=2023)]
known=a.ward!='Ward unknown'
def std(m,keys):
    e=a[m&a.E]; o=a[m&known&~a.E]
    r=o.groupby(keys).tk.agg(['mean','size']); r=r[r['size']>=10]['mean']
    j=e.join(r.rename('ex'),on=keys); ok=j.ex.notna()
    return 100*j[ok].tk.mean()-100*j[ok].ex.mean(), ok.mean()
for n,m in P:
    e=a[m&a.E].tk.mean()*100;o=a[m&known&~a.E].tk.mean()*100
    print(n,'E',round(e,1),'rest',round(o,1),'gap',round(e-o,1),{'+'.join(k):round(std(m,k)[0],1) for k in (['ty'],['app'],['seg'],['wb'],['ty','app'],['ty','app','seg'],['ty','app','seg','wb'])},'cov',round(std(m,['ty','app','seg','wb'])[1],2))
pre=a[(a.t>='2025-03-01')&(a.t<'2025-10-01')&a.E]; post=a[(a.t>='2026-03-01')&(a.t<'2026-10-01')&a.E]
print('same months 25 v 26',len(pre),pre.tk.mean(),len(post),post.tk.mean())
for k in ['ty','app','seg','wb','resolution','nb']:
    x=pd.concat([pre.groupby(k).tk.agg(['size','mean']),post.groupby(k).tk.agg(['size','mean'])],axis=1);x.columns=['n25','tk25','n26','tk26'];x['sh25']=x.n25/len(pre);x['sh26']=x.n26/len(post);print(x.round(3).sort_values('n26',ascending=False).head(14))
b=pd.concat([pre.groupby('block_location').tk.agg(['size','mean']),post.groupby('block_location').tk.agg(['size','mean'])],axis=1).fillna(0);b.columns=['n25','tk25','n26','tk26'];b['nb']=a.drop_duplicates('block_location').set_index('block_location').nb;b['miss26']=b.n26*(1-b.tk26)
print(b.sort_values('n26',ascending=False).head(25).round(2))
# hour of day 2026
print(pd.concat([p(post.groupby('hour').tk.mean()),post.groupby('hour').size(),p(pre.groupby('hour').tk.mean()),pre.groupby('hour').size()],axis=1))
print(pd.concat([p(post.groupby('dow').tk.mean()),post.groupby('dow').size(),post.groupby('dow').wait.median(),p(pre.groupby('dow').tk.mean()),pre.groupby('dow').wait.median()],axis=1))
import pandas as pd, numpy as np
pd.set_option('display.width',230,'display.max_columns',40,'display.max_rows',200,'display.max_colwidth',45)
a=pd.read_pickle('a.pkl'); p=lambda s:(100*s).round(1)
a['E']=np.where(a.ward=='Ward E','E',np.where(a.ward=='Ward unknown','unk','rest'))
a['P']=np.select([(a.t>='2025-03-01')&(a.t<'2025-10-01'),(a.t>='2026-03-01')&(a.t<'2026-10-01')],['25','26'],'')
b=a[(a.P!='')]
print(p(b.pivot_table(index='police_district',columns='P',values='tk')),b.groupby('police_district').ward.value_counts().unstack())
for nm in ['Paulus Hook','Van Vorst Park','Grove Street']:
    print(nm);x=b[b.nb==nm];print(x.groupby(['ward','P']).agg(n=('tk','size'),tk=('tk','mean'),w=('wait','median')).round(3))
d=b[b.seg=='day'].copy()
print('app/phone day');print(d.groupby(['E','app','P']).agg(n=('tk','size'),tk=('tk','mean'),w=('wait','median'),work=('work','median'),u1=('work',lambda s:(s<1).mean()),u3=('work',lambda s:(s<3).mean())).round(3))
print('report taken work');rt=d[d.resolution.str.contains('report taken')&d.resolution.str.startswith('Condition confirmed')]
print(rt.groupby(['E','P']).agg(n=('work','size'),work=('work','median'),u1=('work',lambda s:(s<1).mean()),wait=('wait','median'),nextday=('c',lambda s:(s.dt.date>rt.loc[s.index,'t'].dt.date).mean())).round(2))
print('daytime closures <1 min after assign: share and outcomes');q=d[d.work<1];print(q.groupby(['E','P','category']).size().unstack());
s=d[d.work>=1];print('tk excluding <1min',s.groupby(['E','P']).tk.mean().round(3))
# time band
d['hb']=pd.cut(d.hour,[7,11,15,19],labels=['8-11','12-15','16-19'])
print(d.groupby(['E','hb','P'],observed=True).agg(n=('tk','size'),tk=('tk','mean'),w=('wait','median')).round(3).unstack('P'))
# weekday vs sat
# load per day and rate in E in 2026
e=d[d.E=='E']; dd=e.groupby(['P','date']).agg(n=('tk','size'),tk=('tk','sum')).reset_index()
print(dd.groupby('P').agg(n=('n','mean'),t=('tk','mean')))
dd['b']=pd.cut(dd.n,[0,8,12,16,22,99]);g=dd.groupby(['P','b'],observed=True).agg(days=('n','size'),n=('n','sum'),t=('tk','sum'));g['r']=g.t/g.n;print(g)
r=d[d.E=='rest'].groupby(['P','date']).agg(n=('tk','size'),tk=('tk','sum')).reset_index();print(r.groupby('P')[['n','tk']].mean())
# types in day for E v rest 2026
print(p(d.pivot_table(index='complaint_type',columns=['E','P'],values='tk')).iloc[:, :6])
# resolved by whom: counts of distinct tickets per month E
e2=a[(a.ward=='Ward E')&(a.t>='2024-01-01')];print(e2.groupby(e2.t.dt.to_period('M')).agg(n=('tk','size'),tickets=('tk','sum')).T.to_string())
import pandas as pd, numpy as np
pd.set_option('display.width',230,'display.max_columns',40,'display.max_rows',200,'display.max_colwidth',45)
a=pd.read_pickle('a.pkl'); p=lambda s:(100*s).round(1)
a['E']=np.where(a.ward=='Ward E','E',np.where(a.ward=='Ward unknown','unk','rest'))
print('seg by year');print(p(a[a.E!='unk'].pivot_table(index=['E','seg'],columns='y',values='tk')))
print(a[a.E=='E'].pivot_table(index='seg',columns='y',values='tk',aggfunc='size'))
print('app/phone by yr');print(p(a[a.E!='unk'].pivot_table(index=['E','app'],columns='y',values='tk')));print(p(a[a.E!='unk'].pivot_table(index='E',columns='y',values='app')))
# decomposition: E all 2023+, contribution by seg of missed tickets vs rest rates
r=a[a.y>=2023]
e=r[r.E=='E'];o=r[r.E=='rest']
for per,m in [('all',slice(None)),]:
    es=e.groupby('seg').tk.agg(['size','mean']);os=o.groupby('seg').tk.agg(['size','mean'])
    t=pd.DataFrame({'e_sh':es['size']/len(e),'o_sh':os['size']/len(o),'e':es['mean'],'o':os['mean']});t['rate_effect']=100*t.e_sh*(t.e-t.o);print(t.round(3),'mix',round(100*((t.e_sh-t.o_sh)*t.o).sum(),2))
# not-ticketed in E 2023+ by seg
nt=e[e.tk==0];print('untick by seg',p(nt.seg.value_counts(normalize=True)))
# clustering
P25=(a.t>='2025-03-01')&(a.t<'2025-10-01');P26=(a.t>='2026-03-01')&(a.t<'2026-10-01')
for n,m in [('25',P25),('26',P26)]:
    d=a[m&(a.E=='E')&(a.seg=='day')].sort_values('t').copy()
    # neighbours within +-30 min within 1st E nb (any block) same nb
    c=[];
    T=d.t.values;B=d.block_location.values;ap=d.app.values
    for i in range(len(d)):
        lo=np.searchsorted(T,T[i]-np.timedelta64(30,'m'));hi=np.searchsorted(T,T[i]+np.timedelta64(30,'m'),side='right')
        c.append(((B[lo:hi]==B[i])).sum()-1)
    d['nn']=c;d['k']=pd.cut(d.nn,[-1,0,1,3,99],labels=['0','1','2-3','4+'])
    print(n);print(d.groupby('k',observed=True).agg(n=('tk','size'),tk=('tk','mean'),wait=('wait','median'),u1=('work',lambda s:(s<1).mean())).round(3))
    # block concentration
    v=d.block_location.value_counts();top=v.index[:15];print('top15 share',v[:15].sum()/len(d),'tk top',d[d.block_location.isin(top)].tk.mean(),'tk other',d[~d.block_location.isin(top)].tk.mean())
    globals()['d'+n]=d
# within block x type x app fixed: 26 reweighted
k=['block_location','complaint_type'];r1=d25.groupby(k).tk.agg(['mean','size']);r2=d26.groupby(k).tk.agg(['mean','size']);j=r1.join(r2,lsuffix='1',rsuffix='2',how='inner');j=j[(j.size1>=5)&(j.size2>=5)];w=np.minimum(j.size1,j.size2);print('same block+type',len(j),(j.mean1*w).sum()/w.sum(),(j.mean2*w).sum()/w.sum())
# wait reweight
bins=[-1,10,20,30,45,60,90,120,240,1e9]
for d in (d25,d26): d['w']=pd.cut(d.wait,bins)
x25=d25.groupby('w',observed=False).tk.mean();s26=d26.w.value_counts(normalize=True).reindex(x25.index)
print('2025 rates at 2026 waits',(x25*s26).sum(),'actual',d25.tk.mean(),d26.tk.mean());print(pd.concat([p(x25),p(d26.groupby('w',observed=False).tk.mean()),p(d25.w.value_counts(normalize=True)),p(s26)],axis=1).sort_index())
# weekly to locate break
z=a[(a.E=='E')&(a.seg=='day')&(a.t>='2026-01-01')&(a.t<'2026-05-01')];print(z.groupby(z.t.dt.to_period('W')).agg(n=('tk','size'),tk=('tk','mean'),w=('wait','median'),app=('app','mean')).round(2))
# neighborhoods day 26 with cause
g=d26.groupby('nb').agg(n=('tk','size'),tk=('tk','mean'),wait=('wait','median'),o1=('wait',lambda s:(s>60).mean()),u1=('work',lambda s:(s<1).mean()));g['tk25']=d25.groupby('nb').tk.mean();g['wait25']=d25.groupby('nb').wait.median();print(g[g.n>30].round(3))
# comparison: high-volume app elsewhere
d=a[P26&(a.seg=='day')&(a.E!='unk')];print(d[d.app].groupby(['nb']).agg(n=('tk','size'),tk=('tk','mean'),w=('wait','median')).query('n>150').sort_values('tk').round(3).head(20))
import pandas as pd, numpy as np
pd.set_option('display.width',230,'display.max_columns',40,'display.max_rows',200)
a=pd.read_pickle('a.pkl')
a['E']=np.where(a.ward=='Ward E','E',np.where(a.ward=='Ward unknown','unk','rest'))
n=a[(a.seg=='night')&(a.t>='2023-07-01')&(a.t<'2025-04-01')&(a.E!='unk')];print(n.groupby([n.t.dt.to_period('Q'),'E']).tk.agg(['size','mean']).unstack().round(2))
for nm,lo,hi in [('2019-23','2019-01-01','2024-01-01'),('2024','2024-01-01','2025-01-01'),('2025-Feb26','2025-01-01','2026-03-01'),('Mar-Oct26','2026-03-01','2027-01-01')]:
    x=a[(a.t>=lo)&(a.t<hi)];e=x[x.E=='E'];o=x[x.E=='rest'];es=e.groupby('seg').tk.agg(['size','mean']);os=o.groupby('seg').tk.agg(['size','mean'])
    sh=es['size']/len(e);so=os['size']/len(o);c=100*sh*(es['mean']-os['mean']);print(nm,'gap',round(100*(e.tk.mean()-o.tk.mean()),1),'E',round(100*e.tk.mean(),1),c.round(1).to_dict(),'mix',round(100*((sh-so)*os['mean']).sum(),1))
f=a[(a.t>='2026-03-01')&(a.t<'2026-10-01')&(a.E=='E')]
def out(g):
    r=g.resolution;return pd.Series(dict(n=len(g),ticket=g.tk.mean(),gone=(g.category=='Failure to arrive on time').mean(),report=(r=='Condition confirmed, report taken').mean(),notilleg=(r=='Condition located, no illegal conduct').mean(),warn=r.str.contains('warning').mean(),wait=g[g.seg=='day'].wait.median()))
print((f.groupby('complaint_type').apply(out,include_groups=False)).query('n>40').round(3).sort_values('n',ascending=False))
print((f.groupby('nb').apply(out,include_groups=False)).query('n>40').round(3).sort_values('ticket'))
print((f.groupby(['nb','complaint_type']).apply(out,include_groups=False)).query('n>40').round(3).sort_values('ticket'))
nt=f[f.tk==0];d=nt[nt.seg=='day'];print('unticketed',len(nt),(nt.seg.value_counts(normalize=True)).round(3).to_dict())
print('day unticketed: closed <1min',(d.work<1).mean(),' wait>60',(d.wait>60).mean(),'both/either',((d.work<1)|(d.wait>60)).mean(), 'neither',((d.work>=1)&(d.wait<=60)).mean())
fd=f[f.seg=='day'];print('quick wait & worked',fd[(fd.wait<=10)&(fd.work>=1)].tk.agg(['size','mean']))
g=a[(a.t>='2025-03-01')&(a.t<'2025-10-01')&(a.E=='E')&(a.seg=='day')];print('25 same',g[(g.wait<=10)&(g.work>=1)].tk.agg(['size','mean']))
bl=f.groupby('block_location').apply(out,include_groups=False).query('n>=40').round(2).sort_values('ticket');print(bl.head(12))
