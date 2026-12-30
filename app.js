/* Arayüz (ES5, eski iPhone Safari için: fetch, Promise, ok fonksiyonu vb. yok) */
(function () {
  'use strict';
  var M = window.Motor, B = null, onbellek = {}, anSayi = 1, sira = 0, macIstek = 0, kaydir = false;
  function el(i) { return document.getElementById(i); }
  function kac(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function vir(x, b) { return x.toFixed(b).replace('.', ','); }
  function bin(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function yuz(p) { return '%' + vir(p * 100, 1); }
  function oran(c) { return c ? vir(c / 100, 2) : '–'; }
  function uy() { return B.uydurma === false ? '' : 'uydurma '; }
  function sayi(i) { var s = el(i).value.replace(/\s/g, '').replace(',', '.'); return s === '' ? null : /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN; }

  function al(yol, ok, hata, deneme) {
    if (window.VERI && window.VERI[yol]) return ok(window.VERI[yol]); // yalnız tek paket önizlemede
    if (window.KILIT) return window.KILIT.al(yol, ok, hata);          // şifreli site
    var x = new XMLHttpRequest(), bitti = false;
    function kotu() { if (bitti) return; bitti = true; if ((deneme || 0) < 2) setTimeout(function () { al(yol, ok, hata, (deneme || 0) + 1); }, 600); else hata(); }
    x.open('GET', yol, true); x.timeout = 30000;
    x.onload = function () { if (bitti) return; if (x.status === 200 || (x.status === 0 && x.responseText)) { bitti = true; ok(x.responseText); } else kotu(); };
    x.onerror = kotu; x.ontimeout = kotu; x.send();
  }
  function parca(yol, ok, hata) { if (onbellek[yol]) return ok(onbellek[yol]); al(yol, function (t) { var u; try { u = M.coz(t); } catch (e) { return hata(); } onbellek[yol] = u; ok(u); }, hata); }

  /* --- Arama --- */
  function an(ek) {
    var q = { dk: sayi('dk' + ek), h: sayi('h' + ek), a: sayi('a' + ek), o: [sayi('o1' + ek), sayi('ox' + ek), sayi('o2' + ek)], tol: sayi('tol'), yuzde: el('tur').value === 'y', rh: +el('rh').value, ra: +el('ra').value }, i;
    if (q.dk === null || q.dk % 1 !== 0 || q.dk > 90) return 'Dakika 0 ile 90 arasında tam sayı olmalı.';
    if (q.h === null || q.a === null || q.h % 1 !== 0 || q.a % 1 !== 0 || q.h > 15 || q.a > 15) return 'Golleri 0 ile 15 arasında tam sayı yaz.';
    for (i = 0; i < 3; i++) {
      if (q.o[i] === null) { q.o[i] = 0; continue; }
      if (!(q.o[i] >= 1 && q.o[i] <= 600)) return 'Oranlar 1 ile 600 arasında olmalı. Örnek: 1,85';
      q.o[i] = Math.round(q.o[i] * 100);
    }
    q.yaz = q.dk;                             // AiScore aynı anı 1 dakika geri gösterir
    if (B.bicim === 2 && el('kay').value === 'a' && ((q.dk > 0 && q.dk < 44) || (q.dk > 45 && q.dk < 90))) q.dk++;
    if (q.tol === null) q.tol = 0;
    if (!(q.tol >= 0) || (q.yuzde && q.tol > 100)) return 'Toleransı 0 veya daha büyük bir sayı olarak yaz (yüzde ise en çok 100).';
    return q;
  }
  function oku() {                          // 1-3 an; dakikaya göre sıralı döner. Kırmızı kart yalnız son anda aranır.
    var L = [], i, q;
    for (i = 1; i <= anSayi; i++) { q = an(i > 1 ? '_' + i : ''); if (typeof q === 'string') return (anSayi > 1 ? i + '. an: ' : '') + q; L.push(q); }
    L.sort(function (x, y) { return x.dk - y.dk; });
    for (i = 1; i < L.length; i++) {
      if (L[i].dk === L[i - 1].dk) return 'Anların dakikaları birbirinden farklı olmalı.';
      if (L[i].h < L[i - 1].h || L[i].a < L[i - 1].a) return L[i].yaz + '. dakikadaki gol sayısı, ' + L[i - 1].yaz + '. dakikadakinden az olamaz.';
      L[i - 1].rh = L[i - 1].ra = -1;
    }
    return L;
  }
  function anlar() {
    var i; for (i = 2; i <= 3; i++) el('an' + i).className = i <= anSayi ? 'an' : 'gizli';
    el('an1b').className = anSayi > 1 ? 'anb' : 'gizli'; el('ekle').className = anSayi < 3 ? 'ikinci' : 'gizli'; el('cikar').className = anSayi > 1 ? 'ikinci' : 'gizli';
    el('rh-e').innerHTML = 'Ev kırmızı kart' + (anSayi > 1 ? ' (son an)' : ''); el('ra-e').innerHTML = 'Dep. kırmızı kart' + (anSayi > 1 ? ' (son an)' : '');
  }
  function ara() {
    if (!B) return;
    var Q = oku(), S = el('sonuc'), no = ++sira;
    if (typeof Q === 'string') { S.innerHTML = '<h2 class="hata">' + Q + '</h2>'; return; }
    sakla();
    var q = Q[Q.length - 1], huni = [], tut = {}, k, j;
    for (j = 0; j < Q.length; j++) { huni.push(0); tut[dkAd(Q[j].dk)] = 1; }
    for (k in onbellek) if (k.indexOf('data/dk/') === 0 && !tut[k.slice(0, 10)]) delete onbellek[k];
    var P = Math.ceil(B.n / B.parca), R = M.bosSonuc(), p = 0;
    el('git').disabled = true;
    function hata() { if (no !== sira) return; el('git').disabled = false; S.innerHTML = '<h2 class="hata">Veri indirilemedi.</h2><p>İnternetini kontrol edip tekrar dene.</p>'; }
    function adim() {
      if (no !== sira) return;
      if (p === P) { el('git').disabled = false; adlariAl(R, function () { if (no !== sira) return; goster(q, R, Q, huni); if (kaydir) { kaydir = false; window.scrollTo(0, el('sonuc').getBoundingClientRect().top + (window.pageYOffset || 0) - el('serit').offsetHeight); } }, hata); return; }
      if (P > 1 || !p) S.innerHTML = '<h2>Taranıyor… ' + bin(p * B.parca) + ' / ' + bin(B.n) + ' maç</h2>';
      parca('data/son/' + p + '.txt', function (s) {
        (function sonraki(j, maske) {
          parca(dkAd(Q[j].dk) + '-' + p + '.txt', function (u) {
            if (no !== sira) return;
            if (Q.length > 1) { maske = M.ele(u, s.length, Q[j], maske); huni[j] += maske.sayi; }
            if (j + 1 < Q.length) return sonraki(j + 1, maske);
            M.tara(u, s, p * B.parca + 1, q, R, maske); p++; setTimeout(adim, 0);
          }, hata);
        })(0, null);
      }, hata);
    }
    adim();
  }
  function dkAd(t) { return 'data/dk/' + (t < 10 ? '0' : '') + t; }   // hep 10 karakter
  /* Gerçek biçimde takım adları ayrı dosyada: yalnız listelenen maçlarınki indirilir */
  function adlariAl(R, ok, hata) {
    var i, p, L = [], g = {};
    if (B.bicim !== 2) { for (i = 0; i < R.ilk.length; i++) R.ilk[i].ad = M.adlar(R.ilk[i][0]); return ok(); }
    for (i = 0; i < R.ilk.length; i++) { p = Math.floor((R.ilk[i][0] - 1) / B.ad); if (!g[p]) { g[p] = 1; L.push(p); } }
    (function sonraki() {
      if (!L.length) { for (i = 0; i < R.ilk.length; i++) R.ilk[i].ad = g[Math.floor((R.ilk[i][0] - 1) / B.ad)][(R.ilk[i][0] - 1) % B.ad]; return ok(); }
      var n = L.shift(); al('data/ad/' + n + '.json', function (t) { g[n] = JSON.parse(t); sonraki(); }, hata);
    })();
  }
  function cubuk(ad, k, n, sinif) {
    var g = M.wilson(k, n), p = k / n;
    return '<div class="cub"><div class="y"><span>' + ad + '</span><b>' + yuz(p) + '</b></div><div class="yol"><div class="dol ' + (sinif || '') + '" style="width:' + (p * 100) + '%"></div><div class="ara" style="left:' + (g[0] * 100) + '%;width:' + Math.max(0.5, (g[1] - g[0]) * 100) + '%"></div></div><div class="not">' + bin(k) + ' maç · güven aralığı ' + yuz(g[0]) + ' – ' + yuz(g[1]) + '</div></div>';
  }
  function goster(q, R, Q, huni) {
    var cok = Q.length > 1, h = '<h2>' + q.yaz + '. dakika' + (q.yaz !== q.dk ? ' (AiScore)' : '') + ', skor ' + q.h + '-' + q.a + '</h2><div class="buyuk" id="adet">' + bin(R.n) + '</div><p>eşleşen maç (taranan: ' + bin(R.taranan) + ' ' + uy() + 'maç)</p>' + (q.yaz !== q.dk ? '<p class="not">Kayıtlarda ' + q.dk + '. dakikaya bakıldı.</p>' : ''), i;
    if (cok) { h += '<table><tr><th>An</th><th>Skor</th><th class="sag">Buraya kadar uyan</th></tr>'; for (i = 0; i < Q.length; i++) h += '<tr><td>' + Q[i].yaz + '. dakika</td><td>' + Q[i].h + '-' + Q[i].a + '</td><td class="sag">' + bin(huni[i]) + ' maç</td></tr>'; h += '</table>'; }
    if (!R.n) { el('sonuc').innerHTML = h + '<p class="zayif">Bu ölçülere uyan maç yok. Toleransı büyüt' + (cok ? ', bir anı kaldır' : '') + ' ya da oranlardan birini boş bırak.</p>'; return; }
    if (R.n < 100) h += '<p class="zayif">Eşleşen maç az. Yüzdeler şansa çok bağlı; güven aralığına bak.</p>';
    h += '<h2>Maç sonu nasıl bitti?</h2>' + cubuk('MS1 (ev kazandı)', R.s[0], R.n) + cubuk('X (berabere)', R.s[1], R.n) + cubuk('MS2 (deplasman kazandı)', R.s[2], R.n) + '<h2>Toplam gol</h2>' + cubuk('2.5 üst', R.ust, R.n, 'u');
    if (q.h + q.a > 2) h += '<p class="not">Girdiğin skorda zaten 3 veya daha çok gol var, bu yüzden 2.5 üst kesin.</p>';
    h += '<p class="not">Sarı çizgi %95 güven aralığıdır: gerçek yüzdenin büyük olasılıkla bulunduğu bölge. Maç sayısı arttıkça daralır.</p>';
    var sk = []; for (i in R.skor) sk.push([i, R.skor[i]]);
    sk.sort(function (x, y) { return y[1] - x[1]; });
    h += '<h2>En sık maç sonu skorları</h2><table><tr><th>Skor</th><th class="sag">Maç</th><th class="sag">Yüzde</th></tr>';
    for (i = 0; i < sk.length && i < 5; i++) h += '<tr><td>' + sk[i][0] + '</td><td class="sag">' + bin(sk[i][1]) + '</td><td class="sag">' + yuz(sk[i][1] / R.n) + '</td></tr>';
    h += '</table><h2>Eşleşen maçlardan ' + (R.n > 20 ? 'ilk 20’si' : 'tümü') + '</h2><table><tr><th>' + (uy() ? 'Uydurma maç' : 'Maç') + '</th><th class="sag">1 / X / 2' + (cok ? '<br>' + q.yaz + '. dk' : '') + '</th><th class="sag">Son</th></tr>';
    for (i = 0; i < R.ilk.length; i++) { var m = R.ilk[i], t = m.ad; h += '<tr><td><a href="#mac-' + m[0] + '">' + kac(t[0]) + ' – ' + kac(t[1]) + '</a>' + (t[2] ? '<span class="not">' + kac(t[2].split('-').reverse().join('.')) + '</span>' : '') + '</td><td class="sag">' + oran(m[1]) + '<br>' + oran(m[2]) + '<br>' + oran(m[3]) + '</td><td class="sag">' + m[4] + '-' + m[5] + '</td></tr>'; }
    el('sonuc').innerHTML = h + '</table>';
  }

  /* --- Maç dökümü --- */
  function olay1(L) { var r = [], i, x; for (i = 0; i < L.length; i++) { x = M.ADIM[L[i][0]]; r.push([x.dk, x.ek, L[i][1]]); } return r; }
  function ac2(m) {                        // yalnız değişen dakikalar saklı -> 0..90 dakikaya aç
    var c = [], j = 0, x, t;
    for (t = 0; t <= 90; t++) { if (m.dk[j] && m.dk[j][0] === t) x = m.dk[j++]; c.push({ dk: t, h: x[1], a: x[2], rh: x[3], ra: x[4], o: [x[5], x[6], x[7]] }); }
    return { dk: c, son: m.son };
  }
  function mac(no) {
    if (!B) return;
    var K = el('macic'), is = ++macIstek; el('no').value = no;
    if (!(no >= 1 && no <= B.n) || no % 1 !== 0) { K.innerHTML = '<p class="hata" style="margin-top:16px">1 ile ' + bin(B.n) + ' arasında bir numara yaz.</p>'; return; }
    K.innerHTML = '<p style="margin-top:16px">Yükleniyor…</p>';
    al('data/mac/' + Math.floor((no - 1) / B.mac) + '.json', function (t) {
      if (is !== macIstek) return;
      var m = JSON.parse(t)[(no - 1) % B.mac], d = B.bicim === 2 ? ac2(m) : M.dokum(m, B.ayar), ad = B.bicim === 2 ? [m.ev, m.dep] : M.adlar(no), ol = B.bicim === 2 ? m.olay : olay1(m[3]), i, x, o, e = {}, s = [0, 0, 0, 0];
      var T = ['Gol: ' + ad[0], 'Gol: ' + ad[1], 'Kırmızı kart: ' + ad[0], 'Kırmızı kart: ' + ad[1]];
      var h = '<div class="skor">' + kac(ad[0]) + '<div>' + d.son[0] + ' - ' + d.son[1] + '</div>' + kac(ad[1]) + (m.tarih ? '<br>' + kac(m.lig + ' · ' + m.tarih.split('-').reverse().join('.')) : '') + '</div><h2>Olaylar</h2>';
      if (!ol.length) h += '<p>Gol ve kırmızı kart yok.</p>';
      else h += '<table>';
      for (i = 0; i < ol.length; i++) {
        x = { dk: ol[i][0], ek: ol[i][1] }; var tr = ol[i][2]; s[tr]++;
        o = x.dk + (x.ek ? '+' + x.ek : ''); h += '<tr><td>' + o + '’</td><td>' + kac(T[tr]) + '</td><td class="sag">' + s[0] + '-' + s[1] + '</td></tr>';
        var hk = x.ek && x.dk === 90 ? 91 : x.dk, kr = tr > 1; e[hk] = kr && e[hk] !== 'gol' ? 'kir' : 'gol';
      }
      if (ol.length) h += '</table>';
      h += '<h2>Dakika dakika oranlar</h2><table><tr><th>Dk</th><th>Skor</th><th>K. kart</th><th class="sag">MS1</th><th class="sag">X</th><th class="sag">MS2</th></tr>';
      for (i = 0; i <= 90; i++) { x = d.dk[i]; h += '<tr class="' + (e[i] || '') + '"><td>' + i + '</td><td>' + x.h + '-' + x.a + '</td><td>' + x.rh + '-' + x.ra + '</td><td class="sag">' + oran(x.o[0]) + '</td><td class="sag">' + oran(x.o[1]) + '</td><td class="sag">' + oran(x.o[2]) + '</td></tr>'; }
      K.innerHTML = h + '</table><p class="not" style="margin-top:12px">Yeşil satır gol, kırmızı satır kırmızı karttır. 0. dakika maç önü oranıdır. 45. dakika devre arasıdır, 45+ dahildir; 90+ olayları yalnız maç sonucuna yazılır.' + (B.bicim === 2 ? ' “–” o dakikada oranın kapalı olduğunu ya da kaydının bulunmadığını gösterir.' : '') + '</p>';
    }, function () { if (is === macIstek) K.innerHTML = '<p class="hata">Maç indirilemedi, tekrar dene.</p>'; });
  }

  /* --- Testler --- */
  function testler() {
    al('data/testler.json', function (t) {
      var r = JSON.parse(t), i, x, g = 0, k = 0, h = '';
      for (i = 0; i < r.testler.length; i++) { x = r.testler[i]; if (x.d === 1) g++; if (x.d === 0) k++; h += '<tr><td class="' + (x.d === 1 ? 'gec' : x.d === 0 ? 'kal' : 'bil') + '">' + (x.d === 1 ? 'Geçti' : x.d === 0 ? 'Kaldı' : 'Bilgi') + '</td><td><b>' + kac(x.ad) + '</b><br>' + kac(x.acik) + '</td></tr>'; }
      el('testic').innerHTML = '<h2>' + (g + k ? 'Tutarlılık testleri: ' + g + ' geçti, ' + k + ' kaldı' : 'Veri kalitesi') + '</h2><p>' + bin(r.n) + ' ' + uy() + 'maçın tamamı üzerinde çalıştırıldı.</p><table>' + h + '</table>';
    }, function () { el('testic').innerHTML = '<p class="hata">Test sonuçları yüklenemedi.</p>'; });
  }

  /* Sayfa kendiliğinden "uydurma" der; yalnız veri dosyası açıkça gerçek diyorsa yazılar değişir */
  function gercek() {
    el('kay-s').className = 'sira';
    el('serit').innerHTML = 'GERÇEK MAÇ KAYITLARI – geçmişi gösterir, tahmin değildir';
    el('uyari2').innerHTML = 'Bu sayfa geçmiş maçları sayar. Benzer maçların sonucu, gelecek bir maçın sonucunu garanti etmez; bahis önerisi değildir.';
    el('kaynak').innerHTML = 'Veri: ' + kac(B.kaynak) + ', ' + kac(B.ilk.split('-').reverse().join('.')) + ' – ' + kac(B.sonGun.split('-').reverse().join('.')) + '. Oranlar kaynaktaki bahis şirketine aittir, iddaa oranları farklı olabilir.';
  }

  /* --- Ekranlar --- */
  function yon(hedef) {
    var y = typeof hedef === 'string' ? hedef : location.hash.replace('#', ''), m = /^mac-(\d+)$/.exec(y), e = m ? 'mac' : (y === 'mac' || y === 'testler') ? y : 'ara', L = ['ara', 'mac', 'testler'], i;
    for (i = 0; i < 3; i++) { el(L[i]).className = L[i] === e ? '' : 'gizli'; el('n-' + L[i]).className = L[i] === e ? 'sec' : ''; }
    if (m) { mac(+m[1]); window.scrollTo(0, 0); }
    if (e === 'testler' && !el('testic').innerHTML) testler();
  }
  // Adres çubuğu olmayan görüntüleyicide de çalışsın diye hash değişmezse ekranı doğrudan aç
  function ac(y) { var eski = location.hash; try { location.hash = y; } catch (e) {} if (location.hash === eski) yon(y); }
  function macGit(n) { if (n >= 1 && n % 1 === 0) ac('mac-' + n); else mac(n); }
  document.addEventListener('click', function (e) {
    var t = e.target; while (t && t.nodeName !== 'A') t = t.parentNode;
    var y = t && t.getAttribute('href'); if (y && y.charAt(0) === '#') { e.preventDefault(); ac(y.slice(1)); }
  });
  var ALAN = ['dk', 'h', 'a', 'o1', 'ox', 'o2', 'tol', 'tur', 'rh', 'ra', 'kay', 'dk_2', 'h_2', 'a_2', 'o1_2', 'ox_2', 'o2_2', 'dk_3', 'h_3', 'a_3', 'o1_3', 'ox_3', 'o2_3'];
  function sakla() { try { var o = {}, i; for (i = 0; i < ALAN.length; i++) o[ALAN[i]] = el(ALAN[i]).value; o.anSayi = anSayi; sessionStorage.setItem('arama', JSON.stringify(o)); } catch (e) {} }
  try { var es = JSON.parse(sessionStorage.getItem('arama') || '{}'), z; if (es.anSayi === 2 || es.anSayi === 3) anSayi = es.anSayi; for (z in es) if (ALAN.indexOf(z) >= 0) el(z).value = es[z]; } catch (e) {}
  el('form').addEventListener('submit', function (e) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); kaydir = true; ara(); });
  el('form').addEventListener('change', sakla);
  el('ekle').addEventListener('click', function () { if (anSayi < 3) anSayi++; anlar(); sakla(); el('dk_' + anSayi).focus(); });
  el('cikar').addEventListener('click', function () { if (anSayi > 1) anSayi--; anlar(); sakla(); });
  anlar();
  el('ac').addEventListener('click', function () { macGit(sayi('no')); });
  el('rast').addEventListener('click', function () { if (B) macGit(1 + Math.floor(Math.random() * B.n)); });
  window.addEventListener('hashchange', yon);
  if (el('kilitle')) el('kilitle').addEventListener('click', function () { window.KILIT.kapat(); });
  function basla() { al('data/bilgi.json', function (t) {
    B = JSON.parse(t);
    if (B.uydurma === false) gercek();
    el('ozet').innerHTML = bin(B.n) + ' ' + uy() + 'maç içinde, girdiğin ana benzeyenleri bulur.';
    var s = [], k; for (k in B.sezon) s.push('20' + k.slice(0, 2) + '/' + k.slice(2, 4));
    if (B.bicim !== 2) el('kaynak').innerHTML = B.gercekKaynak ? 'Maç önü oranlarının dağılımı football-data.co.uk’deki ' + bin(B.kaynakMac) + ' maçın ortalama oranlarına göre ayarlandı (sezonlar: ' + s.join(', ') + ').' : 'Maç önü oran dağılımı geçicidir: football-data.co.uk verisine erişilemedi.';
    yon(); ara();
  }, function () { el('ozet').innerHTML = 'Veri yüklenemedi. Sayfayı yenile.'; }); }
  if (window.KILIT) window.KILIT.bekle(basla); else basla();
})();
