import sys, json, math, struct
SP = sys.argv[1]; OUT = sys.argv[2]
import os
WOTS = os.environ.get('WOTS') == '1'
if WOTS:
    D = json.load(open(SP + '/wots_set/card_data.json'))
    D['hot'] = [10, 5, 1]; D['no_base'] = True; D['foot'] = 'Study of complaint data pulled directly from the app, outcomes from the city\'s records'
    D['nb_paths'] = []; D['nb_seams'] = []
else:
    D = json.load(open(SP + '/card_data.json')); D.update(json.load(open(SP + '/card_data_extra.json')))
old = open(SP + '/scripts/page_head.html').read().split('\n')
head = '\n'.join(old[:120]).replace('<title>Jersey City parking enforcement — the numbers</title>', '<title>Jersey City WOTS Enforcement</title>')

# ---- ward geometry, projected once ----
def read_shp():
    d = SP + '/shp_raw/ward_map_2_1'
    dbf = open(d + '.dbf', 'rb').read()
    nrec = struct.unpack('<i', dbf[4:8])[0]; hlen = struct.unpack('<h', dbf[8:10])[0]; rlen = struct.unpack('<h', dbf[10:12])[0]
    fields = []; pos = 32
    while dbf[pos] != 0x0D:
        fields.append((dbf[pos:pos+11].split(b'\x00')[0].decode(), dbf[pos+16])); pos += 32
    labels = []
    for i in range(nrec):
        rec = dbf[hlen+i*rlen:hlen+(i+1)*rlen]; off = 1; v = {}
        for fnm, fl in fields: v[fnm] = rec[off:off+fl].decode('latin1').strip(); off += fl
        labels.append(v['ward'])
    shp = open(d + '.shp', 'rb').read(); pos = 100; polys = []
    while pos < len(shp):
        clen = struct.unpack('>i', shp[pos+4:pos+8])[0]*2; pos += 8; rec = shp[pos:pos+clen]; pos += clen
        nP = struct.unpack('<i', rec[36:40])[0]; nPt = struct.unpack('<i', rec[40:44])[0]; p = 44
        parts = [struct.unpack('<i', rec[p+4*k:p+4*k+4])[0] for k in range(nP)]; p += 4*nP
        pts = [struct.unpack('<2d', rec[p+16*k:p+16*k+16]) for k in range(nPt)]
        polys.append([pts[parts[a]:(parts[a+1] if a+1 < nP else nPt)] for a in range(nP)])
    return dict(zip(labels, polys))
wards = read_shp()
allpts = [p for rs in wards.values() for r in rs for p in r]
lon0, lon1 = min(p[0] for p in allpts), max(p[0] for p in allpts); lat0, lat1 = min(p[1] for p in allpts), max(p[1] for p in allpts)
kx = math.cos(math.radians((lat0+lat1)/2)); PH = 680; pad = 60; PW = PH*((lon1-lon0)*kx)/(lat1-lat0)
X = lambda lo: pad+(lo-lon0)/(lon1-lon0)*PW; Y = lambda la: pad+(lat1-la)/(lat1-lat0)*PH
def cent(r):
    A = cx = cy = 0
    for i in range(len(r)):
        x0, y0 = r[i]; x1, y1 = r[(i+1) % len(r)]; cr = x0*y1-x1*y0; A += cr; cx += (x0+x1)*cr; cy += (y0+y1)*cr
    return cx/(3*A), cy/(3*A)
D['view'] = [round(PW+2*pad), round(PH+2*pad)]
D['ward_paths'] = {L: ' '.join('M ' + ' L '.join(f'{X(a):.1f},{Y(b):.1f}' for a, b in ring) + ' Z' for ring in rings) for L, rings in wards.items()}
D['ward_cent'] = {L: [round(X(cent(max(r, key=len))[0]), 1), round(Y(cent(max(r, key=len))[1]), 1)] for L, r in wards.items()}
NBG = sorted(json.load(open(SP + '/nbhd_raw/jc_neighborhood_map/jc_neighborhoods.geojson'))['features'], key=lambda f: f['properties']['name'])
D['nb_paths'] = [' '.join('M ' + ' L '.join(f'{X(a):.1f},{Y(b):.1f}' for a, b in ring) + ' Z' for poly in f['geometry']['coordinates'] for ring in poly) for f in NBG]
def _dseg(p, a, b):
    k = math.cos(math.radians(40.72)); ax, ay = (a[0]-p[0])*k*111000, (a[1]-p[1])*111000; bx, by = (b[0]-p[0])*k*111000, (b[1]-p[1])*111000
    dx, dy = bx-ax, by-ay; L = dx*dx+dy*dy; t = 0 if L == 0 else max(0, min(1, -(ax*dx+ay*dy)/L)); return math.hypot(ax+t*dx, ay+t*dy)
