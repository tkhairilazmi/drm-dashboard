# DRM Dashboard – CCD Jakarta

Dashboard statis (HTML/CSS/JavaScript) untuk GitHub Pages. Data dibaca langsung dari
Google Sheet **DRM Database 5W1H** lewat link *Publish to web* (CSV) setiap kali halaman dibuka.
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
| Tab       | Dipakai untuk |
|-----------|---------------|
| Operasi   | kartu operasi, batang periode di Gantt |
| Jadwal    | batang/milestone di Gantt (Mulai_rencana – Selesai_rencana) |
| Gabungan  | KPI, daftar Merah/Amber, tabel semua item |

Kalau gid tab berubah atau ada tab baru, ubah `js/config.js`.

## Coba di komputer
Buka `index.html` lewat server lokal (bukan klik dua kali), misalnya:
`python -m http.server 8000` lalu buka http://localhost:8000

## Publikasi
GitHub → Settings → Pages → Branch `main` / `(root)` → Save.

## Catatan keamanan
GitHub Pages dan *Publish to web* bersifat publik. Publikasikan hanya tab yang aman
(File → Bagikan → Publikasikan ke web → pilih tab: Operasi, Jadwal, Gabungan),
bukan seluruh dokumen. Tab Pihak (kontak) dan Keuangan sebaiknya tidak dipublikasikan.
