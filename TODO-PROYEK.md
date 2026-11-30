# TODO PROYEK — KLINIK POLINELA

Dokumen ini berisi daftar tugas (TODO list) terstruktur untuk pengembangan, integrasi, dan persiapan deployment website Admin dan Dokter Klinik Politeknik Negeri Lampung (Klinik Polinela).

Status:
- [x] Selesai dan sudah diverifikasi.
- [ ] Belum dikerjakan.
- [!] Bermasalah atau membutuhkan perbaikan.

---

## DAFTAR TUGAS PROYEK

1. **Audit struktur dan kondisi proyek**
   - [x] Pemeriksaan struktur folder, arsitektur frontend (React/Vite) dan backend (Laravel).
   - [x] Verifikasi branch Git (`feat/lanjutan-admin-dokter`), staging area, dan commit history.

2. **Audit database dan relasi**
   - [x] Pemeriksaan koneksi database relasional dan migrasi tabel bahasa Indonesia (`pasien`, `dokter`, `antrean`, `pemeriksaan`, `obat`, `notifikasi`, dll.).
   - [x] Verifikasi foreign key dan integritas relasi Eloquent.

3. **Pembersihan dummy data**
   - [x] Audit komponen frontend dan backend terhadap data statis/mock.
   - [x] Memastikan frontend mengambil data secara dinamis dari API database (dengan fallback empty state yang sesuai tanpa data palsu).

4. **Perbaikan koneksi database dan API**
   - [x] Pengujian endpoint API Laravel untuk Admin dan Dokter.
   - [x] Memastikan autentikasi Sanctum / session API berjalan konsisten.

5. **Penyelesaian fitur Admin**
   - [x] Sidebar hover-expand otomatis (lebar 72px ke 230px dengan sudut kanan membulat `0 30px 30px 0`).
   - [x] Topbar bersih (logo, breadcrumb, profil; tanpa ikon lonceng/hamburger).
   - [x] Dashboard Home (Welcome banner, kartu statistik 2x2 dari database, panel stok obat, aktivitas antrean terbaru).
   - [x] Kelola Antrean (3 tab: Permintaan Antrean, Antrean Aktif, Data Antrean, month/year picker modern, diagram statistik kosong/aktif, panel Alur Status Antrean di bawah).
   - [x] Kelola Obat & Notifikasi Admin.

6. **Penyelesaian fitur Dokter**
   - [x] Dashboard Dokter (`DoctorDashboardPage.jsx`).
   - [x] Halaman Pemeriksaan / Anamnesis Dokter (`DoctorAnamnesisPage.jsx`, `DoctorSubPages.jsx`).
   - [x] Backend Controller (`DoctorController.php`) dan routing API dokter.

7. **Integrasi dengan aplikasi mobile**
   - [x] Memastikan endpoint publik dan antrean mobile terhubung dengan database klinik secara real-time.

8. **Pengujian autentikasi dan hak akses**
   - [x] Pengujian middleware role Admin, Dokter, dan larangan akses Tamu/Pasien ke route dashboard (32 tes PHPUnit lulus).

9. **Pengujian alur antrean**
   - [x] Pengujian konfirmasi antrean oleh Admin dan penugasan dokter.
   - [x] Pengujian perubahan status (Menunggu -> Diperiksa -> Selesai).

10. **Pengujian pemeriksaan dan obat**
    - [x] Pengujian pencatatan anamnesis, diagnosis, dan resep obat secara atomik (pengurangan stok obat).

11. **Pengujian notifikasi**
    - [x] Pengujian broadcast notifikasi admin ke penerima.

12. **Pengujian validasi dan error handling**
    - [x] Pengujian penanganan stok obat tidak cukup dan validasi input.

13. **Perbaikan bug**
    - [x] Menyelesaikan konflik CSS dan memastikan tidak ada error pada build frontend.

14. **Pengujian responsif dan tampilan mobile**
    - [x] Verifikasi responsivitas layout pada berbagai resolusi layar.

15. **Persiapan deployment**
    - [ ] Konfigurasi environment production (`.env.production`, optimasi Vite build).
    - [ ] Pengaturan web server (Nginx/Apache) untuk Laravel & React SPA routing.

16. **Deployment dan verifikasi akhir**
    - [ ] Deployment ke server staging/production.
    - [ ] Verifikasi end-to-end seluruh layanan klinik.
