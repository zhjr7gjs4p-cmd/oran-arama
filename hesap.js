/* Maç asistanının hesabı (ES5, ekrandan bağımsız). Katsayılar 1-29 Aralık 2026 maçlarından; SINAV-2.md bitene kadar DEĞİŞTİRME.
   oku(): oran yazıldığı an. simdi(): o andan sonra dakika, gol ve kırmızı karta göre güncelleme. */
(function (root) {
  'use strict';
  var N = 13, US = 0.94, A = [0.61632, 0.10262, 1.2423, -2.55791, 0.08895, 0.085, 0.7015, -0.73674, -0.07833, -0.63031, -0.47804], G = [], PG = [], i,
    // Kalan gol ortalaması (0..90. dakika) ve iki takımın taşıma katsayıları
    OZ = { W: 0.02, H: [2.9832, 2.9713, 2.9544, 2.9325, 2.9082, 2.8827, 2.8568, 2.8306, 2.8035, 2.7758, 2.7486, 2.7214, 2.6937, 2.667, 2.641, 2.6144, 2.5869, 2.5592, 2.5316, 2.503, 2.4747, 2.4471, 2.4203, 2.393, 2.3662, 2.3387, 2.3111, 2.2831, 2.2546, 2.2258, 2.197, 2.1686, 2.1404, 2.1122, 2.0839, 2.0555, 2.0265, 1.9973, 1.9676, 1.9373, 1.9069, 1.8762, 1.8453, 1.799, 1.756, 1.7134, 1.6705, 1.6274, 1.599, 1.5673, 1.535, 1.5022, 1.4688, 1.4352, 1.4011, 1.366, 1.3312, 1.2967, 1.2621, 1.2281, 1.1952, 1.1615, 1.1284, 1.095, 1.0625, 1.0292, 0.9959, 0.9622, 0.9291, 0.8945, 0.8604, 0.8268, 0.794, 0.7613, 0.7286, 0.6954, 0.6615, 0.6262, 0.5908, 0.5554, 0.5197, 0.4849, 0.4509, 0.4173, 0.384, 0.3516, 0.3188, 0.2851, 0.2481, 0.2179, 0.194], B: [[-0.117, 0.8422, -0.1164, -0.049, 0.0442, 0.0983, 0.1141, 0.4274, 0.1318], [-0.1639, 0.8627, -0.1681, -0.0036, 0.1391, 0.1243, 0.1838, 0.3337, 0.1373]] };
  function po(l) { var r = [Math.exp(-l)], j; for (j = 1; j < N; j++) r.push(r[j - 1] * l / j); return r; }
  for (i = 0; i < 45; i++) { G.push(Math.exp(Math.log(0.01) + Math.log(450) * i / 44)); PG.push(po(G[i])); }
  function kes(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function ustel(q, u) { var a = Math.pow(q[0], u), b = Math.pow(q[1], u), c = Math.pow(q[2], u), t = a + b + c; return [a / t, b / t, c / t]; }
  function us(o) {                          // kâr payını ayıkla: (1/oran)^m, toplam 1
    var a = 0.2, b = 8, n, m; for (n = 0; n < 60; n++) { m = (a + b) / 2; if (Math.pow(o[0], -m) + Math.pow(o[1], -m) + Math.pow(o[2], -m) > 1) a = m; else b = m; }
    return ustel([1 / o[0], 1 / o[1], 1 / o[2]], m);
  }
  function sans(o) { return ustel(us(o), US); }   // düşük oranlardaki iyimserliği azaltır
  function ms(P, Q, d) { var r = [0, 0, 0], x, y, t; for (x = 0; x < N; x++) for (y = 0; y < N; y++) { t = d + x - y; r[t > 0 ? 0 : t ? 2 : 1] += P[x] * Q[y]; } return r; }
  function ms1(P, Q, d) { var r = ms(P, Q, d), t = r[0] + r[1] + r[2]; return [r[0] / t, r[1] / t, r[2] / t]; }
  // 1X2 şansı + skor farkı -> iki takımın kalan gol beklentisi (Poisson), Levenberg-Marquardt
  function ters(q, d) {
    var x, y, j, e, en = 1e9, L, p, r, s, lam = 0.01, n, f1, f2, a, b, c, g1, g2, k, D, Y, r2, s2, lo = Math.log(0.003), hi = Math.log(6);
    function f(L) { var m = ms(po(Math.exp(L[0])), po(Math.exp(L[1])), d), o = [], j; for (j = 0; j < 3; j++) o.push(Math.sqrt(q[j]) * (Math.log(m[j] + 1e-9) - Math.log(q[j]))); return o; }
    function kare(r) { return r[0] * r[0] + r[1] * r[1] + r[2] * r[2]; }
    for (x = 0; x < 45; x += 4) for (y = 0; y < 45; y += 4) { p = ms(PG[x], PG[y], d); e = 0; for (j = 0; j < 3; j++) e += q[j] * Math.pow(Math.log(p[j] + 1e-9) - Math.log(q[j]), 2); if (e < en) { en = e; L = [Math.log(G[x]), Math.log(G[y])]; } }
    r = f(L); s = kare(r);
    for (n = 0; n < 40; n++) {
      f1 = f([L[0] + 1e-4, L[1]]); f2 = f([L[0], L[1] + 1e-4]); a = b = c = g1 = g2 = 0;
      for (j = 0; j < 3; j++) { x = (f1[j] - r[j]) / 1e-4; y = (f2[j] - r[j]) / 1e-4; a += x * x; b += x * y; c += y * y; g1 += x * r[j]; g2 += y * r[j]; }
      k = lam * (a + c) + 1e-9; a += k; c += k; D = a * c - b * b;
      Y = [kes(L[0] - kes((c * g1 - b * g2) / D, -1, 1), lo, hi), kes(L[1] - kes((a * g2 - b * g1) / D, -1, 1), lo, hi)]; r2 = f(Y); s2 = kare(r2);
      if (s2 < s) { L = Y; r = r2; s = s2; lam = Math.max(1e-6, lam / 5); } else lam = Math.min(1e3, lam * 5);
    }
    return [Math.exp(L[0]), Math.exp(L[1])];
  }
  // Yalnız 1X2'den kalan gol. DİKKAT: sonuç doğrudan exp(b.x); başına (L1+L2) çarpanı KONMAZ.
  function kalan(o, dk, h, a) {
    var q = us(o), L = ters(q, h - a), T = kes(dk, 5, 88) / 90, l = Math.log(L[0] + L[1]), x = [1, dk > 45 ? 1 : 0, T, T * T, h === a ? 1 : 0, Math.abs(Math.log(L[0] / L[1])), l, l * T, h + a ? 0 : 1, q[1], Math.max(q[0], q[1], q[2])], s = 0, j;
    for (j = 0; j < x.length; j++) s += A[j] * x[j];
    return kes(Math.exp(s), 0.02, 8);
  }
  // Alt/üst çizgisinden kalan gol: çeyrek çizgi iki yarım bahis, tam çizgi iade
  function altUst(cizgi, u, a, gol) {
    var p = (1 / u) / (1 / u + 1 / a), c = cizgi - gol, C = Math.abs(cizgi * 2 - Math.round(cizgi * 2)) > 0.01 ? [c - 0.25, c + 0.25] : [c, c], x = Math.log(0.005), y = Math.log(9), m, n, P, j, i, w, l;
    for (n = 0; n < 45; n++) { m = (x + y) / 2; P = [Math.exp(-Math.exp(m))]; for (i = 1; i < 22; i++) P.push(P[i - 1] * Math.exp(m) / i); w = l = 0; for (j = 0; j < 2; j++) for (i = 0; i < 22; i++) { if (i > C[j] + 1e-6) w += P[i]; else if (i < C[j] - 1e-6) l += P[i]; } if (w / (w + l) < p) x = m; else y = m; }
    return Math.exp(m);
  }
  // Taşıma modeli için iki takımın gücü (kalan gol ortalamasına oranla)
  function guc(q, dk, d) {
    var H = OZ.H[dk], en = 1e9, r, x, y, j, m, c, u; d = kes(d, -4, 4);
    for (x = 0; x < 45; x++) for (y = 0; y < 45; y++) { m = ms1(PG[x], PG[y], d); u = Math.log((G[x] + G[y]) / H); c = OZ.W * u * u; for (j = 0; j < 3; j++) c -= q[j] * Math.log(Math.max(1e-9, m[j])); if (c < en) { en = c; r = [G[x] / (H / 2), G[y] / (H / 2)]; } }
    return r;
  }
  function tasi(g, dk, h, a, rk) {          // rk: oran yazıldıktan sonra dep. - ev kırmızı kart
    var L = [], H = OZ.H[dk], f = (90 - kes(dk, 10, 85)) / 90, j, d, z, b, r;
    for (j = 0; j < 2; j++) { d = (h - a) * (j ? -1 : 1); z = kes(rk, -1, 1) * (j ? -1 : 1); b = OZ.B[j]; r = b[0] + b[1] * Math.log(kes(g[j], 0.05, 8)) + b[2] * Math.log(kes(g[1 - j], 0.05, 8)) + (d === 1 ? b[3] : d > 1 ? b[4] : d === -1 ? b[5] : d < -1 ? b[6] : 0) + z * b[7] + b[8] * f; L.push(Math.exp(r) * H / 2); }
    return L;
  }
  /* o: üç oran; au: null ya da [çizgi, üst, alt]. Dönen kayıt simdi()'ye verilir (JSON olarak saklanabilir). */
  function oku(o, dk, h, a, au) {
    var g = guc(us(o), dk, h - a), L = tasi(g, dk, h, a, 0), T = au ? altUst(au[0], au[1], au[2], h + a) : kalan(o, dk, h, a);
    return { dk: dk, h: h, a: a, g: g, p: sans(o), m: ms1(po(L[0]), po(L[1]), h - a), c: T / (L[0] + L[1]), au: au ? 1 : 0 };
  }
  function simdi(k, dk, h, a, rk) {
    var L = tasi(k.g, dk, h, a, rk || 0), M = ms1(po(L[0]), po(L[1]), h - a), p = [], t = 0, T, g, P, Q, S = [], x, y, j, n, ust = {};
    for (j = 0; j < 3; j++) { p[j] = k.p[j] * M[j] / Math.max(1e-9, k.m[j]); t += p[j]; } for (j = 0; j < 3; j++) p[j] /= t;
    L = [kes(L[0] * k.c, 0.003, 8), kes(L[1] * k.c, 0.003, 8)]; T = L[0] + L[1]; g = 1 - Math.exp(-T); P = po(L[0]); Q = po(L[1]);
    for (x = 0; x < 7; x++) for (y = 0; y < 7; y++) S.push([h + x, a + y, P[x] * Q[y]]);
    S.sort(function (m, n) { return n[2] - m[2]; });
    P = po(T); for (j = 1; j < 6; j++) { n = j + 1 - h - a; t = 0; for (x = 0; x < n && x < N; x++) t += P[x]; ust[j] = n < 1 ? 1 : 1 - t; }
    return { ms: p, T: T, gol: g, devre: dk <= 44 ? 1 - Math.exp(-T * (k.au ? 0.925 * (48 - dk) : 0.875 * (49 - dk)) / (96 - dk)) : null, ilk: [g * L[0] / T, g * L[1] / T], skor: S.slice(0, 3), ust: ust };
  }
  var H = { us: us, sans: sans, ters: ters, kalan: kalan, altUst: altUst, oku: oku, simdi: simdi };
  root.Hesap = H; if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(typeof window !== 'undefined' ? window : this);
