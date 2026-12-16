(function () {
  var g = function (id) { return document.getElementById(id); };
  var deck = [], total = 0, known = 0;
  function load() {
    var v = g('fc-scope').value;
    deck = window.CARDS.filter(function (c) {
      return v === 'all' || (v[0] === 'p' ? c.p === v.slice(1) : c.n === +v.slice(1));
    });
    total = deck.length; known = 0; show();
  }
  function show() {
    var c = deck[0], fin = !c;
    g('fc-a').hidden = true; g('fc-again').hidden = g('fc-know').hidden = true;
    g('fc-show').hidden = fin; g('fc-restart').hidden = !fin;
    g('fc-count').textContent = known + ' of ' + total + ' known';
    if (fin) { g('fc-q').textContent = 'All cards in this set are done.'; g('fc-link').textContent = ''; return; }
    g('fc-q').innerHTML = c.q; g('fc-a').innerHTML = c.a;
    var l = g('fc-link'); l.href = c.u; l.textContent = 'Chapter ' + c.n + ': ' + c.t;
  }
  function reveal() {
    if (!deck.length) return;
    g('fc-a').hidden = false; g('fc-show').hidden = true; g('fc-again').hidden = g('fc-know').hidden = false;
  }
  function next(ok) {
    var c = deck.shift();
    if (ok) known++; else deck.push(c);
    show();
  }
  g('fc-scope').onchange = load;
  g('fc-restart').onclick = load;
  g('fc-shuffle').onclick = function () {
    for (var i = deck.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    show();
  };
  g('fc-show').onclick = reveal;
  g('fc-again').onclick = function () { next(false); };
  g('fc-know').onclick = function () { next(true); };
  document.addEventListener('keydown', function (e) {
    if (/INPUT|SELECT|BUTTON|A/.test(document.activeElement.tagName)) return;
    var shown = !g('fc-a').hidden;
    if (e.key === ' ' && !shown) { e.preventDefault(); reveal(); }
    else if (e.key === '1' && shown) next(false);
    else if (e.key === '2' && shown) next(true);
  });
  load();
})();
