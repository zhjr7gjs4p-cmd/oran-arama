/* Şifre ekranı ve veri çözme. ES5; tarayıcının kendi şifreleme aracını (WebCrypto, iOS 11+) kullanır.
   Şifre hiçbir yere gönderilmez. "Hatırla" seçilirse yalnız bu cihazda, şifreden türetilen anahtar saklanır. */
(function () {
  'use strict';
  var A = window.KILIT_AYAR, C = window.crypto && window.crypto.subtle, anahtar = null, AD = 'oran-anahtar';
  function el(i) { return document.getElementById(i); }
  function b64(s) { var t = atob(s), u = new Uint8Array(t.length), i; for (i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
  function yaz64(u) { var s = '', i; for (i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }
  function utf(s) { s = unescape(encodeURIComponent(s)); var u = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function metin(u) { var s = '', i; for (i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return decodeURIComponent(escape(s)); }
  function indir(yol, ok, hata, n) {
    var x = new XMLHttpRequest(), bitti = false;
    function kotu() { if (bitti) return; bitti = true; if ((n || 0) < 2) setTimeout(function () { indir(yol, ok, hata, (n || 0) + 1); }, 600); else hata('ag'); }
    x.open('GET', yol.replace(/\.\w+$/, '.bin') + '?' + A.surum, true); x.responseType = 'arraybuffer'; x.timeout = 30000;
    x.onload = function () { if (bitti) return; if (x.status === 200) { bitti = true; ok(new Uint8Array(x.response)); } else kotu(); };
    x.onerror = kotu; x.ontimeout = kotu; x.send();
  }
  function coz(k, yol, u) { return C.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: utf(yol) }, k, u.subarray(12)); }
  function al(yol, ok, hata) {
    indir(yol, function (u) { coz(anahtar, yol, u).then(function (b) { return metin(new Uint8Array(b)); }).then(function (t) { setTimeout(function () { ok(t); }, 0); }, function () { hata('sifre'); }); }, hata);
  }
  function dene(ham, basla, kotu) {                                      // ham: 32 baytlık anahtar
    C.importKey('raw', ham, { name: 'AES-GCM' }, false, ['decrypt']).then(function (k) {
      anahtar = k; al('data/bilgi.json', function () { el('kilit').className = 'gizli'; el('icerik').className = ''; basla(); }, kotu);
    }, function () { kotu('sifre'); });
  }
  function ekran(yazi) { el('kilit').className = ''; el('sifre-d').disabled = false; el('sifre-d').innerHTML = 'Aç'; el('sifre-h').innerHTML = yazi || ''; }
  function bekle(basla) {
    if (!C) return ekran('Bu tarayıcı şifreli sayfayı açamıyor. Safari’de “https://” ile başlayan adresi aç.');
    el('kilit-f').addEventListener('submit', function (e) {
      e.preventDefault(); var s = el('sifre').value.toLowerCase().replace(/[^a-z0-9]/g, ''); if (!s) return;
      el('sifre-d').disabled = true; el('sifre-d').innerHTML = 'Açılıyor…'; el('sifre-h').innerHTML = '';
      C.importKey('raw', utf(s), { name: 'PBKDF2' }, false, ['deriveBits']).then(function (k) {
        return C.deriveBits({ name: 'PBKDF2', salt: b64(A.tuz), iterations: A.tur, hash: { name: 'SHA-256' } }, k, 256);
      }).then(function (b) {
        var ham = new Uint8Array(b);
        dene(ham, function () { try { if (el('hatirla').checked) localStorage.setItem(AD, yaz64(ham)); } catch (x) {} el('sifre').value = ''; basla(); },
          function (n) { ekran(n === 'ag' ? 'Veri indirilemedi. İnternetini kontrol et.' : 'Şifre yanlış, tekrar dene.'); });
      }).then(null, function () { ekran('Açılamadı, tekrar dene.'); });
    });
    var h = null; try { h = localStorage.getItem(AD); } catch (x) {}
    if (!h) return ekran();
    dene(b64(h), basla, function (n) { if (n !== 'ag') try { localStorage.removeItem(AD); } catch (x) {} ekran(n === 'ag' ? 'Veri indirilemedi. İnternetini kontrol et.' : 'Şifreyi yeniden yaz.'); });
  }
  window.KILIT = { al: al, bekle: bekle, kapat: function () { try { localStorage.removeItem(AD); } catch (x) {} location.reload(); } };
})();
