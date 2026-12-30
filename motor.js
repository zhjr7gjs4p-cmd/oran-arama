/* Ortak motor (ES5): maç modeli, oran hesabı, veri çözme ve arama.
   Hem telefonda hem üretici/test programlarında aynı dosya çalışır. */
(function (root) {
  'use strict';
  var D = 10, ND = 21, NR = 9;            // gol farkı -10..10, kırmızı kart 0..2 x 0..2
  var KENDI = [1, 0.67, 0.42];            // kırmızı gören takımın gol gücü
  var RAKIP = [1, 1.25, 1.5];             // rakibinin gol gücü
  var GERIDE = 1.08;                      // geride olan takım biraz daha çok yüklenir

  // Adımlar: 1..45, 45+1, 45+2, 46..90, 90+1..90+5
  var ADIM = [], SON = [], i, t = 0, tk = 0;
  function ekle(dk, ek) {
    var g = 0.8 + 0.45 * dk / 90, k = 0.2 + 1.8 * dk / 90;
    ADIM.push({ dk: dk, ek: ek, g: g, k: k }); t += g; tk += k;
  }
  SON[0] = 0;
  for (i = 1; i <= 90; i++) {
    ekle(i, 0);
    if (i === 45) { ekle(45, 1); ekle(45, 2); }
    SON[i] = ADIM.length;                 // i. dakikanın durumu bu kadar adımdan sonra
  }
  for (i = 1; i <= 5; i++) ekle(90, i);
  var S = ADIM.length;
  for (i = 0; i < S; i++) { ADIM[i].g /= t; ADIM[i].k /= tk; }

  function gucler(lh, la, d, rh, ra, esit, cikti) {
    cikti[0] = lh * KENDI[rh] * RAKIP[ra] * (d === 0 ? esit : d < 0 ? GERIDE : 1);
    cikti[1] = la * KENDI[ra] * RAKIP[rh] * (d === 0 ? esit : d > 0 ? GERIDE : 1);
  }

  /* Geriye doğru kesin hesap: her adım/durum için MS1 ve MS2 olasılığı */
  function tablo(lh, la, esit, kirmizi, V) {
    var B = NR * ND * 2, r, d, s, rh, ra, o, n, g = [0, 0];
    V = V || new Float64Array((S + 1) * B);
    var GH = [], GA = [];
    for (r = 0; r < NR; r++) for (d = 0; d < ND; d++) {
      gucler(lh, la, d - D, (r / 3) | 0, r % 3, esit, g);
      GH.push(g[0]); GA.push(g[1]);
      o = S * B + (r * ND + d) * 2;
      V[o] = d > D ? 1 : 0; V[o + 1] = d < D ? 1 : 0;
    }
    for (s = S - 1; s >= 0; s--) {
      var wg = ADIM[s].g, wk = ADIM[s].k * kirmizi;
      for (r = 0; r < NR; r++) {
        rh = (r / 3) | 0; ra = r % 3;
        var kh = rh < 2 ? wk : 0, ka = ra < 2 ? wk : 0;
        for (d = 0; d < ND; d++) {
          var c = r * ND + d, a = GH[c] * wg, b = GA[c] * wg, z = 1 - a - b - kh - ka;
          o = s * B + c * 2; n = (s + 1) * B + c * 2;
          var up = d < ND - 1 ? n + 2 : n, dn = d > 0 ? n - 2 : n;
          var nh = kh ? n + 6 * ND : n, na = ka ? n + 2 * ND : n;
          V[o] = z * V[n] + a * V[up] + b * V[dn] + kh * V[nh] + ka * V[na];
          V[o + 1] = z * V[n + 1] + a * V[up + 1] + b * V[dn + 1] + kh * V[nh + 1] + ka * V[na + 1];
        }
      }
    }
    return V;
  }
  function olasilik(V, s, h, a, rh, ra) {
    var d = Math.max(-D, Math.min(D, h - a)) + D;
    var o = (s * NR * ND + (rh * 3 + ra) * ND + d) * 2;
    return [V[o], Math.max(0, 1 - V[o] - V[o + 1]), V[o + 1]];
  }

  /* Olasılık + kâr payı -> oran x 100. En düşük oran 1.01. */
  function oranla(p, pay) {
    var q = [p[0] * (1 + pay), p[1] * (1 + pay), p[2] * (1 + pay)], UST = 1 / 1.01, j, f = -1;
    for (j = 0; j < 3; j++) if (q[j] > UST) f = j;
    if (f >= 0) {
      // Favori 1.01 tabanına dayandı: geridekinin oranı kendi olasılığından gelir, artan pay X'e yazılır.
      var u = f === 1 ? (q[0] < q[2] ? 0 : 2) : 2 - f;
      q[u] = Math.max(q[u], 0.002);
      q[f] = UST; q[3 - f - u] = 1 + pay - UST - q[u];
    }
    var c = [];
    for (j = 0; j < 3; j++) {
      var o = 1 / Math.max(q[j], 0.002);
      c.push(Math.max(101, o < 10 ? Math.round(o * 100) : o < 20 ? Math.round(o * 10) * 10 : Math.round(o) * 100));
    }
    return c;
  }

  /* Bir maçın 0..90 dakika dökümü. m = [güç1, güç2, pay, olaylar]; olay = [adım, tür]
     tür: 0 gol ev, 1 gol dep, 2 kırmızı ev, 3 kırmızı dep */
  function dokum(m, ayar, V) {
    V = tablo(m[0], m[1], ayar.esit, ayar.kirmizi, V);
    var st = [0, 0, 0, 0], j = 0, c = [], dk;
    for (dk = 0; dk <= 90; dk++) {
      while (j < m[3].length && m[3][j][0] < SON[dk]) st[m[3][j++][1]]++;
      var p = olasilik(V, SON[dk], st[0], st[1], st[2], st[3]);
      c.push({ dk: dk, h: st[0], a: st[1], rh: st[2], ra: st[3], p: p, o: oranla(p, m[2]) });
    }
    while (j < m[3].length) st[m[3][j++][1]]++;
    return { dk: c, son: st };
  }

  function coz(b64) {                      // base64 -> bayt dizisi
    var s = root.atob(b64.replace(/\s/g, '')), n = s.length, u = new Uint8Array(n), k;
    for (k = 0; k < n; k++) u[k] = s.charCodeAt(k);
    return u;
  }

  /* sorgu: {h,a, o:[x100 ya da 0], tol, yuzde, rh, ra} (rh/ra -1 = fark etmez) */
  function sinirlar(q) {
    var r = [], j;
    for (j = 0; j < 3; j++) {
      if (!q.o[j]) { r.push(0, 65535); continue; }
      var f = q.yuzde ? q.o[j] * q.tol / 100 : q.tol * 100;
      r.push(Math.ceil(q.o[j] - f - 1e-6), Math.floor(q.o[j] + f + 1e-6));
    }
    return r;
  }
  /* Üç orandan (x100) kâr payı ayıklanmış şans. Üs yöntemi: q = (1/o)^k, toplam 1.
     Pay sürprizlere daha çok biner; 14-28 Aralık sınavında orantılı bölmeden daha isabetli çıktı. */
  function sans(o) {
    var a = 0.2, b = 8, i, m, t; function f(j) { return Math.pow(100 / o[j], m); }
    for (i = 0; i < 60; i++) { m = (a + b) / 2; t = f(0) + f(1) + f(2); if (t > 1) a = m; else b = m; }
    return [f(0) / t, f(1) / t, f(2) / t];
  }
  function bosSonuc() { return { taranan: 0, n: 0, s: [0, 0, 0], ust: 0, iy: 0, skor: {}, ilk: [] }; }
  function uyar(u, N, k, q, sk, L) {       // k. maç bu ana uyuyor mu
    var x, j;
    if (u[k] !== sk || (q.rh >= 0 && (u[N + k] >> 4) !== q.rh) || (q.ra >= 0 && (u[N + k] & 15) !== q.ra)) return false;
    for (j = 0; j < 3; j++) { x = u[(2 + 2 * j) * N + k] + 256 * u[(3 + 2 * j) * N + k]; if (x < L[2 * j] || x > L[2 * j + 1]) return false; }
    return true;
  }
  // Birden çok an: önceki anlara uymayan maçları eler. Dönen: [uygun mu, ...], sayi: kalan maç
  function ele(u, N, q, eski) {
    var sk = q.h * 16 + q.a, L = sinirlar(q), r = [], n = 0, k;
    for (k = 0; k < N; k++) { r[k] = (!eski || eski[k]) && uyar(u, N, k, q, sk, L); if (r[k]) n++; }
    r.sayi = n; return r;
  }
  function tara(u, son, ilkNo, q, R, maske, iy) {
    var N = son.length, sk = q.h * 16 + q.a, L = sinirlar(q), k, x, y, z, h, a;
    for (k = 0; k < N; k++) {
      if (maske && !maske[k]) continue;
      if (u[k] !== sk) continue;   // oran 0 = o dakikada oran yok; oran yazılan aramaya katılmaz
      if (q.rh >= 0 && (u[N + k] >> 4) !== q.rh) continue;
      if (q.ra >= 0 && (u[N + k] & 15) !== q.ra) continue;
      x = u[2 * N + k] + 256 * u[3 * N + k]; if (x < L[0] || x > L[1]) continue;
      y = u[4 * N + k] + 256 * u[5 * N + k]; if (y < L[2] || y > L[3]) continue;
      z = u[6 * N + k] + 256 * u[7 * N + k]; if (z < L[4] || z > L[5]) continue;
      h = son[k] >> 4; a = son[k] & 15;
      R.n++; R.s[h > a ? 0 : h === a ? 1 : 2]++;
      if (h + a > 2) R.ust++;
      if (iy && (iy[k] >> 4) + (iy[k] & 15) > q.h + q.a) R.iy++;   // aranan andan devreye kadar gol
      R.skor[h + '-' + a] = (R.skor[h + '-' + a] || 0) + 1;
      if (R.ilk.length < 20) R.ilk.push([ilkNo + k, x, y, z, h, a]);
    }
    R.taranan += N;
    return R;
  }
  function wilson(k, n) {                  // %95 güven aralığı
    if (!n) return [0, 1];
    var z = 1.959964, p = k / n, z2 = z * z, b = 1 + z2 / n, m = p + z2 / (2 * n);
    var e = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
    return [k === 0 ? 0 : Math.max(0, (m - e) / b), k === n ? 1 : Math.min(1, (m + e) / b)];
  }

  var AD1 = ['Yelkenli', 'Karaçınar', 'Gümüşdere', 'Taşpınar', 'Kuzgunova', 'Akmeşe', 'Rüzgârlı', 'Deryaköy', 'Bozkaya', 'Çamsırtı', 'Demirtepe', 'Yıldızova', 'Sarıkum', 'Göktaş', 'Ayazlı', 'Kızılırmaklı', 'Mercanlı', 'Fenerburnu', 'Karlıova Yolu', 'Söğütalan', 'İncirdere', 'Turnalı', 'Kartalkaya', 'Poyrazlı'];
  var AD2 = ['Uydurma SK', 'Deneme FK', 'Hayali Spor', 'Örnek 1923', 'Sanal İdman'];
  function adlar(no) {
    var a = (no * 7 + (no / 24 | 0)) % 24, b = (a + 1 + (no * 5 + (no / 23 | 0)) % 23) % 24;
    return [AD1[a] + ' ' + AD2[no % 5], AD1[b] + ' ' + AD2[(no * 3 + 1) % 5]];
  }

  var M = { ADIM: ADIM, SON: SON, S: S, gucler: gucler, tablo: tablo, olasilik: olasilik, oranla: oranla, dokum: dokum, coz: coz, tara: tara, ele: ele, bosSonuc: bosSonuc, sans: sans, wilson: wilson, adlar: adlar };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else root.Motor = M;
})(typeof window !== 'undefined' ? window : globalThis);
