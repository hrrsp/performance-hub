/**
 * Trusmi Performance Hub - Backend Google Apps Script (web app)
 * Versi 1.0.0
 *
 * Prinsip:
 *  - Semua pengamanan ada di server ini. Kode di GitHub Pages bersifat publik.
 *  - PIN tidak pernah ada di kode statis. Server menyimpan hash berkunci (untuk login)
 *    dan salinan terenkripsi dua arah (hanya untuk Superadmin yang memilih "Lihat PIN").
 *  - Kunci enkripsi dan pepper ada di Script Properties, bukan di Spreadsheet.
 *  - Setiap penulisan memakai LockService agar tidak bertabrakan.
 *  - Tidak ada karyawan yang dihapus. Perubahan dicatat di audit_log.
 *
 * Cara pakai: lihat PANDUAN_LAUNCHING.md. Jalankan setupAwal() sekali dari editor.
 */

var VERSI = '1.0.0';
var KCPS = ['TRSM', 'MIND', 'AHM', 'FARID', 'ICAL'];
var UNITS = KCPS.concat(['RSP']);
var IDLE_MS = 30 * 60 * 1000;          // keluar otomatis bila 30 menit tidak aktif
var LOCK_MAX = 5;                       // kunci setelah 5 kali salah beruntun
var LOCK_DASAR_DETIK = 60;              // kunci pertama 60 detik, berlipat untuk kelompok 5 salah berikutnya
var LOCK_MAKS_DETIK = 3600;
var MAKS_SEL = 45000;                   // batas Spreadsheet 50.000 karakter per sel
var PER_PERIODE = ['akt', 'aw', 'tw', 'im'];       // bagian item yang disimpan per periode
var BISA_DIUBAH_ITEM = PER_PERIODE.concat(['target']);
var NAMA_FOLDER_CADANGAN = 'Cadangan Trusmi Performance Hub';
var JUMLAH_CADANGAN = 30;
var BULAN = ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'];

var SKEMA = {
  akun: ['id', 'nama', 'peran', 'kcp_kode', 'super', 'pin_hash', 'pin_enc', 'pin_awal', 'gagal', 'kunci_sampai', 'diubah'],
  sesi: ['token_hash', 'akun_id', 'dibuat', 'terakhir'],
  karyawan: ['id', 'kcp_kode', 'nama', 'jabatan', 'rumpun', 'level', 'wajib', 'siap', 'masuk', 'keluar', 'dept', 'rev', 'diubah', 'diubah_oleh', 'data_json'],
  penetapan_kpi: ['item_id', 'emp_id', 'kcp_kode', 'urut', 'data_json'],
  pengajuan_validasi: ['emp_id', 'kcp_kode', 'status', 'diajukan', 'prop_json', 'vlog_json'],
  realisasi: ['kunci', 'item_id', 'emp_id', 'kcp_kode', 'periode_idx', 'periode', 'data_json'],
  mutasi: ['id', 'emp_id', 'kcp_asal', 'kcp_tujuan', 'status', 'rev', 'diubah', 'data_json'],
  kamus: ['kunci', 'sumber', 'rumpun', 'kcp_asal', 'data_json'],
  tbi: ['item_id', 'kcp_kode', 'nilai'],
  pengaturan: ['kunci', 'nilai_json', 'diubah'],
  impor_log: ['id', 'kcp_kode', 'diubah', 'data_json'],
  audit_log: ['waktu', 'waktu_ms', 'akun_id', 'peran', 'kcp_kode', 'aksi']
};

// ============================================================ Titik masuk web app

function doGet(e) {
  return keluar_({ ok: true, app: 'Trusmi Performance Hub', versi: VERSI, waktu: new Date().toISOString() });
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return keluar_({ ok: false, err: 'format', msg: 'Permintaan tidak valid.' }); }
  var out;
  try {
    out = tangani_(req || {});
  } catch (x) {
    if (x && x.kode) {
      out = { ok: false, err: x.kode, msg: x.pesan };
      if (x.extra) for (var k in x.extra) out[k] = x.extra[k];
    } else {
      Logger.log('GALAT: ' + (x && x.stack ? x.stack : x));
      out = { ok: false, err: 'server', msg: 'Terjadi kesalahan di server. Coba lagi beberapa saat.' };
    }
  }
  return keluar_(out);
}

function keluar_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function gagal_(kode, pesan, extra) { var e = new Error(pesan); e.kode = kode; e.pesan = pesan; e.extra = extra; return e; }

function tangani_(req) {
  var a = String(req.a || '');
  if (a === 'login') return dalamKunci_(function () { return aksiLogin_(req); });
  var akun = periksaSesi_(req.t);
  switch (a) {
    case 'muat': return aksiMuat_(akun);
    case 'simpan': return dalamKunci_(function () { return aksiSimpan_(akun, req.d || {}); });
    case 'logout': return dalamKunci_(function () { return aksiLogout_(akun, req.t); });
    case 'ganti_pin': return dalamKunci_(function () { return aksiGantiPin_(akun, req); });
    case 'pin_daftar': wajibSuper_(akun); return aksiPinDaftar_();
    case 'pin_lihat': wajibSuper_(akun); return dalamKunci_(function () { return aksiPinLihat_(akun, req.id); });
    case 'pin_set': wajibSuper_(akun); return dalamKunci_(function () { return aksiPinSet_(akun, req.id, req.pin); });
    case 'pin_reset': wajibSuper_(akun); return dalamKunci_(function () { return aksiPinReset_(akun, req.id); });
    case 'pin_buka': wajibSuper_(akun); return dalamKunci_(function () { return aksiPinBuka_(akun, req.id); });
    case 'audit_daftar': wajibSuper_(akun); return aksiAudit_();
  }
  throw gagal_('aksi', 'Aksi tidak dikenal.');
}

function dalamKunci_(fn) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(25000); } catch (x) { throw gagal_('sibuk', 'Server sedang sibuk. Coba lagi beberapa detik lagi.'); }
  try { return fn(); } finally { lock.releaseLock(); }
}

// ============================================================ Properti dan Spreadsheet

function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }
function setProp_(k, v) { PropertiesService.getScriptProperties().setProperty(k, v); }

var _ss = null;
function ss_() { if (!_ss) _ss = SpreadsheetApp.openById(prop_('SHEET_ID')); return _ss; }
function sh_(nama) {
  var s = ss_().getSheetByName(nama);
  if (!s) throw gagal_('setup', 'Tab "' + nama + '" belum ada. Jalankan setupAwal() dulu.');
  return s;
}

