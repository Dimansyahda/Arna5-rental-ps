# Arma5 – Sistem Informasi Rental PlayStation

Prototipe front-end berdasarkan SKPL **ARMA5-SKPL-01**. Web statis (HTML, CSS, JavaScript murni), responsif untuk HP, tablet, laptop, dan zoom browser.

## Fitur
- **Pelanggan:** daftar/masuk, lihat unit, game, tarif, status, cari dan filter, reservasi dengan cek bentrok jadwal, pilih metode bayar, riwayat.
- **Operator/Kasir:** mulai sesi dari reservasi, timer hitung mundur, perpanjang waktu (ditolak jika bentrok), akhiri sesi dengan biaya otomatis, catat pembayaran.
- **Pemilik:** dashboard pendapatan, jam sibuk, unit terlaris, laporan per rentang tanggal, ekspor CSV.

## Akun demo
| Peran | Email | Kata sandi |
|---|---|---|
| Pelanggan | demo@arma5.id | demo123 |
| Operator | operator@arma5.id | operator123 |
| Pemilik | pemilik@arma5.id | pemilik123 |

## Deploy ke GitHub Pages
1. Buat repository baru, unggah `index.html`, `style.css`, `app.js`, `README.md`.
2. Buka **Settings → Pages**, pilih branch `main` dan folder `/ (root)`, lalu **Save**.
3. Situs aktif di `https://username.github.io/nama-repo/`.

## Mengubah data
Daftar unit, game, dan tarif ada di bagian `UNITS` pada `app.js`.

## Catatan
- Ini prototipe: data tersimpan di `localStorage` browser dan kata sandi belum dienkripsi. Untuk produksi perlu backend dan database (TB01–TB07 di SKPL).
- Poin SKPL yang masih "perlu dikonfirmasi" (hak pemilik mengubah tarif, pembayaran manual atau via penyedia, sesi tanpa reservasi) belum diimplementasikan.
-
