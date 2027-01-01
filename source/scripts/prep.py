import sys, pandas as pd, numpy as np
SP=sys.argv[1]
o=pd.read_pickle(SP+'/opra_all.pkl').copy()
n0=len(o)
o=o[~o.resolution.str.startswith('DEMO:')].copy(); print('dropped DEMO rows:',n0-len(o))
o['t']=pd.to_datetime(o.received_at); o['c']=pd.to_datetime(o.closed_at.replace('',None))
# ---- duplicates: app complaints only; same block+type, chained, 20s (phone/dispatch entries are kept: their 3-20 s gaps look like separate complaints, not double submits) ----
o=o.sort_values(['block_location','complaint_type_code','intake_channel','t']).reset_index(drop=True)
same=(o.block_location==o.block_location.shift())&(o.complaint_type_code==o.complaint_type_code.shift())&(o.intake_channel==o.intake_channel.shift())
gap=(o.t-o.t.shift()).dt.total_seconds()
o['possible_dupe']=(same&(gap<=20)&(o.intake_channel=='Resident app')).astype(int)
print('possible dupes:',int(o.possible_dupe.sum()),'(%.1f%%)'%(o.possible_dupe.mean()*100))
# ---- app complaints the city canceled with no matching complaint: counted as a failure to respond (Sept 2026 on) ----
# A match = another complaint (resolved or still open) on the same block and type, received within 60 minutes; those cancels are treated as duplicate cleanup and stay excluded.
cc=(o.status=='CANCELED')&(o.canceled_by=='Officer/dispatch')&(o.intake_channel=='Resident app')
pool={k:v.t.values for k,v in o[o.status!='CANCELED'].groupby(['block_location','complaint_type'])}
def has_twin(r):
    arr=pool.get((r.block_location,r.complaint_type))
    return arr is not None and (np.abs((arr-np.datetime64(r.t)).astype('timedelta64[s]').astype(float))<=3600).any()
o['city_cancel']=0
idx=o[cc].index[~o[cc].apply(has_twin,axis=1).values]
o.loc[idx,['city_cancel','status','resolution','resolution_code','summons_issued']]=[1,'RESOLVED','Canceled by the city, no response','CNCLD_BY_CITY_NO_RSPNS','N']
print('city-canceled app complaints counted as no response:',len(idx),'| vehicle:',int((o.loc[idx,'complaint_category']=='VEHICLE').sum()))
# ---- category ----
TK={'CNDTN_CNFRMD_SMNS_ISSD','CNDTN_LCTD_OTHR_ILLGL_CNDCT_NTD'}
FA={'GN_ON_ARRVL','CNDTN_UNCNFRMD_INVSTGTD','CNCLD_BY_CITY_NO_RSPNS'}
RF={'CNDTN_CNFRMD_RPT_TKN','CNDTN_CNFRMD_WRNG_ISSD','CNDTN_LCTD_NO_ILLGL_CNDCT','CNDTN_LCTD_VRBL_WRNG_ISSD','CNDTN_UNCNFRMD_INVSTGTD_RPRT_TKN','CNDTN_UNCNFRMD_INVSTGTD_WRNG_ISSD'}
lost=o.data_note.str.startswith('Closure details lost')
def cat(r):
    pass
o['category']=np.select([o.resolution_code.isin(TK),o.resolution_code.isin(FA),o.resolution_code.isin(RF),lost],
                        ['Tickets','Failure to arrive on time','Refusing to write tickets','Outcome lost'],default='')
chk=o[(o.status=='RESOLVED')&(o.category=='')]
print('RESOLVED with no category:',len(chk),chk.data_note.str[:40].value_counts().to_dict())
print('category on CANCELED/OPENED:',o[o.status!='RESOLVED'].category.value_counts().to_dict())
# ---- analysis set ----
a=o[(o.status=='RESOLVED')&(o.possible_dupe==0)].copy()
print('analysis set:',len(a),'| status excluded: canceled',int((o.status=='CANCELED').sum()),'opened',int((o.status=='OPENED').sum()))
print(a.category.value_counts().to_dict())
L=pd.read_pickle(SP+'/loc_ward.pkl').set_index('block_location')
a['ward']=a.block_location.map(L.ward_final).fillna('Ward unknown').map(lambda w:w if w=='Ward unknown' else 'Ward '+w)
a['resp_min']=(a.c-a.t).dt.total_seconds()/60
a.loc[a.category=='Outcome lost','resp_min']=np.nan
a['batch_ts']=a.data_note.str.startswith('Recorded closing time is earlier').astype(int)
print('negative resp:',int((a.resp_min<0).sum()),'| flagged batch:',int(a.batch_ts.sum()),'| overlap',int(((a.resp_min<0)&(a.batch_ts==1)).sum()))
print('resp null:',int(a.resp_min.isna().sum()))
print('types:',a.complaint_type.nunique(),'| date span',a.t.min(),a.t.max())
print('intake:',a.intake_channel.value_counts().to_dict())
# aggregation size estimates
a['month']=a.t.dt.to_period('M')
bins=[-1e18,0,30,60,120,360,1e18]; a['rbin']=pd.cut(a.resp_min,bins,labels=['Before received','<=30m','30-60m','1-2h','2-6h','6h+'],right=True)
for keys in [['month','complaint_type','category','intake_channel','ward'],['month','complaint_type','category','intake_channel','ward','rbin'],[a.t.dt.date,'complaint_type','category','intake_channel','ward']]:
    print('aggregated rows',len(a.groupby(keys,observed=True).size()))
print('city-cancel no-response rows dropped as app double submits:', int(o[(o.city_cancel==1)&(o.complaint_category=='VEHICLE')].possible_dupe.sum()))
a.to_pickle(SP+'/analysis_alltypes.pkl')
a[a.complaint_category=='VEHICLE'].to_pickle(SP+'/analysis.pkl')
print('vehicle analysis set:',int((a.complaint_category=='VEHICLE').sum()))