/** Baca semua baris data (tanpa header). Baris kosong (kunci kosong) dilewati. */
function semuaBaris_(nama) {
  var sh = sh_(nama), n = sh.getLastRow(), k = SKEMA[nama].length;
  if (n < 2) return [];
  var v = sh.getRange(2, 1, n - 1, k).getValues();
  return v.filter(function (r) { return String(r[0]) !== ''; });
}

/** Peta kunci -> nomor baris (hanya membaca kolom kunci). */
function petaKunci_(nama) {
  var sh = sh_(nama), n = sh.getLastRow(), peta = {};
  if (n < 2) return peta;
  var v = sh.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) !== '') peta[String(v[i][0])] = i + 2;
  return peta;
}

/** Ubah ke teks. Awalan = + - @ diberi apostrof agar tidak pernah dibaca sebagai rumus (injeksi rumus). */
function teks_(v) {
  var s = v === null || v === undefined ? '' : String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

/** Tulis baris (kolom pertama = kunci). Ada -> timpa, belum ada -> tambah di bawah. */
function upsert_(nama, rows) {
  if (!rows.length) return;
  var sh = sh_(nama), k = SKEMA[nama].length, peta = petaKunci_(nama), baru = [], ada = [];
  rows.forEach(function (r) {
    r = r.map(teks_);
    if (r.length !== k) throw new Error('Jumlah kolom salah untuk ' + nama);
    r.forEach(function (c) { if (c.length > MAKS_SEL) throw gagal_('besar', 'Data terlalu besar untuk satu sel (' + nama + ').'); });
    if (peta[r[0]]) ada.push([peta[r[0]], r]); else baru.push(r);
  });
  if (ada.length > 20) {
    var n = sh.getLastRow(), v = sh.getRange(2, 1, n - 1, k).getValues();
    ada.forEach(function (p) { v[p[0] - 2] = p[1]; });
    sh.getRange(2, 1, n - 1, k).setValues(v);
  } else {
    ada.forEach(function (p) { sh.getRange(p[0], 1, 1, k).setValues([p[1]]); });
  }
  if (baru.length) {
    var r0 = Math.max(sh.getLastRow(), 1) + 1;
    sh.getRange(r0, 1, baru.length, k).setNumberFormat('@').setValues(baru);
  }
}

/** Kosongkan baris menurut kunci. Dipadatkan oleh cadangan harian. */
function hapusKunci_(nama, kunci) {
  if (!kunci.length) return;
  var sh = sh_(nama), k = SKEMA[nama].length, peta = petaKunci_(nama), kosong = [];
  for (var i = 0; i < k; i++) kosong.push('');
  kunci.forEach(function (x) { if (peta[x]) sh.getRange(peta[x], 1, 1, k).setValues([kosong]); });
}

function tambahBaris_(nama, rows) { upsertBaru_(nama, rows); }
function upsertBaru_(nama, rows) {
  if (!rows.length) return;
  var sh = sh_(nama), k = SKEMA[nama].length;
  sh.getRange(Math.max(sh.getLastRow(), 1) + 1, 1, rows.length, k).setNumberFormat('@').setValues(rows.map(function (r) { return r.map(teks_); }));
}

function js_(s, bawaan) { if (s === '' || s === null || s === undefined) return bawaan; try { return JSON.parse(s); } catch (x) { return bawaan; } }

function stabil_(o) {
  if (o === null || typeof o !== 'object') return JSON.stringify(o === undefined ? null : o);
  if (Array.isArray(o)) return '[' + o.map(stabil_).join(',') + ']';
  return '{' + Object.keys(o).sort().filter(function (k) { return o[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + stabil_(o[k]); }).join(',') + '}';
}
function klon_(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
function tgl_() { return Utilities.formatDate(new Date(), 'Asia/Jakarta', "yyyy-MM-dd'T'HH:mm:ss"); }

// ============================================================ Kripto (hash PIN dan enkripsi dua arah)

function hex_(bytes) {
  var s = '';
  for (var i = 0; i < bytes.length; i++) { var b = bytes[i] & 255; s += (b < 16 ? '0' : '') + b.toString(16); }
  return s;
}
function hmacBytes_(kunci, pesan) { return Utilities.computeHmacSha256Signature(pesan, kunci); }
function hmacHex_(kunci, pesan) { return hex_(hmacBytes_(kunci, pesan)); }
function samaAman_(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  var d = 0;
  for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function acak_(n) {
  var s = '';
  while (s.length < n) s += Utilities.getUuid().replace(/-/g, '');
  return s.substring(0, n);
}
function hashPin_(id, pin) { return hmacHex_(prop_('PEPPER'), 'pin|' + id + '|' + pin); }

/** Enkripsi PIN (6 digit): XOR dengan aliran kunci HMAC-SHA256(kunci, nonce) + tag integritas. */
function enkripsiPin_(pin) {
  var kunci = prop_('KUNCI_ENKRIPSI'), nonce = acak_(24);
  var ks = hmacBytes_(kunci, 'ks|' + nonce), ct = [];
  for (var i = 0; i < pin.length; i++) ct.push((pin.charCodeAt(i) ^ (ks[i] & 255)) & 255);
  var cth = hex_(ct);
  return nonce + '.' + cth + '.' + hmacHex_(kunci, 'tag|' + nonce + '|' + cth).substring(0, 32);
}
function dekripsiPin_(enc) {
  var p = String(enc).split('.');
  if (p.length !== 3) return null;
  var kunci = prop_('KUNCI_ENKRIPSI');
  if (!samaAman_(hmacHex_(kunci, 'tag|' + p[0] + '|' + p[1]).substring(0, 32), p[2])) return null;
  var ks = hmacBytes_(kunci, 'ks|' + p[0]), s = '';
  for (var i = 0; i < p[1].length / 2; i++) s += String.fromCharCode((parseInt(p[1].substr(i * 2, 2), 16) ^ (ks[i] & 255)) & 255);
  return /^\d{6}$/.test(s) ? s : null;
}
function pinAcak_() {
  var h = acak_(16), v = 0;
  for (var i = 0; i < 8; i++) v = (v * 16 + parseInt(h.charAt(i), 16)) % 1000000;
  return ('000000' + v).slice(-6);
}

// ============================================================ Akun, login, sesi

function daftarAkun_() {
  var d = [{ id: 'sa', nama: 'Superadmin Holding', peran: 'holding', kcp: '', sup: true }, { id: 'pm', nama: 'HR Holding', peran: 'holding', kcp: '', sup: false }];
  KCPS.forEach(function (k) {
    d.push({ id: 'kepala-' + k, nama: 'Kepala KCP ' + k, peran: 'kepala', kcp: k, sup: false });
    d.push({ id: 'hr-' + k, nama: 'HR KCP ' + k, peran: 'hr', kcp: k, sup: false });
  });
  return d;
}

function barisAkun_(id) {
  var sh = sh_('akun'), peta = petaKunci_('akun'), r = peta[String(id)];
  if (!r) return null;
  var v = sh.getRange(r, 1, 1, SKEMA.akun.length).getValues()[0];
  return { baris: r, id: v[0], nama: v[1], peran: v[2], kcp: v[3] || null, super: v[4] === '1' || v[4] === 1 || v[4] === true || v[4] === 'true', hash: String(v[5]), enc: String(v[6]), pinAwal: String(v[7]) === '1', gagal: Number(v[8]) || 0, kunci: Number(v[9]) || 0 };
}
function simpanAkun_(a) {
  sh_('akun').getRange(a.baris, 1, 1, SKEMA.akun.length).setValues([[a.id, a.nama, a.peran, a.kcp || '', a.super ? '1' : '0', a.hash, a.enc, a.pinAwal ? '1' : '0', String(a.gagal), String(a.kunci), tgl_()]]);
}
function publik_(a) { return { id: a.id, nama: a.nama, peran: a.peran, kcp: a.kcp, super: !!a.super }; }

function catat_(akun, aksi) {
  var a = akun || {};
  tambahBaris_('audit_log', [[tgl_(), String(Date.now()), a.id || '-', a.super ? 'Superadmin' : (a.peran || '-'), a.kcp || 'Holding', aksi]]);
}

function aksiLogin_(req) {
  var id = String(req.id || ''), pin = String(req.pin || '');
  var a = /^[a-z]+(-[A-Z]+)?$/.test(id) ? barisAkun_(id) : null;
  if (!a || !/^\d{6}$/.test(pin)) throw gagal_('salah', 'PIN salah.', { sisa: 0 });
  var now = Date.now();
  if (a.kunci > now) {
    throw gagal_('kunci', 'Akun terkunci sementara karena PIN salah beberapa kali.', { detik: Math.ceil((a.kunci - now) / 1000) });
  }
  if (!samaAman_(hashPin_(a.id, pin), a.hash)) {
    a.gagal += 1;
    if (a.gagal % LOCK_MAX === 0) {
      var tingkat = Math.floor(a.gagal / LOCK_MAX), detik = Math.min(LOCK_MAKS_DETIK, LOCK_DASAR_DETIK * Math.pow(2, tingkat - 1));
      a.kunci = now + detik * 1000;
      simpanAkun_(a);
      catat_(publik_(a), 'Terkunci ' + detik + ' detik setelah PIN salah ' + a.gagal + ' kali beruntun');
      throw gagal_('kunci', 'Akun terkunci sementara karena PIN salah beberapa kali.', { detik: detik });
    }
    simpanAkun_(a);
    catat_(publik_(a), 'Gagal masuk (PIN salah)');
    throw gagal_('salah', 'PIN salah.', { sisa: LOCK_MAX - (a.gagal % LOCK_MAX) });
  }
  a.gagal = 0; a.kunci = 0; simpanAkun_(a);
  var token = acak_(64);
  bersihkanSesi_();
  tambahBaris_('sesi', [[hmacHex_(prop_('PEPPER'), 'sesi|' + token), a.id, String(now), String(now)]]);
  catat_(publik_(a), 'Masuk');
  return { ok: true, token: token, akun: publik_(a), pin_awal: a.pinAwal, idle_ms: IDLE_MS };
}

function bersihkanSesi_() {
  var sh = sh_('sesi'), n = sh.getLastRow();
  if (n < 2) return;
  var v = sh.getRange(2, 1, n - 1, 4).getValues(), now = Date.now(), tetap = v.filter(function (r) { return String(r[0]) !== '' && now - Number(r[3]) <= IDLE_MS; });
  if (tetap.length === v.length) return;
  sh.getRange(2, 1, n - 1, 4).clearContent();
  if (tetap.length) sh.getRange(2, 1, tetap.length, 4).setValues(tetap.map(function (r) { return r.map(teks_); }));
}

function periksaSesi_(token) {
  token = String(token || '');
  if (token.length < 32) throw gagal_('sesi', 'Sesi berakhir. Masuk lagi dengan PIN.');
  var h = hmacHex_(prop_('PEPPER'), 'sesi|' + token), peta = petaKunci_('sesi'), r = peta[h];
  if (!r) throw gagal_('sesi', 'Sesi berakhir. Masuk lagi dengan PIN.');
  var sh = sh_('sesi'), v = sh.getRange(r, 1, 1, 4).getValues()[0], now = Date.now();
  if (now - Number(v[3]) > IDLE_MS) throw gagal_('sesi', 'Anda keluar otomatis karena tidak aktif 30 menit. Masuk lagi dengan PIN.');
  if (now - Number(v[3]) > 60000) sh.getRange(r, 4).setValue(String(now));
  var a = barisAkun_(v[1]);
  if (!a) throw gagal_('sesi', 'Akun tidak ditemukan.');
  return publik_(a);
}

function aksiLogout_(akun, token) {
  var peta = petaKunci_('sesi'), h = hmacHex_(prop_('PEPPER'), 'sesi|' + String(token));
  hapusKunci_('sesi', peta[h] ? [h] : []);
  catat_(akun, 'Keluar');
  return { ok: true };
}

function validPin_(pin) { return /^\d{6}$/.test(String(pin || '')); }

function aksiGantiPin_(akun, req) {
  var a = barisAkun_(akun.id);
  if (!samaAman_(hashPin_(a.id, String(req.lama || '')), a.hash)) throw gagal_('salah', 'PIN lama tidak cocok.');
  if (!validPin_(req.baru)) throw gagal_('format', 'PIN baru harus 6 angka.');
  a.hash = hashPin_(a.id, req.baru); a.enc = enkripsiPin_(req.baru); a.pinAwal = false; simpanAkun_(a);
  catat_(akun, 'Ganti PIN sendiri');
  return { ok: true };
}

// ---- Superadmin

function wajibSuper_(akun) { if (!akun.super) throw gagal_('akses', 'Akses ditolak: hanya Superadmin.'); }

function aksiPinDaftar_() {
  var now = Date.now();
  return { ok: true, akun: daftarAkun_().map(function (d) {
    var a = barisAkun_(d.id);
    return { id: d.id, status: !a ? 'belum' : (a.kunci > now ? 'terkunci' : (a.pinAwal ? 'awal' : 'diganti')), detik: a && a.kunci > now ? Math.ceil((a.kunci - now) / 1000) : 0 };
  }) };
}
function aksiPinLihat_(akun, id) {
  var a = barisAkun_(id);
  if (!a) throw gagal_('akun', 'Akun tidak ditemukan.');
  var pin = dekripsiPin_(a.enc);
  if (!pin) throw gagal_('enkripsi', 'PIN tidak bisa dibaca. Pakai Reset untuk membuat PIN baru.');
  catat_(akun, 'Melihat PIN ' + a.nama);
  return { ok: true, pin: pin };
}
function aksiPinSet_(akun, id, pin) {
  var a = barisAkun_(id);
  if (!a) throw gagal_('akun', 'Akun tidak ditemukan.');
  if (!validPin_(pin)) throw gagal_('format', 'PIN harus 6 angka.');
  a.hash = hashPin_(a.id, pin); a.enc = enkripsiPin_(pin); a.pinAwal = (id !== akun.id); a.gagal = 0; a.kunci = 0; simpanAkun_(a);
  catat_(akun, 'Mengubah PIN ' + a.nama);
  return { ok: true };
}
function aksiPinReset_(akun, id) {
  var a = barisAkun_(id);
  if (!a) throw gagal_('akun', 'Akun tidak ditemukan.');
  var pin = pinAcak_();
  a.hash = hashPin_(a.id, pin); a.enc = enkripsiPin_(pin); a.pinAwal = true; a.gagal = 0; a.kunci = 0; simpanAkun_(a);
  catat_(akun, 'Reset PIN ' + a.nama + ' ke PIN awal baru');
  return { ok: true, pin: pin };
}
function aksiPinBuka_(akun, id) {
  var a = barisAkun_(id);
  if (!a) throw gagal_('akun', 'Akun tidak ditemukan.');
  a.gagal = 0; a.kunci = 0; simpanAkun_(a);
  catat_(akun, 'Membuka kunci ' + a.nama);
  return { ok: true };
}
function aksiAudit_() {
  var sh = sh_('audit_log'), n = sh.getLastRow();
  if (n < 2) return { ok: true, daftar: [] };
  var dari = Math.max(2, n - 49), v = sh.getRange(dari, 1, n - dari + 1, 6).getValues();
  var d = v.filter(function (r) { return String(r[0]) !== ''; }).reverse().slice(0, 50).map(function (r) { return { t: Number(r[1]), peran: r[3], kcp: r[4], aksi: r[5] }; });
  return { ok: true, daftar: d };
}

// ============================================================ Hak akses data

function bolehBaca_(akun, kcp) { return akun.peran === 'holding' || akun.kcp === kcp; }
function kcpDariItem_(itemId) { return String(itemId).split('-')[0]; }

// ============================================================ Karyawan: pecah dan rakit

function bulanLabel_(mi) { return (BULAN[mi] || ('P' + mi)) + ' 2026'; }

function pecahEmp_(e, rev, oleh) {
  var data = klon_(e); delete data._rev; delete data.items; delete data.prop; delete data.vlog;
  var kar = [e.id, e.kcp, e.nama, e.jabatan, e.rumpun, e.level, e.wajib === false ? '0' : '1', e.siap ? '1' : '0', e.masuk, e.keluar, e.dept, rev, tgl_(), oleh, JSON.stringify(data)];
  var pen = [], rea = [];
  (e.items || []).forEach(function (it, i) {
    var s = klon_(it), per = {};
    PER_PERIODE.forEach(function (k) { if (s[k] !== undefined) { per[k] = s[k]; delete s[k]; } });
    pen.push([it.id, e.id, e.kcp, i, JSON.stringify(s)]);
    var mis = {};
    PER_PERIODE.forEach(function (k) { if (per[k] && typeof per[k] === 'object') Object.keys(per[k]).forEach(function (mi) { (mis[mi] = mis[mi] || {})[k] = per[k][mi]; }); });
    Object.keys(mis).forEach(function (mi) { rea.push([it.id + '|' + mi, it.id, e.id, e.kcp, mi, bulanLabel_(+mi), JSON.stringify(mis[mi])]); });
  });
  var pv = (e.prop || e.vlog) ? [e.id, e.kcp, e.prop ? e.prop.st : '', e.prop ? (e.prop.at || '') : '', JSON.stringify(e.prop || null), JSON.stringify(e.vlog || null)] : null;
  return { kar: kar, pen: pen, rea: rea, pv: pv };
}

/** Baca semua tabel karyawan sekali, rakit objek karyawan. Mengembalikan {id: emp}. */
function bacaEmps_() {
  var pen = {}, rea = {}, pv = {}, out = {};
  semuaBaris_('penetapan_kpi').forEach(function (r) { (pen[r[1]] = pen[r[1]] || []).push(r); });
  semuaBaris_('realisasi').forEach(function (r) { (rea[r[1]] = rea[r[1]] || []).push(r); });
  semuaBaris_('pengajuan_validasi').forEach(function (r) { pv[r[0]] = r; });
  semuaBaris_('karyawan').forEach(function (r) {
    var e = js_(r[14], {});
    e.id = String(r[0]); e.kcp = String(r[1]);
    var items = (pen[e.id] || []).sort(function (a, b) { return Number(a[3]) - Number(b[3]); }).map(function (p) {
      var it = js_(p[4], {});
      it.akt = {};
      (rea[p[0]] || []).forEach(function (q) {
        if (String(q[1]) !== String(p[0])) return;
        var d = js_(q[6], {}), mi = String(q[4]);
        PER_PERIODE.forEach(function (k) { if (d[k] !== undefined) { it[k] = it[k] || {}; it[k][mi] = d[k]; } });
      });
      return it;
    });
    e.items = items;
    var q = pv[e.id];
    if (q) { var pr = js_(q[4], null), vl = js_(q[5], null); if (pr) e.prop = pr; if (vl) e.vlog = vl; }
    e._rev = Number(r[11]) || 0;
    out[e.id] = e;
  });
  return out;
}

function bacaMut_() {
  var out = {};
  semuaBaris_('mutasi').forEach(function (r) { var m = js_(r[7], {}); m.id = String(r[0]); m._rev = Number(r[5]) || 0; out[m.id] = m; });
  return out;
}

function peta_(nama) {
  var o = {};
  semuaBaris_('pengaturan').forEach(function (r) { o[r[0]] = js_(r[1], null); });
  return nama ? o[nama] : o;
}

// ============================================================ Muat

function aksiMuat_(akun) {
  var hold = akun.peran === 'holding', semua = bacaEmps_(), mutAll = bacaMut_();
  var mut = Object.keys(mutAll).map(function (k) { return mutAll[k]; }).filter(function (m) {
    return hold || (m.dari && m.dari.kcp === akun.kcp) || (m.ke && m.ke.kcp === akun.kcp);
  }).sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  var emps = Object.keys(semua).map(function (k) { return semua[k]; }).filter(function (e) { return hold || e.kcp === akun.kcp; });
  if (!hold) { // karyawan KCP asal yang sedang dimutasi ke KCP ini: dibutuhkan untuk langkah Terima (baca saja, di luar tampilan)
    mut.forEach(function (m) { if (m.ke && m.ke.kcp === akun.kcp && m.dari.kcp !== akun.kcp && m.st === 'disetujui' && semua[m.empId]) emps.push(semua[m.empId]); });
  }
  var set = peta_(), kam = { prd: [], sup: [], kc: [] };
  semuaBaris_('kamus').forEach(function (r) { var d = js_(r[4], null); if (d) kam[r[1]].push(d); });
  var tbi = {}; semuaBaris_('tbi').forEach(function (r) { if (hold || r[1] === akun.kcp) tbi[r[0]] = js_(r[2], r[2]); });
  var il = semuaBaris_('impor_log').filter(function (r) { return hold || r[1] === akun.kcp; }).reverse().slice(0, 40).map(function (r) { return js_(r[3], null); }).filter(Boolean);
  return { ok: true, akun: akun, emps: emps, mut: mut, override: set.override || {}, rk: set.rk || {}, tb: set.tb || {}, depts: set.depts || [], tbi: tbi, kc: kam.kc, il: il, kamus: { prd: kam.prd, sup: kam.sup }, waktu: Date.now() };
}

// ============================================================ Simpan

function bentukKepala_(e) {
  var c = klon_(e); delete c._rev;
  ['siap', 'wajib', 'rumpun', 'level', 'wm', 'dept'].forEach(function (k) { delete c[k]; });
  c.items = (c.items || []).map(function (i) { BISA_DIUBAH_ITEM.forEach(function (k) { delete i[k]; }); return i; });
  return stabil_(c);
}
function strukItems_(items) {
  return (items || []).filter(function (i) { return !i.bawaan; }).map(function (i) { var c = klon_(i); BISA_DIUBAH_ITEM.forEach(function (k) { delete c[k]; }); return c; });
}
function bentukTanpa_(e, buang) { var c = klon_(e); delete c._rev; buang.forEach(function (k) { delete c[k]; }); return stabil_(c); }

/** Mengembalikan teks galat, atau '' bila perubahan karyawan boleh. */
function periksaEmp_(akun, lama, baru, mutLama, mutBaru) {
  var hold = akun.peran === 'holding';
  if (!baru || !/^[A-Z]+-\d+$/.test(String(baru.id)) || UNITS.indexOf(baru.kcp) < 0) return 'Data karyawan tidak valid.';
  if (String(baru.id).indexOf(baru.kcp + '-') !== 0) return 'ID karyawan tidak cocok dengan KCP.';
  if (lama && lama.kcp !== baru.kcp) return 'KCP karyawan tidak boleh diubah langsung. Pakai mutasi.';
  if (hold) return '';
  var mutSemua = function (id) { return mutBaru[id] || mutLama[id]; };
  // karyawan di luar KCP sendiri: hanya penandaan pindah oleh HR KCP tujuan
  if (baru.kcp !== akun.kcp) {
    if (akun.peran !== 'hr' || !lama) return 'Akses ditolak: karyawan di KCP lain.';
    var ok = Object.keys(Object.assign({}, mutLama, mutBaru)).some(function (id) {
      var m = mutSemua(id);
      return m.empId === baru.id && m.ke && m.ke.kcp === akun.kcp && (m.st === 'selesai' || m.st === 'disetujui');
    });
    if (!ok) return 'Akses ditolak: karyawan di KCP lain.';
    if (bentukTanpa_(lama, ['pindah', 'ke', 'hist']) !== bentukTanpa_(baru, ['pindah', 'ke', 'hist'])) return 'Hanya penandaan pindah yang boleh diubah untuk karyawan KCP lain.';
    return '';
  }
  if (akun.peran === 'kepala') {
    if (!lama) return 'Kepala KCP tidak menambah karyawan.';
    if (bentukKepala_(lama) !== bentukKepala_(baru)) return 'Kepala KCP hanya boleh mengisi target dan aktual, menandai Siap, dan mengatur Wajib KPI serta pemetaan.';
    return '';
  }
  if (akun.peran !== 'hr') return 'Akses ditolak.';
  // HR KCP
  if (!lama) {
    if (baru.items && baru.items.some(function (i) { return !i.bawaan; })) return 'Karyawan baru tidak boleh punya KPI yang belum divalidasi.';
    if (baru.vlog) return 'Karyawan baru tidak boleh punya riwayat validasi.';
    if (baru.prop && baru.prop.st !== 'draft' && baru.prop.st !== 'diajukan') return 'Pengajuan karyawan baru hanya boleh Draft atau Diajukan.';
    if (baru.dari) {
      var okm = Object.keys(Object.assign({}, mutLama, mutBaru)).some(function (id) { var m = mutSemua(id); return m.empId === baru.dari && m.ke && m.ke.kcp === baru.kcp && (m.st === 'selesai' || m.st === 'disetujui'); });
      if (!okm) return 'Karyawan hasil mutasi tidak punya mutasi yang disetujui.';
    }
    return '';
  }
  if (stabil_(strukItems_(lama.items)) !== stabil_(strukItems_(baru.items))) return 'HR KCP tidak boleh mengubah indikator, tipe, atau bobot KPI langsung. Ajukan perubahan untuk divalidasi HR Holding.';
  if (stabil_(lama.vlog || null) !== stabil_(baru.vlog || null)) return 'Riwayat validasi tidak boleh diubah.';
  var o = lama.prop || null, n = baru.prop || null;
  if (n && stabil_(n) !== stabil_(o)) {
    if (n.st !== 'draft' && n.st !== 'diajukan') return 'Status pengajuan hanya bisa Draft atau Diajukan oleh HR KCP.';
    if (o && o.st === 'diajukan' && n.st !== 'draft') return 'Pengajuan yang sedang divalidasi tidak bisa diubah.';
  }
  if ((baru.pindah || null) && stabil_(baru.pindah) !== stabil_(lama.pindah || null)) return 'Penandaan pindah hanya lewat mutasi.';
  return '';
}

function periksaMut_(akun, lama, baru, hapus) {
  var hold = akun.peran === 'holding';
  if (!baru.id || !/^M[A-Za-z0-9]+$/.test(String(baru.id))) return 'ID mutasi tidak valid.';
  if (!baru.dari || !baru.ke || UNITS.indexOf(baru.dari.kcp) < 0 || UNITS.indexOf(baru.ke.kcp) < 0) return 'Data mutasi tidak lengkap.';
  if (hold) return '';
  if (akun.peran !== 'hr') return 'Hanya HR KCP atau HR Holding yang mengelola mutasi.';
  if (!lama) return (baru.st === 'diajukan' && baru.dari.kcp === akun.kcp) ? '' : 'HR KCP hanya mengajukan mutasi dari KCP sendiri.';
  if (stabil_(lama.dari) !== stabil_(baru.dari) || stabil_(lama.ke) !== stabil_(baru.ke) || lama.empId !== baru.empId || lama.efektif !== baru.efektif) return 'Isi mutasi tidak boleh diubah.';
  if (lama.st === 'disetujui' && baru.st === 'selesai' && lama.ke.kcp === akun.kcp) return '';
  if (stabil_(lama) === stabil_(baru)) return '';
  return 'Perubahan status mutasi ini tidak diizinkan.';
}

function aksiSimpan_(akun, d) {
  var hold = akun.peran === 'holding', tolak = [], rev = { emps: {}, mut: {} };
  var sudahEmp = bacaEmps_(), sudahMut = bacaMut_();

  // --- mutasi dulu (karyawan bisa bergantung pada status mutasi)
  var mutBaru = {}, mutTulis = [];
  (d.mut || []).forEach(function (m) {
    var lama = sudahMut[m.id] || null;
    var err = periksaMut_(akun, lama, m);
    if (!err && lama && Number(m._rev || 0) !== Number(lama._rev)) err = 'konflik';
    if (!err && !lama && m._rev) err = 'konflik';
    if (err) { tolak.push({ jenis: 'mut', id: m.id, kode: err === 'konflik' ? 'konflik' : 'akses', msg: err === 'konflik' ? 'Mutasi diubah pengguna lain.' : err }); return; }
    mutBaru[m.id] = m; mutTulis.push(m);
  });
  var hapusMut = [];
  (d.hapusMut || []).forEach(function (id) {
    var lama = sudahMut[id];
    if (!lama) return;
    if (hold || (akun.peran === 'hr' && lama.dari.kcp === akun.kcp && lama.st === 'diajukan')) hapusMut.push(String(id));
    else tolak.push({ jenis: 'mut', id: id, kode: 'akses', msg: 'Tidak boleh membatalkan mutasi ini.' });
  });
  var mutRows = [];
  mutTulis.forEach(function (m) {
    var r = (sudahMut[m.id] ? Number(sudahMut[m.id]._rev) : 0) + 1, data = klon_(m); delete data._rev;
    mutRows.push([m.id, m.empId, m.dari.kcp, m.ke.kcp, m.st, r, tgl_(), JSON.stringify(data)]);
    rev.mut[m.id] = r;
    var l = sudahMut[m.id];
    if (!l) catat_(akun, 'Mutasi diajukan ' + m.empId + ' ' + m.dari.kcp + ' ke ' + m.ke.kcp);
    else if (l.st !== m.st) catat_(akun, 'Mutasi ' + m.empId + ': ' + l.st + ' menjadi ' + m.st);
  });

  // --- karyawan
  var kar = [], pen = [], rea = [], pv = [], hapusPen = [], hapusRea = [], hapusPv = [];
  var petaPen = petaKunci_('penetapan_kpi'), petaRea = petaKunci_('realisasi'), petaPv = petaKunci_('pengajuan_validasi');
  (d.emps || []).forEach(function (e) {
    var lama = sudahEmp[e.id] || null;
    var err = periksaEmp_(akun, lama, e, sudahMut, mutBaru);
    if (!err && lama && Number(e._rev || 0) !== Number(lama._rev)) err = 'konflik';
    if (!err && !lama && e._rev) err = 'konflik';
    if (err) { tolak.push({ jenis: 'emp', id: e.id, kode: err === 'konflik' ? 'konflik' : 'akses', msg: err === 'konflik' ? 'Data karyawan ' + e.id + ' diubah pengguna lain.' : err }); return; }
    var r = (lama ? lama._rev : 0) + 1, p = pecahEmp_(e, r, akun.id);
    kar.push(p.kar); p.pen.forEach(function (x) { pen.push(x); }); p.rea.forEach(function (x) { rea.push(x); });
    if (p.pv) pv.push(p.pv);
    // hapus baris lama yang tidak ada lagi
    var kPen = {}, kRea = {};
    p.pen.forEach(function (x) { kPen[x[0]] = 1; }); p.rea.forEach(function (x) { kRea[x[0]] = 1; });
    if (lama) {
      lama.items.forEach(function (it, i) { if (!kPen[it.id]) hapusPen.push(it.id); });
      lama.items.forEach(function (it) {
        PER_PERIODE.forEach(function (k) { if (it[k] && typeof it[k] === 'object') Object.keys(it[k]).forEach(function (mi) { var key = it.id + '|' + mi; if (!kRea[key]) hapusRea.push(key); }); });
      });
      if (!p.pv && petaPv[e.id]) hapusPv.push(e.id);
    }
    rev.emps[e.id] = r;
    if (!lama) catat_(akun, 'Karyawan baru ' + e.id);
    else {
      var ubah = Object.keys(e).filter(function (k) { return k !== '_rev' && stabil_(e[k]) !== stabil_(lama[k]); });
      if (ubah.length) catat_(akun, 'Ubah ' + e.id + ' (' + (ubah.indexOf('items') >= 0 ? 'KPI/realisasi' : '') + ubah.filter(function (k) { return k !== 'items'; }).join(', ') + ')');
    }
  });

  // --- tulis
  upsert_('mutasi', mutRows); hapusKunci_('mutasi', hapusMut);
  upsert_('karyawan', kar); upsert_('penetapan_kpi', pen); upsert_('realisasi', rea); upsert_('pengajuan_validasi', pv);
  hapusKunci_('penetapan_kpi', hapusPen); hapusKunci_('realisasi', hapusRea); hapusKunci_('pengajuan_validasi', hapusPv);
  hapusMut.forEach(function (id) { catat_(akun, 'Pengajuan mutasi dibatalkan ' + id); });

  // --- pengaturan, kamus, tbi, impor_log
  tulisPengaturan_(akun, d, tolak);
  return { ok: true, rev: rev, tolak: tolak };
}

function tulisPengaturan_(akun, d, tolak) {
  var hold = akun.peran === 'holding', now = tgl_(), set = peta_();
  var simpanSet = function (kunci, nilai) { upsert_('pengaturan', [[kunci, JSON.stringify(nilai), now]]); };
  var gabung = function (nama, diff) {
    var cur = set[nama] || {}; Object.keys(diff).forEach(function (k) { if (diff[k] === null) delete cur[k]; else cur[k] = diff[k]; });
    simpanSet(nama, cur);
  };
  ['rk', 'tb'].forEach(function (n) {
    if (!d[n] || !Object.keys(d[n]).length) return;
    if (!hold) { tolak.push({ jenis: n, id: n, kode: 'akses', msg: 'Hanya HR Holding yang mengatur atribut Kamus.' }); return; }
    gabung(n, d[n]); catat_(akun, 'Ubah pengaturan Kamus ' + n);
  });
  if (d.override && Object.keys(d.override).length) {
    var boleh = {}, ditolak = false;
    Object.keys(d.override).forEach(function (k) { if (hold || k.slice(-(akun.kcp || '#').length - 1) === '@' + akun.kcp) boleh[k] = d.override[k]; else ditolak = true; });
    if (ditolak) tolak.push({ jenis: 'override', id: 'override', kode: 'akses', msg: 'Pemetaan designation hanya untuk KCP sendiri.' });
    if (Object.keys(boleh).length) { gabung('override', boleh); catat_(akun, 'Konfirmasi pemetaan designation'); }
  }
  if (d.depts) {
    if (!hold) tolak.push({ jenis: 'depts', id: 'depts', kode: 'akses', msg: 'Hanya HR Holding yang mengelola departemen.' });
    else { simpanSet('depts', d.depts); catat_(akun, 'Ubah master departemen'); }
  }
  if (d.kc && d.kc.length) {
    if (!hold) tolak.push({ jenis: 'kc', id: 'kc', kode: 'akses', msg: 'KPI baru masuk Kamus hanya lewat persetujuan HR Holding.' });
    else {
      upsert_('kamus', d.kc.map(function (k) { return ['kc:' + k.k, 'kc', k.rp || '', k.asal || '', JSON.stringify(k)]; }));
      catat_(akun, 'Kamus: ' + d.kc.length + ' KPI dari KCP diperbarui');
    }
  }
  if (d.tbi && Object.keys(d.tbi).length) {
    var rows = [], hapus = [];
    Object.keys(d.tbi).forEach(function (id) {
      var kcp = kcpDariItem_(id);
      if (!(hold || (akun.peran === 'hr' && kcp === akun.kcp))) { tolak.push({ jenis: 'tbi', id: id, kode: 'akses', msg: 'Basis target hanya untuk KCP sendiri.' }); return; }
      if (d.tbi[id] === null) hapus.push(id); else rows.push([id, kcp, d.tbi[id]]);
    });
    upsert_('tbi', rows); hapusKunci_('tbi', hapus);
  }
  if (d.il && d.il.length) {
    upsert_('impor_log', d.il.filter(function (x) {
      var ok = x && x.id !== undefined && (hold || x.kcp === akun.kcp);
      if (!ok) tolak.push({ jenis: 'il', id: x && x.id, kode: 'akses', msg: 'Catatan impor tidak valid.' });
      return ok;
    }).map(function (x) { return [x.id, x.kcp, now, JSON.stringify(x)]; }));
  }
}

// ============================================================ Setup, data awal, cadangan

/** Jalankan SEKALI dari editor. Aman dijalankan ulang (tidak menimpa data atau PIN yang sudah ada). */
function setupAwal() {
  var ss;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (x) { ss = null; }
  if (!ss) throw new Error('Skrip harus dibuat dari Spreadsheet: buka Spreadsheet, menu Ekstensi > Apps Script.');
  if (!prop_('SHEET_ID')) setProp_('SHEET_ID', ss.getId());
  _ss = SpreadsheetApp.openById(prop_('SHEET_ID'));
  if (!prop_('PEPPER')) setProp_('PEPPER', acak_(64));
  if (!prop_('KUNCI_ENKRIPSI')) setProp_('KUNCI_ENKRIPSI', acak_(64));
  Object.keys(SKEMA).forEach(function (nama) {
    var sh = _ss.getSheetByName(nama) || _ss.insertSheet(nama), k = SKEMA[nama].length;
    sh.getRange(1, 1, 1, k).setValues([SKEMA[nama]]).setFontWeight('bold');
    sh.getRange(1, 1, Math.max(sh.getMaxRows(), 2), k).setNumberFormat('@');   // semua sel teks: tidak ada rumus tak sengaja
    sh.setFrozenRows(1);
  });
  var awal = _ss.getSheetByName('Sheet1') || _ss.getSheetByName('Sheet1'.replace('Sheet', 'Lembar'));
  if (awal && _ss.getSheets().length > 1) { try { _ss.deleteSheet(awal); } catch (x) {} }
  var peta = petaKunci_('akun'), baru = [], daftar = [];
  daftarAkun_().forEach(function (d) {
    if (peta[d.id]) return;
    var pin = pinAcak_();
    baru.push([d.id, d.nama, d.peran, d.kcp, d.sup ? '1' : '0', hashPin_(d.id, pin), enkripsiPin_(pin), '1', '0', '0', tgl_()]);
    daftar.push(d.nama + ' (' + d.id + '): ' + pin);
  });
  upsertBaru_('akun', baru);
  pasangTrigger();
  var ringkas = daftar.length ? 'PIN AWAL (tampil sekali di sini, catat lalu bagikan ke pemilik lewat saluran aman):\n' + daftar.join('\n') + '\n\nSetiap pemilik akan diminta mengganti PIN saat masuk pertama. Superadmin dapat melihat atau mereset PIN di menu Kelola PIN.' : 'Setup sudah pernah dijalankan. Tidak ada akun baru.';
  Logger.log(ringkas);
  try { SpreadsheetApp.getUi().alert('Setup selesai', ringkas, SpreadsheetApp.getUi().ButtonSet.OK); } catch (x) {}
  return ringkas;
}

/** Pasang cadangan harian (idempotent). Trigger berjalan di server Google, tanpa laptop menyala. */
function pasangTrigger() {
  var ada = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'cadanganHarian'; });
  if (!ada) ScriptApp.newTrigger('cadanganHarian').timeBased().everyDays(1).atHour(2).inTimezone('Asia/Jakarta').create();
}

/** Cadangan harian: salin Spreadsheet ke folder Drive, simpan 30 terbaru, rapikan baris kosong dan log lama. */
function cadanganHarian() {
  dalamKunci_(function () {
    ['penetapan_kpi', 'realisasi', 'karyawan', 'mutasi', 'tbi', 'pengajuan_validasi', 'kamus', 'impor_log'].forEach(padatkan_);
    bersihkanSesi_();
    potongAudit_(5000);
    SpreadsheetApp.flush();
    var file = DriveApp.getFileById(prop_('SHEET_ID')), it = DriveApp.getFoldersByName(NAMA_FOLDER_CADANGAN);
    var folder = it.hasNext() ? it.next() : DriveApp.createFolder(NAMA_FOLDER_CADANGAN);
    file.makeCopy('Cadangan ' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HHmm'), folder);
    var semua = [], fs = folder.getFiles();
    while (fs.hasNext()) { var f = fs.next(); semua.push([f.getDateCreated().getTime(), f]); }
    semua.sort(function (a, b) { return b[0] - a[0]; });
    for (var i = JUMLAH_CADANGAN; i < semua.length; i++) semua[i][1].setTrashed(true);
  });
}

function padatkan_(nama) {
  var sh = sh_(nama), n = sh.getLastRow(), k = SKEMA[nama].length;
  if (n < 2) return;
  var v = sh.getRange(2, 1, n - 1, k).getValues(), isi = v.filter(function (r) { return String(r[0]) !== ''; });
  if (isi.length === v.length) return;
  sh.getRange(2, 1, n - 1, k).clearContent();
  if (isi.length) sh.getRange(2, 1, isi.length, k).setValues(isi);
}
function potongAudit_(maks) {
  var sh = sh_('audit_log'), n = sh.getLastRow();
  if (n - 1 <= maks) return;
  sh.deleteRows(2, n - 1 - maks);
}

/** Darurat: Superadmin lupa PIN. Jalankan dari editor. PIN baru tampil di Log eksekusi. */
function resetPinSuperadmin() {
  return dalamKunci_(function () {
    var a = barisAkun_('sa'), pin = pinAcak_();
    if (!a) throw new Error('Akun Superadmin belum ada. Jalankan setupAwal() dulu.');
    a.hash = hashPin_('sa', pin); a.enc = enkripsiPin_(pin); a.pinAwal = true; a.gagal = 0; a.kunci = 0; simpanAkun_(a);
    catat_({ id: 'setup', peran: 'setup', kcp: 'Holding' }, 'Reset PIN Superadmin dari editor Apps Script');
    Logger.log('PIN Superadmin baru: ' + pin + ' (segera ganti setelah masuk)');
    return pin;
  });
}

/** Darurat: buka kunci semua akun dan matikan semua sesi. */
function bukaSemuaKunci() {
  return dalamKunci_(function () {
    daftarAkun_().forEach(function (d) { var a = barisAkun_(d.id); if (a) { a.gagal = 0; a.kunci = 0; simpanAkun_(a); } });
    var sh = sh_('sesi'), n = sh.getLastRow();
    if (n >= 2) sh.getRange(2, 1, n - 1, 4).clearContent();
    catat_({ id: 'setup', peran: 'setup', kcp: 'Holding' }, 'Semua kunci dibuka dan semua sesi dimatikan dari editor Apps Script');
    Logger.log('Selesai.');
  });
}

/**
 * Isi data awal dari dua berkas JSON di Google Drive (My Drive, bukan di repo GitHub):
 *   seed_karyawan.json  dan  seed_kamus.json
 * Aman dijalankan ulang: karyawan yang sudah ada dilewati.
 */
function isiDataAwal() {
  return dalamKunci_(function () {
    var baca = function (nama) {
      var it = DriveApp.getFilesByName(nama);
      if (!it.hasNext()) throw new Error('Berkas ' + nama + ' tidak ditemukan di Drive (My Drive).');
      return JSON.parse(it.next().getBlob().getDataAsString('UTF-8'));
    };
    var kar = baca('seed_karyawan.json'), kam = baca('seed_kamus.json');
    var ada = bacaEmps_(), kar2 = [], pen = [], rea = [], pv = [], n = 0;
    (kar.emps || []).forEach(function (e) {
      if (ada[e.id]) return;
      delete e._rev;
      var p = pecahEmp_(e, 1, 'seed'); kar2.push(p.kar); p.pen.forEach(function (x) { pen.push(x); }); p.rea.forEach(function (x) { rea.push(x); }); if (p.pv) pv.push(p.pv); n++;
    });
    upsert_('karyawan', kar2); upsert_('penetapan_kpi', pen); upsert_('realisasi', rea); upsert_('pengajuan_validasi', pv);
    var rows = [];
    (kam.prd || []).forEach(function (k) { rows.push(['prd:' + k.k, 'prd', 'Produksi', '', JSON.stringify(k)]); });
    (kam.sup || []).forEach(function (k) { rows.push(['sup:' + k.k, 'sup', 'Support', '', JSON.stringify(k)]); });
    upsert_('kamus', rows);
    if (kar.override && Object.keys(kar.override).length) upsert_('pengaturan', [['override', JSON.stringify(kar.override), tgl_()]]);
    var ringkas = 'Karyawan baru: ' + n + ' (dilewati karena sudah ada: ' + ((kar.emps || []).length - n) + '). Kamus: ' + rows.length + ' KPI.';
    catat_({ id: 'setup', peran: 'setup', kcp: 'Holding' }, 'Isi data awal. ' + ringkas);
    Logger.log(ringkas);
    return ringkas;
  });
}
