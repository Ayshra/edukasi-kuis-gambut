# Sistem Informasi Edukasi & Kuis Kebakaran Lahan Gambut (NIM: H243600328)

Aplikasi web statis untuk UAS mata kuliah **Sistem Informasi Kehutanan** (Program Studi Teknologi Rekayasa Perangkat Lunak, Politeknik Pertanian Negeri Samarinda) dengan konsep tampilan **Kuis dan Edukasi Gambut** (digit terakhir NIM `8`) yang ditujukan bagi **masyarakat desa**[cite: 1, 2, 4].

## Konsep & Fitur Utama
- **Konsep Tampilan:** Kuis dan Edukasi Gambut (penyuluhan warga desa berbasis fakta data pengamatan harian lahan gambut Sabangau, Kalimantan Tengah)[cite: 2, 4].
- **Fitur Wajib (W1–W6):**
  - **W1:** Pemuatan dataset `sabangau_sample.csv` (192 pengamatan harian), tabel data, grafik deret waktu, serta penanda titik data hilang (hari ke-114–116 untuk *Water Table*, *Soil Moisture*, dan *Rainfall*; hari ke-145 untuk *Temperature*)[cite: 2, 14].
  - **W2:** Imputasi data hilang menggunakan **Interpolasi Linier** dan **Rata-Rata Bergerak (7 hari)**, ditampilkan berdampingan pada grafik[cite: 2, 15].
  - **W3:** Evaluasi akurasi dengan menyembunyikan secara acak ~10% titik data valid dan menghitung **RMSE** serta **MAPE**[cite: 3, 14].
  - **W4:** Proyeksi muka air tanah (*Water Table*) untuk **h = 4** langkah ke depan menggunakan regresi linier dari 14 pengamatan terakhir[cite: 3, 18].
  - **W5:** Klasifikasi 4 kelas risiko (**Rendah, Sedang, Tinggi, Ekstrem**) dengan aturan transparan berbasis ambang kritis muka air tanah **-0,4 m** (PP No. 57 Tahun 2016) serta kelembapan tanah dan curah hujan, lengkap dengan rekomendasi tindakan per kelas[cite: 1, 3, 18].
  - **W6:** Bagian Metodologi dan Keterbatasan (>150 kata) yang memuat sumber data, metode, asumsi, sitasi rujukan/modul, serta pernyataan bahwa aplikasi ini bukan alat peringatan resmi[cite: 1, 2, 4, 20].

## Cara Menjalankan Secara Lokal
1. Clone atau unduh repositori ini beserta file `sabangau_sample.csv`.
2. Buka folder proyek di Visual Studio Code lalu jalankan `index.html` menggunakan **Live Server** (atau server statis lokal apa pun).
3. Seluruh pemrosesan data dan perhitungan berjalan langsung di peramban tanpa backend, database, maupun login[cite: 2].

## Tangkapan Layar
- Tampilan Beranda & Evaluasi Imputasi: *(tambahkan gambar tangkapan layar, misal `screenshots/evaluasi.png`)*
- Grafik & Tabel Data Hilang: *(tambahkan gambar tangkapan layar, misal `screenshots/grafik-tabel.png`)*
- Proyeksi h=4, Klasifikasi Risiko, Kuis & Metodologi: *(tambahkan gambar tangkapan layar, misal `screenshots/kuis-metodologi.png`)*

## Ringkasan Satu Halaman
- **Metode Imputasi Terbaik:** Pada evaluasi penyembunyian acak ~10% data valid *Water Table* (19 titik), **Interpolasi Linier** memperoleh error lebih kecil (**RMSE = 0,0286 m**, **MAPE = 2,29%**) dibandingkan **Rata-Rata Bergerak 7 hari** (**RMSE = 0,0479 m**, **MAPE = 5,36%**) karena perubahan muka air tanah harian yang relatif bertahap[cite: 3, 14].
- **Aturan Klasifikasi Risiko:** Menggunakan ambang kritis muka air tanah **-0,4 m** sebagai acuan regulasi bersama *Soil Moisture* dan *Rainfall* untuk membagi status ke dalam empat kelas (*Rendah*, *Sedang*, *Tinggi*, *Ekstrem*) beserta langkah mitigasi/pencegahan warga[cite: 1, 3, 18].
- **Keterbatasan:** Menggunakan dataset sampel 192 hari dari Sabangau, model statistik sederhana (bukan model penuh ARIMA/LSTM/GRU atau PFVI lengkap dari `peatfr`), dan asumsi tren jangka pendek; aplikasi ini bersifat edukatif dan **bukan alat peringatan resmi**[cite: 1, 2, 3, 20].

## Daftar Sumber dan Pustaka
- Dataset bersama: `sabangau_sample.csv` (192 pengamatan harian lahan gambut Sabangau, Kalimantan Tengah)[cite: 2].
- Mahdiyasa et al. (2025), *Ecological Informatics*, doi:10.1016/j.ecoinf.2025.103532[cite: 1].
- Taufik et al. (2022), *Agricultural and Forest Meteorology*[cite: 1].
- Repositori rujukan keilmuan (dipelajari tanpa menyalin kode): `github.com/mellygsIn/peatfr` (`peatfr`, `peatfr-web`, `pfrsim`)[cite: 1, 2].
- Modul acuan: Syam'ani (2025), *Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine, Vol. 1: Fundamentals* (ULM Press)[cite: 2].
- Pustaka tampilan grafik di web: Chart.js (dimuat via CDN)[cite: 2].
