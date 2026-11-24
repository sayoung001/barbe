/* 공통: 접수 일정 읽기 (schedule.js 의 세 줄) */
document.documentElement.classList.add('js');
window.BarbeSch = (function () {
  var cfg = window.BARBE_SCHEDULE || {};
  var KINDS = { '가능': 'open', '마감': 'full', '휴무': 'off' };
  var LABEL = { open: '접수 가능', full: '마감', off: '휴무' };
  var SHORT = { open: '가능', full: '마감', off: '휴무' };
  var DAYS = '일월화수목금토';
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var key = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var weekly = {}, except = {};
  String(cfg.week || '').split(',').forEach(function (t) {
    var kv = t.split(':'); if (kv.length !== 2) return;
    var i = DAYS.indexOf(kv[0].trim()), k = KINDS[kv[1].trim()];
    if (i >= 0 && k) weekly[i] = k;
  });
  String(cfg.except || '').split(',').forEach(function (t) {
    var sp = t.trim().split(/\s+/); if (sp.length < 2) return;
    var md = sp[0].replace('.', '/').split('/'), k = KINDS[sp[sp.length - 1]];
    var m = parseInt(md[0], 10), d = parseInt(md[1], 10); if (!m || !d || !k) return;
    var y = today.getFullYear(); if (m < today.getMonth() + 1 - 5) y++;
    except[y + '-' + pad(m) + '-' + pad(d)] = k;
  });
  function kindOf(d) { return except[key(d)] || weekly[d.getDay()] || ''; }
  function first(limit) {
    for (var i = 0; i < (limit || 60); i++) {
      var d = new Date(today); d.setDate(today.getDate() + i);
      if (kindOf(d) === 'open') return d;
    }
    return null;
  }
  function fmt(d) { return d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAYS.charAt(d.getDay()) + ')' : '문의 주세요'; }
  function el(t, cls, txt) { var e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function calendar(box, weeks) {
    box.innerHTML = '';
    var lg = el('ul', 'legend');
    ['open', 'full', 'off'].forEach(function (k) { var li = el('li'); li.appendChild(el('i', k)); li.appendChild(document.createTextNode(LABEL[k])); lg.appendChild(li); });
    box.appendChild(lg);
    var cal = el('div', 'cal'); cal.setAttribute('role', 'list'); box.appendChild(cal);
    DAYS.split('').forEach(function (w) { var h = el('div', 'wd', w); h.setAttribute('aria-hidden', 'true'); cal.appendChild(h); });
    var start = new Date(today); start.setDate(today.getDate() - today.getDay());
    for (var i = 0; i < weeks * 7; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i);
      var past = d < today, k = kindOf(d);
      var c = el('div', 'day' + (past ? ' past' : '') + (d.getTime() === today.getTime() ? ' today' : ''));
      c.setAttribute('role', 'listitem');
      c.setAttribute('aria-label', (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + DAYS.charAt(d.getDay()) + '요일' + (!past && k ? ', ' + LABEL[k] : ''));
      c.appendChild(el('div', 'dn', (d.getDate() === 1 ? (d.getMonth() + 1) + '/' : '') + d.getDate()));
      if (!past && k) { var s = el('div', 'ds ' + k); s.appendChild(el('span', 'l', SHORT[k])); c.appendChild(s); }
      cal.appendChild(c);
    }
    var nx = el('div', 'next'); nx.appendChild(el('span', '', '가장 빠른 착수 가능일')); nx.appendChild(el('b', '', fmt(first())));
    box.appendChild(nx);
  }
  return { note: cfg.note || '', calendar: calendar, first: first, fmt: fmt };
})();
