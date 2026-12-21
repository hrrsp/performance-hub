# Trusmi Performance Hub

Aplikasi web KPI seragam untuk 5 KCP. Front-end statis (GitHub Pages) + backend Google Apps Script + data di Google Sheets.

- `docs/` : situs statis (dipublikasikan GitHub Pages dari folder /docs)
- `apps-script/` : salinan kode backend (`Code.gs`, `appsscript.json`) untuk arsip versi. Kode yang berjalan ada di proyek Apps Script.

## Aturan repo (penting)
Repo ini bisa publik. **Hanya kode.** Jangan pernah commit: data karyawan, PIN, berkas Excel/CSV, berkas `seed*.json`, atau ID Spreadsheet.
Alamat web app di `docs/config.js` memang terlihat publik. Keamanan data ada di server (PIN, sesi, hak akses per peran dan KCP).

Panduan lengkap: `PANDUAN_LAUNCHING.md` (di folder proyek, bukan di repo).