def seams(c):  # edges where two pieces of the same neighborhood touch
    out = []
    for i, pi in enumerate(c):
        for j, pj in enumerate(c):
            if i == j: continue
            r, o2 = pi[0], pj[0]
            for k in range(len(r)-1):
                a, b = r[k], r[k+1]; m = ((a[0]+b[0])/2, (a[1]+b[1])/2)
                if all(min(_dseg(x, o2[z], o2[z+1]) for z in range(len(o2)-1)) < 1.0 for x in (a, b, m)): out.append(f'M {X(a[0]):.1f},{Y(a[1]):.1f} L {X(b[0]):.1f},{Y(b[1]):.1f}')
    return ' '.join(out)
D['nb_seams'] = [seams(f['geometry']['coordinates']) if len(f['geometry']['coordinates']) > 1 else '' for f in NBG]
for c in D['cells']:
    c['x'] = round(X(c['lon']), 1); c['y0'] = round(Y(c['lat']), 1); del c['lat']; del c['lon']

Y_ = D['years'][-1]
CARDS = [  # id, css class, default [from,to], extra top html
    # 1. the big picture
    ('hero', 'dark', None, ''), ('outcome', 'dark', None, ''), ('trend', 'dark', None, ''), ('perday', 'dark', [2026, 2026], ''),
    # 2. what gets reported
    ('bytype', 'dark', None, ''), ('crosswalk', 'solid', None, '<div class="xwalk" aria-hidden="true"></div>'), ('permit', 'dark', [2018, Y_], ''),
    # 3. where
    ('wardmap', 'dark', None, ''), ('wardtypes', 'dark', None, ''), ('typewards', 'dark', None, ''), ('nbhd', 'dark', [2023, Y_], ''), ('hotspot', 'dark', None, ''), ('wardmonth', 'dark', None, ''), ('wardhour', 'dark', [2026, 2026], ''), ('reporters', 'dark', None, ''),
    # 4. how long it takes
    ('time', 'dark', None, ''), ('timedist', 'dark', None, ''), ('wait', 'dark', [2018, Y_], ''), ('waitout', 'dark', [2018, Y_], ''),
    # 5. when enforcement stops
    ('sunday', 'dark', [2024, 2026], ''), ('sundayyears', 'dark', None, ''), ('hour', 'dark', [2025, 2026], ''), ('holiday', 'dark', [2018, Y_], ''),
    # 6. a closer look
    ('storm', 'dark', None, ''),
]
SECTIONS = {
    'hero': ('The big picture', 'How many complaints end in a ticket, what happens to the rest, and how that has changed.'),
    'bytype': ('What gets reported', 'The kinds of complaints residents file, and which ones get enforced.'),
    'wardmap': ('Where', 'Wards, neighborhoods, hotspots and the handful of blocks that file the most.'),
    'time': ('How long it takes', 'How long complaints wait for an officer, and what the wait costs.'),
    'sunday': ('When enforcement stops', 'Sundays, late nights and holidays.'),
    'storm': ('A closer look', 'The January 25, 2026 snowstorm.'),
}
if WOTS:
    CARDS = [('hero', 'dark', None, ''), ('outcome', 'dark', None, ''), ('trend', 'dark', None, ''),
             ('bytype', 'dark', None, ''), ('oip', 'dark', None, ''), ('crosswalk', 'solid', None, '<div class="xwalk" aria-hidden="true"></div>'),
             ('wardmap', 'dark', None, ''), ('hotspot', 'dark', None, ''),
             ('time', 'dark', None, ''), ('timedist', 'dark', None, ''),
             ('sunday', 'dark', None, ''), ('hour', 'dark', None, '')]
    SECTIONS = {'hero': ('The big picture', 'How often residents\' reports end in a ticket, and what happens to the rest.'),
                'bytype': ('What gets reported', 'Which violations residents report, and which get enforced.'),
                'wardmap': ('Where', 'Wards and hotspots.'),
                'time': ('How long it takes', 'Time from a report to a response.'),
                'sunday': ('When enforcement stops', 'Sundays and late nights.')}
