import sys, glob, os, pandas as pd
d=sys.argv[1]
frames=[]
for f in sorted(glob.glob(os.path.join(d,'*.csv'))):
    raw=open(f,'rb').read(3)
    df=pd.read_csv(f,dtype=str,encoding='utf-8-sig',keep_default_na=False)
    df['_file']=os.path.basename(f)
    print(f"{os.path.basename(f)}: rows={len(df):6d} cols={df.shape[1]-1} BOM={raw==b'\xef\xbb\xbf'} recv {df.received_at.min()} -> {df.received_at.max()}")
    frames.append(df)
cols=[list(f.columns) for f in frames]; print('identical headers across files:', all(c==cols[0] for c in cols))
a=pd.concat(frames,ignore_index=True)
print('TOTAL rows',len(a)); print()
print('fill rate per column:')
for c in a.columns[:-1]:
    nz=(a[c]!='').mean()*100; nu=a[c].nunique()
    print(f'  {c:20s} {nz:6.1f}% filled  {nu:7d} distinct  e.g. {a[c][a[c]!=""].iloc[0][:70] if nz>0 else ""!r}')
print()
for c in ['complaint_category','intake_channel','status','canceled_by','summons_issued','police_district','source','data_note']:
    print(c, a[c].value_counts().head(12).to_dict()); print()
print('resolution code -> text:')
print(a[a.resolution_code!=''].groupby(['resolution_code','resolution']).size().sort_values(ascending=False).to_string())
print()
print('summons by resolution:'); print(pd.crosstab(a.resolution_code,a.summons_issued).to_string())
print()
print('report_id filled by file:', a.groupby('_file').apply(lambda g:(g.report_id!='').mean()).round(3).to_dict())
print('date formats sample:', a.received_at.str.len().value_counts().to_dict(), a.closed_at[a.closed_at!=''].str.len().value_counts().to_dict())
print('dup wots_record_id:', a.wots_record_id.duplicated().sum(), '| dup report_id (nonblank):', a[a.report_id!=''].report_id.duplicated().sum())
print('zip sample:', a.zip.value_counts().head(8).to_dict())
print('block_location samples:', a.block_location.sample(6,random_state=1).tolist())
print('complaint types:', a.complaint_type.nunique(), '| officer_issue_code distinct', a.officer_issue_code.nunique())
a.to_pickle(os.path.join(sys.argv[2],'opra_all.pkl'))
