/* Lapisan sambungan ke backend Google Apps Script (web app).
 *
 * Catatan teknis:
 *  - Permintaan memakai POST dengan Content-Type text/plain agar termasuk "simple request" dan tidak
 *    memicu preflight CORS (Apps Script web app tidak menangani OPTIONS).
 *  - Web app Google menjawab lewat pengalihan (302) ke script.googleusercontent.com. fetch mengikutinya.
 *  - Token sesi disimpan di memori dan sessionStorage, tidak pernah di localStorage.
 *  - Tidak ada PIN, data karyawan, atau kunci di berkas ini. Semua pengamanan ada di server.
 */
(function () {
  var CFG = window.APP_CONFIG || {};
  var URL_API = String(CFG.API_URL || '').trim();
  var token = null;

  function galat(kode, pesan, extra) {
    var e = new Error(pesan);
    e.kode = kode;
    if (extra) for (var k in extra) if (k !== 'ok') e[k] = extra[k];
    return e;
  }

  var API = {
    onSesi: null,
    ada: function () { return URL_API.indexOf('ISI_DENGAN') < 0 && /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+\/|macros\/)s\/[A-Za-z0-9_-]+\/exec$/.test(URL_API); },
    setToken: function (t) { token = t || null; },
    getToken: function () { return token; },
    pesan: function (err) {
      if (!err) return 'Terjadi kesalahan.';
      if (err.kode === 'jaringan') return err.message;
      return err.message || 'Terjadi kesalahan.';
    },
    call: async function (a, data, opt) {
      opt = opt || {};
      if (!API.ada()) throw galat('config', 'Alamat server belum diisi dengan benar di config.js.');
      var body = JSON.stringify(Object.assign({ a: a, t: token }, data || {}));
      var ctl = new AbortController();
      var to = setTimeout(function () { ctl.abort(); }, opt.timeout || 60000);
      var res;
      try {
        res = await fetch(URL_API, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: body,
          redirect: 'follow',
          credentials: 'omit',
          signal: ctl.signal,
          keepalive: !!opt.keepalive && body.length < 60000
        });
      } catch (e) {
        throw galat('jaringan', e && e.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
      } finally { clearTimeout(to); }
      var j;
      try { j = await res.json(); } catch (e) {
        throw galat('respons', 'Jawaban server tidak dikenali. Pastikan web app di-deploy dengan akses "Siapa saja" dan alamat di config.js benar.');
      }
      if (!j || j.ok !== true) {
        var err = galat((j && j.err) || 'server', (j && j.msg) || 'Terjadi kesalahan di server.', j);
        if (err.kode === 'sesi' && API.onSesi) API.onSesi(err.message);
        throw err;
      }
      return j;
    },
    login: async function (id, pin) {
      token = null;
      var r = await API.call('login', { id: id, pin: pin });
      token = r.token;
      return r;
    }
  };
  window.API = API;
})();
