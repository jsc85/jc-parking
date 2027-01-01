  // ---------- draft cards from the data mining ----------
  function ysFrom(a, b, src) { return yrs(Math.max(a, 2018), b).filter(function (y) { return src[String(y)]; }); }
  function yv(src, y) { return sumIn(src[String(y)]); }
  function legend(items) { return '<div style="display:flex;flex-wrap:wrap;gap:18px;margin:10px 2px 0">' + items.map(function (it) { return '<span style="display:inline-flex;align-items:center;gap:7px;font-size:13px;color:var(--concrete)"><span style="width:22px;height:4px;border-radius:2px;background:' + it[0] + ';display:inline-block"></span>' + esc(it[1]) + '</span>'; }).join('') + '</div>'; }
  // line chart: ys = years, series = [{v:[...], c:color, w:width, tag:bool}], fmt formats values, ymax top of axis
  function yline(ys, series, ymax, fmt, ticks, label) {
    var Wt = 760, Ht = 400, pl = 52, pr = 24, pt = 28, pb = 48, pw = Wt - pl - pr, ph = Ht - pt - pb, bs = pt + ph, q = [];
    var PX = function (i) { return ys.length === 1 ? pl + pw / 2 : pl + i * (pw / (ys.length - 1)); }, PY = function (v) { return bs - Math.min(v, ymax) * (ph / ymax); };
    ticks.forEach(function (g) { q.push('<line x1="' + pl + '" y1="' + PY(g).toFixed(1) + '" x2="' + (Wt - pr) + '" y2="' + PY(g).toFixed(1) + '" stroke="#3A3E41" stroke-width="1"/><text x="' + (pl - 8) + '" y="' + (PY(g) + 4).toFixed(1) + '" text-anchor="end" font-family="Inter" font-size="12" fill="#9598A0">' + fmt(g) + '</text>'); });
    ys.forEach(function (y, i) { q.push('<text x="' + PX(i).toFixed(1) + '" y="' + (bs + 20) + '" text-anchor="middle" font-family="Inter" font-size="12" fill="#9598A0">' + y + (y === Y1 ? '*' : '') + '</text>'); });
    series.forEach(function (s) {
      var pts = s.v.map(function (v, i) { return v == null ? null : [PX(i), PY(v), v]; });
      var seg = pts.filter(Boolean).map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      if (pts.filter(Boolean).length > 1) q.push('<polyline points="' + seg + '" fill="none" stroke="' + s.c + '" stroke-width="' + (s.w || 2.4) + '" stroke-linejoin="round"/>');
      pts.forEach(function (p) { if (p) q.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + ((s.w || 2.4) + 1) + '" fill="' + s.c + '" stroke="#1B1D1E" stroke-width="1.2"/>'); });
      if (s.tag) { var real = pts.filter(Boolean), f = real[0], l = real[real.length - 1];
        [f, l].forEach(function (p, k) { if (!p || (k === 1 && p === f) || (k === 0 && s.tag === 'last')) return; q.push('<text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 12).toFixed(1) + '" text-anchor="' + (real.length > 1 ? (k ? 'end' : 'start') : 'middle') + '" font-family="Anton,sans-serif" font-size="17" fill="' + s.c + '">' + fmt(p[2]) + '</text>'); }); }
    });
    q.push('<line x1="' + pl + '" y1="' + bs + '" x2="' + (Wt - pr) + '" y2="' + bs + '" stroke="#5A5F62" stroke-width="1.5"/>');
    return '<svg viewBox="0 0 ' + Wt + ' ' + Ht + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="' + esc(label) + '">' + q.join('') + '</svg>';
  }
  function partial(ys) { return ys[ys.length - 1] === Y1 ? ' <span style="color:var(--concrete)">(*' + Y1 + ' runs through ' + W.last_month + '.)</span>' : ''; }
  function wMed(h) { var t = hTotal(h); if (!t) return null; var c = 0; for (var i = 0; i < h.length; i++) { if (c + h[i] >= t / 2) return i + (h[i] ? (t / 2 - c) / h[i] : 0); c += h[i]; } return h.length - 1; }
  function wBelow(h, m) { var s = 0; for (var i = 0; i < m && i < h.length; i++) s += h[i]; return s; }
  var minFmt = function (v) { return Math.round(v) + ' min'; }, pctFmt = function (v) { return Math.round(v * 100) + '%'; };

  R.wait = function (a, b) {
    var ALL = HR === 'all' && W.x_wait_all, SRC = ALL ? W.x_wait_all : W.x_wait;
    var ys = ysFrom(a, b, SRC); if (!ys.length) return [empty('Pick years from 2018 on.'), 0];
    var hs = ys.map(function (y) { return yv(SRC, y); }), med = hs.map(wMed), n = hs.reduce(function (s, h) { return s + hTotal(h); }, 0);
    var f = med[0], l = med[med.length - 1], q2 = hs.map(function (h) { return wBelow(h, 2) / Math.max(hTotal(h), 1); });
    var mx = Math.max.apply(null, med), top = Math.max(30, Math.ceil(mx / 10) * 10 + 5), tk = []; for (var g = 0; g <= top; g += 10) tk.push(g);
    var grew = ys.length > 1 && l > f * 1.5 && l - f >= 5;
    var stat = ys.length > 1 ? Math.round(f) + '<span style="font-family:Inter;font-weight:800;font-size:.3em"> min</span> <span style="font-size:.5em;color:var(--concrete)">→</span> ' + Math.round(l) + '<span style="font-family:Inter;font-weight:800;font-size:.3em"> min</span>' : Math.round(f) + '<span style="font-family:Inter;font-weight:800;font-size:.3em"> min</span>';
    var sub = grew ? 'The median wait before an officer is even assigned to ' + (ALL ? 'a complaint' : 'a daytime complaint') + ', ' + ys[0] + ' vs ' + ys[ys.length - 1] + '.' : 'The median wait before an officer is assigned to ' + (ALL ? 'a complaint' : 'a daytime complaint') + (ys.length > 1 ? ', ' + yearsText(ys[0], ys[ys.length - 1]) : ' in ' + ys[0]) + '.';
    var ctx = (ys.length > 1 ? 'In ' + ys[0] + ', <strong>' + pc(q2[0], 0) + '</strong> of these complaints had an officer assigned within 2 minutes; in ' + ys[ys.length - 1] + ', <strong>' + pc(q2[q2.length - 1], 0) + '</strong>. ' : '') + (ALL ? 'All complaints, every day and hour, including overnight and Sunday complaints that wait until the next morning. Choose “No nights or Sundays” for daytime complaints only.' : 'Only complaints filed ' + DAYDEF + ', so overnight and Sunday holds don\'t inflate the numbers.') + partial(ys);
    return [kick('Waiting for an officer') + '<p class="stat' + (grew ? ' hazard' : '') + '" style="font-size:clamp(60px,10vw,112px)">' + stat + '</p><p class="subhead" style="max-width:30ch">' + sub + '</p><div style="margin:22px 0 6px">' + yline(ys, [{ v: med, c: '#F2B705', w: 3.4, tag: true }], top, minFmt, tk, 'Median minutes until an officer is assigned, by year') + '</div><p class="context">' + ctx + '</p>', n, null, yearsText(ys[0], ys[ys.length - 1])];
  };

  var WBL = ['≤2m', '2–5m', '5–10m', '10–20m', '20–30m', '30–60m', '1–2h', '2h+'];
  R.waitout = function (a, b) {
    var ys = ysFrom(a, b, W.x_waitb); if (!ys.length) return [empty('Pick years from 2018 on.'), 0];
    var bd = WBL.map(function () { return [0, 0, 0]; });
    ys.forEach(function (y) { yv(W.x_waitb, y).forEach(function (r, k) { for (var j = 0; j < 3; j++) bd[k][j] += r[j]; }); });
    var n = bd.reduce(function (s, r) { return s + r[0]; }, 0); if (!n) return [empty(), 0];
    var rt = bd.map(function (r) { return r[0] ? r[1] / r[0] : 0; }), go = bd.map(function (r) { return r[0] ? r[2] / r[0] : 0; });
    var last = bd.length - 1; while (last > 0 && bd[last][0] < 30) last--;
    var drop = rt[0] - rt[last] >= 0.1;
    var svg = columns(WBL.map(function (x, k) { return [x, rt[k]]; }), 60, { hot: function (i) { return drop && rt[i] <= rt[0] - 0.15; }, sub: bd.map(function (r) { return fn(r[0]); }), row: go.map(function (r) { return pc(r, 0); }), rowLabel: 'Closed as gone on arrival or not found', label: 'Summons rate by wait before an officer is assigned' });
    var sh = function (y) { var v = yv(W.x_waitb, y), t = v.reduce(function (s, r) { return s + r[0]; }, 0); return t ? v[0][0] / t : 0; };
    var ctx = 'The longer a complaint waits for an officer, the more often the car is gone when one arrives: <strong>' + pc(go[0], 0) + '</strong> gone on arrival at under 2 minutes, <strong>' + pc(go[last], 0) + '</strong> after ' + (last === 7 ? '2 hours' : WBL[last]) + '. ';
    if (ys.length > 1) ctx += 'And fast assignments are getting rarer: ' + pc(sh(ys[0]), 0) + ' of complaints were assigned within 2 minutes in ' + ys[0] + ', ' + pc(sh(ys[ys.length - 1]), 0) + ' in ' + ys[ys.length - 1] + '. ';
    ctx += '<span style="color:var(--concrete)">(Monday–Saturday, 8 AM–8 PM, outside holidays. Numbers under the bars are complaints.)</span>';
    var sub = drop ? 'Assigned within 2 minutes, a complaint ends in a ticket ' + pc(rt[0], 0) + ' of the time. After ' + (last === 7 ? '2 hours' : WBL[last]) + ', ' + pc(rt[last], 0) + '.' : 'Summons rate by how long a complaint waited for an officer.';
    return [kick('The longer the wait, the fewer the tickets') + '<p class="subhead" style="max-width:30ch;margin-top:0">' + sub + '</p><div style="margin:22px 0 6px">' + svg + '</div><p class="context">' + ctx + '</p>', n, null, yearsText(ys[0], ys[ys.length - 1])];
  };

  R.report = function (a, b) {
    var ys = ysFrom(a, b, W.x_report); if (!ys.length) return [empty('Pick years from 2018 on.'), 0];
    var v = ys.map(function (y) { return yv(W.x_report, y); }), n = 0, rt = 0, rq = 0;
    v.forEach(function (r) { r.forEach(function (p, k) { n += p[0]; if (k === 2) { rt += p[1]; rq += p[3]; } }); });
    var s = [2, 1, 0].map(function (k) { return v.map(function (r) { return r[k][0] >= 20 ? r[k][1] / r[k][0] : null; }); });
    var ls = v[v.length - 1][2], lr = ls[0] ? ls[1] / ls[0] : 0, ly = ys[ys.length - 1], big = lr >= 0.3;
    var stat = big ? '<p class="stat hazard" style="font-size:clamp(74px,14vw,150px)">' + pc(lr, 0) + '</p>' : '';
    var sub = big ? 'of Sunday complaints in ' + ly + ' were closed as “condition confirmed, report taken”, a code that ends without a ticket.' : 'Share of complaints closed as “condition confirmed, report taken”, a code that ends without a ticket.';
    var ctx = '';
    if (rt >= 50 && rq / rt >= 0.3) ctx += 'The code says an officer confirmed the violation. But <strong>' + pc(rq / rt, 0) + '</strong> of these Sunday closings came the next day, <strong>under a minute after the complaint was assigned</strong>. The timing suggests no one was sent to look. ';
    ctx += 'Before 2024, Sunday complaints that got a ticket were almost all handled the same day.' + partial(ys);
    return [kick('Confirmed, then not ticketed') + stat + '<p class="subhead" style="max-width:30ch' + (big ? '' : ';margin-top:0') + '">' + sub + '</p><div style="margin:22px 0 6px">' + yline(ys, [{ v: s[2], c: '#8FA0A8', w: 2.4 }, { v: s[1], c: '#E07B54', w: 2.6, tag: 'last' }, { v: s[0], c: '#E23A2E', w: 3.4, tag: true }], 0.8, pctFmt, [0, 0.2, 0.4, 0.6, 0.8], 'Share closed as report taken, by year') + '</div>' +
      legend([['#E23A2E', 'Sunday'], ['#E07B54', 'Mon–Sat, 10 PM–5 AM'], ['#8FA0A8', 'Mon–Sat, 8 AM–8 PM']]) + '<p class="context" style="margin-top:16px">' + ctx + '</p>', n, null, yearsText(ys[0], ys[ys.length - 1])];
  };

  R.holiday = function (a, b) {
    var ys = ysFrom(a, b, W.x_hol); if (!ys.length) return [empty('Pick years from 2018 on.'), 0];
    var v = ys.map(function (y) { return yv(W.x_hol, y); }), T = [0, 0, 0, 0, 0];
    v.forEach(function (r) { for (var j = 0; j < 5; j++) T[j] += r[j]; });
    if (!T[0]) return [empty('No holiday complaints in the selected years.'), T[2]];
    var hr = T[1] / T[0], or = T[3] / T[2], low = hr < 0.6 * or;
    var head = T[1] ? (hr < 0.2 ? '1 in ' + Math.round(1 / hr) : pc(hr, 0)) : '0 of ' + fn(T[0]);
    var sub = low ? 'holiday complaints ended in a ticket. On other Monday-to-Saturday days, ' + pc(or, 0) + '.' : 'holiday complaints ended in a ticket, against ' + pc(or, 0) + ' on other Monday-to-Saturday days.';
    var pre = 0, preT = 0, post = 0, postT = 0; ys.forEach(function (y, i) { if (y <= 2019) { pre += v[i][0]; preT += v[i][1]; } else { post += v[i][0]; postT += v[i][1]; } });
    var ctx = (pre && post ? 'It wasn\'t always this way: ' + pc(preT / pre, 0) + ' in ' + yearsText(ys[0], Math.min(2019, ys[ys.length - 1])) + ', then <strong>' + pc(postT / post, 0) + '</strong> from 2020 on. ' : '') + '<strong>' + pc(T[4] / T[0], 0) + '</strong> of holiday complaints were closed the next day or later. Holidays counted: ' + esc(W.hol_names) + '; about 110–190 complaints a year, so single years bounce around.' + partial(ys);
    return [kick('Holidays') + '<p class="stat' + (low ? ' hazard' : '') + '" style="font-size:clamp(64px,11vw,120px)">' + head + '</p><p class="subhead">' + sub + '</p><div style="margin:22px 0 6px">' + yline(ys, [{ v: v.map(function (r) { return r[2] ? r[3] / r[2] : null; }), c: '#8FA0A8', w: 2.4, tag: true }, { v: v.map(function (r) { return r[0] >= 15 ? r[1] / r[0] : null; }), c: '#E23A2E', w: 3.4, tag: true }], 0.6, pctFmt, [0, 0.2, 0.4, 0.6], 'Summons rate on holidays vs other days, by year') + '</div>' +
      legend([['#E23A2E', 'Holidays'], ['#8FA0A8', 'Other Mon–Sat days']]) + '<p class="context" style="margin-top:16px">' + ctx + '</p>', T[0] + T[2], null, yearsText(ys[0], ys[ys.length - 1])];
  };

  R.permit = function (a, b) {
    var ys = ysFrom(a, b, W.x_permit); if (!ys.length) return [empty('Pick years from 2018 on.'), 0];
    var v = ys.map(function (y) { return yv(W.x_permit, y); }), n = v.reduce(function (s, r) { return s + r[0]; }, 0); if (!n) return [empty(), 0];
    var tr = v.map(function (r) { return r[0] >= 20 ? r[1] / r[0] : null; }), rr = v.map(function (r) { return r[0] >= 20 ? r[2] / r[0] : null; });
    var pk = 0; tr.forEach(function (r, i) { if (r != null && (tr[pk] == null || r > tr[pk])) pk = i; });
    var li = v.length - 1, fell = tr[li] != null && tr[pk] - tr[li] >= 0.1;
    var sub = fell ? 'Permit-parking complaints ended in a ticket ' + pc(tr[pk], 0) + ' of the time in ' + ys[pk] + '. In ' + ys[li] + ', ' + pc(tr[li], 0) + '.' : 'Summons rate for permit-parking complaints, by year.';
    var ctx = (rr[li] != null ? 'Most now close as “condition confirmed, report taken”: <strong>' + pc(rr[li], 0) + '</strong> in ' + ys[li] + '. ' : '') + (fell && v[li][0] < v[pk][0] * 0.6 ? 'Residents also file fewer of them: ' + fn(v[pk][0]) + ' in ' + ys[pk] + ', ' + fn(v[li][0]) + ' in ' + ys[li] + (ys[li] === Y1 ? ' through ' + W.last_month.split(' ')[0] : '') + '.' : '') + partial(ys);
    return [kick('Permit parking') + (fell ? '<p class="stat hazard" style="font-size:clamp(74px,14vw,150px)">' + pc(tr[li], 0) + '</p>' : '') + '<p class="subhead" style="max-width:30ch' + (fell ? '' : ';margin-top:0') + '">' + sub + '</p><div style="margin:22px 0 6px">' + yline(ys, [{ v: rr, c: '#8FA0A8', w: 2.4, tag: true }, { v: tr, c: '#F2B705', w: 3.4, tag: true }], 0.8, pctFmt, [0, 0.2, 0.4, 0.6, 0.8], 'Permit parking outcomes by year') + '</div>' +
      legend([['#F2B705', 'Summons'], ['#8FA0A8', 'Confirmed, report taken (no ticket)']]) + '<p class="context" style="margin-top:16px">' + ctx + '</p>', n, null, yearsText(ys[0], ys[ys.length - 1])];
  };

  R.cancel = function (a, b) {
    var ys = ysFrom(a, b, W.x_cancel); if (!ys.length) return [empty('Pick years from 2018 on.'), 0];
    var v = ys.map(function (y) { return yv(W.x_cancel, y); }), n = v.reduce(function (s, r) { return s + r[0] + r[1] + r[2] + r[3]; }, 0);
    var Wt = 760, Ht = 400, pl = 52, pr = 24, pt = 28, pb = 48, pw = Wt - pl - pr, ph = Ht - pt - pb, bs = pt + ph, q = [];
    var mx = Math.max.apply(null, v.map(function (r) { return r[0] + r[1]; })), top = Math.max(100, Math.ceil(mx / 100) * 100), sc = ph / top, slot = pw / ys.length, bw = slot * 0.6;
    for (var g = 0; g <= top; g += top / 4) { var gy = bs - g * sc; q.push('<line x1="' + pl + '" y1="' + gy.toFixed(1) + '" x2="' + (Wt - pr) + '" y2="' + gy.toFixed(1) + '" stroke="#3A3E41" stroke-width="1"/><text x="' + (pl - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-family="Inter" font-size="12" fill="#9598A0">' + fn(g) + '</text>'); }
    v.forEach(function (r, i) {
      var x = pl + i * slot + (slot - bw) / 2, hc = r[1] * sc, hr = r[0] * sc;
      q.push('<rect x="' + x.toFixed(1) + '" y="' + (bs - hc).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hc.toFixed(1) + '" fill="#8FA0A8"/>');
      q.push('<rect x="' + x.toFixed(1) + '" y="' + (bs - hc - hr).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hr.toFixed(1) + '" fill="#F2B705"/>');
      q.push('<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (bs - hc - hr - 8).toFixed(1) + '" text-anchor="middle" font-family="Anton,sans-serif" font-size="15" fill="' + (r[1] < 10 && ys[i] >= 2024 ? '#E23A2E' : '#F4F1E8') + '">' + fn(r[1]) + '</text>');
      q.push('<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (bs + 20) + '" text-anchor="middle" font-family="Inter" font-size="12" fill="#9598A0">' + ys[i] + (ys[i] === Y1 ? '*' : '') + '</text>');
    });
    q.push('<line x1="' + pl + '" y1="' + bs + '" x2="' + (Wt - pr) + '" y2="' + bs + '" stroke="#5A5F62" stroke-width="1.5"/>');
    var P = [0, 0, 0, 0], E = [0, 0, 0, 0]; ys.forEach(function (y, i) { var t = y >= 2024 ? P : E; for (var j = 0; j < 4; j++) t[j] += v[i][j]; });
    var gone = P[0] + P[1] > 0 && P[1] / (P[0] + P[1]) < 0.05;
    var stat = gone ? '<p class="stat hazard" style="font-size:clamp(74px,14vw,150px)">' + fn(P[1]) + '</p>' : '';
    var sub = gone ? 'Sunday complaints canceled by the city since 2024. Residents canceled ' + fn(P[0]) + ' of their own.' : 'Who canceled Sunday complaints, by year.';
    var ctx = (E[0] + E[1] ? 'Through 2023, the city made <strong>' + pc(E[1] / (E[0] + E[1]), 0) + '</strong> of Sunday cancellations. ' : '') + (P[2] + P[3] ? 'On other days it still makes ' + pc(P[3] / (P[2] + P[3]), 0) + ' (2024 on). ' : '') + '<span style="color:var(--concrete)">(Counts are of canceled complaints in the raw city records; the other cards count only resolved ones. Bar labels are city cancellations.)</span>' + partial(ys);
    return [kick('Who cancels Sunday complaints') + stat + '<p class="subhead" style="max-width:30ch' + (gone ? '' : ';margin-top:0') + '">' + sub + '</p><div style="margin:22px 0 6px"><svg viewBox="0 0 ' + Wt + ' ' + Ht + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="Sunday cancellations by who canceled, by year">' + q.join('') + '</svg></div>' +
      legend([['#F2B705', 'Canceled by the resident'], ['#8FA0A8', 'Canceled by officer or dispatch']]) + '<p class="context" style="margin-top:16px">' + ctx + '</p>', n, null, yearsText(ys[0], ys[ys.length - 1])];
  };

  R.nyave = function (a, b) {
    var ys = ysFrom(a, b, W.x_ny); if (!ys.length) return [empty('No complaints from this block in the selected years.'), 0];
    var v = ys.map(function (y) { return yv(W.x_ny, y); }), T = [0, 0, 0, 0, 0, 0, 0];
    v.forEach(function (r) { for (var j = 0; j < 7; j++) T[j] += r[j]; });
    if (!T[0]) return [empty('No complaints from this block in the selected years.'), 0];
    // rank among the busiest blocks
    var tb = W.topblock_names.map(function () { return 0; });
    yrs(a, b).forEach(function (y) { var x = W.x_topblocks[String(y)]; if (x) sumIn(x).forEach(function (c, k) { tb[k] += c; }); });
    var mine = tb[W.ny_top_idx], rank = 1 + tb.filter(function (c) { return c > mine; }).length, second = tb.filter(function (c, k) { return k !== W.ny_top_idx; }).sort(function (x, y) { return y - x; })[0];
    // city permit complaints
    var CP = [0, 0]; ysFrom(a, b, W.x_permit).forEach(function (y) { var r = yv(W.x_permit, y); CP[0] += r[0]; CP[1] += r[1]; });
    // Waverly with and without this block
    var WV = [0, 0]; W.nb_out.forEach(function (r) { if (r[0] < a || r[0] > b || !inOk(r[1]) || r[2] !== W.ny_nb) return; WV[0] += r[3]; WV[1] += r[4]; });
    var rate = T[1] / T[0], prm = T[2] / T[0];
    var Wt = 760, Ht = 380, pl = 52, pr = 24, pt = 34, pb = 48, pw = Wt - pl - pr, ph = Ht - pt - pb, bs = pt + ph, q = [];
    var mx = Math.max.apply(null, v.map(function (r) { return r[0]; })), top = Math.max(50, Math.ceil(mx / 100) * 100), sc = ph / top, slot = pw / ys.length, bw = slot * 0.62;
    for (var g = 0; g <= top; g += top / 4) { var gy = bs - g * sc; q.push('<line x1="' + pl + '" y1="' + gy.toFixed(1) + '" x2="' + (Wt - pr) + '" y2="' + gy.toFixed(1) + '" stroke="#3A3E41"/><text x="' + (pl - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-family="Inter" font-size="12" fill="#9598A0">' + fn(g) + '</text>'); }
    v.forEach(function (r, i) {
      var x = pl + i * slot + (slot - bw) / 2, ht = r[1] * sc, ho = (r[0] - r[1]) * sc;
      q.push('<rect x="' + x.toFixed(1) + '" y="' + (bs - ht).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + ht.toFixed(1) + '" fill="#3FB65E"/>');
      q.push('<rect x="' + x.toFixed(1) + '" y="' + (bs - ht - ho).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + ho.toFixed(1) + '" fill="#5A5F62"/>');
      if (r[0]) q.push('<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (bs - ht - ho - 8).toFixed(1) + '" text-anchor="middle" font-family="Anton,sans-serif" font-size="15" fill="' + ryg(r[1] / r[0]) + '">' + Math.round(r[1] / r[0] * 100) + '%</text>');
      q.push('<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (bs + 20) + '" text-anchor="middle" font-family="Inter" font-size="12" fill="#9598A0">' + ys[i] + (ys[i] === Y1 ? '*' : '') + '</text>');
    });
    q.push('<line x1="' + pl + '" y1="' + bs + '" x2="' + (Wt - pr) + '" y2="' + bs + '" stroke="#5A5F62" stroke-width="1.5"/>');
    var svg = '<svg viewBox="0 0 ' + Wt + ' ' + Ht + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="Complaints per year from the 100 block of New York Avenue, split by whether they ended in a summons">' + q.join('') + '</svg>';
    var sub = 'complaints from a single block: the 100 block of New York Avenue' + (rank === 1 && second ? ', the most in the city (next: ' + fn(second) + ')' : rank <= 10 ? ', number ' + rank + ' in the city' : '') + '. ' + pc(prm, 0) + ' of the complaints were about permit parking. ' + (rate < 0.35 ? 'Only ' + pc(rate, 0) : pc(rate, 0)) + ' ended in a summons.';
    var ctx = '';
    if (T[2] >= 30 && CP[0]) ctx += 'This one block filed <strong>' + pc(T[2] / CP[0], 0) + ' of all permit-parking complaints</strong> in the city. Its permit complaints were ticketed <strong>' + pc(T[3] / T[2], 0) + '</strong> of the time, against ' + pc((CP[1] - T[3]) / Math.max(CP[0] - T[2], 1), 0) + ' everywhere else. ';
    if (T[4] / T[0] >= 0.25) ctx += pc(T[4] / T[0], 0) + ' were closed as “condition confirmed, report taken.” ';
    if (T[5] / T[0] >= 0.88 && T[6] / T[0] >= 0.4) ctx += 'Complaints come almost entirely on weekdays (' + pc(T[5] / T[0], 0) + '), and ' + pc(T[6] / T[0], 0) + ' arrive between 8 and 11 AM or 7 and 9 PM, a steady routine that suggests a small number of regular reporters. The records don\'t identify who complains. ';
    if (WV[0] > T[0] && T[0] >= 100) { var wr = WV[1] / WV[0], wo = (WV[1] - T[1]) / (WV[0] - T[0]); if (wo - wr >= 0.02) ctx += 'This block sits in Waverly and drags that neighborhood\'s summons rate down: <strong>' + pc(wr, 0) + '</strong> with it, ' + pc(wo, 0) + ' without. '; }
    ctx += '<span style="color:var(--concrete)">(Green = ended in a summons; grey = didn\'t. Labels are the summons rate.)</span>' + partial(ys);
    return [kick('One block on New York Avenue') + '<p class="stat hazard" style="font-size:clamp(74px,14vw,150px)">' + fn(T[0]) + '</p><p class="subhead" style="max-width:32ch">' + sub + '</p><div style="margin:22px 0 6px">' + svg + '</div><p class="context" style="margin-top:12px">' + ctx + '</p>', T[0], null, yearsText(ys[0], ys[ys.length - 1])];
  };

  R.reporters = function () {
    var C = W.conc;
    var li = function (h, t) { return '<li style="margin:0 0 14px"><strong style="color:var(--white)">' + h + '</strong> ' + t + '</li>'; };
    var html = kick('A few blocks, a lot of complaints') + '<p class="stat hazard" style="font-size:clamp(74px,14vw,150px)">' + pc(C.top1_share, 0) + '</p>' +
      '<p class="subhead" style="max-width:32ch">of all complaints come from just ' + C.top1_n + ' blocks, 1% of the ' + fn(C.blocks) + ' blocks with any complaint. Many of the busiest look like the steady work of one or a few dedicated reporters.</p>' +
      '<ul style="margin:26px 0 0;padding-left:20px;font-size:16px;line-height:1.45;color:var(--concrete);max-width:62ch">' +
      li('100 block of New York Avenue (Waverly):', '2,643 complaints, the most of any block. 72% are about permit parking, 18% of every permit complaint in the city. Only 20% ended in a summons. They come on weekdays, mostly 8–11 AM and 7–9 PM.') +
      li('0 block of Essex Street (Paulus Hook):', '839 complaints, 95% about permit parking, two-thirds of them on weekends between 5 and 8 PM. 108–200 a year from 2019 to 2023, then almost none, after the ticket rate fell from 56% to 27%.') +
      li('Three blocks in County Plaza:', 'Perrine Avenue, Wayne Street and Summit Avenue made 36% of the neighborhood\'s complaints since 2023. Wayne Street went from about 23 a year to 271 in 2026, half of them between 6 and 7 AM.') +
      li('0 block of Astor Place (Bergen Hill):', '38% of its complaints since 2024 arrive between 6 and 7 AM, every day of the week. 41% are closed as gone on arrival.') +
      li('300 block of Grove Street (Harsimus Cove):', 'from about 40 complaints a year to about 200 since 2024. Only 30% are ticketed.') +
      '</ul><p class="context" style="margin-top:6px">Blocks like these can move a neighborhood\'s numbers on their own: over all years, New York Avenue pulls Waverly\'s summons rate from 45% down to 37%; since 2023, the County Plaza blocks lift that neighborhood from 47% to 52%. The city\'s records don\'t say who complains; these are patterns in when and what was reported, not identities.</p>';
    return [html, W.N, null, '2017–2026'];
  };

  R.storm = function (a, b, el) {
    var S = W.storm, rows = [], shapes = '', MIN = 100;
    W.nb_names.forEach(function (nm, i) {
      var r = S.nb[i], ok = r[4] >= MIN && r[1] > 0, ch = ok ? r[0] / r[1] - 1 : 0;
      var col = !ok ? '#26292B' : ch >= 0 ? hex(lerp([90, 95, 98], [226, 58, 46], Math.min(1, ch / 0.45))) : hex(lerp([90, 95, 98], [86, 140, 196], Math.min(1, -ch / 0.45)));
      if (ok) rows.push({ nm: nm, ch: ch, n: r[0], e: r[1], cw: r[2], cwb: r[3] });
      var big = ok ? (ch >= 0 ? '+' : '−') + Math.round(Math.abs(ch) * 100) + '% vs. normal' : fn(r[0]) + ' complaints';
      var small = ok ? fn(r[0]) + ' complaints Jan 25–Feb 1, about ' + fn(Math.round(r[1])) + ' expected · crosswalk: ' + r[2] + ' (usual pace ~' + Math.round(r[3]) + ')' : 'Too few complaints to compare';
      shapes += '<path class="hb" tabindex="0" role="button" fill-rule="evenodd" aria-label="' + esc(nm + ': ' + big + '. ' + small) + '" data-name="' + esc(nm) + '" data-more="' + esc(W.nb_ward[i]) + '" data-n="' + r[0] + '" data-t="0" data-big="' + esc(big) + '" data-small="' + esc(small) + '" d="' + W.nb_paths[i] + '" fill="' + col + '" stroke="#1B1D1E" stroke-width="1.2"/>';
      if (W.nb_seams[i]) shapes += '<clipPath id="sts' + i + '"><path d="' + W.nb_paths[i] + '"/></clipPath><path clip-path="url(#sts' + i + ')" d="' + W.nb_seams[i] + '" fill="none" stroke="' + col + '" stroke-width="2.6" pointer-events="none"/>';
    });
    var svg = '<svg viewBox="0 0 ' + W.view[0] + ' ' + W.view[1] + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="Neighborhoods shaded by complaints in the week after the January 25, 2026 snowstorm compared with normal">' + shapes + '</svg>';
    rows.sort(function (x, y) { return y.ch - x.ch; });
    var up = rows.slice(0, 5), dn = rows.slice(-3).reverse();
    var line = function (d) { return '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid var(--hairline);font-size:15px"><span style="font-weight:700">' + esc(d.nm) + ' <span style="font-weight:400;font-size:12px;color:var(--concrete)">' + fn(d.n) + ' cmpl.</span></span><span style="font-family:Anton,Inter,sans-serif;font-size:18px;color:' + (d.ch >= 0 ? '#E8654F' : '#7FA8D6') + '">' + (d.ch >= 0 ? '+' : '−') + Math.round(Math.abs(d.ch) * 100) + '%</span></div>'; };
    // weekly crosswalk complaints with the two storms marked
    var wk = S.cw_weeks, Wt = 760, Ht = 230, pl = 40, pr = 12, pt = 26, pb = 34, pw = Wt - pl - pr, ph = Ht - pt - pb, bs = pt + ph, q = [];
    var mx = Math.max.apply(null, wk.map(function (x) { return x[1]; })), top = Math.ceil(mx / 25) * 25, sl = pw / wk.length, bw = sl * 0.7;
    [0, top / 2, top].forEach(function (g) { var gy = bs - g / top * ph; q.push('<line x1="' + pl + '" y1="' + gy.toFixed(1) + '" x2="' + (Wt - pr) + '" y2="' + gy.toFixed(1) + '" stroke="#3A3E41"/><text x="' + (pl - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-family="Inter" font-size="11" fill="#9598A0">' + g + '</text>'); });
    wk.forEach(function (x, i) {
      var d = x[0], inS = d === '2026-01-19' || d === '2026-01-26', h = x[1] / top * ph, X0 = pl + i * sl + (sl - bw) / 2;
      q.push('<rect x="' + X0.toFixed(1) + '" y="' + (bs - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + (inS ? '#E23A2E' : '#5A5F62') + '"/>');
      if (d.slice(8) <= '07') q.push('<text x="' + (X0 + bw / 2).toFixed(1) + '" y="' + (bs + 18) + '" text-anchor="middle" font-family="Inter" font-size="11" fill="#9598A0">' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+d.slice(5, 7) - 1] + '</text>');
      if (d === '2026-01-19') q.push('<text x="' + (X0 + sl).toFixed(1) + '" y="' + (pt - 10) + '" text-anchor="middle" font-family="Inter" font-size="11" font-weight="700" fill="#F4F1E8">❄ Jan 25 storm</text><line x1="' + (X0 + sl).toFixed(1) + '" y1="' + (pt - 6) + '" x2="' + (X0 + sl).toFixed(1) + '" y2="' + bs + '" stroke="#F4F1E8" stroke-opacity=".6" stroke-dasharray="3 3"/>');
    });
    var chart = '<svg viewBox="0 0 ' + Wt + ' ' + Ht + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="Crosswalk complaints per week, December 2025 to February 2026, with the January 25 snowstorm marked">' + q.join('') + '</svg>';
    var cityCh = S.city[0] / S.city[1] - 1, cwx = S.cw[0] / S.cw[1];
    var topNames = up.slice(0, 3).map(function (d) { return d.nm; }).join(', ').replace(/, ([^,]*)$/, ' and $1');
    var sub = 'In the week after the January 25 storm, while the snow stayed frozen, complaints in ' + topNames + ' ran ' + Math.round(up[2].ch * 100) + '–' + Math.round(up[0].ch * 100) + '% above normal. Citywide, the total barely moved (' + (cityCh >= 0 ? '+' : '−') + Math.round(Math.abs(cityCh) * 100) + '%).';
    var ctx = 'The clearest change was in <strong>crosswalk complaints: ' + fn(S.cw[0]) + ' in these eight days, about ' + cwx.toFixed(1) + '× the usual pace</strong>, and they kept climbing the following week. That fits cars being pushed into corners and crosswalks while curb space was buried under frozen snow. ' + (S.tk[1] - S.tk[0] >= 0.03 ? 'Enforcement slipped: ' : 'Enforcement didn\'t change: ') + pc(S.tk[0], 0) + ' of complaints that week ended in a summons, against ' + pc(S.tk[1], 0) + ' before. With only eight days, single neighborhoods are small counts, so read the map as a pattern rather than exact numbers. <span style="color:var(--concrete)">“Normal” is each neighborhood\'s pace from November 1 to January 24, adjusted by the usual seasonal change for the same week (' + (S.season >= 1 ? '+' : '−') + Math.round(Math.abs(S.season - 1) * 100) + '% in 2023–2025). Near-black neighborhoods had fewer than ' + MIN + ' complaints before the storm. Tap or hover over a neighborhood for its numbers.</span>';
    var html = kick('The January 25, 2026 snowstorm') + '<p class="subhead" style="max-width:32ch;margin-top:0">' + sub + '</p>' +
      '<div class="hb-wrap" style="margin:20px 0 6px;position:relative">' + svg + '<div class="hb-tip" role="status" aria-live="polite" hidden></div></div>' +
      '<div style="display:flex;align-items:center;gap:14px;margin:4px 2px 0"><span style="font-size:13px;color:var(--concrete)">−45%</span><span style="flex:1;height:12px;border-radius:6px;background:linear-gradient(90deg,#568CC4,#5A5F62,#E23A2E)"></span><span style="font-size:13px;color:var(--concrete)">+45% vs. normal</span></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:16px 34px;margin-top:18px"><div style="flex:1;min-width:240px"><div style="font-size:13px;color:var(--concrete);margin-bottom:6px">Biggest jumps</div>' + up.map(line).join('') + '</div><div style="flex:1;min-width:240px"><div style="font-size:13px;color:var(--concrete);margin-bottom:6px">Quieter than normal</div>' + dn.map(line).join('') + '</div></div>' +
      '<div style="margin:26px 0 4px;font-size:13px;color:var(--concrete)">Crosswalk complaints per week</div>' + chart +
      '<p class="context" style="margin-top:16px">' + ctx + '</p>';
    return [html, S.city[0], function () { wireTips(el); }, 'January 25 – February 1, 2026'];
  };

  R.oip = function () {
    var O = W.oip, rows = O.rows.filter(function (r) { return r[1] >= 30 && r[0] !== 'Other / unclear' && r[0] !== 'No comment'; });
    var get = function (nm) { return O.rows.filter(function (r) { return r[0] === nm; })[0]; };
    var bus = get('Bus lane'), bike = get('Bike lane'), sw = get('Sidewalk');
    var LBL = { 'Corner / daylighting': 'Too close to a corner', 'Sidewalk': 'On the sidewalk', 'Bus stop': 'In a bus stop', 'No parking / no standing sign': 'At a “no parking” sign', 'Bus lane': 'In a bus lane', 'Bike lane': 'In a bike lane', 'Loading zone': 'In a loading zone' };
    var body = rows.map(function (r) {
      var rt = r[2] / r[1], go = r[3] / r[1];
      return '<div style="display:grid;grid-template-columns:minmax(150px,1.3fr) 3fr auto;gap:12px;align-items:center;padding:9px 0;border-top:1px solid var(--hairline)"><div><div style="font-weight:700;color:var(--white);font-size:15.5px">' + esc(LBL[r[0]] || r[0]) + '</div><div style="font-size:12px;color:var(--concrete)">' + fn(r[1]) + ' reports · ' + pc(go, 0) + ' gone on arrival</div></div><div style="height:12px;border-radius:6px;background:var(--curb);overflow:hidden"><span style="display:block;height:100%;width:' + (rt * 100).toFixed(1) + '%;background:' + ryg(rt) + '"></span></div><div style="font-family:Anton,Inter,sans-serif;font-size:22px;color:' + ryg(rt) + ';min-width:3ch;text-align:right">' + pc(rt, 0) + '</div></div>';
    }).join('');
    var sub = 'Bus lanes and bike lanes are the least enforced: ' + pc(bus[2] / bus[1], 0) + ' and ' + pc(bike[2] / bike[1], 0) + ' of those reports ended in a summons.';
    var ctx = 'The city files many violations under one catch-all, “other illegal parking.” Residents\' comments on ' + pc(O.with_text, 0) + ' of these reports, in data pulled directly from the app, say what they actually saw; outcomes are from the city\'s records. Sidewalk parking is illegal under N.J.S.A. 39:4-138, yet <strong>' + pc(sw[4] / sw[1], 0) + '</strong> of sidewalk reports were closed as “no illegal conduct.” Half of bike-lane reports were closed as gone on arrival. <span style="color:var(--concrete)">(' + fn(O.n) + ' resolved reports from ' + O.users + ' residents, a few of whom filed most of them, so this shows what this group reports rather than the whole city.)</span>';
    return [kick('What “other illegal parking” really means') + '<p class="subhead" style="max-width:32ch;margin-top:0">' + sub + '</p><div style="margin:24px 0 4px;font-size:13px;color:var(--concrete);display:flex;justify-content:space-between"><span>What residents described</span><span>Ended in a summons</span></div>' + body + '<p class="context" style="margin-top:18px">' + ctx + '</p>', O.n, null, O.first + ' – ' + O.last, 'Study of complaint data and comments pulled directly from the app, outcomes from the city\'s records'];
  };

