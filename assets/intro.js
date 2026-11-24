/* 소개 페이지: 탭 · 분류 · 크게 보기 · 달력 */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* 탭: 주소 끝(#svc · #price · #sch)으로 바로 열 수 있다 */
  var panels = $$('.panel'), tabs = $$('.tabs [data-tab]');
  function openTab(id, scroll) {
    if (!$('#' + id)) id = 'svc';
    panels.forEach(function (p) { p.classList.toggle('on', p.id === id); });
    tabs.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('data-tab') === id ? 'true' : 'false'); });
    if (scroll) { var nav = $('.tabs'), y = nav.getBoundingClientRect().top + window.pageYOffset - 8; if (y < window.pageYOffset) window.scrollTo(0, y); }
  }
  $$('[data-tab]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); var id = a.getAttribute('data-tab'); history.replaceState(null, '', '#' + id); openTab(id, true); });
  });
  window.addEventListener('hashchange', function () { openTab(location.hash.slice(1), false); });
  openTab(location.hash.slice(1) || 'svc', false);

  /* 분류 */
  var fb = $$('.chipbtn'), cards = $$('.card');
  fb.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-f');
      fb.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      cards.forEach(function (c) { c.hidden = !!k && c.getAttribute('data-k') !== k; });
    });
  });

  /* 크게 보기: 그림은 가로 2000px. 기본 폭은 화면에 맞추고 －/＋ 로 키운다 */
  var G = window.BARBE_GALLERY || {}, N = Object.keys(G).length, cur = 0, z = 1, Z = [1, 1.5, 2], last = null;
  var lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', '그림 크게 보기');
  lb.innerHTML = '<div class="lb-top"><b></b><div class="lb-btns"><button type="button" data-z="-1" aria-label="작게">－</button><span class="lb-zl">100%</span><button type="button" data-z="1" aria-label="크게">＋</button>' +
    '<button type="button" data-m="-1">‹ 이전</button><button type="button" data-m="1">다음 ›</button><button type="button" class="x">닫기 ×</button></div></div><div class="lb-in"></div>';
  document.body.appendChild(lb);
  var title = $('b', lb), inner = $('.lb-in', lb), zl = $('.lb-zl', lb);
  function base() { return Math.min(1180, Math.round(window.innerWidth * 0.96)); }
  function applyZ() { inner.style.width = Math.round(base() * z) + 'px'; zl.textContent = Math.round(z * 100) + '%'; }
  function open(k) {
    cur = (k + N) % N; var g = G[cur];
    title.textContent = (cur + 1) + ' / ' + N + '  ' + g.t;
    inner.innerHTML = '';
    g.i.forEach(function (u) { var im = document.createElement('img'); im.src = u; im.alt = g.t; im.decoding = 'async'; inner.appendChild(im); });
    lb.classList.add('on'); applyZ(); lb.scrollTop = 0; lb.scrollLeft = 0; document.body.style.overflow = 'hidden';
    $('.x', lb).focus();
  }
  function close() { lb.classList.remove('on'); document.body.style.overflow = ''; if (last) last.focus(); }
  $$('[data-z]', lb).forEach(function (b) { b.addEventListener('click', function () { var i = Z.indexOf(z) + Number(b.getAttribute('data-z')); if (i >= 0 && i < Z.length) { z = Z[i]; applyZ(); } }); });
  $$('[data-m]', lb).forEach(function (b) { b.addEventListener('click', function () { open(cur + Number(b.getAttribute('data-m'))); }); });
  $('.x', lb).addEventListener('click', close);
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target === inner) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('on')) return;
    if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') open(cur + 1); if (e.key === 'ArrowLeft') open(cur - 1);
  });
  window.addEventListener('resize', function () { if (lb.classList.contains('on')) applyZ(); });
  $$('.card a').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); last = a; open(Number(a.getAttribute('data-i'))); });
  });

  /* 달력 */
  var box = $('[data-sch]'); if (box) BarbeSch.calendar(box, 3);
  var note = $('[data-sch-note]'); if (note) { note.textContent = BarbeSch.note; note.hidden = !BarbeSch.note; }
})();