DRAFTS = []
D['oip'] = json.load(open(SP + '/oip.json'))
Y0, Y1 = D['years'][0], D['years'][-1]
secs = []
for cid, cls, dflt, top in CARDS:
    f, t = dflt or [Y0, Y1]
    FIXED = cid in ('reporters', 'storm', 'oip')
    NOIN = WOTS
    INSEL = ('<span class="yf-l" style="margin-left:10px">Reported via</span><select class="yf-in" aria-label="Reported via"><option value="all">App or phone</option><option value="0">App</option><option value="1">Phone (dispatch)</option></select>' if cid != 'intake' else '<span class="yf-l" style="margin-left:10px">Always compares app and phone</span>')
    if cid in SECTIONS:
        n = list(SECTIONS).index(cid) + 1; h, sub = SECTIONS[cid]
        secs.append(f'  <div class="draft-head sec-head{" first" if n == 1 else ""}"><span class="sec-n">{n:02d}</span><h2>{h}</h2><p>{sub}</p></div>')
    badge = '<span class="draft-pill">Draft</span>' if cid in DRAFTS else ''
    HRD = {'trend': 'day', 'wait': 'day', 'wardmonth': 'all'}.get(cid) if not WOTS else None
    HRSEL = ('<span style="display:inline-flex;align-items:center;gap:8px;white-space:nowrap"><span class="yf-l" style="margin-left:10px">Hours</span><select class="yf-hr" aria-label="Hours"><option value="all">All days and hours</option><option value="day">No nights or Sundays</option></select></span>' if HRD else '')
    if cid == 'nbhd' and not WOTS:
        HRSEL += '<span style="display:inline-flex;align-items:center;gap:8px;white-space:nowrap"><span class="yf-l" style="margin-left:10px">Time filed</span><select class="yf-x yf-td" data-default="all" aria-label="Time of day filed"><option value="all">All hours</option><option value="early">5–8 AM</option><option value="am">8 AM–noon</option><option value="mid">Noon–4 PM</option><option value="pm">4–8 PM</option><option value="eve">8–10 PM</option><option value="late">10 PM–5 AM</option></select></span>'
    if cid == 'wardhour':
        HRSEL += '<span style="display:inline-flex;align-items:center;gap:8px;white-space:nowrap"><span class="yf-l" style="margin-left:10px">Ward</span><select class="yf-x yf-wd" data-default="4" aria-label="Ward"><option value="-1">Citywide</option>' + ''.join(f'<option value="{i}">{w}</option>' for i, w in enumerate(D['wards'][:6])) + '</select></span><span style="display:inline-flex;align-items:center;gap:8px;white-space:nowrap"><span class="yf-l" style="margin-left:10px">Days</span><select class="yf-x yf-dy" data-default="nosun" aria-label="Days"><option value="nosun">No Sundays</option><option value="all">All days</option><option value="sun">Sundays only</option></select></span>'
    secs.append(f'''  <section class="card {cls}" id="card-{cid}" data-card="{cid}" data-from="{f}" data-to="{t}"{(' data-hr="' + HRD + '"') if HRD else ''}>
    {top}<div class="pad"><div class="body" aria-live="polite"></div>
      {'<p class="yf-l" style="margin-top:22px;font-size:13px;color:var(--concrete)">' + ('Fixed examples' if cid == 'reporters' else 'Data pulled directly from the app, all years' if cid == 'oip' else 'Fixed period') + '; the year and “Reported via” filters don\'t apply to this card.</p>' if FIXED else ''}<div class="yf"{' hidden' if FIXED else ''}><span class="yf-l">Years</span><select class="yf-from" aria-label="From year"></select><span class="yf-dash">to</span><select class="yf-to" aria-label="To year"></select>{'' if (FIXED or NOIN) else INSEL}{HRSEL}<button type="button" class="yf-reset">Default</button></div>
    </div>
    <div class="foot"><span class="badge">WOTS</span>{badge}<span class="foot-t"></span></div>
  </section>''')

