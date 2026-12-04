/* Offerings browser. Local only. Works on the static list; without JS the full list is readable. */
(function () {
  'use strict';
  function norm(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').trim(); }
  function matches(text, q) { var w = norm(q).split(/\s+/).filter(Boolean), h = norm(text); return w.every(function (x) { return h.indexOf(x) !== -1; }); }
  window.SerosOfferings = { matches: matches, norm: norm };
  if (typeof document === 'undefined') return;
  var box = document.querySelector('[data-offer-controls]');
  if (!box) return;
  box.hidden = false;
  document.querySelectorAll('[data-offer-enhance]').forEach(function (n) { n.hidden = false; });
  var search = document.getElementById('offer-search'), area = document.getElementById('offer-area');
  var chips = [].slice.call(document.querySelectorAll('[data-type-chip]'));
  var status = document.querySelector('[data-offer-status]'), empty = document.querySelector('[data-offer-empty]');
  var groups = [].slice.call(document.querySelectorAll('[data-group]'));
  var items = [].slice.call(document.querySelectorAll('[data-offer]'));
  items.forEach(function (li) { var n = li.querySelector('.name'); n.dataset.raw = n.textContent; });
  var total = items.length, type = '', timer;
  function hl(el, q) {
    var raw = el.dataset.raw, w = norm(q).split(/\s+/).filter(Boolean);
    if (!w.length) { el.textContent = raw; return; }
    var re = new RegExp('(' + w.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
    el.textContent = '';
    raw.split(re).forEach(function (part, i) {
      if (i % 2) { var m = document.createElement('mark'); m.textContent = part; el.appendChild(m); } else el.appendChild(document.createTextNode(part));
    });
  }
  function apply(push) {
    var q = search.value, a = area.value, shown = 0;
    groups.forEach(function (g) {
      var label = g.querySelector('h2').firstChild.textContent, inA = !a || g.getAttribute('data-group') === a, c = 0;
      g.querySelectorAll('[data-offer]').forEach(function (li) {
        var ok = inA && (!type || li.getAttribute('data-unit') === type) && matches(li.textContent + ' ' + label, q);
        li.hidden = !ok; if (ok) { c++; hl(li.querySelector('.name'), q); }
      });
      g.hidden = c === 0; g.querySelector('[data-group-count]').textContent = c; shown += c;
    });
    empty.hidden = shown !== 0;
    status.textContent = shown === total ? 'Showing all ' + total + ' offerings.' : 'Showing ' + shown + ' of ' + total + ' offerings.';
    if (push) {
      var u = new URL(location.href);
      ['q', 'area', 'type'].forEach(function (k) { u.searchParams.delete(k); });
      if (q) u.searchParams.set('q', q); if (a) u.searchParams.set('area', a); if (type) u.searchParams.set('type', type);
      history.replaceState(null, '', u);
    }
  }
  function setType(t) { type = t; chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-type-chip') === t)); }); }
  search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { apply(true); }, 120); });
  area.addEventListener('change', function () { apply(true); });
  chips.forEach(function (c) { c.addEventListener('click', function () { setType(c.getAttribute('data-type-chip')); apply(true); }); });
  document.querySelector('[data-offer-clear]').addEventListener('click', function () { search.value = ''; area.value = ''; setType(''); apply(true); search.focus(); });
  addEventListener('keydown', function (e) { if (e.key === '/' && document.activeElement !== search && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); search.focus(); } });
  var p = new URLSearchParams(location.search);
  if (p.get('q')) search.value = p.get('q');
  if (p.get('area')) area.value = p.get('area');
  setType(p.get('type') || '');
  apply(false);
  window.SerosOfferings.filter = function (o) { o = o || {}; search.value = o.query || ''; area.value = o.area || ''; setType(o.type || ''); apply(true); return status.textContent; };
})();
