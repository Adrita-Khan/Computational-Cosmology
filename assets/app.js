(function () {
  var $ = function (s) { return document.querySelector(s); };
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var root = document.documentElement, body = document.body;

  // reading settings
  var panel = $('#prefs'), pbtn = $('#prefs-btn');
  function paintPrefs() {
    document.querySelectorAll('[data-pref]').forEach(function (x) {
      x.setAttribute('aria-pressed', root.dataset[x.dataset.pref] === x.dataset.val);
    });
  }
  function closePrefs() { panel.hidden = true; pbtn.setAttribute('aria-expanded', 'false'); }
  pbtn.onclick = function () { panel.hidden = !panel.hidden; pbtn.setAttribute('aria-expanded', !panel.hidden); box.hidden = true; };
  panel.addEventListener('click', function (e) {
    var x = e.target.closest('[data-pref]');
    if (!x) return;
    ccPrefs.save(x.dataset.pref, x.dataset.val);
    paintPrefs();
    window.dispatchEvent(new Event(x.dataset.pref === 'theme' ? 'themechange' : 'resize'));
  });
  paintPrefs();
  // keep settings in step after Back/Forward and with changes made in other tabs
  function resync() {
    ccPrefs.apply(); paintPrefs();
    window.dispatchEvent(new Event('themechange'));
  }
  addEventListener('pageshow', function (e) { if (e.persisted) resync(); });
  addEventListener('storage', function (e) { if (!e.key || e.key.indexOf('cc-') === 0) resync(); });

  // contents drawer
  var side = $('#side'), menu = $('#menu');
  function setMenu(open) {
    side.classList.toggle('open', open); body.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', open);
  }
  menu.onclick = function (e) { e.stopPropagation(); setMenu(!side.classList.contains('open')); };
  document.addEventListener('click', function (e) {
    if (!side.contains(e.target)) setMenu(false);
    if (!e.target.closest('.search')) box.hidden = true;
    if (!e.target.closest('#prefs, #prefs-btn')) closePrefs();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { setMenu(false); closePrefs(); }
  });
  var act = side.querySelector('[data-ch].active');
  if (act) side.scrollTop = Math.max(0, act.offsetTop - side.clientHeight / 3);

  // on-page contents: open as a side rail on wide screens, collapsed otherwise
  var rail = $('.rail'), links = [];
  if (rail) {
    var wide = matchMedia('(min-width:1320px)');
    var sync = function () { rail.open = wide.matches; };
    sync(); wide.addEventListener('change', sync);
    rail.addEventListener('click', function (e) { if (e.target.closest('a') && !wide.matches) rail.open = false; });
    links = [].slice.call(rail.querySelectorAll('a'));
  }
  var bar = $('.readbar i'), up = $('#totop'), queued = false;
  function onScroll() {
    queued = false;
    var max = root.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    up.hidden = scrollY < 900;
    var cur = null;
    links.forEach(function (a) {
      var t = document.getElementById(a.hash.slice(1));
      if (t && t.getBoundingClientRect().top < 140) cur = a;
    });
    links.forEach(function (a) { a.classList.toggle('cur', a === cur); });
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  up.onclick = function () { scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };

  // resume at the last chapter read
  if (body.dataset.chapter) set('cc-last', +body.dataset.chapter);
  var start = $('#start'), last = get('cc-last', 0);
  if (start && last >= 1 && last <= 28) {
    start.href = 'ch' + (last < 10 ? '0' : '') + last + '.html';
    start.textContent = 'Continue with Chapter ' + last;
  }
  var spec = $('#spec-label');
  document.querySelectorAll('.lines a').forEach(function (a) {
    a.onmouseenter = a.onfocus = function () { spec.textContent = a.dataset.title; };
    a.onmouseleave = a.onblur = function () { spec.textContent = spec.dataset.default; };
  });

  // progress
  var done = get('cc-done', []);
  function paint() {
    document.querySelectorAll('.side [data-ch], .card[data-ch], .lines [data-ch]').forEach(function (a) {
      a.classList.toggle('is-done', done.indexOf(+a.dataset.ch) >= 0);
    });
    $('.progress .bar i').style.width = (100 * done.length / 28) + '%';
    $('.progress span').textContent = done.length + ' of 28 chapters done';
    var sc = $('#spec-count');
    if (sc) sc.textContent = done.length + ' of 28 done';
    var b = $('#done');
    if (b) {
      var on = done.indexOf(+b.dataset.ch) >= 0;
      b.classList.toggle('on', on);
      b.textContent = on ? '✓ Done (click to undo)' : 'Mark chapter as done';
    }
  }
  var b = $('#done');
  if (b) b.onclick = function () {
    var n = +b.dataset.ch, i = done.indexOf(n);
    if (i >= 0) done.splice(i, 1); else done.push(n);
    set('cc-done', done); paint();
  };
  paint();

  // figures
  var lb = $('#lightbox');
  document.querySelectorAll('.zoom').forEach(function (z) {
    z.onclick = function () {
      var im = z.querySelector('img'), t = lb.querySelector('img');
      t.src = im.src; t.alt = im.alt; lb.showModal();
    };
  });
  lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });

  // search
  var q = $('#q'), box = $('#results'), sel = -1;
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) { return s.toLowerCase().replace(/[–—-]/g, ' '); }
  q.addEventListener('input', function () {
    var terms = norm(q.value).split(/\s+/).filter(Boolean);
    sel = -1;
    if (!terms.length) { box.hidden = true; return; }
    var hits = [];
    (window.SEARCH || []).forEach(function (s) {
      var t = norm(s.t + ' ' + s.c), x = norm(s.x), score = 0;
      for (var i = 0; i < terms.length; i++) {
        var a = t.indexOf(terms[i]) >= 0, c = x.indexOf(terms[i]) >= 0;
        if (!a && !c) return;
        score += a ? 10 : 1;
      }
      var p = x.indexOf(terms[0]);
      var snip = s.x.replace(/\$[^$]*\$/g, ' … ');
      p = norm(snip).indexOf(terms[0]);
      hits.push({ s: s, score: score, snip: snip.slice(Math.max(0, p - 50), Math.max(0, p - 50) + 150) });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    box.innerHTML = hits.length ? hits.slice(0, 15).map(function (h) {
      return '<a href="' + h.s.u + '"><small>' + esc(h.s.c) + '</small><b>' + esc(h.s.t.replace(/\$/g, '')) + '</b><small>' + esc(h.snip) + '</small></a>';
    }).join('') : '<p>No results. Try a shorter word.</p>';
    box.hidden = false;
  });
  box.addEventListener('click', function () { box.hidden = true; });
  q.addEventListener('keydown', function (e) {
    var as = box.querySelectorAll('a');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!as.length) return;
      e.preventDefault();
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length;
      as.forEach(function (a, i) { a.classList.toggle('sel', i === sel); });
      as[sel].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && as.length) { as[Math.max(sel, 0)].click(); location.href = as[Math.max(sel, 0)].href; }
    else if (e.key === 'Escape') { box.hidden = true; q.blur(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
  });
})();