EXTRA_CSS = '''<style>
  .yf { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:22px; font-size:13px; color:var(--concrete); }
  .yf select, .gf select { font:inherit; font-size:13px; color:var(--white); background:var(--curb); border:1px solid var(--hairline); border-radius:8px; padding:5px 8px; }
  .card.solid .yf { color:#5a4a0d; }
  .card.solid .yf select { color:var(--asphalt); background:rgba(255,255,255,.35); border-color:rgba(27,29,30,.3); }
  .yf-reset, .gf button { font:inherit; font-size:13px; background:none; border:1px solid var(--hairline); color:var(--concrete); border-radius:8px; padding:5px 10px; cursor:pointer; }
  .card.solid .yf-reset { border-color:rgba(27,29,30,.3); color:#5a4a0d; }
  .yf-reset[hidden], .yf[hidden] { display:none; }
  .gf { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:16px; font-size:14px; color:var(--concrete); }
  .gf button.primary { background:var(--paint); color:var(--asphalt); border-color:var(--paint); font-weight:700; }
  .yf select:focus-visible, .gf select:focus-visible, .yf-reset:focus-visible, .gf button:focus-visible, .hb:focus-visible { outline:2px solid var(--paint); outline-offset:2px; }
  .hb { cursor:pointer; }
  .hb:hover, .hb:focus, .hb.on { stroke-width:3.5; outline:none; }
  .hb-tip { position:absolute; z-index:5; pointer-events:none; background:#F4F1E8; color:#1B1D1E; border-radius:10px; padding:10px 12px; box-shadow:0 6px 24px rgba(0,0,0,.45); font-size:14px; line-height:1.35; max-width:260px; }
  .hb-tip .hn { font-weight:800; } .hb-tip .hm { color:#555; font-size:12.5px; }
  .hb-tip .hr { font-family:Anton, Inter, sans-serif; font-size:26px; line-height:1.1; margin-top:4px; } .hb-tip .hs { font-size:13px; color:#333; }
  .draft-head { grid-column:1/-1; margin:40px 0 0; padding-top:28px; border-top:2px dashed var(--hairline); }
  .draft-head h2 { font-family:Anton, Inter, sans-serif; font-size:34px; color:var(--paint); margin:0; letter-spacing:.01em; }
  .sec-head.first { margin-top:8px; border-top:0; padding-top:0; }
  .sec-n { display:block; font-size:13px; font-weight:800; letter-spacing:.12em; color:var(--concrete); margin-bottom:4px; }
  .draft-head p { color:var(--concrete); font-size:16px; margin:8px 0 0; max-width:60ch; }
  .draft-pill { display:inline-block; font-size:11.5px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#1B1D1E; background:#E07B54; border-radius:999px; padding:2px 9px; margin:0 10px 0 2px; vertical-align:middle; }
  .wt-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(270px,1fr)); gap:18px 26px; margin-top:24px; }
  .wt-p { border-top:1px solid var(--hairline); padding-top:12px; }
  .wt-h { display:flex; justify-content:space-between; align-items:baseline; margin-bottom:6px; }
  .wt-w { font-family:Anton, Inter, sans-serif; font-size:22px; color:var(--white); letter-spacing:.01em; }
  .wt-a { font-size:13px; font-weight:700; }
  .wt-r { margin:9px 0 0; }
  .wt-l { display:flex; justify-content:space-between; font-size:14.5px; font-weight:700; color:var(--white); }
  .wt-rt { font-family:Anton, Inter, sans-serif; font-weight:400; font-size:18px; }
  .wt-b { height:7px; border-radius:4px; background:var(--curb); margin-top:4px; overflow:hidden; }
  .wt-b span { display:block; height:100%; background:#8FA0A8; border-radius:4px; }
  .wt-s { font-size:12px; color:var(--concrete); margin-top:3px; }
  .pd-swipe { display:none; font-size:12.5px; color:var(--concrete); margin:6px 0 0; } @media (max-width:680px){ .pd-swipe { display:block; } }
  .wm { display:flex; flex-direction:column; gap:4px; } .wm-r { display:grid; grid-template-columns:64px repeat(var(--c),minmax(0,1fr)) minmax(0,1.15fr); gap:4px; align-items:stretch; }
  .wm-l { font-weight:700; font-size:15px; color:var(--white); align-self:center; white-space:nowrap; } .wm-h { font-size:13px; color:var(--concrete); text-align:center; }
  .wm-c { font-family:Inter, sans-serif; font-weight:800; font-size:16px; color:#1B1D1E; text-align:center; padding:12px 0; border-radius:6px; } .wm-c i { font-style:normal; font-size:.72em; font-weight:700; }
  .wm-c.wm-y { background:none; color:var(--white); } .wm-c.wm-na { background:var(--curb); color:var(--concrete); } .wm-city { margin-bottom:8px; }
  @media (max-width:680px){ .wm, .wm-r { gap:2px; } .wm-r { grid-template-columns:46px repeat(var(--c),minmax(0,1fr)) minmax(0,1.15fr); } .wm-l { font-size:12px; } .wm-h { font-size:10.5px; } .wm-c { font-size:12.5px; padding:9px 0; border-radius:4px; } .wm-c i { display:none; } }
  .nb-tog { display:inline-flex; flex-wrap:wrap; gap:0; border:1px solid var(--hairline); border-radius:10px; overflow:hidden; }
  .nb-tog button { font:inherit; font-size:14px; font-weight:700; background:none; color:var(--concrete); border:0; border-right:1px solid var(--hairline); padding:8px 14px; cursor:pointer; }
  .nb-tog button:last-child { border-right:0; }
  .nb-tog button[aria-pressed="true"] { background:var(--paint); color:var(--asphalt); }
  .nb-tog button:focus-visible { outline:2px solid var(--paint); outline-offset:-2px; }
  .appx { grid-column:1/-1; background:var(--curb); border:1px solid var(--hairline); border-radius:20px; padding:34px clamp(20px,4vw,48px); color:var(--concrete); font-size:16px; line-height:1.55; max-width:none; }
  .appx h3 { font-family:Anton, Inter, sans-serif; font-weight:400; font-size:24px; color:var(--white); margin:30px 0 10px; letter-spacing:.01em; }
  .appx h3:first-child, .appx-k + h3 { margin-top:0; }
  .appx-k { display:block; font-size:12.5px; font-weight:800; letter-spacing:.12em; text-transform:uppercase; color:var(--paint); margin-bottom:6px; }
  .appx h4 { font-size:17px; color:var(--white); margin:22px 0 6px; }
  .appx + .appx { margin-top:8px; }
  .appx strong, .appx em { color:var(--white); }
  .appx ul { padding-left:20px; margin:8px 0; } .appx li { margin:0 0 10px; max-width:78ch; } .appx p { max-width:78ch; }
  .appx-t { border-collapse:collapse; margin:12px 0 14px; font-size:15px; width:100%; max-width:640px; }
  .appx-t th, .appx-t td { text-align:right; padding:7px 10px; border-bottom:1px solid var(--hairline); } .appx-t th:first-child, .appx-t td:first-child { text-align:left; }
  .appx-t th { font-size:12.5px; font-weight:700; color:var(--concrete); } .appx-t td { color:var(--white); } .appx-t tr.lo td:nth-child(3) { color:#E8654F; font-weight:800; }
  .nr { display:inline-block; font-size:11px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:#1B1D1E; background:#E8A25B; border-radius:999px; padding:1px 8px; margin-left:6px; vertical-align:2px; white-space:nowrap; font-style:normal; }
  .embed body { margin:0; } .embed .page-head { display:none !important; } .embed main.gallery { display:block !important; padding:0 !important; margin:0 !important; max-width:none !important; } .embed section.card, .embed .appx { margin:0 !important; }
  html.light { --asphalt:#FFFFFF; --curb:#F2F2F2; --white:#111111; --concrete:#555555; --hairline:#DDDDDD; --hazard:#C62D22; }
  html.light body { background:#FFFFFF; color:#111111; }
  html.light .card.dark { background:#FFFFFF; border:1px solid #DDDDDD; }
  html.light .card.solid { background:#FFFFFF; color:#111111; border:1px solid #DDDDDD; }
  html.light .card.solid .yf, html.light .card.solid .yf-reset { color:#555555; border-color:#CCCCCC; }
  html.light .card.solid .yf select { color:#111111; background:#F2F2F2; border-color:#CCCCCC; }
  html.light .xwalk { background:repeating-linear-gradient(90deg,#111111 0 26px,transparent 26px 46px); opacity:.9; }
  html.light .yf select { color:#111111; }
  html.light .appx { background:#FFFFFF; border-color:#DDDDDD; }
  html.light { --paint:#C98F00; }
  html.light .kicker, html.light .card.solid .kicker { color:#8A6400; }
  html.light .card.solid .stat, html.light .card.solid .subhead, html.light .card.solid .context, html.light .card.solid .foot, html.light .card.solid .badge, html.light .foot .badge { color:#111111; }
  html.light .seg { color:#111111 !important; }
  html.light .card.solid strong, html.light .card.solid b, html.light .card.solid em { color:#111111 !important; }
  .note-empty { color:var(--concrete); font-size:15px; margin:24px 0; }
</style>'''

