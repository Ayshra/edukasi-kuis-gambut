# Edukasi & Kuis Kebakaran Lahan Gambut (H243600328)

Proyek web statis untuk UAS mata kuliah **Sistem Informasi Kehutanan** (Teknologi Rekayasa Perangkat Lunak, Politeknik Pertanian Negeri Samarinda). Web ini memakai konsep **Kuis dan Edukasi Gambut** (dari digit terakhir NIM `8`) dengan sasaran **masyarakat desa** supaya informasi soal kondisi lahan gambut Sabangau lebih mudah dipahami.

## Fitur yang Dibuat
- **Data, Imputasi & Akurasi:** Memuat dataset `sabangau_sample.csv` (192 hari pengamatan), menandai hari dengan data kosong (hari ke-114–116 untuk *Water Table*, *Soil Moisture*, dan *Rainfall*; hari ke-145 untuk *Temperature*), lalu mengisi data kosong memakai **Interpolasi Linier** dan **Rata-Rata Bergerak (7 hari)**. Akurasinya diuji dengan menyembunyikan acak sekitar 10% titik data valid dan menghitung **RMSE** serta **MAPE**.
- **Proyeksi & Kelas Risiko:** Menghitung proyeksi muka air tanah 4 langkah ke depan (`h=4`) menggunakan regresi linier dari 14 data terakhir, lalu mengklasifikasikannya ke 4 tingkat risiko (**Rendah, Sedang, Tinggi, Ekstrem**) berdasarkan ambang kritis **-0,4 m**, kelembapan tanah, dan curah hujan beserta saran tindakan warga.
- **Edukasi, Kuis & Metodologi:** Menyajikan penjelasan singkat tentang pentingnya muka air tanah gambut, hal yang bisa dilakukan warga, kuis latihan singkat, serta bagian metodologi dan keterbatasan.

## Cara Menjalankan di Komputer
1. Unduh atau *clone* folder proyek ini pastikan file `sabangau_sample.csv` berada di folder yang sama.
2. Buka folder di **VS Code** lalu jalankan `index.html` lewat **Live Server** (atau *local server* statis lainnya).
3. Semua proses jalan langsung di browser—tidak pakai server backend, database, maupun login.

## Tangkapan Layar
![Tampilan Evaluasi Imputasi dan Grafik](screenshots/bagian1.png)
![Grafik](screenshots/bagian2.png)
![Tampilan Proyeksi h=4, Kelas Risiko](screenshots/bagian3.png)
![kuis](screenshots/bagian4.png)
![Tampilan Metodologi dan Keterbatasan](screenshots/bagian5.png)

## Ringkasan Satu Halaman
- **Imputasi Terbaik:** Pada pengujian dengan menyembunyikan acak ~10% titik valid *Water Table* (19 titik), **Interpolasi Linier** lebih akurat (**RMSE = 0,0286 m**, **MAPE = 2,29%**) dibanding **Rata-Rata Bergerak 7 hari** (**RMSE = 0,0479 m**, **MAPE = 5,36%**) karena perubahan muka air tanah harian cenderung berangsur-angsur.
- **Aturan Risiko:** Memakai batas kritis muka air tanah **-0,4 m** bersama *Soil Moisture* dan *Rainfall* untuk membagi status ke empat kelas (*Rendah*, *Sedang*, *Tinggi*, *Ekstrem*) lengkap dengan langkah pencegahan yang bisa dilakukan warga.
- **Keterbatasan:** Hanya memakai data sampel 192 hari dari Sabangau, model statistik sederhana (bukan model penuh seperti pada pustaka `peatfr` atau pemodelan deret waktu tingkat lanjut), dan proyeksi linier jangka pendek. Aplikasi ini dibuat untuk keperluan edukasi dan **bukan alat peringatan dini resmi**.

## Sumber & Pustaka
- Dataset `sabangau_sample.csv` (192 hari pengamatan harian lahan gambut Sabangau, Kalimantan Tengah)
- Mahdiyasa et al. (2025), *Ecological Informatics*, doi:10.1016/j.ecoinf.2025.103532
- Taufik et al. (2022), *Agricultural and Forest Meteorology*
- Repositori rujukan keilmuan (dipelajari tanpa menyalin kode): `github.com/mellygsIn/peatfr` (`peatfr`, `peatfr-web`, `pfrsim`)
- Syam'ani (2025), *Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine, Vol. 1: Fundamentals* (ULM Press)
- Chart.js (via CDN) untuk menampilkan grafik di halaman web
