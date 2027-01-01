# Dashboard data files: outcomes_monthly.csv, response_monthly.csv, pipeline.csv from analysis.pkl
import sys, pandas as pd, numpy as np
SP, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
a=pd.read_pickle(src)
a['month']=a.t.dt.strftime('%Y-%m'); a['intake']=np.where(a.intake_channel=='Resident app','App','Dispatch')
for c,k in [('tickets','Tickets'),('failure','Failure to arrive on time'),('refusing','Refusing to write tickets'),('lost','Outcome lost')]: a[c]=(a.category==k).astype(int)
a['total']=1
o=a.groupby(['month','complaint_type','intake','ward'],sort=True)[['total','tickets','failure','refusing','lost']].sum().reset_index()
o.to_csv(out+'/outcomes_monthly.csv',index=False)
r=a[a.category!='Outcome lost'].copy()
r['bin']=pd.cut(r.resp_min,[-1e18,0,30,60,120,360,1e18],labels=['Before received','0-30 min','30-60 min','1-2 hr','2-6 hr','6+ hr'],right=True)
rr=r.groupby(['month','complaint_type','intake','category','bin'],observed=True).size().reset_index(name='n').rename(columns={'category':'outcome'})
rr=rr[['month','complaint_type','intake','outcome','bin','n']]; rr.to_csv(out+'/response_monthly.csv',index=False)
print('outcomes rows',len(o),'response rows',len(rr))
