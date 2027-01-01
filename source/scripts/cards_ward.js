  // ---------- ward by month, ward by hour ----------
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var LASTM = W.x_wm ? MON.indexOf(W.last_month.split(' ')[0]) : 11;
  function rt(v) { return v[0] ? v[1] / v[0] : null; }
  R.wardmonth = function (a, b) {
    var src = HR === 'day' ? 1 : 0, MIN = 20, cols = [], ALLW = { k: -1, name: 'City' };
    yrs(a, b).forEach(function (y) { var v = W.x_wm[String(y)]; if (!v) return; v = sumIn(v[src]); v.forEach(function (m, i) { var tot = m.reduce(function (s, w) { return [s[0] + w[0], s[1] + w[1]]; }, [0, 0]); if (tot[0]) cols.push({ y: y, m: i, w: m, all: tot, part: y === Y1 && i === LASTM }); }); });
    if (!cols.length) return [empty(), 0];
    var rows = [ALLW].concat(W.wards.slice(0, 6).map(function (n, k) { return { k: k, name: n }; }));
    var cell = function (c, r) { return r.k < 0 ? c.all : c.w[r.k]; };
    rows.forEach(function (r) { r.t = cols.reduce(function (s, c) { var v = cell(c, r); return [s[0] + v[0], s[1] + v[1]]; }, [0, 0]); });
    var wr = rows.slice(1).filter(function (r) { return r.t[0] >= MIN; }).sort(function (x, y) { return rt(x.t) - rt(y.t); }), n = ALLW.t[0];
    if (!wr.length) return [empty('Too few complaints to compare wards.'), n];
    var low = wr[0], hi = wr[wr.length - 1], one = a === b, full = cols.filter(function (c) { return !c.part; }), run = 0;
    for (var i = full.length - 1; i >= 0; i--) {
      var mine = rt(full[i].w[low.k]), others = rows.slice(1).filter(function (r) { return r.k !== low.k && full[i].w[r.k][0] >= MIN; });
      if (full[i].w[low.k][0] >= MIN && others.every(function (r) { return rt(full[i].w[r.k]) > mine; })) run++; else break;
    }
    var st = run ? full[full.length - run] : null, whole = run === full.length;
    var now = b === Y1, tail = run < 3 ? '.' : whole && one ? ', and was last in every ' + (now ? 'full ' : '') + 'month.' : now ? ', and has been last every month since ' + MONL[st.m] + (one ? '' : ' ' + st.y) + '.' : ', and was last every month from ' + MONL[st.m] + (one ? '' : ' ' + st.y) + ' on.';
    var sub = low.name + ' had the lowest summons rate ' + (one ? 'in ' + a : 'over ' + yearsText(a, b)) + tail;
    var html = kick('Summons rate by ward, month by month, ' + yearsText(a, b)) + '<p class="subhead" style="max-width:34ch;margin-top:0">' + esc(sub) + '</p>', o = [];
    if (one) {
      o.push('<div class="wm" role="table" aria-label="Summons rate by ward and month" style="--c:' + cols.length + '"><div class="wm-r" role="row"><span class="wm-l" role="columnheader"></span>' + cols.map(function (c) { return '<span class="wm-h" role="columnheader">' + MON[c.m] + (c.part ? '*' : '') + '</span>'; }).join('') + '<span class="wm-h wm-y" role="columnheader">Year</span></div>');
      rows.forEach(function (r) {
        o.push('<div class="wm-r' + (r.k < 0 ? ' wm-city' : '') + '" role="row"><span class="wm-l" role="rowheader">' + esc(r.name) + '</span>' + cols.map(function (c) { var v = cell(c, r), x = rt(v); return v[0] < MIN ? '<span class="wm-c wm-na" role="cell" title="' + fn(v[0]) + ' complaints">–</span>' : '<span class="wm-c" role="cell" style="background:' + ryg(x) + '" title="' + esc(r.name) + ', ' + MONL[c.m] + ': ' + fn(v[1]) + ' summonses from ' + fn(v[0]) + ' complaints">' + Math.round(x * 100) + '<i>%</i></span>'; }).join('') +
          '<span class="wm-c wm-y" role="cell">' + (r.t[0] ? Math.round(rt(r.t) * 100) + '<i>%</i>' : '–') + '</span></div>');
      });
      o.push('</div>');
    } else {
      var Wt = 330, Ht = 150, pl = 30, pr = 6, pt = 8, pb = 22, pw = Wt - pl - pr, ph = Ht - pt - pb, top = 0.8;
      var X = function (i) { return pl + (cols.length > 1 ? i * pw / (cols.length - 1) : pw / 2); }, Y = function (v) { return pt + ph - Math.min(v, top) / top * ph; };
      var line = function (r, col, w) {  // breaks where a month has too few complaints
        var segs = [[]]; cols.forEach(function (c, i) { var v = cell(c, r); if (v[0] < MIN) segs.push([]); else segs[segs.length - 1].push(X(i).toFixed(1) + ',' + Y(rt(v)).toFixed(1)); });
        return segs.filter(function (g) { return g.length > 1; }).map(function (g) { return '<polyline points="' + g.join(' ') + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linejoin="round"/>'; }).join('');
      };
      var ny = yrs(a, b).length, stp = ny > 6 ? 2 : 1;
      o.push(legend([[hex(YEL), 'This ward'], ['#9598A0', 'Citywide']]) + '<div class="wt-grid">' + rows.slice(1).map(function (r) {
        var q = [0, 0.2, 0.4, 0.6, 0.8].map(function (g) { return '<line x1="' + pl + '" x2="' + (Wt - pr) + '" y1="' + Y(g).toFixed(1) + '" y2="' + Y(g).toFixed(1) + '" stroke="#3A3E41"/><text x="' + (pl - 5) + '" y="' + (Y(g) + 4).toFixed(1) + '" text-anchor="end" font-family="Inter" font-size="11" fill="#9598A0">' + g * 100 + '%</text>'; }).join('');
        cols.forEach(function (c, i) { if ((i === 0 || cols[i - 1].y !== c.y) && (c.y - cols[0].y) % stp === 0 && X(i) < Wt - 20) q += '<text x="' + X(i).toFixed(1) + '" y="' + (Ht - 6) + '" font-family="Inter" font-size="11" fill="#9598A0">' + c.y + '</text>'; });
        return '<div class="wt-p"><div class="wt-h"><span class="wt-w">' + esc(r.name) + '</span><span class="wt-a" style="color:' + ryg(rt(r.t) || 0) + '">' + (r.t[0] ? pc(rt(r.t), 0) + ' overall' : 'no data') + '</span></div><svg viewBox="0 0 ' + Wt + ' ' + Ht + '" style="width:100%;height:auto;display:block" role="img" aria-label="' + esc(r.name) + ' summons rate by month">' + q + line(ALLW, '#9598A0', 1.4) + line(r, hex(YEL), 2.4) + '</svg></div>';
      }).join('') + '</div>');
    }
    var ctx = (one ? 'Across ' + (a === Y1 ? a + ' so far' : 'the year') : 'Across these years') + ', <strong>' + pc(rt(low.t), 0) + ' of complaints in ' + low.name + ' were ticketed</strong>, against <strong>' + pc(rt(hi.t), 0) + ' in ' + hi.name + '</strong> and ' + pc(rt(ALLW.t), 0) + ' citywide.' +
      (HR === 'day' ? ' Only complaints filed ' + DAYDEF + '.' : '') + ' <span style="color:var(--concrete)">Citywide includes blocks with no clear ward.' + (cols[cols.length - 1].part ? (one ? ' *' : ' ') + MONL[LASTM] + ' ' + Y1 + ' covers only the first three days.' : '') + (one ? '' : ' Lines skip months with fewer than ' + MIN + ' complaints.') + '</span>';
    return [html + '<div style="margin:22px 0 4px">' + o.join('') + '</div><p class="context" style="max-width:70ch">' + ctx + '</p>', n];
  };

  function hr12(h) { return (h % 12 || 12) + (h < 12 ? ' AM' : ' PM'); }
  R.wardhour = function (a, b, card) {
    var wd = +card.querySelector('.yf-wd').value, dy = card.querySelector('.yf-dy').value, MIN = 20, me = [], ot = [], n = 0, CITY = wd < 0;
    for (var h = 0; h < 24; h++) { me.push([0, 0]); ot.push([0, 0]); }
    yrs(a, b).forEach(function (y) { var v = W.x_wh[String(y)]; if (!v) return; (dy === 'nosun' ? [0] : dy === 'sun' ? [1] : [0, 1]).forEach(function (s) { sumIn(v[s]).forEach(function (hrs, k) { if (!CITY && k > 5) return; hrs.forEach(function (c, h) { var o = CITY || k === wd ? me : ot; o[h][0] += c[0]; o[h][1] += c[1]; }); }); }); });
    me.forEach(function (c) { n += c[0]; });
    var name = CITY ? 'Citywide' : W.wards[wd], yt = yearsText(a, b), days = dy === 'nosun' ? 'Monday to Saturday' : dy === 'sun' ? 'Sundays only' : 'every day', dlab = dy === 'nosun' ? 'no Sundays' : dy === 'sun' ? 'Sundays only' : 'all days';
    var foot = yt + ', ' + name + ', ' + dlab; if (n < MIN) return [empty('Too few complaints' + (CITY ? '' : ' in ' + name) + ' for these filters.'), n, null, foot];
    var ok = me.map(function (c, h) { return { h: h, r: rt(c), n: c[0] }; }).filter(function (x) { return x.n >= MIN; }), dayh = ok.filter(function (x) { return x.h >= 8 && x.h <= 19; }).sort(function (x, y) { return x.r - y.r; });
    var lo = dayh[0], hi = dayh[dayh.length - 1];
    var sub = dayh.length > 2 && hi.r - lo.r >= 0.05 ? (CITY ? 'Citywide' : 'In ' + name) + ', complaints filed in the ' + hr12(lo.h) + ' hour ended in a summons ' + pc(lo.r, 0) + ' of the time. In the ' + hr12(hi.h) + ' hour, it was ' + pc(hi.r, 0) + '.' : 'How often complaints' + (CITY ? '' : ' in ' + name) + ' end in a summons' + (CITY ? ' citywide' : '') + ', by the hour they were filed.';
    var Wt = 760, Ht = 360, pl = 44, pr = 10, pt = 26, pb = 46, pw = Wt - pl - pr, ph = Ht - pt - pb, bs = pt + ph, mx = Math.max.apply(null, ok.map(function (x) { return x.r; }).concat(ot.map(function (c) { return c[0] >= MIN ? rt(c) : 0; }))), top = Math.min(1, Math.max(0.5, Math.ceil(mx * 10 + 0.3) / 10)), sl = pw / 24, q = [], Y = function (v) { return bs - v / top * ph; };
    for (var g = 0; g <= top + 1e-9; g += 0.1) q.push('<line x1="' + pl + '" x2="' + (Wt - pr) + '" y1="' + Y(g).toFixed(1) + '" y2="' + Y(g).toFixed(1) + '" stroke="#3A3E41"/><text x="' + (pl - 7) + '" y="' + (Y(g) + 4).toFixed(1) + '" text-anchor="end" font-family="Inter" font-size="12" fill="#9598A0">' + Math.round(g * 100) + '%</text>');
    me.forEach(function (c, h) {
      var x = pl + h * sl, r = rt(c), few = c[0] < MIN, oc = ot[h], or = rt(oc);
      if (!few) q.push('<g><title>' + hr12(h) + ': ' + fn(c[1]) + ' summonses from ' + fn(c[0]) + ' complaints</title><rect x="' + (x + 3).toFixed(1) + '" y="' + Y(r).toFixed(1) + '" width="' + (sl - 6).toFixed(1) + '" height="' + Math.max(1, bs - Y(r)).toFixed(1) + '" rx="3" fill="' + ryg(r) + '"/></g>');
      if (oc[0] >= MIN) q.push('<line x1="' + (x + 1).toFixed(1) + '" x2="' + (x + sl - 1).toFixed(1) + '" y1="' + Y(or).toFixed(1) + '" y2="' + Y(or).toFixed(1) + '" stroke="#F4F1E8" stroke-width="2.6"/>');
      if (!few) { var ly = Y(r) - 6; if (oc[0] >= MIN && Y(or) < Y(r) + 1 && Y(r) - Y(or) < 20) ly = Y(or) - 6; q.push('<text x="' + (x + sl / 2).toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle" font-family="Inter" font-weight="700" font-size="11.5" fill="#F4F1E8">' + Math.round(r * 100) + '</text>'); }
      else q.push('<text x="' + (x + sl / 2).toFixed(1) + '" y="' + (bs - 6) + '" text-anchor="middle" font-family="Inter" font-size="12" fill="#9598A0">–</text>');
      if (h % 3 === 0) q.push('<text x="' + (x + sl / 2).toFixed(1) + '" y="' + (bs + 20) + '" text-anchor="middle" font-family="Inter" font-size="12.5" fill="#9598A0">' + hr12(h) + '</text>');
    });
    q.push('<line x1="' + pl + '" x2="' + (Wt - pr) + '" y1="' + bs + '" y2="' + bs + '" stroke="#5A5F62" stroke-width="1.5"/>');
    var svg = '<svg viewBox="0 0 ' + Wt + ' ' + Ht + '" style="width:100%;height:auto;display:block" role="img" aria-label="' + esc(name) + ' summons rate by hour filed">' + q.join('') + '</svg>';
    var sum = function (arr, f) { return arr.reduce(function (s, c, h) { return f(h) ? [s[0] + c[0], s[1] + c[1]] : s; }, [0, 0]); }, bands = [['8 AM and noon', function (h) { return h >= 8 && h < 12; }], ['noon and 4 PM', function (h) { return h >= 12 && h < 16; }], ['4 and 8 PM', function (h) { return h >= 16 && h < 20; }]];
    var bt = bands.map(function (x) { var m = sum(me, x[1]), o = sum(ot, x[1]); return m[0] >= MIN && (CITY || o[0] >= MIN) ? 'between ' + x[0] + ', <strong>' + pc(rt(m), 0) + '</strong>' + (CITY ? '' : ' against ' + pc(rt(o), 0)) : null; }).filter(Boolean);
    var ctx = (bt.length ? (CITY ? 'Citywide summons rate: ' : name + ' against the other wards: ') + bt.join('; ') + '.' : '') + ' <span style="color:var(--concrete)">Hours are when the complaint was filed, ' + days + '. A dash means fewer than ' + MIN + ' complaints.' + (CITY ? ' Includes blocks with no clear ward.' : '') + '</span>';
    return [kick('Summons rate by time of day, ' + name + ', ' + yt) + '<p class="subhead" style="max-width:36ch;margin-top:0">' + esc(sub) + '</p><div style="margin:20px 0 4px">' + (CITY ? '' : legend([[hex(YEL), name + ' (bars)'], ['#F4F1E8', 'All other wards (line)']])) + '<div style="margin-top:10px">' + svg + '</div></div><p class="context" style="max-width:70ch">' + ctx + '</p>', n, null, foot];
  };

  // ---------- summonses per day: one row per year, one bar per day ----------
  R.perday = function (a, b) {
    var P = W.x_pd, t0 = Date.parse(P.start + 'T00:00:00Z'), out = {}, hol = {}, ye = {}, ys = [], mx = 0;
    P.gap.concat(P.lost).forEach(function (i) { out[i] = 1; }); P.hol.forEach(function (h) { hol[h[0]] = h[1]; });
    var pick = function (v, i) { return IN === 'all' ? v[0][i] + v[1][i] : v[+IN][i]; }, z = function () { return [0, 0]; };
    var H0 = z(), H1 = z(), N0 = z(), N1 = z(), nn = 0, tt = 0;  // [summonses, days] on city holidays / other Mon-Sat days, before and since 2020
    for (var i = 0; i < P.n[0].length; i++) {
      var dt = new Date(t0 + i * 864e5), y = dt.getUTCFullYear(); if (y < a || y > b) continue;
      if (!ye[y]) { ye[y] = { d: [], n: z(), h: z() }; ys.push(y); }
      var t = pick(P.t, i), n = pick(P.n, i), wd = dt.getUTCDay(), k = hol[i] ? 'h' : wd === 0 ? 's' : 'n', doy = Math.round((Date.UTC(2000, dt.getUTCMonth(), dt.getUTCDate()) - Date.UTC(2000, 0, 1)) / 864e5);
      nn += n; tt += t; if (out[i]) { ye[y].d.push({ x: doy, k: 'o' }); continue; }
      mx = Math.max(mx, t); ye[y].d.push({ x: doy, k: k, t: t, n: n, dt: dt, name: hol[i] });
      if (wd === 0 || i < 231) continue;  // Sundays, and the rollout before Apr 9 2018
      var e = k === 'h' ? ye[y].h : ye[y].n; e[0] += t; e[1]++; var g = k === 'h' ? (y < 2020 ? H0 : H1) : (y < 2020 ? N0 : N1); g[0] += t; g[1]++;
    }
    if (!nn) return [empty(), 0];
    var av = function (v) { return v[1] ? v[0] / v[1] : null; }, r = function (v) { return v < 3 ? (Math.round(v * 10) / 10).toString() : String(Math.round(v)); }, sm = function (p, q) { return [p[0] + q[0], p[1] + q[1]]; };
    var big = ys.length <= 2, Wt = 860, pl = 52, pr = 64, pw = Wt - pl - pr, rh = big ? 260 : 58, gap = big ? (ys.length > 1 ? 80 : 46) : 16, pt = big ? 48 : 44, span = ys.length === 1 ? ye[ys[0]].d[ye[ys[0]].d.length - 1].x + 1 : 366, Ht = pt + ys.length * (rh + gap) + 14, bw = pw / span, top = Math.max(10, Math.ceil(mx / 20) * 20), q = [];
    var X = function (d) { return pl + d * bw; }, md = function (m, d) { return X((Date.UTC(2000, m, d) - Date.UTC(2000, 0, 1)) / 864e5); };
    if (!big) [[0, 1, 'New Year', 0], [0, 18, 'MLK', 1], [1, 20, "Presidents'", 0], [3, 9, 'Good Friday', 0], [4, 28, 'Memorial', 0], [5, 19, 'Juneteenth', 1], [6, 4, 'July 4', 0], [8, 4, 'Labor', 0], [9, 11, 'Columbus', 0], [10, 7, 'Election, Veterans', 1], [10, 27, 'Thanksgiving', 0], [11, 25, 'Christmas', 1]].forEach(function (l) {
      q.push('<text x="' + (l[2] === 'New Year' ? pl : md(l[0], l[1])).toFixed(1) + '" y="' + (l[3] ? 30 : 14) + '" text-anchor="' + (l[2] === 'New Year' ? 'start' : 'middle') + '" font-family="Inter" font-size="11.5" font-weight="600" fill="' + hex(RED) + '">' + l[2] + '</text>'); });
    ys.forEach(function (y, j) {
      var y0 = pt + j * (rh + gap) + rh, Y = function (v) { return y0 - v / top * rh; }, E = ye[y], pn = '', ps = '';
      (big ? [0, top / 4, top / 2, top * 3 / 4, top] : [0, top / 2]).forEach(function (g) { q.push('<line x1="' + pl + '" x2="' + (Wt - pr) + '" y1="' + Y(g).toFixed(1) + '" y2="' + Y(g).toFixed(1) + '" stroke="#3A3E41"/>' + (big ? '<text x="' + (pl - 7) + '" y="' + (Y(g) + 4).toFixed(1) + '" text-anchor="end" font-family="Inter" font-size="12" fill="#9598A0">' + g + '</text>' : '')); });
      if (!big) q.push('<text x="' + (pl - 9) + '" y="' + (y0 - rh / 2 + 9).toFixed(1) + '" text-anchor="end" font-family="Inter" font-weight="700" font-size="15" fill="#F4F1E8">' + y + '</text>');
      if (big) { var SH = { "New Year's Day": 'New Year', 'Martin Luther King Jr. Day': 'MLK', "Lincoln's Birthday": 'Lincoln', "Presidents' Day": "Presidents'", 'Memorial Day': 'Memorial', 'Independence Day': 'July 4', 'Labor Day': 'Labor', 'Columbus Day': 'Columbus', 'Election Day': 'Election', 'Veterans Day': 'Veterans', 'Day after Thanksgiving': '' }, lx = [-99, -99], seen = {};
        E.d.forEach(function (d) { if (d.k !== 'h') return; var nm = d.name.replace(' (observed)', ''), l = SH[nm] === undefined ? nm : SH[nm]; if (!l || (seen[l] && d.x - seen[l] < 9)) return; seen[l] = d.x; var w = l.length * 6.4, c = Math.max(X(d.x) + bw / 2, pl + w / 2), row = c - w / 2 > lx[0] + 6 ? 0 : 1; lx[row] = c + w / 2; q.push('<text x="' + c.toFixed(1) + '" y="' + (y0 - rh - 8 - row * 16).toFixed(1) + '" text-anchor="middle" font-family="Inter" font-size="12" font-weight="600" fill="' + hex(RED) + '">' + esc(l) + '</text>'); }); }
      E.d.forEach(function (d) {
        if (d.k === 'o') return; var x = X(d.x), h = Math.max(0, y0 - Y(d.t));
        if (d.k === 'h') q.push('<g><title>' + esc(d.name) + ', ' + MON[d.dt.getUTCMonth()] + ' ' + d.dt.getUTCDate() + ', ' + y + ': ' + d.t + ' summonses from ' + d.n + ' complaints</title><rect x="' + (x - bw * 0.6).toFixed(1) + '" y="' + (y0 - rh).toFixed(1) + '" width="' + (bw * 2.2).toFixed(1) + '" height="' + rh + '" fill="' + hex(RED) + '" fill-opacity=".2"/><rect x="' + (x - bw * 0.1).toFixed(1) + '" y="' + (y0 - h).toFixed(1) + '" width="' + (bw * 1.2).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + hex(RED) + '"/><path d="M' + (x + bw / 2).toFixed(1) + ' ' + (y0 + 2) + 'l3.4 6h-6.8z" fill="' + hex(RED) + '"/></g>');
        else { var seg = 'M' + x.toFixed(1) + ' ' + y0.toFixed(1) + 'v-' + h.toFixed(1) + 'h' + (bw * 0.86).toFixed(2) + 'v' + h.toFixed(1) + 'z';
          if (big) q.push('<path d="' + seg + '" fill="' + (d.k === 's' ? '#6F7479' : hex(YEL)) + '"><title>' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.dt.getUTCDay()] + ', ' + MON[d.dt.getUTCMonth()] + ' ' + d.dt.getUTCDate() + ', ' + y + ': ' + d.t + ' summonses from ' + d.n + ' complaints</title></path>'); else if (d.k === 's') ps += seg; else pn += seg; }
      });
      if (!big) q.push('<path d="' + pn + '" fill="' + hex(YEL) + '"/><path d="' + ps + '" fill="#6F7479"/>');
      if (E.h[1]) q.push('<text x="' + (Wt - pr + 8) + '" y="' + (y0 - rh / 2 + 1).toFixed(1) + '" font-family="Inter" font-weight="700" font-size="14" fill="' + hex(YEL) + '">' + r(av(E.n)) + '</text><text x="' + (Wt - pr + 8) + '" y="' + (y0 - rh / 2 + 18).toFixed(1) + '" font-family="Inter" font-weight="700" font-size="14" fill="' + hex(RED) + '">' + r(av(E.h)) + '</text>');
      if (big) { MON.forEach(function (m, k) { if (md(k, 1) > Wt - pr - 12) return; q.push('<text x="' + md(k, 1).toFixed(1) + '" y="' + (y0 + 24) + '" font-family="Inter" font-size="12.5" fill="#9598A0">' + m + '</text>'); }); if (ys.length > 1) q.push('<text x="' + (pl + 4) + '" y="' + (y0 - rh + 14) + '" font-family="Inter" font-weight="700" font-size="16" fill="#F4F1E8">' + y + '</text>'); }
    });
    if (!big) MON.forEach(function (m, k) { q.push('<text x="' + md(k, 1).toFixed(1) + '" y="' + (Ht - 6) + '" font-family="Inter" font-size="12" fill="#9598A0">' + m + '</text>'); });
    var svg = '<div style="overflow-x:auto"><svg viewBox="0 0 ' + Wt + ' ' + Ht + '" style="width:100%;min-width:640px;height:auto;display:block" role="img" aria-label="Summonses per day, one bar per day and one row per year, with city holidays in red">' + q.join('') + '</svg></div><p class="pd-swipe">Swipe the chart sideways to see all of it.</p>';
    var H = sm(H0, H1), N = sm(N0, N1), split = H0[1] && H1[1], sub = split ? 'Since 2020, summonses have nearly stopped on city holidays: ' + r(av(H1)) + ' a day, against ' + r(av(N1)) + ' on other days.' : H[1] ? 'On city holidays, complaints led to ' + r(av(H)) + ' summonses a day, against ' + r(av(N)) + ' on other days.' : 'How many summonses complaints led to, day by day.';
    var ctx = (split ? 'In 2018 and 2019, city holidays averaged <strong>' + r(av(H0)) + '</strong> summonses a day. Memorial Day, Labor Day, Columbus Day, Election Day and Veterans Day were still being ticketed.' : '') + (H[1] ? (split ? ' ' : '') + '“Other days” are Monday to Saturday.' : '') + (!big || H[1] ? (big ? ' At the right of the chart' : ' At the right of each row') + ': the average on other days (yellow) and on holidays (red).' : '');
    var note = 'Counts only summonses that came from WOTS complaints, by the day the complaint was filed. Holidays are the 15 days the city closes for, including Good Friday, Election Day and the day after Thanksgiving, on the day they’re observed.' + (a < 2019 ? ' Averages start April 9, 2018, once WOTS was in regular use.' : '') + (a <= 2022 && b >= 2022 ? ' No complaints exist for January 26 to February 10, 2022.' : '') + (a <= 2025 && b >= 2025 ? ' October 31 to November 6, 2025 is left blank because the city lost those outcomes.' : '');
    return [kick('Summonses per day, ' + yearsText(a, b)) + '<p class="subhead" style="max-width:36ch;margin-top:0">' + esc(sub) + '</p><div style="margin:20px 0 4px">' + legend([[hex(YEL), 'Monday to Saturday'], ['#6F7479', 'Sunday'], [hex(RED), 'City holiday']]) + '<div style="margin-top:12px">' + svg + '</div></div><p class="context" style="max-width:74ch">' + ctx + ' <span style="color:var(--concrete)">' + note + '</span></p>', nn];
  };
