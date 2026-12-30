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
  var ADIMLAR = [5, 10, 15, 20], YETER = 30, AZ = 10, EN = 4, tamam = {}, son = null;
  function yanlis(alan, yazi) { return { alan: alan, yazi: yazi }; }
  function an(ek) {
    var q = { dk: sayi('dk' + ek), h: sayi('h' + ek), a: sayi('a' + ek), o: [0, 0, 0], yuzde: true, rh: +el('rh').value, ra: +el('ra').value }, i, v, AD = ['o1', 'ox', 'o2'], t = 0, dolu = 0;
    if (q.dk === null || q.dk % 1 !== 0 || q.dk > 90) return yanlis('dk' + ek, 'Dakikayı yaz (0–90). Uzatmadaysa 45 ya da 90 yaz.');
    if (q.h === null || q.h % 1 !== 0 || q.h > 15) return yanlis('h' + ek, 'Ev sahibinin golünü yaz.');
    if (q.a === null || q.a % 1 !== 0 || q.a > 15) return yanlis('a' + ek, 'Deplasmanın golünü yaz.');
    for (i = 0; i < 3; i++) {
      v = sayi(AD[i] + ek); if (v === null) continue;
      if (!(v >= 1 && v <= 600)) return yanlis(AD[i] + ek, 'Bu oran olmadı. Örnek: 1,85');
      q.o[i] = Math.round(v * 100); t += 1 / v; dolu++;
    }
    // 185: virgül unutulmuş olabilir. Üç oran birlikte tutarlıysa (151 gerçek olabilir) sorma.
    for (i = 0; i < 3; i++) if (/^\s*[1-9]\d\d\s*$/.test(el(AD[i] + ek).value) && !(dolu === 3 && t > 0.99) && tamam[AD[i] + ek] !== el(AD[i] + ek).value) return { alan: AD[i] + ek, soru: el(AD[i] + ek).value.replace(/\s/g, '') };
    if (!dolu) return yanlis('o1' + ek, 'En az bir oran yaz.');
    q.yaz = q.dk;
    if (B.bicim === 2 && el('kay').value === 'a' && ((q.dk > 0 && q.dk < 44) || (q.dk > 45 && q.dk < 90))) q.dk++;
    return q;
  }
  function oku() {
    var L = [], i, q;
    for (i = 1; i <= anSayi; i++) { q = an(i > 1 ? '_' + i : ''); if (q.alan) { if (q.yazi && anSayi > 1) q.yazi = i + '. an: ' + q.yazi; return q; } q.ek = i > 1 ? '_' + i : ''; L.push(q); }
    L.sort(function (x, y) { return x.dk - y.dk; });
    for (i = 1; i < L.length; i++) {
      if (L[i].dk === L[i - 1].dk) return yanlis('dk' + L[i].ek, L[i].yaz === L[i - 1].yaz ? 'İki anın dakikası aynı. Birini değiştir.' : L[i - 1].yaz + ' ve ' + L[i].yaz + '. dakika kayıtlarda aynı ana denk geliyor. Birini değiştir.');
      if (L[i].h < L[i - 1].h || L[i].a < L[i - 1].a) return yanlis('h' + L[i].ek, L[i].yaz + '. dakikadaki gol, öncekinden az olamaz.');
      L[i - 1].rh = L[i - 1].ra = -1;
    }
    return L;
  }
  function yeniAn() { var y = '_' + anSayi, e = anSayi > 2 ? '_' + (anSayi - 1) : '', d = sayi('dk' + e); el('dk' + y).value = d === null || d !== d ? '' : Math.min(90, d + 5); el('h' + y).value = el('h' + e).value; el('a' + y).value = el('a' + e).value; el('o1' + y).value = el('ox' + y).value = el('o2' + y).value = ''; }
  function temiz() { var i, L = document.querySelectorAll('input.yanlis'); for (i = 0; i < L.length; i++) L[i].className = ''; el('uyar').innerHTML = ''; }
  function sor(x) {
    var a = el(x.alan), u = el('uyar'), y; a.className = 'yanlis'; kaydir = false;
    if (x.yazi) { u.innerHTML = '<p class="soru hata">' + x.yazi + '</p>'; a.focus(); }
    else {
      y = x.soru.charAt(0) + ',' + x.soru.slice(1);
      u.innerHTML = '<div class="soru"><b>' + y + ' mi demek istedin?</b> (' + x.soru + ' yazdın)<div class="sira"><div><button type="button" id="evet">Evet, ' + y + '</button></div><div><button type="button" class="ikinci" id="hayir">Hayır, ' + x.soru + '</button></div></div></div>';
      el('evet').onclick = function () { a.value = y; kaydir = true; ara(); };
      el('hayir').onclick = function () { tamam[x.alan] = a.value; kaydir = true; ara(); };
    }
    var r = u.getBoundingClientRect(); if (r.bottom > window.innerHeight || r.top < 40) window.scrollTo(0, r.top + (window.pageYOffset || 0) - 200);
  }
  function anlar() {
    var i; for (i = 2; i <= EN; i++) el('an' + i).className = i <= anSayi ? 'an' : 'gizli';
    el('an1b').className = anSayi > 1 ? 'anb' : 'gizli'; el('ekle').className = anSayi < EN ? 'ikinci' : 'gizli'; el('cikar').className = anSayi > 1 ? 'ikinci' : 'gizli';
  }
  function ara() {
    if (!B) return;
    temiz(); var Q = oku(), S = el('sonuc'), no = ++sira; el('git').disabled = false;
    if (!Q.length) { S.innerHTML = ''; return sor(Q); }
    sakla();
    var tut = {}, k, j, P = Math.ceil(B.n / B.parca), D = [], p = 0;
    for (j = 0; j < Q.length; j++) tut[dkAd(Q[j].dk)] = 1;
    for (k in onbellek) if (k.indexOf('data/dk/') === 0 && !tut[k.slice(0, 10)]) delete onbellek[k];
    el('git').disabled = true; S.innerHTML = '<h2>Aranıyor…</h2>';
    function hata() { if (no !== sira) return; el('git').disabled = false; S.innerHTML = '<h2 class="hata">Veri indirilemedi.</h2><p>İnternetini kontrol edip tekrar dene.</p>'; }
    function say(L, tol) {                  // L: anlar; son an tara ile sayılır
      var R = M.bosSonuc(), p, j, m; for (j = 0; j < L.length; j++) L[j].tol = tol;
      for (p = 0; p < P; p++) { m = null; for (j = 0; j < L.length - 1; j++) m = M.ele(D[p].u[Q.length - L.length + j], D[p].s.length, L[j], m); M.tara(D[p].u[Q.length - 1], D[p].s, p * B.parca + 1, L[L.length - 1], R, m, D[p].iy); }
      return R;
    }
    function genislet(A) {                  // toleransı büyütürken yalnız maç SAYISINA bakar, yüzdeye asla
      var sec = +el('tol').value, L = sec ? [sec] : ADIMLAR, i, R, once = null;
      for (i = 0; i < L.length; i++) { R = say(A, L[i]); if (!i) once = R.n; if (R.n >= YETER) break; }
      R.tol = L[Math.min(i, L.length - 1)]; R.once = once; R.oto = !sec; return R;
    }
    function bitir() {
      var SN = [Q[Q.length - 1]], R = genislet(SN), U = Q.length > 1 ? genislet(Q) : null;
      adlariAl(R, function () { if (no !== sira) return; el('git').disabled = false; goster(SN[0], R, Q, U); if (kaydir) { kaydir = false; window.scrollTo(0, S.getBoundingClientRect().top + (window.pageYOffset || 0) - el('serit').offsetHeight); } }, hata);
    }
    (function parcaAl() {
      if (no !== sira) return; if (p === P) return bitir();
      parca('data/son/' + p + '.txt', function (s) { var x = { s: s, u: [] }; (function sonraki(j) { if (j === Q.length) { D.push(x); if (!B.iy || Q[j - 1].dk > 44) { p++; return parcaAl(); } return parca('data/iy/' + p + '.txt', function (v) { x.iy = v; p++; parcaAl(); }, hata); } parca(dkAd(Q[j].dk) + '-' + p + '.txt', function (u) { x.u.push(u); sonraki(j + 1); }, hata); })(0); }, hata);
    })();
  }
  function baglan() {
    document.addEventListener('click', function (e) {
      var i = e.target.getAttribute && e.target.getAttribute('data-a'), v; if (!i) return;
      v = sayi(i); if (v === null || v !== v) v = 0; v = Math.max(0, Math.min(i.charAt(0) === 'd' ? 90 : 15, Math.round(v) + +e.target.getAttribute('data-d'))); el(i).value = v; sakla();
    });
    document.addEventListener('focusin', function (e) { var t = e.target; if (t.nodeName === 'INPUT') setTimeout(function () { try { t.setSelectionRange(0, 99); } catch (x) {} }, 0); });
    el('ayar').addEventListener('click', function () { var g = el('ayarlar').className === 'gizli'; el('ayarlar').className = g ? '' : 'gizli'; el('ayar').innerHTML = g ? 'Diğer ayarlar ▴' : 'Diğer ayarlar ▾'; });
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
  var SONUC = ['MS1', 'X', 'MS2'];
  function tam(p) { return '%' + Math.round(p * 100); }
  function dagilim(R) { return R.s[0] + ' ev, ' + R.s[1] + ' berabere, ' + R.s[2] + ' deplasman'; }
  function satir(ad, k, n) { var g = M.wilson(k, n); return '<div class="sat"><span>' + ad + '<small>şans payıyla ' + tam(g[0]) + ' – ' + tam(g[1]) + '</small></span><b>' + tam(k / n) + '</b></div>'; }
  function goster(q, R, Q, U) {
    var h = '<div class="kart"><p class="ne">' + q.yaz + '. dk · ' + q.h + '-' + q.a + ' · ' + oran(q.o[0]) + ' / ' + oran(q.o[1]) + ' / ' + oran(q.o[2]) + '</p><p class="kac"><span id="adet">' + bin(R.n) + '</span> benzer maç</p>', i, az = R.n < AZ, iy = B.iy && q.dk <= 44, IY = 'Devreye kadar ' + (q.h + q.a ? 'bir gol daha' : 'gol (ilk yarı 0,5 üst)');
    if (az) h += '<p class="zayif">' + (R.n ? 'Yalnız ' + R.n + ' maç: ' + dagilim(R) + '. Yüzde vermek için çok az.' : R.oto ? 'En geniş aramada da çıkmadı. Skoru ve oranı kontrol et ya da bir oranı boş bırak.' : 'Diğer ayarlardan “Otomatik” seçeneğini dene.') + '</p>';
    else {
      h += '<div class="uc">'; for (i = 0; i < 3; i++) h += '<button type="button" data-s="' + i + '">' + SONUC[i] + '<b>' + tam(R.s[i] / R.n) + '</b></button>'; h += '</div><div id="kiyas"><p class="not" style="margin:8px 0 0">İddaa oranıyla karşılaştırmak için MS1, X ya da MS2’ye dokun.</p></div>';
      h += '<div id="goller">' + satir('2,5 gol üstü', R.ust, R.n) + (iy ? satir(IY, R.iy, R.n) : '') + '</div>';
    }
    h += '</div>';
    if (R.oto && R.n && R.tol > 5) h += '<p class="not" id="gen">Oranı çok yakın olan ' + R.once + ' maç vardı. Biraz daha uzak oranlara da bakıldı (±%' + R.tol + ').</p>';
    if (U) h += '<div id="cok"><h2>' + Q.length + ' anın hepsine uyan</h2><p><b><span id="cadet">' + bin(U.n) + '</span> maç' + (U.n ? ': ' + dagilim(U) : '') + '</b>' + (U.n >= AZ ? '<br>MS1 ' + tam(U.s[0] / U.n) + ' · X ' + tam(U.s[1] / U.n) + ' · MS2 ' + tam(U.s[2] / U.n) : '') + ' <span class="not">(±%' + U.tol + ')</span></p><p class="not">Bilgi için. Denedik: birden çok an yazmak tahmini daha doğru yapmadı. Üstteki kart yalnız son ana bakar.</p></div>';
    if (R.n) {
      h += '<button type="button" class="ikinci" id="ayr">Maçları ve ayrıntıyı göster ▾</button><div id="ayric" class="gizli">';
      if (!az) {
        h += '<h2>Güven aralıkları</h2>' + cubuk('MS1 (ev kazandı)', R.s[0], R.n) + cubuk('X (berabere)', R.s[1], R.n) + cubuk('MS2 (deplasman kazandı)', R.s[2], R.n) + cubuk('2,5 gol üstü', R.ust, R.n, 'u') + (iy ? cubuk(IY, R.iy, R.n, 'u') : '');
        h += '<p class="not">Sarı çizgi %95 güven aralığıdır: gerçek yüzde büyük olasılıkla bu bölgededir. Maç arttıkça daralır.</p>';
      }
      h += '<h2>' + (R.n > R.ilk.length ? 'Benzer maçlardan ilk ' + R.ilk.length : 'Benzer maçlar') + '</h2><table><tr><th>Maç</th><th class="sag">1 / X / 2<br>' + q.yaz + '. dk</th><th class="sag">Son</th></tr>';
      for (i = 0; i < R.ilk.length; i++) { var m = R.ilk[i], t = m.ad; h += '<tr><td><a href="#mac-' + m[0] + '">' + kac(t[0]) + ' – ' + kac(t[1]) + '</a>' + (t[2] ? '<span class="not">' + kac(t[2].split('-').reverse().join('.')) + '</span>' : '') + '</td><td class="sag">' + oran(m[1]) + '<br>' + oran(m[2]) + '<br>' + oran(m[3]) + '</td><td class="sag">' + m[4] + '-' + m[5] + '</td></tr>'; }
      h += '</table></div>';
    }
    el('sonuc').innerHTML = h;
    if (el('ayr')) el('ayr').onclick = function () { el('ayric').className = ''; el('ayr').className = 'gizli'; };
    var L = el('sonuc').querySelectorAll('[data-s]'), IDD = ['', '', '']; for (i = 0; i < L.length; i++) L[i].onclick = function () { for (var k = 0; k < L.length; k++) L[k].className = L[k] === this ? 'sec' : ''; kiyas(q, R, +this.getAttribute('data-s'), IDD); };
  }
  /* Karar: hiçbir durumda "oyna" demez. k: uyan, n: benzer maç, q: bet365 oranının dediği şans (yoksa null), o: oynanacak oran */
  function karar(k, n, q, o) {
    var bas = 'Kanıt yok, oynamaya değmez', y = [], g = M.wilson(k, n), kayip;
    if (n < YETER) bas = 'Yeterli benzer maç yok, oynamaya değmez';
    else if (o && q !== null && (k + 300 * q) / (n + 300) * o > 1 && g[0] > 1 / o) { bas = 'Geçmişte yüksek çıkmış, ama kâr kanıtı değil'; y.push('Denemelerimizde bu işaret kazandırmadı.'); }
    if (o && q !== null) {
      kayip = Math.round(100 * (1 - q * o));
      y.push(q * o >= 1 ? 'Buna güvenme, oranlardan biri eski olabilir. İkisini yeniden oku.' : 'Bu oranda 100 TL’de beklenen kayıp ' + (kayip < 4 ? 'birkaç' : 'yaklaşık ' + kayip) + ' TL.');
    } else if (!o) y.push('Oynayacağın oranı yazarsan beklenen kaybı da gösterir.');
    else y.push('Beklenen kaybı görmek için yukarıya bet365’in üç oranını da yaz.');
    if (o >= 10) y.push('Dikkat: 10–30 arası oranlar denediğimiz maçlarda 100 TL’de yaklaşık 40 TL kaybettirdi.');
    y.push(n + ' maçta şans payı var: gerçek yüzde ' + tam(g[0]) + ' ile ' + tam(g[1]) + ' arasında olabilir.');
    return bas + '<span>' + y.join('<br>') + '</span>';
  }
  function kiyas(q, R, s, IDD) {
    var adil = q.o[0] && q.o[1] && q.o[2] ? window.Hesap.sans([q.o[0] / 100, q.o[1] / 100, q.o[2] / 100])[s] : null;
    el('kiyas').innerHTML = '<div class="sat"><span>Benzer maçlarda ' + SONUC[s] + '</span><b>' + tam(R.s[s] / R.n) + '</b></div><div class="sat"><span>bet365’e göre şansı</span><b id="adil">' + (adil === null ? '3 oranı yaz' : tam(adil)) + '</b></div><div class="sat"><label for="idd" style="margin:0;font-size:17px;font-weight:400">İddaa’daki ' + SONUC[s] + ' oranı</label><input id="idd" type="text" inputmode="decimal" autocomplete="off" placeholder="yaz"></div><div class="sat"><span>Zarar etmemek için gereken</span><b id="ger">–</b></div><div class="karar" id="karar"></div>';
    function yaz() { var v = sayi('idd'), ok = v > 1 && v <= 100; IDD[s] = el('idd').value; el('ger').innerHTML = ok ? tam(1 / v) : '–'; el('karar').innerHTML = karar(R.s[s], R.n, adil, ok ? v : 0); }
    el('idd').value = IDD[s]; el('idd').oninput = yaz; yaz();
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
  var SERIT = 'GERÇEK MAÇ KAYITLARI – geçmişi gösterir, tahmin değildir';
  function gercek() {
    el('serit').innerHTML = SERIT;
    el('kay-s').className = 'sira';
    el('uyari2').innerHTML = 'Bu sayfa geçmiş maçları sayar. Benzer maçların sonucu, gelecek bir maçın sonucunu garanti etmez; bahis önerisi değildir.';
    el('kaynak').innerHTML = 'Veri: ' + kac(B.kaynak) + ', ' + kac(B.ilk.split('-').reverse().join('.')) + ' – ' + kac(B.sonGun.split('-').reverse().join('.')) + '. Oranlar kaynaktaki bahis şirketine aittir, iddaa oranları farklı olabilir.';
  }

  /* --- Ekranlar --- */
  function yon(hedef) {
    var y = typeof hedef === 'string' ? hedef : location.hash.replace('#', ''), m = /^mac-(\d+)$/.exec(y), e = m ? 'mac' : (y === 'mac' || y === 'testler' || y === 'asistan') ? y : 'ara', L = ['ara', 'asistan', 'mac', 'testler'], i;
    if (B && B.uydurma === false) el('serit').innerHTML = e === 'asistan' ? 'DENEME – tahmini hesap, bahis önerisi değildir' : SERIT;
    for (i = 0; i < 4; i++) { el(L[i]).className = L[i] === e ? '' : 'gizli'; el('n-' + L[i]).className = L[i] === e ? 'sec' : ''; }
    if (m) { mac(+m[1]); window.scrollTo(0, 0); }
    if (e === 'asistan') window.Asistan.ac();
    if (e === 'testler' && !el('testic').innerHTML) testler();
  }
  // Adres çubuğu olmayan görüntüleyicide de çalışsın diye hash değişmezse ekranı doğrudan aç
  function ac(y) { var eski = location.hash; try { location.hash = y; } catch (e) {} if (location.hash === eski) yon(y); }
  function macGit(n) { if (n >= 1 && n % 1 === 0) ac('mac-' + n); else mac(n); }
  document.addEventListener('click', function (e) {
    var t = e.target; while (t && t.nodeName !== 'A') t = t.parentNode;
    var y = t && t.getAttribute('href'); if (y && y.charAt(0) === '#') { e.preventDefault(); ac(y.slice(1)); }
  });
  var ALAN = ['dk', 'h', 'a', 'o1', 'ox', 'o2', 'tol', 'rh', 'ra', 'kay', 'dk_2', 'h_2', 'a_2', 'o1_2', 'ox_2', 'o2_2', 'dk_3', 'h_3', 'a_3', 'o1_3', 'ox_3', 'o2_3', 'dk_4', 'h_4', 'a_4', 'o1_4', 'ox_4', 'o2_4'];
  function sakla() { try { var o = {}, i; for (i = 0; i < ALAN.length; i++) o[ALAN[i]] = el(ALAN[i]).value; o.anSayi = anSayi; sessionStorage.setItem('arama', JSON.stringify(o)); } catch (e) {} }
  try { var es = JSON.parse(sessionStorage.getItem('arama') || '{}'), z; if (es.anSayi > 1 && es.anSayi <= EN) anSayi = es.anSayi; for (z in es) if (ALAN.indexOf(z) >= 0) el(z).value = es[z]; } catch (e) {}
  el('form').addEventListener('submit', function (e) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); kaydir = true; ara(); });
  el('form').addEventListener('change', sakla);
  el('ekle').addEventListener('click', function () { if (anSayi < EN) { anSayi++; yeniAn(); } anlar(); sakla(); el('o1_' + anSayi).focus(); });
  el('cikar').addEventListener('click', function () { if (anSayi > 1) anSayi--; anlar(); sakla(); });
  window.OranAra = function (q) {          // asistandaki anı arama ekranına taşır
    anSayi = 1; el('dk').value = q.dk; el('h').value = q.h; el('a').value = q.a; el('tol').value = '0'; el('rh').value = el('ra').value = '-1';
    for (var i = 0; i < 3; i++) el(['o1', 'ox', 'o2'][i]).value = vir(q.o[i], 2);
    anlar(); kaydir = true; ac('ara'); ara();
  };
  anlar(); baglan();
  el('ac').addEventListener('click', function () { macGit(sayi('no')); });
  el('rast').addEventListener('click', function () { if (B) macGit(1 + Math.floor(Math.random() * B.n)); });
  window.addEventListener('hashchange', yon);
  if (el('kilitle')) el('kilitle').addEventListener('click', function () { window.KILIT.kapat(); });
  function basla() { al('data/bilgi.json', function (t) {
    B = JSON.parse(t);
    if (B.uydurma === false) gercek();
    el('ozet').innerHTML = bin(B.n) + ' geçmiş maçta arar.';
    var s = [], k; for (k in B.sezon) s.push('20' + k.slice(0, 2) + '/' + k.slice(2, 4));
    if (B.bicim !== 2) el('kaynak').innerHTML = B.gercekKaynak ? 'Maç önü oranlarının dağılımı football-data.co.uk’deki ' + bin(B.kaynakMac) + ' maçın ortalama oranlarına göre ayarlandı (sezonlar: ' + s.join(', ') + ').' : 'Maç önü oran dağılımı geçicidir: football-data.co.uk verisine erişilemedi.';
    yon(); if (el('dk').value !== '') ara();
  }, function () { el('ozet').innerHTML = 'Veri yüklenemedi. Sayfayı yenile.'; }); }
  if (window.KILIT) window.KILIT.bekle(basla); else basla();
})();
