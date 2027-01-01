// Embeds (?card=…) use a light scheme: white background, black text. The full card page stays dark.
(function () {
  if (!new URLSearchParams(location.search).get('card')) return;
  window.JC_LIGHT = 1; document.documentElement.classList.add('embed', 'light');
  var GEN = { '#F4F1E8': ['#111111', '#333333'], '#9598A0': ['#555555', '#888888'], '#3A3E41': ['#E3E3E3', '#E3E3E3'], '#5A5F62': ['#B5B5B5', '#9A9A9A'],
    '#1B1D1E': ['#111111', '#FFFFFF'], '#26292B': ['#F0F0F0', '#F0F0F0'], '#454A4D': ['#BDBDBD', '#BDBDBD'], '#6C7073': ['#666666', '#666666'],
    '#6F7479': ['#BBBBBB', '#BBBBBB'], '#4A4E51': ['#D9D9D9', '#D9D9D9'], '#3D4245': ['#E0E0E0', '#E0E0E0'] };
  var STACK = { '#1B1D1E': '#111111', '#F4F1E8': '#8A8F94', '#6F7479': '#C4C7CA', '#4A4E51': '#E6E6E6' };
  function fix(el) {
    var inStack = el.closest && el.closest('.stack, .legend');
    ['fill', 'stroke'].forEach(function (a, k) {
      var v = el.getAttribute && el.getAttribute(a); if (!v) return; var u = v.toUpperCase();
      var n = inStack && STACK[u] ? STACK[u] : GEN[u] ? GEN[u][a === 'fill' ? 0 : 1] : null;
      if (n && n !== v) el.setAttribute(a, n);
    });
    var st = el.getAttribute && el.getAttribute('style');
    if (st && /#[0-9a-f]{6}/i.test(st)) {
      var ns = st.replace(/#[0-9a-f]{6}/gi, function (h) { var u = h.toUpperCase(); return inStack && STACK[u] ? STACK[u] : GEN[u] ? GEN[u][0] : h; });
      if (ns !== st) el.setAttribute('style', ns);
    }
  }
  function sweep(root) { if (root.nodeType !== 1) return; fix(root); root.querySelectorAll('[fill],[stroke],[style]').forEach(fix); }
  document.addEventListener('DOMContentLoaded', function () {
    sweep(document.body);
    new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === 'childList') m.addedNodes.forEach(sweep); else fix(m.target); }); })
      .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['fill', 'stroke', 'style'] });
  });
})();
