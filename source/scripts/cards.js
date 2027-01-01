(function () {
  var W = window.WD, YRS = W.years, Y0 = YRS[0], Y1 = YRS[YRS.length - 1];
  var RED = [226, 58, 46], YEL = window.JC_LIGHT ? [214, 150, 0] : [242, 183, 5], GRN = window.JC_LIGHT ? [36, 150, 72] : [63, 182, 94];
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fn(n) { return Math.round(n).toLocaleString('en-US'); }
  function pc(x, d) { if (d === undefined) d = 1; return (x * 100).toFixed(d) + '%'; }
  function lerp(a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }); }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2).toUpperCase(); }).join(''); }
  function ryg(r) { var t = Math.max(0, Math.min(1, (r - 0.2) / 0.4)); return hex(t < 0.5 ? lerp(RED, YEL, t / 0.5) : lerp(YEL, GRN, (t - 0.5) / 0.5)); }
  function yrs(a, b) { var o = []; for (var y = a; y <= b; y++) o.push(y); return o; }
  function startLabel(y) { return y === Y0 ? W.first_month : 'Jan ' + y; }
  function endLabel(y) { return y === Y1 ? W.last_month : 'Dec ' + y; }
  function rangeText(a, b) { return a === b ? (a === Y1 ? a + ' (through ' + W.last_month + ')' : String(a)) : startLabel(a) + ' to ' + endLabel(b); }
  function yearsText(a, b) { return a === b ? String(a) : a + '–' + b; }
  var TYPE = function (name) { return W.types.indexOf(name); };
  var IN = 'all';  // 'all', '0' app, '1' phone
  var HR = null;  // Hours filter on cards that have one: 'all' or 'day' (Mon–Sat 8 AM–8 PM, no holidays)
  var DAYDEF = 'Monday to Saturday, 8 AM to 8 PM, outside holidays';
  function inOk(i) { return IN === 'all' || i === +IN; }
  function deepAdd(x, y) { if (typeof x === 'number') return x + y; return x.map(function (v, i) { return deepAdd(v, y[i]); }); }
  function sumIn(v) { return IN === 'all' ? deepAdd(v[0], v[1]) : v[+IN]; }

  // ---------- aggregation ----------
  function agg(a, b, pred) {
    var o = { n: 0, t: 0, f: 0, r: 0, l: 0 };
    for (var i = 0; i < W.out.length; i++) {
      var r = W.out[i]; if (r[0] < a || r[0] > b) continue;
      if (!inOk(r[2])) continue;
      if (pred && !pred(r)) continue;
      o.n += r[4]; o.t += r[5]; o.f += r[6]; o.r += r[7]; o.l += r[8];
    }
    return o;
  }
  function group(a, b, keyIdx, pred) {
    var m = {};
    for (var i = 0; i < W.out.length; i++) {
      var r = W.out[i]; if (r[0] < a || r[0] > b) continue; if (!inOk(r[2])) continue; if (pred && !pred(r)) continue;
      var k = r[keyIdx]; if (!m[k]) m[k] = { n: 0, t: 0, f: 0, r: 0, l: 0 };
      m[k].n += r[4]; m[k].t += r[5]; m[k].f += r[6]; m[k].r += r[7]; m[k].l += r[8];
    }
    return m;
  }
  function sumHist(src, a, b, k) {
    var h = null;
    yrs(a, b).forEach(function (y) {
      var x = src[String(y)]; if (!x) return; x = sumIn(x); if (k !== undefined) x = x[k];
      if (!h) h = x.slice(); else for (var i = 0; i < x.length; i++) h[i] += x[i];
    });
    return h || W.edges.map(function () { return 0; });
  }
  function hTotal(h) { return h.reduce(function (s, v) { return s + v; }, 0); }
  function hMedian(h) {
    var tot = hTotal(h); if (!tot) return null; var half = tot / 2, cum = 0, e = W.edges;
    for (var i = 0; i < h.length; i++) {
      if (cum + h[i] >= half) { var w = (i + 1 < e.length ? e[i + 1] : e[i] + 60) - e[i]; return e[i] + (h[i] ? (half - cum) / h[i] : 0) * w; }
      cum += h[i];
    }
    return e[e.length - 1];
  }
  function hBelow(h, m) { var s = 0; for (var i = 0; i < h.length; i++) { if (W.edges[i] < m) s += h[i]; } return s; }
  function dur(m) { if (m == null) return '—'; if (m >= 90) return m >= 600 ? (m / 60).toFixed(0) + ' hrs' : (m / 60).toFixed(1) + ' hrs'; return m.toFixed(0) + ' min'; }

  // ---------- drawing helpers ----------
  function bars(rows, colorFn) {
    var h = '<div class="bars">';
    rows.forEach(function (r) {
      var col = colorFn ? colorFn(r[2]) : null;
      h += '<div class="bar-row"><div class="bar-lab"><span class="name">' + esc(r[0]) + ' <span class="n">' + r[1] + '</span></span><span class="rate"' + (col ? ' style="color:' + col + '"' : '') + '>' + pc(r[2]) + '</span></div><div class="track"><div class="fill" style="width:' + (r[2] * 100).toFixed(1) + '%' + (col ? ';background:' + col : '') + '"></div></div></div>';
    });
    return h + '<div class="axis"><span>0%</span><span>50%</span><span>100%</span></div></div>';
  }
  function columns(items, ymax, opt) {
    opt = opt || {}; var W2 = 740, padL = 46, padR = 18, padT = 30, plotH = 250, base = padT + plotH, plotW = W2 - padL - padR, sc = plotH / ymax;
    var slot = plotW / items.length, bw = slot * 0.6, H2 = base + (opt.row ? 96 : 50), p = [], step = ymax <= 60 ? 10 : 20;
    for (var gy = 0; gy <= ymax; gy += step) { var y = base - gy * sc; p.push('<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W2 - padR) + '" y2="' + y.toFixed(1) + '" stroke="#3A3E41" stroke-width="1"/><text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-family="Inter" font-size="12" fill="#9598A0">' + gy + '%</text>'); }
    items.forEach(function (it, i) {
      var x = padL + i * slot + (slot - bw) / 2, hgt = Math.max(it[1] * 100 * sc, 3), y = base - hgt, hot = opt.hot && opt.hot(i, it), col = hot ? '#E23A2E' : '#F2B705';
      p.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hgt.toFixed(1) + '" rx="3" fill="' + col + '"/>');
      p.push('<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 8).toFixed(1) + '" text-anchor="middle" font-family="Anton,sans-serif" font-size="18" fill="' + (hot ? col : '#F4F1E8') + '">' + pc(it[1]) + '</text>');
      p.push('<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (base + 21) + '" text-anchor="middle" font-family="Inter" font-weight="700" font-size="13" fill="' + (hot ? col : '#F4F1E8') + '">' + esc(it[0]) + '</text>');
      if (opt.sub) p.push('<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (base + 38) + '" text-anchor="middle" font-family="Inter" font-size="11" fill="#6C7073">' + esc(opt.sub[i]) + '</text>');
      if (opt.row) p.push('<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (base + 86) + '" text-anchor="middle" font-family="Anton,sans-serif" font-size="' + (hot ? 18 : 16) + '" fill="' + (hot ? col : '#F4F1E8') + '">' + esc(opt.row[i]) + '</text>');
    });
    if (opt.avg != null) { var ay = base - opt.avg * 100 * sc; p.push('<line x1="' + padL + '" y1="' + ay.toFixed(1) + '" x2="' + (W2 - padR) + '" y2="' + ay.toFixed(1) + '" stroke="#F4F1E8" stroke-width="1.4" stroke-dasharray="6 5" opacity="0.7"/><text x="' + (W2 - padR) + '" y="' + (ay - 6).toFixed(1) + '" text-anchor="end" font-family="Inter" font-size="11.5" fill="#F4F1E8" opacity="0.85">' + esc(opt.avgLabel) + '</text>'); }
    p.push('<line x1="' + padL + '" y1="' + base + '" x2="' + (W2 - padR) + '" y2="' + base + '" stroke="#5A5F62" stroke-width="1.5"/>');
    if (opt.row) p.push('<line x1="' + padL + '" y1="' + (base + 54) + '" x2="' + (W2 - padR) + '" y2="' + (base + 54) + '" stroke="#3A3E41" stroke-width="1"/><text x="' + padL + '" y="' + (base + 68) + '" font-family="Inter" font-size="11.5" fill="#9598A0">' + esc(opt.rowLabel) + '</text>');
    return '<svg viewBox="0 0 ' + W2 + ' ' + H2 + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="' + esc(opt.label || '') + '">' + p.join('') + '</svg>';
  }
  function kick(t) { return '<p class="kicker">' + esc(t) + '</p>'; }
  function empty(msg) { return '<p class="note-empty">' + esc(msg || 'No complaints in the selected years.') + '</p>'; }

  // ---------- cards ----------
  var R = {};
  R.hero = function (a, b) {
    var o = agg(a, b); if (!o.n) return [empty(), 0];
    var rate = o.t / o.n, fill = Math.round(rate * 20), ic = '';
    for (var i = 0; i < 20; i++) { var c = i < fill ? '#F2B705' : '#4A4E51'; ic += '<svg style="width:30px;height:30px" viewBox="0 0 48 48"><rect x="4" y="12" width="40" height="24" rx="3" fill="none" stroke="' + c + '" stroke-width="2.5"/><line x1="4" y1="20" x2="44" y2="20" stroke="' + c + '" stroke-width="2" stroke-dasharray="3 3"/><line x1="12" y1="28" x2="30" y2="28" stroke="' + c + '" stroke-width="2.5"/></svg>'; }
    return [kick('When a complaint is resolved…') + '<p class="stat" style="font-size:clamp(90px,18vw,190px)">' + Math.round(rate * 100) + '%</p>' +
      '<p class="subhead">…' + (rate < 0.5 ? 'fewer' : 'more') + ' than half end in a summons.</p>' +
      '<p class="context"><strong>' + fn(o.t) + ' summonses</strong> out of <strong>' + fn(o.n) + '</strong> resolved complaints, ' + rangeText(a, b) + '. The other <strong>' + fn(o.n - o.t) + '</strong> (' + pc(1 - rate, 0) + ') closed without one.</p>' +
      '<div class="iconrow" style="gap:5px;flex-wrap:nowrap" aria-hidden="true">' + ic + '</div>', o.n];
  };
  R.crosswalk = function (a, b) {
    var ti = TYPE('Parking in crosswalk'), o = agg(a, b, function (r) { return r[1] === ti; }); if (!o.n) return [empty(), 0];
    var rr = o.t / o.n;
    return [kick('Blocking a crosswalk') + '<p class="stat" style="font-size:clamp(64px,12vw,130px)">' + fn(o.t) + ' <span style="font-family:Inter;font-weight:800;font-size:.34em">of</span> ' + fn(o.n) + '</p>' +
      '<p class="subhead">Residents reported a blocked crosswalk ' + fn(o.n) + ' times. A summons was written ' + fn(o.t) + ' times.</p>' +
      '<p class="context">That\'s a <strong>' + pc(rr, 0) + ' summons rate</strong> for a violation that pushes people on foot into traffic. <strong>' + pc(1 - rr, 0) + '</strong> of the time, no summons.</p>', agg(a, b).n];
  };
  R.bytype = function (a, b) {
    var g = group(a, b, 1), ks = Object.keys(g).sort(function (x, y) { return g[y].n - g[x].n; }).slice(0, 6);
    if (!ks.length) return [empty(), 0];
    var rows = ks.map(function (k) { return [W.types[k], fn(g[k].t) + ' / ' + fn(g[k].n), g[k].t / g[k].n]; }).sort(function (x, y) { return y[2] - x[2]; });
    var rates = rows.map(function (r) { return r[2]; }), lo = rows[rows.length - 1], others = rates.slice(0, -1), med = others[Math.floor(others.length / 2)];
    var coin = others.every(function (r) { return r >= 0.35 && r <= 0.65; });
    var sub = coin ? 'Even for the most common violations, a summons is close to a coin flip.' : 'How often the most-reported violations end in a summons.';
    var ctx = 'The six most-reported complaint types in these years.' + (lo[2] < 0.6 * med ? ' ' + esc(lo[0]) + ' is the outlier: about <strong>1 in ' + Math.round(1 / Math.max(lo[2], 0.01)) + '</strong>.' : '');
    return [kick('Summons rate by what was reported') + '<p class="subhead" style="max-width:28ch;margin-top:0">' + sub + '</p>' + bars(rows) + '<p class="context">' + ctx + '</p>', agg(a, b).n];
  };
  R.intake = function (a, b) {
    var g = group(a, b, 2), app = g[0] || { n: 0, t: 0 }, dis = g[1] || { n: 0, t: 0 };
    if (!app.n || !dis.n) return [empty('Both intake channels are needed for this comparison.'), agg(a, b).n];
    var ra = app.t / app.n, rd = dis.t / dis.n;
    var bt = {}; W.out.forEach(function (r) { if (r[0] < a || r[0] > b) return; var k = r[1]; if (!bt[k]) bt[k] = [{ n: 0, t: 0 }, { n: 0, t: 0 }]; bt[k][r[2]].n += r[4]; bt[k][r[2]].t += r[5]; });
    var mixed = 0; Object.keys(bt).forEach(function (k) { var d = bt[k][1], ap = bt[k][0]; if (d.n && ap.n) mixed += (d.n / dis.n) * (ap.t / ap.n); });
    var top = Object.keys(bt).sort(function (x, y) { return (bt[y][0].n + bt[y][1].n) - (bt[x][0].n + bt[x][1].n); }).slice(0, 6).filter(function (k) { return bt[k][0].n >= 30 && bt[k][1].n >= 30; });
    var gaps = top.map(function (k) { return [W.types[k].toLowerCase(), (bt[k][1].t / bt[k][1].n - bt[k][0].t / bt[k][0].n) * 100]; }).sort(function (x, y) { return x[1] - y[1]; });
    var lead = rd >= ra, gap = Math.abs(rd - ra) * 100, mixShare = (rd - ra) ? (mixed - ra) / (rd - ra) : 0;
    var sub = lead ? 'Complaints filed in the app are less likely to end in a summons than ones phoned in to dispatch.' : 'Complaints filed in the app are more likely to end in a summons than ones phoned in to dispatch.';
    var ctx = 'A <strong>' + gap.toFixed(0) + '-point gap</strong> across ' + fn(app.n + dis.n) + ' resolved complaints.';
    if (lead && gap >= 2 && gaps.length >= 2) ctx += ' ' + (mixShare > 0.6 ? 'Most' : mixShare > 0.35 ? 'About half' : 'Little') + ' of it comes from the mix of complaint types each channel gets. Comparing the same complaint types, the app trails by about <strong>' + Math.max(0, (rd - mixed) * 100).toFixed(0) + ' points</strong>, from ' + gaps[0][1].toFixed(0) + ' for ' + esc(gaps[0][0]) + ' to ' + gaps[gaps.length - 1][1].toFixed(0) + ' for ' + esc(gaps[gaps.length - 1][0]) + '.';
    return [kick('Same city, two ways to complain') + '<p class="subhead" style="max-width:28ch;margin-top:0">' + sub + '</p>' +
      bars([['Phoned in (entered by dispatch)', fn(dis.t) + ' / ' + fn(dis.n), rd], ['Filed in the resident app', fn(app.t) + ' / ' + fn(app.n), ra]]) + '<p class="context">' + ctx + '</p>', app.n + dis.n];
  };
  function relabelSplit(failLab, otherLab) {
    if (!W.x_report) return '';  // always-on caveat for cards that split no-shows from other non-ticket outcomes
    var r = [1, 2].map(function (k) { var n = 0, rt = 0; yrs(2025, Y1).forEach(function (y) { var v = W.x_report && W.x_report[String(y)]; if (!v) return; v = sumIn(v)[k]; n += v[0]; rt += v[1]; }); return [n, rt]; });
    var part = function (x, lab) { return x[0] >= 30 ? '<strong>' + pc(x[1] / x[0], 0) + ' of ' + lab + '</strong>' : 'most ' + lab; };
    return '<p class="context" style="margin-top:12px">A note on the city\'s records: since 2025, ' + part(r[1], 'Sunday complaints') + ' and ' + part(r[0], 'complaints filed 10 PM–5 AM') + ' were closed as “condition confirmed, report taken,” mostly the next morning, under a minute after being assigned. The timing suggests no one was sent to look, but the code moves these complaints out of “' + failLab + '” and into “' + otherLab + '.” Compare those two categories before and after 2025 with care.</p>';
  }
  R.outcome = function (a, b) {
    var o = agg(a, b); if (!o.n) return [empty(), 0];
    var seg = [['t', '#F2B705', 'Summons issued', 'a summons, or a citation for other illegal conduct the officer found', '#1B1D1E'], ['r', '#6f7479', 'Confirmed, other action', 'report taken, warning, or no illegal conduct found', '#F4F1E8'], ['f', '#E23A2E', 'Gone on arrival / not found', 'the officer logged the problem as gone or could not confirm it', '#F4F1E8'], ['l', '#4A4E51', 'Outcome lost', "the city's label for closures lost in its Nov 2025 data incident", '#F4F1E8']];
    var st = '', lg = '';
    seg.forEach(function (s) { var sh = o[s[0]] / o.n; if (!o[s[0]]) return; st += '<div class="seg" style="width:' + (sh * 100).toFixed(2) + '%;background:' + s[1] + ';color:' + s[4] + '">' + (sh > 0.03 ? pc(sh, 0) : '') + '</div>'; lg += '<div class="item"><span class="sw" style="background:' + s[1] + '"></span><span><span class="k">' + s[2] + ' — ' + pc(sh) + '</span> <span class="d">(' + fn(o[s[0]]) + '): ' + s[3] + '</span></span></div>'; });
    var fa = o.f / o.n, ph = fa >= 0.3 ? 'nearly 1 in 3' : fa > 0.25 ? 'more than 1 in 4' : fa > 0.2 ? 'about 1 in 4' : 'about 1 in ' + Math.round(1 / Math.max(fa, 0.01));
    return [kick('What happens after a resolved complaint') + '<p class="stat hazard" style="font-size:clamp(74px,14vw,150px)">' + Math.round(fa * 100) + '%</p><p class="subhead">of resolved complaints were closed as gone on arrival or not found: ' + ph + '.</p><div class="stack" aria-hidden="true">' + st + '</div><div class="legend">' + lg + '</div>' + relabelSplit('Gone on arrival / not found', 'Confirmed, other action'), o.n];
  };
  function wardRates(a, b) {
    var g = group(a, b, 3), out = [], unk = 0;
    Object.keys(g).forEach(function (k) { var nm = W.wards[k]; if (nm === 'Ward unknown') { unk = g[k].n; return; } out.push({ w: nm, L: nm.replace('Ward ', ''), n: g[k].n, t: g[k].t, r: g[k].t / g[k].n }); });
    return [out, unk];
  }
  R.wardmap = function (a, b) {
    var wr = wardRates(a, b), ws = wr[0]; if (!ws.length) return [empty(), 0];
    var rs = ws.map(function (d) { return d.r; }), mn = Math.min.apply(null, rs), mx = Math.max.apply(null, rs);
    var lo = ws.filter(function (d) { return d.r === mn; })[0], hi = ws.filter(function (d) { return d.r === mx; })[0];
    var col = function (r) { return hex(lerp(RED, YEL, mx > mn ? (r - mn) / (mx - mn) : 1)); };
    var p = '', lb = '';
    ws.forEach(function (d) {
      p += '<path d="' + W.ward_paths[d.L] + '" fill="' + col(d.r) + '" stroke="#1B1D1E" stroke-width="2"/>';
      var c = W.ward_cent[d.L], low = d.r < (mn + mx) / 2, tx = low ? '#F4F1E8' : '#1B1D1E';
      lb += '<g transform="translate(' + c[0] + ',' + c[1] + ')"><rect x="-32" y="-26" width="64" height="52" rx="9" fill="rgba(27,29,30,' + (low ? 0.3 : 0.12) + ')"/><text y="-4" text-anchor="middle" font-family="Anton,sans-serif" font-size="27" fill="' + tx + '">' + d.L + '</text><text y="18" text-anchor="middle" font-family="Inter" font-weight="700" font-size="16" fill="' + tx + '">' + Math.round(d.r * 100) + '%</text></g>';
    });
    var svg = '<svg viewBox="0 0 ' + W.view[0] + ' ' + W.view[1] + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="Jersey City wards shaded by summons rate">' + p + lb + '</svg>';
    var sub = (mx - mn) < 0.12 ? 'Enforcement is fairly even across wards, with ' + lo.w + ' the low point.' : lo.w + ' trails the other wards by a wide margin.';
    return [kick('Summons rate by ward') + '<p class="subhead" style="max-width:28ch;margin-top:0">' + sub + '</p><div style="margin:20px 0 6px">' + svg + '</div>' +
      bars(ws.slice().sort(function (x, y) { return y.r - x.r; }).map(function (d) { return [d.w, fn(d.t) + ' / ' + fn(d.n), d.r]; }), col) +
      '<p class="context">Share of resolved complaints that ended in a summons, from <strong>' + pc(mx) + ' in ' + hi.w + '</strong> down to <strong>' + pc(mn) + ' in ' + lo.w + '</strong>' + (rs.every(function (r) { return r < 0.5; }) ? ': fewer than half in every ward' : '') + '. ' + (wr[1] ? 'Wards come from each complaint\'s block; ' + fn(wr[1]) + ' complaints on blocks that couldn\'t be placed in one ward are left out.' : '') + ' <span style="color:var(--concrete)">(Bars show summonses / complaints.)</span></p>', agg(a, b).n];
  };
  R.wardbars = function (a, b) {
    var wr = wardRates(a, b), ws = wr[0].sort(function (x, y) { return y.r - x.r; }); if (!ws.length) return [empty(), 0];
    var under = ws.filter(function (d) { return d.r < 0.5; }).length;
    var sub = under === ws.length ? 'Across all six wards, fewer than half of complaints end in a summons.' : under >= ws.length / 2 ? 'In most wards, fewer than half of complaints end in a summons.' : 'In most wards, at least half of complaints end in a summons.';
    return [kick('Summons rate by ward') + '<p class="subhead" style="max-width:28ch;margin-top:0">' + sub + '</p>' + bars(ws.map(function (d) { return [d.w, fn(d.t) + ' / ' + fn(d.n), d.r]; })) +
      '<p class="context">From ' + pc(ws[0].r) + ' in ' + ws[0].w + ' down to ' + pc(ws[ws.length - 1].r) + ' in ' + ws[ws.length - 1].w + '. <span style="color:var(--concrete)">(' + fn(wr[1]) + ' complaints whose block couldn\'t be placed in a ward are left out.)</span></p>', agg(a, b).n];
  };
  R.hotspot = function (a, b, el) {
    var tot = agg(a, b).n; if (!tot) return [empty(), 0];
    var HB = W.hot || [800, 50, 50], thr = Math.max(HB[1], Math.round(HB[0] * tot / W.N / HB[2]) * HB[2]);
    var hot = [];
    W.cells.forEach(function (c) { var n = 0, t = 0; yrs(a, b).forEach(function (y) { var v = c.y[String(y)]; if (v) { if (IN !== '1') { n += v[0]; t += v[1]; } if (IN !== '0') { n += v[2]; t += v[3]; } } }); if (n >= thr) hot.push({ c: c, n: n, t: t, r: t / n }); });
    if (!hot.length) return [empty('No block cluster reaches the threshold in these years.'), tot];
    hot.sort(function (x, y) { return y.n - x.n; });
    var maxn = hot[0].n, K = 23 / Math.sqrt(maxn), N = hot.length, bx = [], by = [], ox = [], oy = [], rr = [], GAP = 2;
    hot.forEach(function (h, i) { bx[i] = ox[i] = h.c.x; by[i] = oy[i] = h.c.y0; rr[i] = K * Math.sqrt(h.n); });
    function push() {
      var mv = false;
      for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) {
        var dx = bx[j] - bx[i], dy = by[j] - by[i], d = Math.hypot(dx, dy) || 0.3, md = rr[i] + rr[j] + GAP;
        if (d < md) { var u = (md - d) / 2, ux = dx / d, uy = dy / d; bx[i] -= ux * u; by[i] -= uy * u; bx[j] += ux * u; by[j] += uy * u; mv = true; }
      }
      return mv;
    }
    for (var it = 0; it < 500; it++) { push(); for (var k = 0; k < N; k++) { bx[k] += (ox[k] - bx[k]) * 0.045; by[k] += (oy[k] - by[k]) * 0.045; } }
    for (it = 0; it < 300; it++) { if (!push()) break; }
    var base = '';
    Object.keys(W.ward_paths).forEach(function (L) { base += '<path d="' + W.ward_paths[L] + '" fill="#26292B" stroke="#454A4D" stroke-width="1.5"/><text x="' + W.ward_cent[L][0] + '" y="' + W.ward_cent[L][1] + '" text-anchor="middle" font-family="Anton,sans-serif" font-size="30" fill="#3D4245">' + L + '</text>'; });
    var bub = '';
    hot.map(function (h, i) { return i; }).sort(function (x, y) { return rr[y] - rr[x]; }).forEach(function (i) {
      var h = hot[i], more = h.c.nb > 1 ? ' and ' + (h.c.nb - 1) + ' nearby block' + (h.c.nb > 2 ? 's' : '') : '';
      bub += '<circle class="hb" tabindex="0" role="button" aria-label="' + esc(h.c.name + more + ': ' + Math.round(h.r * 100) + '% of ' + fn(h.n) + ' complaints ended in a summons') + '" data-name="' + esc(h.c.name) + '" data-more="' + esc(more) + '" data-n="' + h.n + '" data-t="' + h.t + '" cx="' + bx[i].toFixed(1) + '" cy="' + by[i].toFixed(1) + '" r="' + rr[i].toFixed(1) + '" fill="' + ryg(h.r) + '" fill-opacity="0.95" stroke="#F4F1E8" stroke-width="1.5"/>';
    });
    var svg = '<svg viewBox="0 0 ' + W.view[0] + ' ' + W.view[1] + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="Complaint hotspots sized by volume and colored by summons rate">' + base + bub + '</svg>';
    var lr = [thr, Math.round(maxn / 2 / 50) * 50 || thr, Math.round(maxn / 100) * 100 || maxn].filter(function (v, i, s) { return s.indexOf(v) === i && v <= maxn * 1.05; }).sort(function (x, y) { return x - y; });
    var lrad = lr.map(function (v) { return K * Math.sqrt(v); }), B = 2 * lrad[lrad.length - 1] + 16, cx0 = lrad[lrad.length - 1] + 2, Hl = B + 6, lg = '';
    lrad.forEach(function (r) { lg += '<circle cx="' + cx0.toFixed(1) + '" cy="' + (B - r).toFixed(1) + '" r="' + r.toFixed(1) + '" fill="none" stroke="#9598A0" stroke-width="1.3"/>'; });
    lr.forEach(function (v, i) { var y = B - 2 * lrad[i]; lg += i === lr.length - 1 ? '<text x="' + cx0.toFixed(1) + '" y="' + (y - 3).toFixed(1) + '" text-anchor="middle" font-family="Inter" font-size="11" fill="#9598A0">' + fn(v) + '</text>' : '<text x="' + (cx0 + lrad[lrad.length - 1] + 10).toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" font-family="Inter" font-size="11" fill="#9598A0">' + fn(v) + (i === 0 ? ' complaints' : '') + '</text>'; });
    var slg = '<svg viewBox="0 0 180 ' + Hl.toFixed(0) + '" style="height:' + Hl.toFixed(0) + 'px;width:auto">' + lg + '</svg>';
    var nlow = hot.filter(function (h) { return h.r < 0.3; }).length, big = hot[0];
    var ctx = 'Each bubble groups the blocks in a ~' + W.grid_m + ' m area with ' + fn(thr) + ' or more resolved complaints in these years (' + N + ' clusters, ' + fn(hot.reduce(function (s, h) { return s + h.n; }, 0)) + ' complaints). Size shows how often it\'s reported; color shows how often those complaints end in a summons (red = rarely, green = often). <strong>Tap or hover over a bubble</strong> to see its blocks and numbers. ' + nlow + ' cluster' + (nlow === 1 ? ' is' : 's are') + ' ticketed less than 30% of the time. The biggest, around ' + esc(big.c.name) + ', drew <strong>' + fn(big.n) + ' complaints</strong> and ' + pc(big.r, 0) + ' ended in a summons.';
    return [kick('Complaint hotspots vs. enforcement') + '<p class="subhead" style="max-width:30ch;margin-top:0">' + (nlow ? 'Some of the most-complained-about corners are rarely ticketed.' : 'Where complaints cluster, and how often they end in a summons.') + '</p>' +
      '<div class="hb-wrap" style="margin:20px 0 6px;position:relative">' + svg + '<div class="hb-tip" role="status" aria-live="polite" hidden></div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:26px;align-items:flex-end;margin:8px 2px 0"><div><div style="font-size:13px;color:var(--concrete);margin-bottom:4px">Bubble size = complaints</div>' + slg + '</div><div style="flex:1;min-width:220px"><div style="font-size:13px;color:var(--concrete);margin-bottom:6px">Color = share ending in a summons</div><div style="display:flex;align-items:center;gap:12px"><span style="font-size:12px;color:var(--concrete)">20% or less</span><span style="flex:1;height:12px;border-radius:6px;background:linear-gradient(90deg,#E23A2E,#F2B705,#3FB65E)"></span><span style="font-size:12px;color:var(--concrete)">60%+</span></div></div></div>' +
      '<p class="context" style="margin-top:16px">' + ctx + '</p>', tot, function () { wireTips(el); }];
  };
  var STOP = '<svg viewBox="0 0 64 64" width="66" height="66" fill="none" aria-hidden="true"><line x1="26" y1="6" x2="38" y2="6" stroke="#F2B705" stroke-width="3.2" stroke-linecap="round"/><line x1="32" y1="6" x2="32" y2="12" stroke="#F2B705" stroke-width="3.2" stroke-linecap="round"/><line x1="50" y1="14" x2="54" y2="10" stroke="#F2B705" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="36" r="22" stroke="#F2B705" stroke-width="3.2"/><line x1="32" y1="36" x2="32" y2="22" stroke="#F2B705" stroke-width="3.2" stroke-linecap="round"/><line x1="32" y1="36" x2="43" y2="40" stroke="#F4F1E8" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="36" r="2.6" fill="#F4F1E8"/></svg>';
  R.time = function (a, b) {
    var h = sumHist(W.hist_tk, a, b), n = hTotal(h); if (!n) return [empty('No summonses in the selected years.'), agg(a, b).n];
    var md = hMedian(h), w30 = hBelow(h, 30) / n, w60 = hBelow(h, 60) / n, w120 = hBelow(h, 120) / n, rate = agg(a, b);
    return [kick('Time to respond') + '<div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap">' + STOP + '<p class="stat" style="font-size:clamp(80px,15vw,160px)">' + Math.round(md) + '<span style="font-family:Inter;font-weight:800;font-size:.28em"> min</span></p></div>' +
      '<p class="subhead">is the median time to write a summons, from the moment a complaint comes in.</p>' +
      '<p class="context">When the city issues a summons, it moves fast: <strong>' + pc(w30, 0) + ' within 30 minutes</strong>, <strong>' + pc(w60, 0) + ' within an hour</strong>, <strong>' + pc(w120, 0) + ' within two</strong>. ' + (rate.t / rate.n < 0.5 ? 'Speed isn\'t the constraint, yet fewer than half of complaints end in one.' : 'About half of complaints end in one.') + '</p>', rate.n];
  };
  R.timedist = function (a, b) {
    var h = sumHist(W.hist_any, a, b), tot = agg(a, b).n; if (!tot) return [empty(), 0];
    var unk = 0; yrs(a, b).forEach(function (y) { unk += W.unknown_close[String(y)] ? sumIn(W.unknown_close[String(y)]) : 0; });
    var c30 = hBelow(h, 30), c60 = hBelow(h, 60), c120 = hBelow(h, 120), c360 = hBelow(h, 360), all = hTotal(h);
    var bins = [['≤30m', c30], ['30–60m', c60 - c30], ['1–2h', c120 - c60], ['2–6h', c360 - c120], ['6+ hr', all - c360], ['UNK', unk]];
    var Wd = 720, Hd = 400, padL = 46, padR = 18, padT = 26, plotH = 300, base = padT + plotH, plotW = Wd - padL - padR, sc = plotH / 60, slot = plotW / 6, bw = slot * 0.6, q = [];
    [0, 10, 20, 30, 40, 50, 60].forEach(function (gy) { var y = base - gy * sc; q.push('<line x1="' + padL + '" y1="' + y + '" x2="' + (Wd - padR) + '" y2="' + y + '" stroke="#3A3E41" stroke-width="1"/><text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-family="Inter" font-size="12" fill="#9598A0">' + gy + '%</text>'); });
    var dn = all + unk;
    bins.forEach(function (bn, i) {
      var r = bn[1] / dn, x = padL + i * slot + (slot - bw) / 2, hh = Math.max(Math.min(r, 0.6) * 100 * sc, 0.6), y = base - hh, u = bn[0] === 'UNK';
      q.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="3" fill="' + (u ? '#6f7479' : '#F2B705') + '"/><text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 7).toFixed(1) + '" text-anchor="middle" font-family="Anton,sans-serif" font-size="18" fill="#F4F1E8">' + pc(r) + '</text>');
      q.push(u ? '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (base + 20) + '" text-anchor="middle" font-family="Inter" font-size="13" fill="#9598A0"><tspan x="' + (x + bw / 2).toFixed(1) + '">Closing time</tspan><tspan x="' + (x + bw / 2).toFixed(1) + '" dy="15">unknown</tspan></text>' : '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (base + 20) + '" text-anchor="middle" font-family="Inter" font-size="13" fill="#9598A0">' + bn[0] + '</text>');
    });
    q.push('<line x1="' + padL + '" y1="' + base + '" x2="' + (Wd - padR) + '" y2="' + base + '" stroke="#5A5F62" stroke-width="1.5"/><text x="' + padL + '" y="' + (base + 60) + '" font-family="Inter" font-size="12.5" fill="#9598A0">Time from complaint received to its closing</text>');
    var w2 = c120 / dn, md = hMedian(h);
    return [kick('Time from complaint to a response') + '<p class="subhead" style="max-width:30ch;margin-top:0">' + (w2 >= 0.5 ? 'Most complaints are closed within two hours, whatever the outcome.' : 'Most complaints take more than two hours to close.') + '</p>' +
      '<div style="margin:22px 0 6px"><svg viewBox="0 0 ' + Wd + ' ' + Hd + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="Time from complaint to closing">' + q.join('') + '</svg></div>' +
      '<p class="context">Across ' + fn(tot) + ' resolved complaints: <strong>' + pc(w2, 0) + ' were closed within two hours</strong>, and the median wait was ' + (md == null ? '—' : Math.round(md)) + ' minutes. Closing time is unknown for ' + pc(unk / dn) + ': complaints the city closed in a later batch under an older timestamp, or whose outcome was lost.</p>', tot];
  };
  R.trend = function (a, b) {
    var ys = yrs(Math.max(a, 2018), b); if (ys.length < 2) return [empty('Pick at least two years (2018 or later) to see a trend.'), agg(a, b).n];
    var DAY = HR === 'day' && W.x_trend_day;
    var ag = function (y) { if (!DAY) return agg(y, y); var v = W.x_trend_day[String(y)]; if (!v) return { n: 0, t: 0, f: 0, r: 0 }; v = sumIn(v); return { n: v[0], t: v[1], f: v[2], r: v[3] }; };
    ys = ys.filter(function (y) { return ag(y).n > 0; }); if (ys.length < 2) return [empty('Pick at least two years (2018 or later) to see a trend.'), 0];
    var d = ys.map(function (y) { var o = ag(y); return { y: y, r: o.t / o.n, f: o.f / o.n, rf: o.r / o.n }; });
    var Wt = 760, Ht = 410, pl = 48, pr = 20, pt = 24, pb = 54, pw = Wt - pl - pr, ph = Ht - pt - pb, bs = pt + ph, ym = 0.7;
    var PX = function (i) { return pl + i * (pw / (d.length - 1)); }, PY = function (v) { return bs - v * (ph / ym); }, tp = [];
    [0, 0.2, 0.4, 0.6].forEach(function (g) { tp.push('<line x1="' + pl + '" y1="' + PY(g).toFixed(1) + '" x2="' + (Wt - pr) + '" y2="' + PY(g).toFixed(1) + '" stroke="#3A3E41" stroke-width="1"/><text x="' + (pl - 8) + '" y="' + (PY(g) + 4).toFixed(1) + '" text-anchor="end" font-family="Inter" font-size="12" fill="#9598A0">' + Math.round(g * 100) + '%</text>'); });
    d.forEach(function (r, i) { tp.push('<text x="' + PX(i).toFixed(1) + '" y="' + (bs + 20) + '" text-anchor="middle" font-family="Inter" font-size="12" fill="#9598A0">' + r.y + (r.y === Y1 ? '*' : '') + '</text>'); });
    function ln(k, col, wd, rad) { return '<polyline points="' + d.map(function (r, i) { return PX(i).toFixed(1) + ',' + PY(r[k]).toFixed(1); }).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="' + wd + '" stroke-linejoin="round"/>' + d.map(function (r, i) { return '<circle cx="' + PX(i).toFixed(1) + '" cy="' + PY(r[k]).toFixed(1) + '" r="' + rad + '" fill="' + col + '" stroke="#1B1D1E" stroke-width="1.2"/>'; }).join(''); }
    tp.push(ln('rf', '#8FA0A8', 2.4, 3), ln('f', '#E07B54', 2.4, 3), ln('r', '#F2B705', 3.6, 4));
    var pk = 0; d.forEach(function (r, i) { if (r.r > d[pk].r) pk = i; });
    tp.push('<text x="' + PX(pk).toFixed(1) + '" y="' + (PY(d[pk].r) - 12).toFixed(1) + '" text-anchor="middle" font-family="Anton,sans-serif" font-size="16" fill="#F2B705">' + pc(d[pk].r, 0) + '</text>');
    if (pk !== d.length - 1) tp.push('<text x="' + PX(d.length - 1).toFixed(1) + '" y="' + (PY(d[d.length - 1].r) - 12).toFixed(1) + '" text-anchor="middle" font-family="Anton,sans-serif" font-size="16" fill="#F2B705">' + pc(d[d.length - 1].r, 0) + '</text>');
    var leg = function (c, l) { return '<span style="display:inline-flex;align-items:center;gap:7px;font-size:13px;color:var(--concrete)"><span style="width:22px;height:4px;border-radius:2px;background:' + c + ';display:inline-block"></span>' + l + '</span>'; };
    var pre = d.filter(function (r) { return r.y <= 2023; }), post = d.filter(function (r) { return r.y >= 2024; });
    var sub, ctx;
    if (DAY && pre.length >= 2 && post.length >= 1) {
      var dmin = Math.min.apply(null, pre.map(function (r) { return r.r; })), dmax = Math.max.apply(null, pre.map(function (r) { return r.r; }));
      sub = 'With nights and Sundays removed, the summons rate on complaints filed during the day.';
      ctx = 'Only complaints filed ' + DAYDEF + '. From ' + pre[0].y + ' through 2023 the daytime summons rate stayed between <strong>' + pc(dmin, 0) + ' and ' + pc(dmax, 0) + '</strong>; since then it was ' + post.map(function (r) { return '<strong>' + pc(r.r, 0) + '</strong> ' + (r.y === Y1 ? 'so far in ' + r.y : 'in ' + r.y); }).join(', ') + '. Much of the overall drop since 2023 comes from Sundays and overnight, where tickets nearly stopped.';
    } else if (DAY) { sub = 'Daytime complaints only, ' + yearsText(d[0].y, d[d.length - 1].y) + '.'; ctx = 'Only complaints filed ' + DAYDEF + '. The summons rate ranged from ' + pc(Math.min.apply(null, d.map(function (r) { return r.r; })), 0) + ' to ' + pc(Math.max.apply(null, d.map(function (r) { return r.r; })), 0) + ' across these years.';
    } else if (pre.length >= 2 && post.length >= 1) {
      var pmin = Math.min.apply(null, pre.map(function (r) { return r.r; })), pmax = Math.max.apply(null, pre.map(function (r) { return r.r; })), last = d[d.length - 1];
      sub = 'The summons rate held near half for years, then dropped in 2024.';
      ctx = 'From ' + pre[0].y + ' through 2023 the summons rate stayed between <strong>' + pc(pmin, 0) + ' and ' + pc(pmax, 0) + '</strong>. It fell to ' + pc(post[0].r, 0) + ' in 2024' + (last.y > 2024 ? ' and <strong>' + pc(last.r, 0) + (last.y === Y1 ? ' so far in ' + Y1 : ' in ' + last.y) + '</strong>' : '') + '.';
    } else { sub = 'Outcomes by year, ' + yearsText(d[0].y, d[d.length - 1].y) + '.'; ctx = 'The summons rate ranged from ' + pc(Math.min.apply(null, d.map(function (r) { return r.r; })), 0) + ' to ' + pc(Math.max.apply(null, d.map(function (r) { return r.r; })), 0) + ' across these years.'; }
    if (d[d.length - 1].y === Y1) ctx += ' <span style="color:var(--concrete)">(*' + Y1 + ' runs through ' + W.last_month + '.)</span>';
    return [kick('Enforcement over time') + '<p class="subhead" style="max-width:28ch;margin-top:0">' + sub + '</p><div style="margin:20px 0 6px"><svg viewBox="0 0 ' + Wt + ' ' + Ht + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="Outcome rates by year">' + tp.join('') + '</svg></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:20px;margin:10px 2px 0">' + leg('#F2B705', 'Summons') + leg('#E07B54', 'Failure to arrive on time') + leg('#8FA0A8', 'Refusing (report / warning / not illegal)') + '</div><p class="context" style="margin-top:16px">' + ctx + '</p>' + (DAY ? '' : relabelSplit('Failure to arrive on time', 'Refusing')), d.reduce(function (s, r) { return s + ag(r.y).n; }, 0), null, yearsText(d[0].y, d[d.length - 1].y)];
  };
  function relabel(a, b, k) {  // k: 1 overnight, 2 Sunday, from W.x_report; returns note text for years 2025+ in range
    var n = 0, rt = 0, rq = 0, ys = yrs(2025, Y1);  // always the 2025-on figures, whatever years are selected
    ys.forEach(function (y) { var v = W.x_report && W.x_report[String(y)]; if (!v) return; v = sumIn(v)[k]; n += v[0]; rt += v[1]; rq += v[3]; });
    if (!n) return '';
    var what = k === 2 ? 'Sunday complaints' : 'complaints filed 10 PM–5 AM';
    if (n < 30) return ' <span style="display:block;margin-top:12px">A note on the city\'s records: since 2025, most ' + what + ' have been closed as “condition confirmed, report taken,” usually the next morning, under a minute after being assigned. Only ' + fn(n) + ' of them since 2025 were ' + (IN === '1' ? 'phoned in' : 'filed in the app') + ', too few to break down.</span>';
    return ' <span style="display:block;margin-top:12px">A note on the city\'s records: since 2025, <strong>' + pc(rt / n, 0) + '</strong> of ' + what + ' were closed as “condition confirmed, report taken,” ' + (rt && rq / rt >= 0.5 ? 'most of them the next morning, under a minute after being assigned' : 'a code that ends without a ticket') + '. That code says an officer found the violation, but the timing suggests no one was sent to look.' + (k === 2 ? ' In 2024 the same Monday-morning closings were mostly logged as “gone on arrival.”' : '') + ' Either way, no ticket, which is all this card counts.' + (k === 2 ? ' Officers\' own notes on these closures, visible to the residents who filed them, say it plainly: <strong>“sorry dont work Sunday or Overnight.”</strong>' : ' Officers\' own notes on these closures, visible to the residents who filed them, say it plainly: <strong>“Sorry We dont work overnight.”</strong>') + '</span>';
  }
  var SHORT = { 'Car blocking my driveway': 'Driveway blocked', 'Car blocking driveway': 'Driveway blocked', 'Blocked fire hydrant': 'Fire hydrant', 'Illegal handicapped parking': 'Handicapped spot', 'Parking in crosswalk': 'Crosswalk', 'Parking without valid permit': 'No permit', 'Other vehicle or traffic problems': 'Other vehicle problem' };
  function shortType(k) { return SHORT[W.types[k]] || W.types[k]; }
  R.wardtypes = function (a, b) {
    var m = {}, city = {}, cn = 0, ct = 0;
    for (var i = 0; i < W.out.length; i++) {
      var r = W.out[i]; if (r[0] < a || r[0] > b || !inOk(r[2])) continue;
      var w = W.wards[r[3]]; if (w === 'Ward unknown') continue;
      var n = r[4] - r[8], t = r[5]; if (!n) continue;  // resolved, outcome known
      if (!m[w]) m[w] = { n: 0, t: 0, ty: {} }; m[w].n += n; m[w].t += t;
      if (!m[w].ty[r[1]]) m[w].ty[r[1]] = { n: 0, t: 0 }; m[w].ty[r[1]].n += n; m[w].ty[r[1]].t += t;
      if (!city[r[1]]) city[r[1]] = { n: 0, t: 0 }; city[r[1]].n += n; city[r[1]].t += t; cn += n; ct += t;
    }
    var ws = Object.keys(m).sort(); if (!ws.length) return [empty(), 0];
    var TOP = 4, panels = '', tops = {};
    ws.forEach(function (w) {
      var d = m[w], ks = Object.keys(d.ty).sort(function (x, y) { return d.ty[y].n - d.ty[x].n; }).slice(0, TOP); tops[w] = ks[0];
      panels += '<div class="wt-p"><div class="wt-h"><span class="wt-w">' + esc(w) + '</span><span class="wt-a" style="color:' + ryg(d.t / d.n) + '">' + pc(d.t / d.n, 0) + ' overall</span></div>';
      ks.forEach(function (k) {
        var x = d.ty[k], sh = x.n / d.n, rt = x.t / x.n;
        panels += '<div class="wt-r"><div class="wt-l"><span class="wt-n">' + esc(shortType(k)) + '</span><span class="wt-rt" style="color:' + ryg(rt) + '">' + (x.n >= 30 ? pc(rt, 0) : '—') + '</span></div><div class="wt-b"><span style="width:' + (sh * 100).toFixed(1) + '%"></span></div><div class="wt-s">' + pc(sh, 0) + ' of complaints · ' + fn(x.n) + '</div></div>';
      });
      panels += '</div>';
    });
    // does the ward's mix or its same-type rates explain the gap to the city rate?
    var cr = ct / cn, stat = ws.map(function (w) {
      var d = m[w], exp = 0; Object.keys(d.ty).forEach(function (k) { exp += (d.ty[k].n / d.n) * (city[k].t / city[k].n); });
      return { w: w, r: d.t / d.n, exp: exp };
    });
    var lo = stat.slice().sort(function (x, y) { return x.r - y.r; })[0];
    var topCounts = {}; ws.forEach(function (w) { topCounts[tops[w]] = (topCounts[tops[w]] || 0) + 1; });
    var common = Object.keys(topCounts).sort(function (x, y) { return topCounts[y] - topCounts[x]; })[0];
    var odd = ws.filter(function (w) { return tops[w] !== common; });
    var sub = odd.length && odd.length < ws.length / 2 ? '“' + shortType(+common) + '” is the top complaint in ' + (ws.length - odd.length) + ' of ' + ws.length + ' wards. ' + odd.join(' and ') + (odd.length > 1 ? ' are' : ' is') + ' different.' : 'What each ward complains about most, and how often it ends in a ticket.';
    var ctx = '';
    var gap = cr - lo.r;
    if (gap >= 0.03) {
      var mix = cr - lo.exp, same = lo.exp - lo.r, mixShare = mix / gap;
      ctx += lo.w + ' has the lowest summons rate, ' + pc(lo.r, 0) + ' against ' + pc(cr, 0) + ' citywide. ';
      ctx += (mixShare >= 0.65 ? 'Most of that gap is its <strong>mix of complaints</strong>: it gets more of the types that are ticketed less everywhere.' : mixShare >= 0.35 ? 'About <strong>half</strong> of that gap is its mix of complaints, more of the types ticketed less everywhere. The rest is <strong>lower rates for the same complaint</strong>.' : 'Its mix of complaints explains little of that gap; mostly it gets <strong>lower rates for the same complaint</strong>.');
      var worst = Object.keys(m[lo.w].ty).filter(function (k) { return m[lo.w].ty[k].n >= 100 && city[k].n >= 300; }).map(function (k) { var x = m[lo.w].ty[k], on = city[k].n - x.n, ot = city[k].t - x.t; return [k, x.t / x.n, on ? ot / on : 0]; }).sort(function (x, y) { return (x[1] - x[2]) - (y[1] - y[2]); })[0];
      if (worst && worst[2] - worst[1] >= 0.05) ctx += ' Biggest same-type gap: ' + esc(shortType(+worst[0]).toLowerCase()) + ', <strong>' + pc(worst[1], 0) + '</strong> vs ' + pc(worst[2], 0) + ' in the other wards.';
    } else ctx += 'Summons rates for the same complaint type are similar from ward to ward.';
    ctx += ' <span style="color:var(--concrete)">(Top ' + TOP + ' complaint types per ward; rates are the share ending in a summons.)</span>';
    return [kick('What each ward reports') + '<p class="subhead" style="max-width:30ch;margin-top:0">' + sub + '</p><div class="wt-grid">' + panels + '</div><p class="context" style="margin-top:20px">' + ctx + '</p>', agg(a, b).n];
  };
  var NOUN = { 'No permit': 'permit', 'Driveway blocked': 'blocked-driveway', 'Fire hydrant': 'hydrant', 'Handicapped spot': 'handicapped-spot', 'Crosswalk': 'crosswalk', 'Other illegal parking': '“other illegal parking”' };
  function noun(k) { var s = shortType(k); return NOUN[s] || s.toLowerCase(); }
  R.typewards = function (a, b) {
    var m = {}, tn = 0;
    for (var i = 0; i < W.out.length; i++) {
      var r = W.out[i]; if (r[0] < a || r[0] > b || !inOk(r[2])) continue;
      var w = W.wards[r[3]]; if (w === 'Ward unknown') continue;
      var n = r[4] - r[8], t = r[5]; if (!n) continue;
      if (!m[r[1]]) m[r[1]] = { n: 0, t: 0, wd: {} }; m[r[1]].n += n; m[r[1]].t += t; tn += n;
      if (!m[r[1]].wd[w]) m[r[1]].wd[w] = { n: 0, t: 0 }; m[r[1]].wd[w].n += n; m[r[1]].wd[w].t += t;
    }
    var ks = Object.keys(m).sort(function (x, y) { return m[y].n - m[x].n; }).slice(0, 6); if (!ks.length) return [empty(), 0];
    var panels = '', spread = [], conc = [];
    ks.forEach(function (k) {
      var d = m[k], ws = Object.keys(d.wd).sort(function (x, y) { return d.wd[y].n - d.wd[x].n; });
      panels += '<div class="wt-p"><div class="wt-h"><span class="wt-w" style="font-size:19px">' + esc(shortType(+k)) + '</span><span class="wt-a" style="color:' + ryg(d.t / d.n) + '">' + pc(d.t / d.n, 0) + ' overall</span></div>';
      ws.forEach(function (w) {
        var x = d.wd[w], sh = x.n / d.n, rt = x.t / x.n;
        panels += '<div class="wt-r"><div class="wt-l"><span class="wt-n">' + esc(w) + '</span><span class="wt-rt" style="color:' + ryg(rt) + '">' + (x.n >= 30 ? pc(rt, 0) : '—') + '</span></div><div class="wt-b"><span style="width:' + (sh * 100).toFixed(1) + '%"></span></div><div class="wt-s">' + pc(sh, 0) + ' of these complaints · ' + fn(x.n) + '</div></div>';
      });
      panels += '</div>';
      var ok = ws.filter(function (w) { return d.wd[w].n >= 100; }).map(function (w) { return [w, d.wd[w].t / d.wd[w].n]; }).sort(function (x, y) { return y[1] - x[1]; });
      if (ok.length >= 3) spread.push([k, ok[0], ok[ok.length - 1], ok[0][1] - ok[ok.length - 1][1]]);
      conc.push([k, ws[0], d.wd[ws[0]].n / d.n]);
    });
    spread.sort(function (x, y) { return y[3] - x[3]; }); conc.sort(function (x, y) { return y[2] - x[2]; });
    var big = spread[0], sub = big && big[3] >= 0.1 ? 'The same complaint can get very different results by ward. ' + shortType(+big[0]) + ': ' + pc(big[1][1], 0) + ' ticketed in ' + big[1][0] + ', ' + pc(big[2][1], 0) + ' in ' + big[2][0] + '.' : 'For most complaint types, the summons rate is similar from ward to ward.';
    var ctx = 'Where each complaint type comes from, and how often it ends in a summons in each ward. ';
    if (conc[0] && conc[0][2] >= 0.3) ctx += '<strong>' + pc(conc[0][2], 0) + '</strong> of ' + noun(+conc[0][0]) + ' complaints come from ' + conc[0][1] + '. ';
    var narrow = spread.filter(function (s) { return s[3] < 0.08; }).map(function (s) { return noun(+s[0]); });
    if (narrow.length) ctx += 'Rates stay within a few points across wards for ' + narrow.join(', ').replace(/, ([^,]*)$/, ' and $1') + ' complaints. ';
    ctx += '<span style="color:var(--concrete)">(Six most-reported types; wards with fewer than 30 complaints of a type show a dash.)</span>';
    return [kick('Each complaint type, ward by ward') + '<p class="subhead" style="max-width:30ch;margin-top:0">' + sub + '</p><div class="wt-grid">' + panels + '</div><p class="context" style="margin-top:20px">' + ctx + '</p>', agg(a, b).n];
  };
  R.nbhd = function (a, b, el) {
    var view = el.getAttribute('data-view') || 'rate';
    var tsel = el.querySelector('.yf-td'), TD = tsel && tsel.value !== 'all' && W.x_nbt ? tsel.value : null, TDL = TD ? tsel.options[tsel.selectedIndex].textContent : '';
    var g = {}, tot = 0;
    (TD ? W.x_nbt[TD] : W.nb_out).forEach(function (r) { if (r[0] < a || r[0] > b || !inOk(r[1])) return; if (!g[r[2]]) g[r[2]] = { n: 0, t: 0 }; g[r[2]].n += r[3]; g[r[2]].t += r[4]; tot += r[3]; });
    if (!tot) return [empty(), 0];
    var unp = 0; yrs(a, b).forEach(function (y) { var v = (TD ? W.x_nbt_unp[TD] : W.nb_unplaced)[String(y)]; if (v) unp += IN === 'all' ? v[0] + v[1] : v[+IN]; });
    // resident-years in the selected range: population interpolated 2020 -> mid-2026, partial years weighted by coverage
    var py = function (i) { var p = W.nb_pop[i], s = 0; yrs(a, b).forEach(function (y) { var f = W.yr_frac[String(y)] || 0, k = Math.max(0, Math.min(1, (y - 2020) / 6)); s += f * (p[0] + (p[1] - p[0]) * k); }); return s; };
    var nyears = yrs(a, b).reduce(function (s, y) { return s + (W.yr_frac[String(y)] || 0); }, 0);
    var MIN = TD ? 50 : 150, POPMIN = 1000, LMIN = Math.max(TD ? 100 : 150, Math.round(tot * 0.003 / 50) * 50), all = [];
    W.nb_names.forEach(function (nm, i) {
      var d = g[i] || { n: 0, t: 0 }, ry = py(i), pop = W.nb_pop[i];
      all.push({ i: i, nm: nm, n: d.n, t: d.t, r: d.n ? d.t / d.n : 0, pc: ry ? d.t / ry * 1000 : 0, pop: pop[1],
        ok: view === 'rate' ? d.n >= MIN : pop[1] >= POPMIN && d.n > 0,
        list: view === 'rate' ? d.n >= LMIN : pop[1] >= POPMIN && d.n >= MIN });
    });
    if (view !== 'rate') view = 'pc';
    var val = function (d) { return view === 'rate' ? d.r : d.pc; };
    var fmt = function (v) { return view === 'rate' ? pc(v, 0) : (v >= 10 ? Math.round(v) : v.toFixed(1)); };
    var scaled = all.filter(function (d) { return d.list; }).map(val), cmn = Math.min.apply(null, scaled), cmx = Math.max.apply(null, scaled);
    var DARK = [58, 62, 65], HOT = [242, 183, 5];
    var colr = function (v) {
      var t = cmx > cmn ? Math.max(0, Math.min(1, (v - cmn) / (cmx - cmn))) : 0.5; return hex(t < 0.5 ? lerp(RED, YEL, t / 0.5) : lerp(YEL, GRN, (t - 0.5) / 0.5));
    };
    var shapes = '';
    all.forEach(function (d) {
      var col = d.ok ? colr(val(d)) : '#3A3E41', big, small, more = W.nb_ward[d.i];
      if (view === 'rate') { big = Math.round(d.r * 100) + '% ticketed'; small = fn(d.t) + ' summonses from ' + fn(d.n) + ' complaints'; if (!d.ok) more = 'Too few complaints to rate · ' + more; }
      else { big = d.ok ? fmt(d.pc) + ' summonses per 1,000 residents a year' : fn(d.t) + ' summonses'; small = d.ok ? fn(d.t) + ' summonses from ' + fn(d.n) + ' complaints · about ' + fn(d.pop) + ' residents (2026)' : (d.pop < POPMIN ? 'Fewer than 1,000 residents, so no per-resident rate' : ''); }
      shapes += '<path class="hb" tabindex="0" role="button" fill-rule="evenodd" aria-label="' + esc(d.nm + ': ' + big + '. ' + small) + '" data-name="' + esc(d.nm) + '" data-more="' + esc(more) + '" data-n="' + d.n + '" data-t="' + d.t + '" data-big="' + esc(big) + '" data-small="' + esc(small) + '" d="' + W.nb_paths[d.i] + '" fill="' + col + '" stroke="#1B1D1E" stroke-width="1.2"/>';
    });
    var seam = ''; all.forEach(function (d) { if (W.nb_seams[d.i]) seam += '<clipPath id="nbs' + d.i + '"><path d="' + W.nb_paths[d.i] + '"/></clipPath><path clip-path="url(#nbs' + d.i + ')" d="' + W.nb_seams[d.i] + '" fill="none" stroke="' + (d.ok ? colr(val(d)) : '#3A3E41') + '" stroke-width="2.6" pointer-events="none"/>'; });
    var wl = '<defs><clipPath id="nb-land">' + W.nb_paths.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</clipPath></defs><g clip-path="url(#nb-land)" pointer-events="none">'; Object.keys(W.ward_paths).forEach(function (L) { wl += '<path d="' + W.ward_paths[L] + '" fill="none" stroke="#F4F1E8" stroke-opacity=".7" stroke-width="2.4" stroke-dasharray="7 5"/>'; }); wl += '</g>';
    var svg = '<svg viewBox="0 0 ' + W.view[0] + ' ' + W.view[1] + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="Jersey City neighborhoods shaded by ' + (view === 'rate' ? 'summons rate' : 'summonses per resident') + '">' + shapes + seam + wl + '</svg>';
    var rows = all.filter(function (d) { return d.list; }).sort(function (x, y) { return val(x) - val(y); });
    var lo = rows.slice(0, 5), hi = rows.slice(-5).reverse();
    var list = function (arr, ttl) { return '<div style="flex:1;min-width:240px"><div style="font-size:13px;color:var(--concrete);margin-bottom:6px">' + ttl + '</div>' + arr.map(function (d) { return '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid var(--hairline);font-size:15px"><span style="font-weight:700">' + esc(d.nm) + (' <span style="font-weight:400;font-size:12px;color:var(--concrete)">' + fn(d.n) + ' cmpl.</span>') + '</span><span style="font-family:Anton,Inter,sans-serif;font-size:18px;color:' + colr(val(d)) + '">' + fmt(val(d)) + '</span></div>'; }).join('') + '</div>'; };
    var first = rows[0], last = rows[rows.length - 1], sub, ctx, lists, scale;
    var BTN = [['rate', 'Summons rate'], ['pc', 'Summonses per 1,000 residents']];
    var tog = '<div class="nb-tog" role="group" aria-label="What the map shows">' + BTN.map(function (x) { return '<button type="button" data-v="' + x[0] + '" aria-pressed="' + (view === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (view === 'rate') {
      var wr = (TD ? [] : wardRates(a, b)[0]).map(function (d) { return d.r; }), wspread = wr.length ? Math.max.apply(null, wr) - Math.min.apply(null, wr) : 0, spread = rows.length > 1 ? last.r - first.r : 0;
      sub = rows.length > 1 ? (!TD && spread > wspread + 0.08 ? 'Ward averages hide a much wider spread: from ' + pc(first.r, 0) + ' in ' + first.nm + ' to ' + pc(last.r, 0) + ' in ' + last.nm + '.' : 'Summons rates run from ' + pc(first.r, 0) + ' in ' + first.nm + ' to ' + pc(last.r, 0) + ' in ' + last.nm + '.') : 'Summons rate by neighborhood.';
      ctx = 'Share of resolved complaints that ended in a summons' + (wr.length ? '. Across wards the gap is ' + Math.round(wspread * 100) + ' points; across neighborhoods it\'s <strong>' + Math.round(spread * 100) + '</strong>' : '') + '. Grey neighborhoods have fewer than ' + MIN + ' complaints in these years; the lists and headline use neighborhoods with at least ' + fn(LMIN) + '.';
      lists = list(lo, 'Least ticketed') + list(hi, 'Most ticketed');
      scale = 'linear-gradient(90deg,#E23A2E,#F2B705,#3FB65E)';
    } else {
      var cityPop = 0, cityT = 0; all.forEach(function (d) { cityT += d.t; cityPop += py(d.i); });
      var cp = cityT / cityPop * 1000;
      sub = rows.length > 1 ? 'Per resident, ' + last.nm + ' gets the most tickets from complaints: ' + fmt(last.pc) + ' summonses per 1,000 residents a year, against ' + fmt(cp) + ' citywide.' : 'Summonses per 1,000 residents a year.';
      ctx = 'Summonses written in response to complaints, per 1,000 residents per year' + (nyears < 1.5 ? '' : ', averaged across the selected years') + '. This mixes two things: how much people complain and how often complaints get ticketed. Population is the 2020 Census count, moving in a straight line to the mid-2026 estimate (2017–2019 use the 2020 count). Grey neighborhoods have fewer than ' + fn(POPMIN) + ' residents, where a per-resident rate isn\'t meaningful; the lists also need ' + MIN + '+ complaints. Summonses are counted where the car was parked, not where anyone lives, so busy areas with few residents score high.';
      lists = list(hi, 'Most summonses per resident') + list(lo, 'Fewest summonses per resident');
      scale = 'linear-gradient(90deg,#E23A2E,#F2B705,#3FB65E)';
    }
    ctx += ' <strong>Tap or hover over a neighborhood</strong> for its numbers. Dashed lines are ward borders. Complaints are placed by their block\'s location; ' + fn(unp) + ' couldn\'t be placed and are left out.';
    if (TD) sub = 'For complaints filed ' + (TD === 'mid' ? 'between noon and 4 PM' : TD === 'late' ? 'overnight (10 PM–5 AM)' : TDL) + ': ' + sub.charAt(0).toLowerCase() + sub.slice(1);
    var kickT = view === 'rate' ? 'Summons rate by neighborhood' : 'Summonses per resident, by neighborhood';
    return [kick(kickT + (TD ? ', ' + TDL : '')) + tog + '<p class="subhead" style="max-width:30ch;margin-top:14px">' + sub + '</p>' +
      '<div class="hb-wrap" style="margin:20px 0 6px;position:relative">' + svg + '<div class="hb-tip" role="status" aria-live="polite" hidden></div></div>' +
      '<div style="display:flex;align-items:center;gap:14px;margin:4px 2px 0"><span style="font-size:13px;color:var(--concrete)">' + fmt(cmn) + '</span><span style="flex:1;height:12px;border-radius:6px;background:' + scale + '"></span><span style="font-size:13px;color:var(--concrete)">' + fmt(cmx) + (view === 'pc' ? ' per 1,000' : '') + '</span></div><div style="display:flex;flex-wrap:wrap;gap:16px 34px;margin-top:18px">' + lists + '</div>' +
      '<p class="context" style="margin-top:18px">' + ctx + '</p>', tot + unp, function () {
        wireTips(el);
        el.querySelectorAll('.nb-tog button').forEach(function (bt) { bt.addEventListener('click', function () { el.setAttribute('data-view', bt.getAttribute('data-v')); el.querySelector('.yf-from').dispatchEvent(new Event('change')); }); });
      }, yearsText(a, b) + (TD ? ', complaints filed ' + TDL : '')];
  };
  var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  R.sunday = function (a, b) {
    var dd = DAYS.map(function () { return [0, 0, 0, 0, 0]; });
    yrs(a, b).forEach(function (y) { var v = W.dow[String(y)]; if (!v) return; v = sumIn(v); v.forEach(function (r, k) { for (var j = 0; j < 5; j++) dd[k][j] += r[j]; }); });
    var tot = dd.reduce(function (s, r) { return s + r[0]; }, 0); if (!tot) return [empty(), 0];
    var rates = dd.map(function (r) { return r[0] ? r[1] / r[0] : 0; }), meds = DAYS.map(function (x, k) { return hMedian(sumHist(W.dow_hist, a, b, k)); });
    var ms = dd.slice(0, 6).reduce(function (s, r) { return [s[0] + r[0], s[1] + r[1]]; }, [0, 0]), msr = ms[1] / ms[0], sun = dd[6], sr = rates[6], low = sr < 0.6 * msr;
    var minOther = Math.min.apply(null, rates.slice(0, 6)), fifths = Math.floor(minOther * 5);
    var head = sun[1] ? '1 in ' + Math.round(sun[0] / sun[1]) : '0 of ' + fn(sun[0]);
    var sub = low ? 'Sunday complaints that ended in a summons. Every other day, Saturday included, it\'s ' + (fifths >= 2 ? 'more than ' + fifths + ' in 5' : 'at least ' + pc(minOther, 0)) + '.' : 'Sunday complaints that ended in a summons, in line with the rest of the week.';
    var svg = columns(DAYS.map(function (x, k) { return [x, rates[k]]; }), 60, { hot: function (i) { return i === 6 && low; }, sub: dd.map(function (r) { return fn(r[1]) + '/' + fn(r[0]); }), row: meds.map(dur), rowLabel: 'Median time to close a complaint', avg: msr, avgLabel: 'Mon–Sat avg ' + pc(msr), label: 'Summons rate by day of week' });
    var ctx = (low ? 'Sunday complaints wait for Monday: <strong>' + pc(sun[2] / sun[0], 0) + ' were closed Monday between 6 and 10 AM</strong>. ' : '') + 'Sunday complaints in these years include <strong>' + fn(sun[3]) + ' blocked crosswalks and ' + fn(sun[4]) + ' blocked hydrants</strong>. <span style="color:var(--concrete)">(Bars show summonses / complaints.)</span>';
    return [kick('Summons rate by day of the week') + '<p class="stat' + (low ? ' hazard' : '') + '" style="font-size:clamp(64px,11vw,120px)">' + head + '</p><p class="subhead">' + sub + '</p><div style="margin:24px 0 6px">' + svg + '</div><p class="context">' + ctx + '</p>', tot];
  };
  R.sundayyears = function (a, b) {
    var ys = yrs(Math.max(a, 2018), b); if (!ys.length) return [empty('Pick years from 2018 on.'), agg(a, b).n];
    var d = ys.map(function (y) { var v = sumIn(W.dow[String(y)]), ms = v.slice(0, 6).reduce(function (s, r) { return [s[0] + r[0], s[1] + r[1]]; }, [0, 0]); return { y: y, s: v[6][0] ? v[6][1] / v[6][0] : 0, sn: v[6][0], st: v[6][1], m: ms[1] / ms[0], mn: ms[0], mt: ms[1] }; });
    var svg = columns(d.map(function (r) { return [r.y + (r.y === Y1 ? '*' : ''), r.s]; }), 60, { hot: function (i) { return d[i].y >= 2024; }, sub: d.map(function (r) { return fn(r.sn) + ' cmpl.'; }), label: 'Sunday summons rate by year' });
    var pre = d.filter(function (r) { return r.y <= 2023; }), post = d.filter(function (r) { return r.y >= 2024; });
    function pool(arr, k) { var n = 0, t = 0; arr.forEach(function (r) { n += r[k + 'n']; t += r[k + 't']; }); return n ? t / n : 0; }
    var sub, ctx;
    if (pre.length && post.length) {
      sub = 'Sunday enforcement stopped in January 2024.';
      ctx = 'From ' + pre[0].y + ' through 2023, Sunday complaints were ticketed ' + (pool(pre, 's') > pool(pre, 'm') ? '<strong>more</strong> often than' : 'about as often as') + ' weekday ones: ' + pc(pool(pre, 's'), 0) + ' vs ' + pc(pool(pre, 'm'), 0) + ' Monday to Saturday. In January 2024 the Sunday rate fell to ' + pc(W.sun_jan24, 0) + ' in a single month; since then it\'s <strong>' + pc(pool(post, 's'), 0) + '</strong>.';
    } else if (post.length) { sub = 'Sunday summons rate by year, since enforcement stopped in January 2024.'; ctx = 'Sundays: <strong>' + pc(pool(post, 's'), 0) + '</strong> ticketed, vs ' + pc(pool(post, 'm'), 0) + ' Monday to Saturday.'; }
    else { sub = 'Sunday summons rate by year.'; ctx = 'Sundays: ' + pc(pool(pre, 's'), 0) + ' ticketed, vs ' + pc(pool(pre, 'm'), 0) + ' Monday to Saturday.'; }
    ctx += relabel(d[0].y, d[d.length - 1].y, 2);
    if (d[d.length - 1].y === Y1) ctx += ' <span style="color:var(--concrete)">(*' + Y1 + ' runs through ' + W.last_month + '.)</span>';
    var n = d.reduce(function (s, r) { return s + r.sn + r.mn; }, 0);
    return [kick('Sunday summons rate, year by year') + '<p class="subhead" style="max-width:28ch;margin-top:0">' + sub + '</p><div style="margin:22px 0 6px">' + svg + '</div><p class="context">' + ctx + '</p>', n, null, yearsText(d[0].y, d[d.length - 1].y)];
  };
  var BLK = ['5–8 AM', '8–11 AM', '11 AM–2 PM', '2–5 PM', '5–8 PM', '8–10 PM', '10 PM–5 AM'];
  R.hour = function (a, b) {
    var hh = BLK.map(function () { return [0, 0, 0]; });
    yrs(a, b).forEach(function (y) { var v = W.hours[String(y)]; if (!v) return; v = sumIn(v); v.forEach(function (r, k) { for (var j = 0; j < 3; j++) hh[k][j] += r[j]; }); });
    var tot = hh.reduce(function (s, r) { return s + r[0]; }, 0); if (!tot) return [empty(), 0];
    var NB = !!W.no_base, HB = NB ? BLK.map(function () { return 0; }) : W.hours_base[IN === 'all' ? 0 : IN === '0' ? 1 : 2];
    var rates = hh.map(function (r) { return r[0] ? r[1] / r[0] : 0; }), late = 6;
    var isLow = rates[late] === Math.min.apply(null, rates), wasHigh = !NB && HB[late] === Math.max.apply(null, HB), clearly = rates[late] < 0.75 * Math.min.apply(null, rates.slice(0, 6));
    var sub = isLow && clearly && wasHigh ? 'After 10 PM, enforcement fell from the best hours of the day to the worst.' : isLow && clearly ? 'After 10 PM is the least-enforced time of day.' : 'When complaints are filed, and how often they end in a summons.';
    var svg = columns(BLK.map(function (x, k) { return [x, rates[k]]; }), 60, { hot: function (i) { return i === late && isLow && clearly; }, sub: hh.map(function (r) { return fn(r[1]) + '/' + fn(r[0]); }), row: NB ? null : HB.map(function (r) { return 'was ' + pc(r, 0); }), rowLabel: NB ? null : 'Same hours, 2018–2023', label: 'Summons rate by time of day' });
    var ctx = (NB ? 'Complaints filed between 10 PM and 5 AM ended in a summons only' : 'In 2018–2023, complaints filed between 10 PM and 5 AM were ticketed <strong>' + pc(HB[late], 0) + '</strong> of the time' + (wasHigh ? ', more than any other hours' : '') + '. In these years it\'s') + ' <strong>' + pc(rates[late], 0) + '</strong>' + (NB ? ' of the time' : '') + ', and ' + pc(hh[late][2] / hh[late][0], 0) + ' of those complaints were closed the next day. <span style="color:var(--concrete)">(Monday–Saturday; Sundays shown separately.)</span>' + relabel(a, b, 1);
    return [kick('Summons rate by time of day') + '<p class="subhead" style="max-width:28ch;margin-top:0">' + sub + '</p><div style="margin:22px 0 6px">' + svg + '</div><p class="context">' + ctx + '</p>', tot];
  };

  // ---------- tooltips for the bubble map ----------
  function wireTips(card) {
    var wrap = card.querySelector('.hb-wrap'); if (!wrap) return;
    var tip = wrap.querySelector('.hb-tip'), cur = null;
    function show(c) {
      if (cur && cur !== c) cur.classList.remove('on'); cur = c; c.classList.add('on');
      var n = +c.getAttribute('data-n'), t = +c.getAttribute('data-t'), r = n ? t / n : 0;
      tip.replaceChildren();
      var x1 = document.createElement('div'); x1.className = 'hn'; x1.textContent = c.getAttribute('data-name');
      var x2 = document.createElement('div'); x2.className = 'hm'; x2.textContent = (c.getAttribute('data-more') || '').replace(/^ and /, 'and ');
      var x3 = document.createElement('div'); x3.className = 'hr'; x3.style.color = c.getAttribute('fill'); x3.textContent = c.getAttribute('data-big') || Math.round(r * 100) + '% ticketed';
      var x4 = document.createElement('div'); x4.className = 'hs'; x4.textContent = c.getAttribute('data-small') != null ? c.getAttribute('data-small') : fn(t) + ' summonses from ' + fn(n) + ' complaints';
      tip.append(x1); if (x2.textContent) tip.append(x2); tip.append(x3); if (x4.textContent) tip.append(x4); tip.hidden = false;
      var wr = wrap.getBoundingClientRect(), cr = c.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      var x = cr.left - wr.left + cr.width + 8, y = cr.top - wr.top - 8;
      if (x + tw > wr.width) x = cr.left - wr.left - tw - 8;
      if (x < 0) x = Math.max(0, Math.min(wr.width - tw, cr.left - wr.left + cr.width / 2 - tw / 2));
      if (y + th > wr.height) y = wr.height - th; if (y < 0) y = 0;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    }
    function hide() { if (cur) cur.classList.remove('on'); cur = null; tip.hidden = true; }
    wrap.querySelectorAll('.hb').forEach(function (c) {
      c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(c); });
      c.addEventListener('click', function (e) { e.stopPropagation(); show(c); });
      c.addEventListener('focus', function () { show(c); });
      c.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    });
    wrap.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hide(); });
    if (!card._docTip) { card._docTip = true; document.addEventListener('click', function (e) { var w = card.querySelector('.hb-wrap'); if (w && !w.contains(e.target)) { var t = w.querySelector('.hb-tip'), on = w.querySelector('.hb.on'); if (on) on.classList.remove('on'); if (t) t.hidden = true; } }); }
  }

  // ---------- filters ----------
  function opts(sel, val) { sel.replaceChildren(); YRS.forEach(function (y) { var o = document.createElement('option'); o.value = y; o.textContent = y === Y1 ? y + ' (to ' + W.last_month.split(' ')[0] + ')' : y; sel.appendChild(o); }); sel.value = String(val); }
  function xsel(card) { return Array.prototype.slice.call(card.querySelectorAll('.yf-x')); }  // extra per-card selects (ward, days)
  function xreset(card) { xsel(card).forEach(function (x) { x.value = x.getAttribute('data-default'); }); }
  function render(card) {
    var id = card.getAttribute('data-card'), f = card.querySelector('.yf-from'), t = card.querySelector('.yf-to');
    var a = +f.value, b = +t.value; if (a > b) { var x = a; a = b; b = x; f.value = a; t.value = b; }
    var ins = card.querySelector('.yf-in'); IN = (id === 'intake' || !ins) ? 'all' : ins.value;
    var hrs = card.querySelector('.yf-hr'); HR = hrs ? hrs.value : null;
    var res = R[id](a, b, card);
    var inLab = (IN === '0' ? ', app reports only' : IN === '1' ? ', phone reports only' : '') + (HR === 'day' ? ', Mon–Sat 8 AM–8 PM only' : HR === 'all' ? ', all days and hours' : '');
    card.querySelector('.body').innerHTML = res[0];
    card.querySelector('.foot-t').textContent = (res[4] || W.foot || 'Study of Jersey City WOTS vehicle complaint records (OPRA)') + ', ' + (res[3] || yearsText(a, b)) + inLab + '. N=' + fn(res[1]) + '.';
    card.querySelector('.yf-reset').hidden = (String(a) === card.getAttribute('data-from') && String(b) === card.getAttribute('data-to') && IN === 'all' && (!hrs || hrs.value === card.getAttribute('data-hr')) && xsel(card).every(function (x) { return x.value === x.getAttribute('data-default'); }));
    if (res[2]) res[2]();
  }
  var cards = Array.prototype.slice.call(document.querySelectorAll('section.card[data-card]'));
  cards.forEach(function (card) {
    var f = card.querySelector('.yf-from'), t = card.querySelector('.yf-to');
    opts(f, card.getAttribute('data-from')); opts(t, card.getAttribute('data-to'));
    f.addEventListener('change', function () { if (+f.value > +t.value) t.value = f.value; render(card); });
    t.addEventListener('change', function () { if (+t.value < +f.value) f.value = t.value; render(card); });
    var ins = card.querySelector('.yf-in'); if (ins) ins.addEventListener('change', function () { render(card); });
    var hrs = card.querySelector('.yf-hr'); if (hrs) { hrs.value = card.getAttribute('data-hr'); hrs.addEventListener('change', function () { render(card); }); }
    xreset(card); xsel(card).forEach(function (x) { x.addEventListener('change', function () { render(card); }); });
    card.querySelector('.yf-reset').addEventListener('click', function () { xreset(card); f.value = card.getAttribute('data-from'); t.value = card.getAttribute('data-to'); if (ins) ins.value = 'all'; if (hrs) hrs.value = card.getAttribute('data-hr'); render(card); });
    render(card);
  });
  var gf = document.getElementById('gf-from'), gt = document.getElementById('gf-to');
  if (gf && gt) {
    opts(gf, Y0); opts(gt, Y1);
    gf.addEventListener('change', function () { if (+gf.value > +gt.value) gt.value = gf.value; });
    gt.addEventListener('change', function () { if (+gt.value < +gf.value) gf.value = gt.value; });
    document.getElementById('gf-apply').addEventListener('click', function () { var gi = document.getElementById('gf-in'); cards.forEach(function (c) { c.querySelector('.yf-from').value = gf.value; c.querySelector('.yf-to').value = gt.value; var ci = c.querySelector('.yf-in'); if (ci && gi) ci.value = gi.value; render(c); }); });
    document.getElementById('gf-reset').addEventListener('click', function () { var gi = document.getElementById('gf-in'); if (gi) gi.value = 'all'; cards.forEach(function (c) { c.querySelector('.yf-from').value = c.getAttribute('data-from'); c.querySelector('.yf-to').value = c.getAttribute('data-to'); var ci = c.querySelector('.yf-in'); if (ci) ci.value = 'all'; var ch = c.querySelector('.yf-hr'); if (ch) ch.value = c.getAttribute('data-hr'); xreset(c); render(c); }); });
  }
})();