page_head = f'''<header class="page-head">
  <h1>Jersey City parking enforcement, from the city's own records</h1>
  <p>Shareable cards built from every WOTS vehicle complaint the city released under OPRA, {D['first_month']} to {D['last_month']}, after removing canceled, still-open and likely duplicate complaints. Each card has its own filters for years and for how the complaint was reported (app or phone).</p>
  <div class="gf"><span>Set every card to</span><select id="gf-from" aria-label="From year for all cards"></select><span>to</span><select id="gf-to" aria-label="To year for all cards"></select><span>reported via</span><select id="gf-in" aria-label="Reported via, all cards"><option value="all">App or phone</option><option value="0">App</option><option value="1">Phone (dispatch)</option></select><button type="button" class="primary" id="gf-apply">Apply to all cards</button><button type="button" id="gf-reset">Reset all to defaults</button></div>
  <div class="rule"></div>
</header>'''

if WOTS:
    head = head.replace('<title>Jersey City WOTS Enforcement</title>', '<title>App Reports, Corrected</title>')
    page_head = f'''<header class="page-head">
  <h1>Jersey City parking enforcement, from complaint data pulled directly from the app</h1>
  <p>Cards built from {D['N']:,} complaints pulled directly from the app that the city closed as resolved, {D['first_month']} to {D['last_month']}, after removing likely duplicates. Each report's outcome and timing come from the city's own records, matched by report ID, because the app's history was overwritten after the city's November 6, 2025 data incident: almost every report filed before then now shows "this issue no longer existed" and "Officer Jcpd", whatever actually happened.</p>
  <div class="gf"><span>Set every card to</span><select id="gf-from" aria-label="From year for all cards"></select><span>to</span><select id="gf-to" aria-label="To year for all cards"></select><select id="gf-in" hidden aria-hidden="true"><option value="all">All</option></select><button type="button" class="primary" id="gf-apply">Apply to all cards</button><button type="button" id="gf-reset">Reset all to defaults</button></div>
  <div class="rule"></div>
</header>'''
JS = open(SP + '/scripts/cards.js').read().replace('  // ---------- tooltips for the bubble map ----------', open(SP + '/scripts/cards_draft.js').read() + ('' if WOTS else open(SP + '/scripts/cards_ward.js').read()) + '  // ---------- tooltips for the bubble map ----------')
if not WOTS: JS += '\n' + open(SP + '/scripts/embed.js').read()
LIGHT = '' if WOTS else '<script>' + open(SP + '/scripts/embed_light_head.js').read() + '</script>\n'
html = (head + EXTRA_CSS + LIGHT + '\n</head>\n<body>\n' + page_head + '\n<main class="gallery">\n' + '\n'.join(secs) + '\n' + open(SP + ('/scripts/appendix.html' if WOTS else '/scripts/appendix_full.html')).read() + '\n</main>\n'
        + '<script>window.WD=' + json.dumps(D, separators=(',', ':')) + ';</script>\n<script>\n' + JS + '\n</script>\n</body>\n</html>\n')
if not WOTS: html = html.replace('<title>Jersey City WOTS Enforcement</title>', '<title>Jersey City WOTS Enforcement</title>\n' + '<meta name="claude:search" content="Interactive data cards on Jersey City parking enforcement, built from the city\'s public WOTS complaint records, 2017 to 2026. Readers filter each card by year and by app or phone. Covers summons rates, wards, neighborhoods, hotspots, wait times, Sundays, nights and holidays, with a methodology appendix.">', 1)
open(OUT, 'w').write(html)
print('bytes', len(html))
