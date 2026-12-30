/* Maç asistanı ekranı (ES5). Hesap hesap.js'te; burada yalnız giriş, saat, olaylar ve gösterim var.
   Kurallar: yüzde 15 dk'ya kadar normal, 15-30 dk uyarılı, sonra gizli. Fiyat yalnız 2 dk içinde yazılmış ve
   golden/karttan en az 3 dk sonra yazılmış oranla açılır. Hiçbir durumda "oyna" demez. */
(function () {
  'use strict';
  var H = window.Hesap, AD = 'asistan3', S = null, SEC = 0, AC = {}, AN = ['MS1', 'X', 'MS2'], DK = 60000, FIYAT = 2, BEKLE = 3, UYAR = 15, GIZLE = 30;
  function el(i) { return document.getElementById('m-' + i); }
  function goster(i, v) { el(i).style.display = v ? '' : 'none'; }
  function kes(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function yz(p) { return p < 0.01 ? '%1’den az' : p > 0.99 ? '%99’dan çok' : '%' + Math.round(p * 100); }
  function vir(x) { return x.toFixed(2).replace('.', ','); }
  function say(i) { var s = el(i).value.replace(/\s/g, '').replace(',', '.'); return s === '' ? null : /^\d+(\.\d+)?$/.test(s) ? +s : NaN; }
  function sat(ad, v, alt) { return '<div class="sat"><span>' + ad + (alt ? '<small>' + alt + '</small>' : '') + '</span><b>' + v + '</b></div>'; }
  /* S: {y: yarı, t: dakikanın 0 olduğu an, L: kayıtlar}. Kayıt: {ne, dk, h, a, kh, ka (kartlar), k (hesap kaydı), k0 (oran yazılırkenki kart farkı), o, ot (oran saati), zt (son olay saati)} */
  function sakla() { try { if (S) localStorage.setItem(AD, JSON.stringify(S)); else localStorage.removeItem(AD); } catch (e) {} }
  function son() { return S.L[S.L.length - 1]; }
  function dakika() { return kes(Math.floor((Date.now() - S.t) / DK), S.y === 2 ? 46 : 0, S.y === 2 ? 90 : 45); }
  function hesap(r, dk) { return H.simdi(r.k, dk, r.h, r.a, r.ka - r.kh - r.k0); }
  function durum() {
    var r = son(), yas = Math.max(0, Math.floor((Date.now() - r.ot) / DK)), olay = r.zt > r.ot;
    return { yas: yas, olay: olay, bek: olay ? Math.max(0, Math.ceil(BEKLE - (Date.now() - r.zt) / DK)) : 0, erken: !olay && r.zt > 0 && r.ot - r.zt < BEKLE * DK, gizli: yas >= GIZLE, eski: yas >= UYAR,
      fiyat: !olay && Date.now() - r.ot < FIYAT * DK && !(r.zt > 0 && r.ot - r.zt < BEKLE * DK) };
  }
  function kutu(d) {
    var b, y;
    if (d.gizli) { b = 'Oran ' + d.yas + ' dk önceden, çok eski'; y = 'Yüzdeleri gizledim. Yeniden görmek için şimdiki oranı yaz.'; }
    else if (d.olay) { b = (/kırmızı/.test(son().ne) ? 'Karttan' : 'Golden') + ' önceki oran (' + d.yas + ' dk önce)'; y = 'Yüzdeleri yeni duruma göre ayarladım.' + (d.bek ? ' Oranlar oturmadı, ' + d.bek + ' dk sonra yenisini yaz.' : ' Artık yeni oranı yazabilirsin.'); }
    else if (d.erken) { b = 'Bu oran golün ya da kartın hemen ardından yazıldı'; y = 'Oturmamış olabilir, birazdan yenile.'; }
    else if (d.eski) { b = 'Oran ' + d.yas + ' dk önceden'; y = 'Eskidi, yüzdeler kabalaştı. Yenilemen iyi olur.'; }
    else { b = 'Oran ' + (d.yas ? d.yas + ' dk önce' : 'şimdi') + ' yazıldı'; y = 'Yüzdeler bet365’in oranına göre.'; }
    return '<div class="mdur' + (d.fiyat ? '' : ' esk') + '" id="m-durum"><b>' + b + '</b>' + y + (d.fiyat || d.bek ? '' : '<button type="button" class="ikinci" id="m-yen">Oranı yenile</button>') + (d.olay ? '<button type="button" class="ikinci" id="m-yanlis">Yanlış bastım, geri al</button>' : '') + '</div>';
  }
  function ciz() {
    goster('giris', !S); goster('canli', S); if (!S) return;
    var dk = dakika(), r = son(), d = durum(), x = hesap(r, dk), h = '', i, g = r.h + r.a, yak = r.k.au ? '' : 'yaklaşık';
    el('sdk').innerHTML = S.y === 1 && dk >= 45 ? 'İlk yarı sonu' : dk >= 90 ? '90+' : dk + '. dakika'; el('skor').innerHTML = r.h + ' - ' + r.a;
    goster('yari', S.y === 1 && dk >= 45);
    if (!d.gizli) {
      h = '<h2>Maç nasıl biter?</h2><div class="mbar">'; for (i = 0; i < 3; i++) h += '<div class="b' + i + '" style="width:' + x.ms[i] * 100 + '%">' + (x.ms[i] > 0.12 ? '%' + Math.round(x.ms[i] * 100) : '') + '</div>';
      h += '</div><div class="met"><span>Ev ' + yz(x.ms[0]) + '</span><span>Berabere ' + yz(x.ms[1]) + '</span><span>Dep. ' + yz(x.ms[2]) + '</span></div><div id="m-gol">' + sat('Bir gol daha olur', yz(x.gol), yak);
      if (S.y === 1 && x.devre !== null) h += sat('Devreye kadar gol olur', yz(x.devre), yak);
      if (g < 3) h += sat('2,5 gol üstü', yz(x.ust[2]), yak);
      h += '</div><h2>En olası skorlar</h2><div class="uc" id="m-skorlar">'; for (i = 0; i < 3; i++) h += '<div class="mk"><b>' + x.skor[i][0] + '-' + x.skor[i][1] + '</b>' + yz(x.skor[i][2]) + '</div>';
      h += '</div>';
    }
    el('cevap').innerHTML = h + kutu(d); if (el('yen')) el('yen').onclick = yenile; if (el('yanlis')) el('yanlis').onclick = geri;
    // Fiyat
    goster('fhes', d.fiyat); el('fust').innerHTML = d.fiyat ? '' : '<p class="not">Bunun için bet365 oranını son ' + FIYAT + ' dakika içinde yazmış olman gerekir' + (d.olay || d.erken ? ', golden ya da karttan en az ' + BEKLE + ' dakika sonra' : '') + '. Eski oranla hesap yanıltır.</p>'; if (d.fiyat) fiyat();
    // Gidiş
    h = ''; for (i = S.L.length - 1; i >= 0; i--) { r = S.L[i]; x = hesap(r, r.dk).ms; h += '<div class="sat"><span>' + r.dk + '’ ' + r.ne + ' (' + r.h + '-' + r.a + ')</span><b style="font-size:16px">' + Math.round(x[0] * 100) + ' / ' + Math.round(x[1] * 100) + ' / ' + Math.round(x[2] * 100) + '</b></div>'; }
    el('gidis').innerHTML = h + '<p class="not">Sağda o anda ev / berabere / deplasman yüzdesi.</p>'; el('geri').disabled = S.L.length < 2;
  }
  function fiyat() {
    var p = son().k.p[SEC], L = el('sec').getElementsByTagName('button'), v = say('idd'), h, i, k;
    for (i = 0; i < 3; i++) L[i].className = i === SEC ? '' : 'ikinci';
    if (1 / p > 5) h = '<p class="not">' + AN[SEC] + ' şansı küçük (' + yz(p) + '), burada hesap güvenilir değil. Denediğimiz maçlarda 4–10 arası oranlar 100 TL’de yaklaşık 17, 10 üstü yaklaşık 48 TL kaybettirdi.</p>';
    else {
      h = '<p id="m-sinir"><b>' + AN[SEC] + ' için sınır ' + vir(Math.ceil(105 / p - 1e-6) / 100) + '.</b> iddaa bunun altındaysa pahalı. Üstünde olması kazandırır demek değildir.</p>';
      if (v !== null) {
        k = Math.round(100 * (1 - p * v));
        h += '<div class="karar" id="m-kayip">' + (!(v > 1 && v <= 100) ? 'Oranı böyle yaz: 1,85' : p * v >= 1 ? 'Buna güvenme, oranlardan biri eski olabilir<span>İkisini yeniden oku.</span>' : vir(v) + ' ile 100 TL’lik bahiste uzun vadede ortalama ' + (k < 4 ? 'birkaç' : 'yaklaşık ' + k) + ' TL kaybedilir') + '</div>';
      }
    }
    el('fson').innerHTML = h;
  }
  function kopya(r, ne) { var k = {}, z; for (z in r) k[z] = r[z]; k.ne = ne; k.dk = dakika(); return k; }
  function olay(ne, alan) { var k = kopya(son(), ne); k[alan]++; k.zt = Date.now(); S.L.push(k); sakla(); ciz(); }
  // 185 -> 1,85: yazıldığı gibi tutarsızsa ve yüze bölünce tutarlıysa
  function duzelt(o) { function t(x) { return 1 / x[0] + 1 / x[1] + 1 / x[2]; } function iyi(x) { return t(x) > 0.99 && t(x) < 1.35; } if (iyi(o)) return o; var y = [], i; for (i = 0; i < 3; i++) y.push(o[i] >= 100 && o[i] % 1 === 0 ? o[i] / 100 : o[i]); return iyi(y) ? y : null; }
  function basla() {
    var dk = say('dk'), h = say('h'), a = say('a'), o = [say('o1'), say('ox'), say('o2')], u = '', cz = say('cz'), ou = say('ou'), oa = say('oa'), au = cz !== null || ou !== null || oa !== null, r, e = S && son();
    if (dk === null || !(dk <= 90) || dk % 1) u = 'Dakikayı yaz (0–90). Uzatmadaysa 45 ya da 90 yaz.';
    else if (h === null || a === null || !(h < 16 && a < 16) || h % 1 || a % 1) u = 'İki takımın golünü yaz.';
    else if (!(o[0] >= 1 && o[1] >= 1 && o[2] >= 1)) u = 'bet365’in üç oranını da yaz. Örnek: 1,85';
    else if (!(o = duzelt(o))) u = 'Üç oran birbirini tutmuyor. Yeniden oku.';
    else if (au && !(cz > h + a && cz < 15 && Math.abs(cz * 4 - Math.round(cz * 4)) < 0.01 && ou > 1 && oa > 1 && 1 / ou + 1 / oa > 0.99 && 1 / ou + 1 / oa < 1.25)) u = cz !== null && cz <= h + a ? 'Alt/üst çizgisi atılan golden büyük olmalı.' : 'Alt/üst çizgisini ve iki oranını kontrol et ya da üçünü de boş bırak.';
    el('uyar').innerHTML = u ? '<p class="soru hata">' + u + '</p>' : ''; if (u) return;
    r = { ne: 'Oran yazıldı', dk: dk, h: h, a: a, kh: e ? e.kh : 0, ka: e ? e.ka : 0, k: H.oku(o, dk, h, a, au ? [cz, ou, oa] : null), o: o, ot: Date.now(), zt: e ? (e.h !== h || e.a !== a ? Date.now() : e.zt) : 0 }; r.k0 = r.ka - r.kh;
    if (!S) S = { L: [] }; S.L.push(r); S.y = dk > 45 ? 2 : 1; S.t = Date.now() - dk * DK; sakla(); if (document.activeElement) document.activeElement.blur(); goster('vaz', 0); ciz(); yukari();
  }
  function yukari() { window.scrollTo(0, 0); }
  function bos(L) { for (var i = 0; i < L.length; i++) el(L[i]).value = ''; }
  function yenile() { var r = son(); el('dk').value = dakika(); el('h').value = r.h; el('a').value = r.a; bos(['o1', 'ox', 'o2', 'cz', 'ou', 'oa', 'idd']); el('uyar').innerHTML = ''; el('basla').innerHTML = 'Oranı yenile'; goster('giris', 1); goster('canli', 0); goster('vaz', 1); yukari(); }
  function geri() { if (S.L.length > 1) { S.L.pop(); sakla(); ciz(); } }
  function bag(i, f) { el(i).addEventListener('click', f); }
  function kay(n) { return function () { S.t = Date.now() - kes(dakika() + n, S.y === 2 ? 46 : 0, S.y === 2 ? 90 : 45) * DK; sakla(); ciz(); }; }
  bag('gh', function () { olay('Ev golü', 'h'); }); bag('ga', function () { olay('Dep. golü', 'a'); }); bag('kh', function () { olay('Ev kırmızı', 'kh'); }); bag('ka', function () { olay('Dep. kırmızı', 'ka'); });
  bag('geri', geri); bag('eksi', kay(-1)); bag('arti', kay(1));
  bag('yari', function () { S.y = 2; S.t = Date.now() - 46 * DK; sakla(); ciz(); }); bag('taze', yenile); bag('vaz', function () { goster('vaz', 0); ciz(); });
  bag('bitir', function () { if (!window.confirm('Bu maç silinsin, yeni maça geçilsin mi?')) return; S = null; sakla(); bos(['dk', 'o1', 'ox', 'o2', 'cz', 'ou', 'oa', 'idd']); el('h').value = el('a').value = '0'; el('basla').innerHTML = 'Maçı izlemeye başla'; ciz(); yukari(); });
  el('form').addEventListener('submit', function (e) { e.preventDefault(); basla(); });
  bag('auac', function () { goster('au', AC.au = !AC.au); });
  bag('sec', function (e) { var s = e.target.getAttribute('data-n'); if (s !== null) { SEC = +s; el('idd').value = ''; fiyat(); } });
  el('idd').addEventListener('input', fiyat);
  function katla(i, dugme) { bag(dugme, function () { AC[i] = !AC[i]; goster(i, AC[i]); el(dugme).innerHTML = el(dugme).innerHTML.replace(/.$/, AC[i] ? '▴' : '▾'); }); }
  katla('fiyat', 'k-fiyat'); katla('gidis', 'k-gidis'); katla('islem', 'k-islem');
  bag('ornek', function () { var r = son(); if (window.OranAra) window.OranAra({ dk: r.k.dk, h: r.k.h, a: r.k.a, o: r.o }); });
  try { S = JSON.parse(localStorage.getItem(AD)); if (S && !(S.L && S.L.length && S.L[0].k)) S = null; } catch (e) { S = null; }
  window.Asistan = { ac: function () { el('tablo').style.top = document.getElementById('serit').offsetHeight + 'px'; if (el('giris').style.display === 'none' || !S) ciz(); } };
  function tik() { if (S && el('giris').style.display === 'none') ciz(); }
  ciz(); setInterval(tik, 5000); document.addEventListener('visibilitychange', tik);
})();
