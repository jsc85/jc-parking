# Reads the yearly city CSVs (inputs/opra_raw) into one table, opra_all.pkl. Every column is kept as text.
import sys, glob, pandas as pd
SP = sys.argv[1]
fs = sorted(glob.glob(SP + '/opra_raw/*.csv'))
o = pd.concat([pd.read_csv(f, dtype=str, keep_default_na=False, encoding='utf-8-sig') for f in fs], ignore_index=True)
o.to_pickle(SP + '/opra_all.pkl')
print(len(o), 'complaints from', len(fs), 'files')
