// Embed mode: ?card=<id> shows one card (or ?card=appendix-a … appendix-d) and reports its height to the host page.
(function () {
  var id = new URLSearchParams(location.search).get('card'); if (!id) return;
  var keep = document.getElementById('card-' + id);
  var ap = id.match(/^appendix-([a-d])$/); if (ap) keep = document.querySelectorAll('.appx')['abcd'.indexOf(ap[1])];
  document.documentElement.classList.add('embed');
  document.querySelectorAll('section.card, .sec-head, .appx').forEach(function (el) { if (el !== keep) el.style.display = 'none'; });
  if (!keep) { var m = document.querySelector('main.gallery'); m.insertAdjacentHTML('afterbegin', '<p style="color:#ccc;font:16px Inter,sans-serif;padding:20px">No card named “' + id.replace(/[<>&"]/g, '') + '”.</p>'); }
  var last = 0;
  function send() { var h = Math.ceil(document.documentElement.getBoundingClientRect().height); if (h !== last) { last = h; parent.postMessage({ type: 'jc-embed-height', card: id, height: h }, '*'); } }
  if (window.ResizeObserver) new ResizeObserver(send).observe(document.body);
  window.addEventListener('load', send); setTimeout(send, 300); setTimeout(send, 1500);
})();
