import sys, json, pandas as pd
SP=sys.argv[1]
S=json.load(open(SP+'/card_stats.json'))
a=pd.read_pickle(SP+'/analysis.pkl'); a['tk']=(a.category=='Tickets')
a['dow']=a.t.dt.weekday; a['hour']=a.t.dt.hour; LATE=[22,23,0,1,2,3,4]
post=a[a.t>='2024-01-01']; pre=a[(a.t>='2018-01-01')&(a.t<'2024-01-01')]
D=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
S['dow_post']=[{'d':D[k],'n':int(len(g)),'t':int(g.tk.sum()),'r':g.tk.mean(),'med':g.resp_min[g.resp_min>=0].median()} for k,g in post.groupby('dow')]
S['monsat_post']=post[post.dow<=5].tk.mean()
S['sun_pre']={'n':int((pre.dow==6).sum()),'r':pre[pre.dow==6].tk.mean(),'per_month':(pre.dow==6).sum()/72,'weekday_r':pre[pre.dow<=5].tk.mean()}
sp2=post[post.dow==6]
S['sun_post']={'n':int(len(sp2)),'t':int(sp2.tk.sum()),'r':sp2.tk.mean(),'per_month':len(sp2)/34,
  'closed_mon_6_9':float(((sp2.c.dt.weekday==0)&(sp2.c.dt.hour>=6)&(sp2.c.dt.hour<10)).mean()),
  'crosswalk':int((sp2.complaint_type=='Parking in crosswalk').sum()),'hydrant':int((sp2.complaint_type=='Blocked fire hydrant').sum())}
j=a[(a.dow==6)&(a.t.dt.strftime('%Y-%m')=='2024-01')]; S['sun_jan24']=j.tk.mean()
S['sun_years']=[{'y':int(y),'sun':g[g.dow==6].tk.mean(),'monsat':g[g.dow<=5].tk.mean(),'sun_n':int((g.dow==6).sum())} for y,g in a[a.t.dt.year>=2018].groupby(a.t.dt.year)]
lp=a[(a.t>='2024-11-01')&(a.dow<=5)]; lpre=a[(a.t>='2018-01-01')&(a.t<'2024-11-01')&(a.dow<=5)]
blocks=[('5–8 AM',[5,6,7]),('8–11 AM',[8,9,10]),('11 AM–2 PM',[11,12,13]),('2–5 PM',[14,15,16]),('5–8 PM',[17,18,19]),('8–10 PM',[20,21]),('10 PM–5 AM',LATE)]
S['hours_post']=[{'b':l,'n':int(lp.hour.isin(h).sum()),'t':int(lp[lp.hour.isin(h)].tk.sum()),'r':lp[lp.hour.isin(h)].tk.mean()} for l,h in blocks]
S['hours_pre']=[{'b':l,'r':lpre[lpre.hour.isin(h)].tk.mean()} for l,h in blocks]
L2=lp[lp.hour.isin(LATE)]; Lb=lpre[lpre.hour.isin(LATE)]
S['late_post']={'n':int(len(L2)),'t':int(L2.tk.sum()),'r':L2.tk.mean(),'next_day':float((L2.c.dt.normalize()>L2.t.dt.normalize()).mean())}
S['late_pre']={'r':Lb.tk.mean(),'n':int(len(Lb))}
S['late_best_pre']=max(S['hours_pre'],key=lambda r:r['r'])['b']=='10 PM–5 AM'
S['late_worst_post']=min(S['hours_post'],key=lambda r:r['r'])['b']=='10 PM–5 AM'
# intake within-type
mix=a[a.intake_channel=='Entered by dispatch'].complaint_type.value_counts(normalize=True)
ar=a[a.intake_channel=='Resident app'].groupby('complaint_type').tk.mean()
S['intake_app_at_dispatch_mix']=float((ar.reindex(mix.index).fillna(0)*mix).sum())
top=a.complaint_type.value_counts().head(6).index
gt=a[a.complaint_type.isin(top)].groupby(['complaint_type','intake_channel']).tk.mean().unstack()
gap=(gt['Entered by dispatch']-gt['Resident app'])
S['intake_gap_min']={'type':gap.idxmin(),'pts':float(gap.min()*100)}; S['intake_gap_max']={'type':gap.idxmax(),'pts':float(gap.max()*100)}
json.dump(S,open(SP+'/card_stats.json','w'),indent=1,default=float)
p=lambda x:f'{x*100:.1f}%'
print('N',S['N'],p(S['rate']),'| cats',S['cats'])
print('types',[(t['type'],p(t['r'])) for t in S['types'][:6]],'| crosswalk',S['crosswalk'])
print('intake',{k:p(v['r']) for k,v in S['intake'].items()},'| app@dispatch mix',p(S['intake_app_at_dispatch_mix']),S['intake_gap_min'],S['intake_gap_max'])
print('wards',{k:p(v['r']) for k,v in S['wards'].items()},'unknown',S['ward_unknown'])
print('tk median',round(S['tk_median'],1),{k:p(v) for k,v in S['tk_within'].items()},'| any median',round(S['any_median'],1),'| unknown closing',S['any_bins']['Closing time unknown'])
print('years',[(r['y'],p(r['r'])) for r in S['years']])
print('sun pre',p(S['sun_pre']['r']),'weekday',p(S['sun_pre']['weekday_r']),'| jan24',p(S['sun_jan24']),'| post',S['sun_post']['t'],'/',S['sun_post']['n'],p(S['sun_post']['r']),'| mon 6-10',p(S['sun_post']['closed_mon_6_9']))
print('dow post',[(r['d'],p(r['r'])) for r in S['dow_post']],'monsat',p(S['monsat_post']))
print('late pre',p(S['late_pre']['r']),'post',p(S['late_post']['r']),'next day',p(S['late_post']['next_day']),'| best pre',S['late_best_pre'],'worst post',S['late_worst_post'])
