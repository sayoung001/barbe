/* 견적 계산. 금액 · 옵션은 build.py 가 넣은 BARBE_PRICE 한 곳에서 온다 */
(function () {
  var P = window.BARBE_PRICE, F = document.getElementById('qform');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var won = function (n) { return n.toLocaleString('ko-KR') + '원'; };
  var SV = {}; P.services.forEach(function (s) { SV[s.id] = s; });
  var OP = {}; P.options.forEach(function (o) { OP[o.id] = o; });

  function read() {
    var st = { svc: {}, opt: {}, rush: (F.querySelector('input[name="rush"]:checked') || {}).value || '' };
    P.services.forEach(function (s) { st.svc[s.id] = Number((F.querySelector('input[name="' + s.id + '"]:checked') || {}).value || 0); });
    P.options.forEach(function (o) {
      var el = F.elements[o.id];
      st.opt[o.id] = o.kind === 'qty' ? Math.max(0, Math.min(o.max, parseInt(el.value, 10) || 0)) : (el.checked ? 1 : 0);
    });
    return st;
  }

  /* 고를 수 없는 칸 정리: 압축강도 PREMIUM = 나머지 포함, 자재 추가 = 자재검수 STANDARD · DELUXE 일 때만 */
  function rules(st) {
    var all = st.svc.A === 3;
    P.services.forEach(function (s) {
      if (s.id === 'A') return;
      var fs = $('[data-s="' + s.id + '"]');
      $$('input', fs).forEach(function (i) { i.disabled = all && i.value !== '0'; });
      if (all && st.svc[s.id]) { fs.querySelector('input[value="0"]').checked = true; st.svc[s.id] = 0; }
      $('[data-inc]', fs).hidden = !all;
    });
    P.options.forEach(function (o) {
      var row = $('[data-o="' + o.id + '"]'), why = $('.opt-why', row), el = F.elements[o.id], off = '';
      if (all && !o.keep) off = '압축강도 PREMIUM에 포함';
      else if (o.needs === 'B12' && !(st.svc.B === 1 || st.svc.B === 2)) off = st.svc.B === 3 ? '자재검수 PREMIUM은 자재 수 제한 없음' : '자재검수 STANDARD · DELUXE를 고르면 쓸 수 있습니다';
      row.classList.toggle('off', !!off); why.hidden = !off; why.textContent = off;
      $$('input,button', row).forEach(function (i) { i.disabled = !!off; });
      if (off && st.opt[o.id]) { if (o.kind === 'qty') el.value = 0; else el.checked = false; st.opt[o.id] = 0; }
      if (o.kind === 'qty' && !off) {
        $('[data-d="-1"]', row).disabled = st.opt[o.id] <= 0;
        $('[data-d="1"]', row).disabled = st.opt[o.id] >= o.max;
        el.value = st.opt[o.id];
      }
    });
    var fastP = all ? P.rushAPremium : P.rush[1].price;
    $('[data-rush-p="fast"]').textContent = won(fastP);
    return fastP;
  }

  function calc() {
    var st = read(), fastP = rules(st), lines = [], total = 0, base = 0, extra = 0, km = [];
    P.services.forEach(function (s) {
      var n = st.svc[s.id]; if (!n) return;
      var p = s.pk[n - 1]; total += p.price; base = Math.max(base, p.days); km.push(s);
      lines.push([s.name + ' ' + p.lv, p.t, p.price]);
    });
    if (st.svc.A === 3) lines.push(['다른 서비스 · 옵션', '압축강도 PREMIUM에 포함', 0, 'inc']);
    P.options.forEach(function (o) {
      var q = st.opt[o.id]; if (!q) return;
      total += o.price * q; extra += (o.days || 0) * q;
      lines.push([o.t + (o.kind === 'qty' ? ' ' + q + o.unit : ''), '', o.price * q]);
    });
    if (st.rush === 'fast') { total += fastP; lines.push(['빠른마감 (작업 기간 절반)', '', fastP]); }
    var days = base + extra;
    var dTxt = !lines.length ? '-' : (st.rush === 'fast' ? Math.ceil(days / 2) : days) + '일';
    return { st: st, lines: lines, total: total, free: Math.floor(total / P.freePer), days: dTxt, km: km };
  }

  function hash(st) {
    var s = P.services.map(function (x) { return st.svc[x.id]; }).join('');
    var o = P.options.map(function (x) { return st.opt[x.id]; }).join('');
    return 's=' + s + '&o=' + o + (st.rush ? '&r=' + st.rush : '');
  }
  function load() {
    F.reset();
    var h = {}; location.hash.slice(1).split('&').forEach(function (kv) { var p = kv.split('='); if (p.length === 2) h[p[0]] = p[1]; });
    (h.s || '').split('').forEach(function (v, i) { var s = P.services[i]; if (!s || !/^[0-3]$/.test(v)) return; var r = F.querySelector('input[name="' + s.id + '"][value="' + v + '"]'); if (r) r.checked = true; });
    (h.o || '').split('').forEach(function (v, i) { var o = P.options[i]; if (!o || !/^[0-9]$/.test(v)) return; var el = F.elements[o.id]; if (o.kind === 'qty') el.value = Math.min(o.max, Number(v)); else el.checked = v === '1'; });
    if (h.r) { var r = F.querySelector('input[name="rush"][value="' + h.r + '"]'); if (r) r.checked = true; }
  }

  var R;
  function render() {
    R = calc();
    var ol = $('[data-lines]'); ol.innerHTML = '';
    if (!R.lines.length) { var e = document.createElement('li'); e.className = 'empty'; e.textContent = '아직 고른 서비스가 없습니다.'; ol.appendChild(e); }
    R.lines.forEach(function (l) {
      var li = document.createElement('li'); if (l[3]) li.className = l[3];
      var a = document.createElement('span'); a.textContent = l[0] + (l[1] ? ' · ' + l[1] : '');
      var b = document.createElement('span'); b.textContent = l[3] ? '포함' : won(l[2]);
      li.appendChild(a); li.appendChild(b); ol.appendChild(li);
    });
    $('[data-total]').textContent = won(R.total); $('[data-total2]').textContent = won(R.total);
    $('[data-free]').textContent = R.free + '건'; $('[data-days]').textContent = R.days;
    var km = $('[data-km]'), ul = $('[data-km-list]'); ul.innerHTML = ''; km.hidden = !R.km.length;
    R.km.forEach(function (s) { var li = document.createElement('li'), a = document.createElement('a'); a.href = s.kmong; a.target = '_blank'; a.rel = 'noopener'; a.textContent = s.name + ' (크몽에서 문의)'; li.appendChild(a); ul.appendChild(li); });
    history.replaceState(null, '', '#' + hash(R.st));
    $('[data-msg]').textContent = '';
  }

  function text() {
    var t = ['[바흐브 견적 문의]'];
    if (!R.lines.length) t.push('· 아직 고른 서비스가 없습니다');
    R.lines.forEach(function (l) { t.push('· ' + l[0] + (l[1] ? ' (' + l[1] + ')' : '') + ' ' + (l[3] ? '포함' : won(l[2]))); });
    t.push('합계 ' + won(R.total) + ' / 무료 기능 ' + R.free + '건 / 작업 기간 ' + R.days);
    t.push('견적 링크: ' + location.href);
    return t.join('\n');
  }
  function copy(s, done) {
    var ok = function () { $('[data-msg]').textContent = done; };
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(s).then(ok, fallback); } else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = s; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { $('[data-msg]').textContent = '복사가 막혀 있습니다. 화면의 견적을 직접 적어 보내 주세요.'; }
      document.body.removeChild(ta);
    }
  }

  F.addEventListener('change', render);
  F.addEventListener('input', function (e) { if (e.target.type === 'number') render(); });
  $$('.step button', F).forEach(function (b) {
    b.addEventListener('click', function () { var i = b.parentNode.querySelector('input'); i.value = Math.max(0, Math.min(Number(i.max), (parseInt(i.value, 10) || 0) + Number(b.getAttribute('data-d')))); render(); });
  });
  $('[data-copy]').addEventListener('click', function () { copy(text(), '견적 내용을 복사했습니다.'); });
  $('[data-link]').addEventListener('click', function () { copy(location.href, '견적 링크를 복사했습니다. 이 주소를 열면 같은 견적이 다시 나옵니다.'); });
  $('[data-kakao]').addEventListener('click', function () {
    copy(text(), '견적을 복사했습니다. 열린 카카오톡 대화창에 붙여 넣어 주세요.');
    window.open(P.kakaoChat, '_blank', 'noopener');
  });

  /* 휴대폰 하단 합계 띠: 견적 칸이 보이면 숨긴다 */
  var bar = $('[data-bar]');
  if ('IntersectionObserver' in window && bar) new IntersectionObserver(function (es) { bar.style.visibility = es[0].isIntersecting ? 'hidden' : ''; }).observe($('.sum'));

  var sq = $('[data-sch-quote]'); if (sq) sq.textContent = '가장 빠른 착수 가능일: ' + BarbeSch.fmt(BarbeSch.first()) + '. 착수일은 결제 · 자료 전달 뒤 확정됩니다.';

  window.addEventListener('hashchange', function () { load(); render(); });
  load(); render();
})();
