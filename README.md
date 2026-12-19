# DRM Dashboard – CCD Jakarta

Dashboard statis (HTML/CSS/JavaScript) untuk GitHub Pages. Data dibaca langsung dari
Google Sheet **DRM Dashboard – Data Model** (skema bintang) lewat link *Publish to web* (CSV) setiap kali halaman dibuka.
Ubah Sheet → refresh halaman → dashboard ikut berubah. Tidak ada data yang disimpan di repo ini.

## Struktur
```
index.html      halaman utama (Ringkasan, Gantt, Semua item)
css/style.css   tampilan
js/config.js    URL publish + gid tiap tab
js/app.js       ambil CSV, olah, gambar tabel & Gantt
assets/         logo/ikon (opsional)
```

## Tab yang dibaca
| Tab | Dipakai untuk |
|---|---|
| D_Operasi | kartu operasi, bar waktu, periode di Gantt |
| D_Proyek_WBS, F_Keuangan | serapan budget per operasi (penanda di kartu) |
| D_Status | label status |
| F_Tenggat | daftar perhatian, milestone di Gantt |
| F_Tindak_Lanjut, F_Flag, F_Transfer | daftar perhatian dan tabel semua item |

Merah = tenggat lewat; Amber = tenggat <= 21 hari (AMBER_HARI di config.js) atau flag terbuka; Hijau = aman; Abu-abu = selesai.
Kalau gid tab berubah atau ada tab baru, ubah `js/config.js`.

## Coba di komputer
Buka `index.html` lewat server lokal (bukan klik dua kali), misalnya:
`python -m http.server 8000` lalu buka http://localhost:8000

## Publikasi
GitHub → Settings → Pages → Branch `main` / `(root)` → Save.

## Catatan keamanan
GitHub Pages, repo ini dan *Publish to web* bersifat publik: siapa pun yang punya atau menemukan link bisa membaca isi
sheet yang dipublikasikan (seluruh dokumen, termasuk keuangan). Hentikan lewat File → Bagikan → Publikasikan ke web →
Konten yang dipublikasikan & setelan → Hentikan publikasi.
