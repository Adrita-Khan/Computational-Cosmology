(function () {
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d; }
  function slider(k, label, min, max, step, val) {
    return '<label><span>' + label + ': <b data-v="' + k + '">' + val + '</b></span><input type="range" data-k="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></label>';
  }
  function vals(root) {
    var o = {};
    root.querySelectorAll('input[data-k]').forEach(function (i) {
      o[i.dataset.k] = +i.value;
      root.querySelector('[data-v="' + i.dataset.k + '"]').textContent = i.value;
    });
    return o;
  }
  function ctx(c) {
    var r = window.devicePixelRatio || 1, s = c.clientWidth || 360;
    c.width = c.height = Math.round(s * r);
    var x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, s, s);
    x.font = '11px system-ui'; return { x: x, s: s };
  }
  function axes(c, o) {
    var k = ctx(c), x = k.x, s = k.s, L = 44, R = 12, T = 26, B = 38;
    var X = function (v) { return L + (v - o.x0) / (o.x1 - o.x0) * (s - L - R); };
    var Y = function (v) { return s - B - (v - o.y0) / (o.y1 - o.y0) * (s - T - B); };
    x.strokeStyle = css('--line'); x.fillStyle = css('--muted'); x.lineWidth = 1;
    (o.xt || []).forEach(function (t) { x.beginPath(); x.moveTo(X(t[0]), T); x.lineTo(X(t[0]), s - B); x.stroke(); x.textAlign = 'center'; x.fillText(t[1], X(t[0]), s - B + 14); });
    (o.yt || []).forEach(function (t) { x.beginPath(); x.moveTo(L, Y(t[0])); x.lineTo(s - R, Y(t[0])); x.stroke(); x.textAlign = 'right'; x.fillText(t[1], L - 6, Y(t[0]) + 4); });
    x.textAlign = 'center'; x.fillText(o.xl, (L + s - R) / 2, s - 8);
    x.fillStyle = css('--ink'); x.textAlign = 'left'; x.fillText(o.title, 10, 16);
    return { x: x, s: s, X: X, Y: Y, clip: function () { x.save(); x.beginPath(); x.rect(L, T, s - L - R, s - T - B); x.clip(); } };
  }
  function line(a, pts, col) {
    a.clip(); a.x.strokeStyle = col; a.x.lineWidth = 2; a.x.beginPath();
    pts.forEach(function (p, i) { a.x[i ? 'lineTo' : 'moveTo'](a.X(p[0]), a.Y(p[1])); });
    a.x.stroke(); a.x.restore();
  }
  function rng(seed) {
    return function () {
      seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function normal(r) { return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()); }
  var W = {};

  W.expansion = function (b) {
    b.appendChild(el('<div class="w-controls">' + slider('m', 'Ω matter', 0, 2, 0.01, 0.31) + slider('l', 'Ω Λ', 0, 1.5, 0.01, 0.69) + slider('r', 'Ω radiation (×10⁻⁴)', 0, 10, 0.01, 0.84) + slider('h', 'H₀ [km/s/Mpc]', 40, 100, 0.5, 67.8) + '</div>'
      + '<div class="w-btns"><button data-p="0.31,0.69,0.84">ΛCDM</button><button data-p="1,0,0">Matter only</button><button data-p="0.3,0,0">Open, matter</button><button data-p="0.01,0.99,0">Almost de Sitter</button></div>'
      + '<div class="w-plots"><canvas></canvas><canvas></canvas></div><div class="w-out"></div>'));
    var cv = b.querySelectorAll('canvas'), out = b.querySelector('.w-out');
    function draw() {
      var p = vals(b), m = p.m, l = p.l, r = p.r * 1e-4, k = 1 - m - l - r, tH = 977.8 / p.h;
      var E2 = function (a) { return r / Math.pow(a, 4) + m / Math.pow(a, 3) + k / (a * a) + l; };
      var pts = [], t = 0, age = null, bad = false, N = 2400, la0 = Math.log(1e-6), la1 = Math.log(3), d = (la1 - la0) / N;
      for (var i = 0; i < N; i++) {
        var a = Math.exp(la0 + (i + 0.5) * d), e = E2(a);
        if (!(e > 1e-12)) { if (a <= 1) bad = true; break; }
        t += d / Math.sqrt(e) * tH;
        var a2 = Math.exp(la0 + (i + 1) * d);
        pts.push([t, a2]);
        if (age === null && a2 >= 1) age = t;
      }
      var tmax = Math.max(30, age ? age * 2 : 30); tmax = Math.min(tmax, 60);
      var xt = []; for (var v = 0; v <= tmax; v += 10) xt.push([v, v]);
      var A = axes(cv[0], { x0: 0, x1: tmax, y0: 0, y1: 2.5, xt: xt, yt: [[0, 0], [1, 1], [2, 2]], xl: 'time since the Big Bang [Gyr]', title: 'Scale factor a(t)' });
      if (!bad) line(A, pts, css('--accent'));
      if (age && !bad && age < tmax) { A.x.fillStyle = css('--wid'); A.x.beginPath(); A.x.arc(A.X(age), A.Y(1), 4.5, 0, 7); A.x.fill(); A.x.fillText('today', A.X(age) + 7, A.Y(1) + 14); }
      var O = axes(cv[1], { x0: -6, x1: 0.47, y0: 0, y1: 1.2, xt: [[-6, '10⁻⁶'], [-4, '10⁻⁴'], [-2, '10⁻²'], [0, '1']], yt: [[0, 0], [0.5, 0.5], [1, 1]], xl: 'scale factor a', title: 'Fraction of the total density Ωᵢ(a)' });
      var cs = [['radiation', '#e07b39', function (a) { return r / Math.pow(a, 4); }], ['matter', css('--accent'), function (a) { return m / Math.pow(a, 3); }], ['Λ', css('--key'), function () { return l; }], ['curvature', css('--muted'), function (a) { return k / (a * a); }]];
      if (!bad) cs.forEach(function (c, j) {
        var q = [];
        for (var u = -6; u <= 0.47; u += 0.03) { var a = Math.pow(10, u), e = E2(a); if (e <= 0) break; q.push([u, c[2](a) / e]); }
        line(O, q, c[1]);
        O.x.fillStyle = c[1]; O.x.textAlign = 'left'; O.x.fillText(c[0], 52 + [0, 62, 110, 132][j], 38);
      });
      var zeq = r > 0 && m > 0 ? Math.round(m / r - 1) : null;
      out.textContent = bad ? 'With these values there is no expanding solution from a Big Bang to today. A solution requires a smaller Ω Λ.' :
        'Ω_k = ' + k.toFixed(3) + '   ·   age today: ' + (age ? age.toFixed(2) + ' Gyr' : 'n/a') + (zeq !== null ? '   ·   matter–radiation equality: z ≈ ' + zeq : '');
    }
    b.addEventListener('input', draw);
    b.querySelectorAll('[data-p]').forEach(function (bt) {
      bt.onclick = function () {
        var v = bt.dataset.p.split(',');
        ['m', 'l', 'r'].forEach(function (k, i) { b.querySelector('[data-k=' + k + ']').value = v[i]; });
        draw();
      };
    });
    return draw;
  };

  function fft(re, im, inv) {
    var n = re.length;
    for (var i = 1, j = 0; i < n; i++) {
      var bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
      if (i < j) { var t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (var len = 2; len <= n; len <<= 1) {
      var ang = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (i = 0; i < n; i += len) {
        var cr = 1, ci = 0;
        for (j = 0; j < len / 2; j++) {
          var p = i + j, q = p + len / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr;
          re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
          t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
  }
  W.grf = function (b) {
    b.appendChild(el('<div class="w-controls">' + slider('n', 'spectral index n', -4, 1, 0.1, -2) + slider('seed', 'random seed', 1, 50, 1, 7) + '</div><div class="w-plots"><canvas></canvas><canvas></canvas></div><div class="w-out"></div>'));
    var cv = b.querySelectorAll('canvas'), out = b.querySelector('.w-out'), N = 256;
    var off = document.createElement('canvas'); off.width = off.height = N;
    function draw() {
      var p = vals(b), r = rng(p.seed * 7919), re = new Float64Array(N * N), im = new Float64Array(N * N);
      // white noise -> FFT (Hermitian by construction) -> multiply by sqrt(P) -> inverse FFT
      for (var i = 0; i < N * N; i++) re[i] = normal(r);
      var rr = new Float64Array(N), ii = new Float64Array(N);
      function pass(inv) {
        for (var y = 0; y < N; y++) {
          rr.set(re.subarray(y * N, y * N + N)); ii.set(im.subarray(y * N, y * N + N)); fft(rr, ii, inv);
          re.set(rr, y * N); im.set(ii, y * N);
        }
        for (var x = 0; x < N; x++) {
          for (y = 0; y < N; y++) { rr[y] = re[y * N + x]; ii[y] = im[y * N + x]; }
          fft(rr, ii, inv);
          for (y = 0; y < N; y++) { re[y * N + x] = rr[y]; im[y * N + x] = ii[y]; }
        }
      }
      pass(false);
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var kx = x < N / 2 ? x : x - N, ky = y < N / 2 ? y : y - N, k = Math.hypot(kx, ky);
        var f = k ? Math.pow(k, p.n / 2) : 0; re[y * N + x] *= f; im[y * N + x] *= f;
      }
      pass(true);
      var s2 = 0; for (i = 0; i < N * N; i++) s2 += re[i] * re[i];
      var sd = Math.sqrt(s2 / (N * N)), g = off.getContext('2d'), img = g.createImageData(N, N);
      for (i = 0; i < N * N; i++) {
        var v = Math.max(-1, Math.min(1, re[i] / sd / 2.6)), a = Math.abs(v), c = v > 0 ? [178, 24, 43] : [33, 102, 172];
        for (var ch = 0; ch < 3; ch++) img.data[4 * i + ch] = 247 + (c[ch] - 247) * a;
        img.data[4 * i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      var K = ctx(cv[0]); K.x.drawImage(off, 0, 0, K.s, K.s);
      var A = axes(cv[1], { x0: 0, x1: 2.1, y0: -9, y1: 3, xt: [[0, '1'], [1, '10'], [2, '100']], yt: [[0, '1'], [-4, '10⁻⁴'], [-8, '10⁻⁸']], xl: 'wavenumber k [box units]', title: 'P(k) ∝ kⁿ  (log–log)' });
      line(A, [[0, 0], [2.1, 2.1 * p.n]], css('--wid'));
      var d = p.n <= -2.05 ? 'redder than scale invariant: large blobs dominate.' : p.n < -1.95 ? 'scale invariant in 2D: structure on every scale with equal variance per log k.' : p.n < -0.05 ? 'between scale invariant and white noise.' : p.n < 0.05 ? 'white noise: every pixel is independent.' : 'bluer than white noise: small-scale power dominates.';
      out.textContent = 'n = ' + p.n + ' is ' + d + '  Red = above the mean, blue = below.';
    }
    b.addEventListener('input', draw);
    return draw;
  };

  W.mcmc = function (b) {
    b.appendChild(el('<div class="w-controls">' + slider('step', 'proposal step size', 0.02, 4, 0.02, 0.6) + slider('rho', 'correlation of the posterior', 0, 0.98, 0.01, 0.8) + '</div><div class="w-btns"><button data-a="run">Run</button><button data-a="one">+1 step</button><button data-a="reset">Reset</button></div><div class="w-plots"><canvas></canvas><canvas></canvas></div><div class="w-out"></div>'));
    var cv = b.querySelectorAll('canvas'), out = b.querySelector('.w-out'), pts, acc, running = false, p;
    function lp(x, y) { var q = p.rho; return -(x * x - 2 * q * x * y + y * y) / (2 * (1 - q * q)); }
    function reset() { p = vals(b); pts = [[-3.3, 3.2]]; acc = 0; }
    function step() {
      var c = pts[pts.length - 1], n = [c[0] + p.step * normal(Math.random), c[1] + p.step * normal(Math.random)];
      if (Math.log(Math.random()) < lp(n[0], n[1]) - lp(c[0], c[1])) { pts.push(n); acc++; } else pts.push(c);
    }
    function paint() {
      var t = [[-4, -4], [-2, -2], [0, 0], [2, 2], [4, 4]];
      var A = axes(cv[0], { x0: -4, x1: 4, y0: -4, y1: 4, xt: t, yt: t, xl: 'λ₁', title: 'Samples, with 68% and 95% contours' });
      var x = A.x; A.clip();
      [2.28, 5.99].forEach(function (c2) {
        x.strokeStyle = css('--wid'); x.lineWidth = 1.3; x.beginPath();
        for (var i = 0; i <= 120; i++) {
          var th = i / 120 * 2 * Math.PI, u = Math.sqrt(c2 * (1 + p.rho)) * Math.cos(th), v = Math.sqrt(c2 * (1 - p.rho)) * Math.sin(th);
          x[i ? 'lineTo' : 'moveTo'](A.X((u + v) / Math.SQRT2), A.Y((u - v) / Math.SQRT2));
        }
        x.stroke();
      });
      x.fillStyle = css('--accent'); x.globalAlpha = 0.35;
      for (var i = 0; i < pts.length; i++) { x.beginPath(); x.arc(A.X(pts[i][0]), A.Y(pts[i][1]), 2.3, 0, 7); x.fill(); }
      x.globalAlpha = 1; var L = pts[pts.length - 1]; x.fillStyle = '#e07b39'; x.beginPath(); x.arc(A.X(L[0]), A.Y(L[1]), 5, 0, 7); x.fill();
      x.restore();
      var n = Math.max(200, pts.length), B = axes(cv[1], { x0: 0, x1: n, y0: -4, y1: 4, xt: [[0, 0], [n, n]], yt: t, xl: 'step', title: 'Trace of λ₁' });
      line(B, pts.map(function (q, i) { return [i, q[0]]; }), css('--accent'));
      var s = pts.length - 1;
      out.textContent = s + ' steps' + (s ? '   ·   acceptance rate ' + Math.round(100 * acc / s) + '%' : '   ·   press Run');
    }
    function loop() {
      if (!running) return;
      for (var i = 0; i < 8 && pts.length < 4001; i++) step();
      paint();
      if (pts.length >= 4001) { running = false; btn.textContent = 'Run'; } else requestAnimationFrame(loop);
    }
    var btn = b.querySelector('[data-a=run]');
    btn.onclick = function () { running = !running; btn.textContent = running ? 'Pause' : 'Run'; if (running) { if (pts.length >= 4001) reset(); loop(); } };
    b.querySelector('[data-a=one]').onclick = function () { step(); paint(); };
    b.querySelector('[data-a=reset]').onclick = function () { running = false; btn.textContent = 'Run'; reset(); paint(); };
    b.addEventListener('input', function () { reset(); paint(); });
    reset();
    return paint;
  };

  W.kaiser = function (b) {
    b.appendChild(el('<div class="w-controls">' + slider('b', 'linear bias b', 0.5, 4, 0.1, 2) + slider('f', 'growth rate f', 0, 1.2, 0.01, 0.8) + '</div><div class="w-plots"><canvas></canvas><canvas></canvas></div><div class="w-out"></div>'));
    var cv = b.querySelectorAll('canvas'), out = b.querySelector('.w-out');
    function draw() {
      var p = vals(b), K = ctx(cv[0]), x = K.x, s = K.s, N = 160;
      var off = document.createElement('canvas'); off.width = off.height = N;
      var g = off.getContext('2d'), img = g.createImageData(N, N);
      for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
        var kp = (i + 0.5) / N * 2 - 1, kl = 1 - (j + 0.5) / N * 2, k = Math.hypot(kp, kl), mu = kl / k;
        var P = Math.exp(-k * k / 0.32) * Math.pow(p.b + p.f * mu * mu, 2) / (p.b * p.b);
        var t = Math.min(1, P / 1.6); t = Math.floor(t * 12) / 12;
        var o = 4 * (j * N + i);
        img.data[o] = 250 - 210 * t; img.data[o + 1] = 248 - 200 * t; img.data[o + 2] = 255 - 95 * t; img.data[o + 3] = 255;
      }
      g.putImageData(img, 0, 0); x.drawImage(off, 0, 0, s, s);
      x.strokeStyle = '#0003'; x.beginPath(); x.moveTo(s / 2, 0); x.lineTo(s / 2, s); x.moveTo(0, s / 2); x.lineTo(s, s / 2); x.stroke();
      x.fillStyle = '#1d2433'; x.textAlign = 'left'; x.fillText('k∥ (line of sight)', s / 2 + 6, 16); x.textAlign = 'right'; x.fillText('k⊥', s - 8, s / 2 - 6);
      var top = Math.max(2, Math.ceil(Math.pow(p.b + p.f, 2) * 1.1)), st = Math.ceil(top / 4), yt = [];
      for (var v = 0; v <= top; v += st) yt.push([v, v]);
      var A = axes(cv[1], { x0: 0, x1: 1, y0: 0, y1: top, xt: [[0, '0'], [0.5, '0.5'], [1, '1']], yt: yt, xl: 'μ (0 = transverse, 1 = line of sight)', title: '(b + fμ²)²' });
      var q = []; for (var u = 0; u <= 1.001; u += 0.02) q.push([u, Math.pow(p.b + p.f * u * u, 2)]);
      line(A, q, css('--wid'));
      var be = p.f / p.b;
      out.textContent = 'Relative to P with no RSD (b²P):  monopole ×' + (1 + 2 / 3 * be + be * be / 5).toFixed(3) + '   ·   quadrupole ×' + (4 / 3 * be + 4 / 7 * be * be).toFixed(3) + '   ·   hexadecapole ×' + (8 / 35 * be * be).toFixed(3);
    }
    b.addEventListener('input', draw);
    return draw;
  };

  document.querySelectorAll('[data-widget]').forEach(function (s) {
    var b = s.querySelector('.widget-body'); b.innerHTML = '';
    var draw = W[s.dataset.widget](b), t;
    draw();
    window.addEventListener('themechange', draw);
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 150); });
  });
})();
