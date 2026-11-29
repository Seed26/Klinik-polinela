# Laporan Revisi Layout & Dashboard Portal Dokter

## 1. Audit Sebelum Implementasi

| Item | Temuan |
|------|--------|
| `DashboardLayout.jsx` | Layout lama untuk admin/dokter/pasien dengan sidebar kiri + topbar sederhana. Setelah Admin pindah ke `AdminLayout`, layout ini hanya dipakai dokter. |
| `AdminLayout.jsx` | Topbar penuh (logo + breadcrumb + profil statis), sidebar biru sudut kanan 30px, buka/tutup otomatis via hover + fokus keyboard, mobile toggle. Menjadi pola acuan. |
| Routing Dokter | `/doctor` memakai `DashboardLayout`, `DashboardPage`, `DoctorQueuesPage`, `DoctorRecordsPage`. Belum ada `/doctor/anamnesis` maupun `/doctor/profile`. |
| `DoctorQueuesPage.jsx` | Antrean + formulir pemeriksaan + resep. Endpoint: `GET /doctor/dashboard`, `GET /doctor/medicines/available`, `POST /doctor/queues/{id}/call`, `POST /doctor/records`. |
| `DoctorRecordsPage.jsx` | Riwayat pemeriksaan + detail resep. Endpoint: `GET /doctor/records`. |
| Profil dokter | Belum ada halaman profil khusus. Data profil tersedia di `GET /doctor/dashboard` (`doctor` beserta `user`) dan profesi (SIP, spesialisasi, klinik, bio). |
| CSS Portal Dokter | Mengimpor `admin.css` dan `queues-v2.css`; tidak ada CSS layout khusus dokter. Font Plus Jakarta Sans berada di variabel global, tetapi belum di-scope khusus dokter. |
| Backend | `DoctorController@dashboard` mengembalikan `stats` (waiting, processing, completed) dan `queues` hari ini. Jadwal tersedia via endpoint publik `GET /public/schedules`. |

Kesimpulan audit: seluruh data yang diminta screenshot sudah tersedia di backend. Tidak perlu perubahan database, migration, autentikasi, role, middleware, maupun endpoint baru.

---

## 2. Perubahan yang Dilakukan

### Topbar Dokter (`DoctorLayout.jsx` + `doctor-layout.css`)
- Topbar penuh, sticky, putih.
- Kiri: toggle mobile, logo Klinik Polinela, pemisah, breadcrumb `Portal Dokter / <halaman>`.
- Kanan: identitas profil dokter statis (avatar inisial, nama, `Profil Dokter`) — mengikuti pola Admin (tanpa dropdown/bell agar konsisten).
- Plus Jakarta Sans di-scope pada `.doctor-nav-shell` beserta seluruh turunannya, termasuk override `.medicine-code`.

### Sidebar Dokter
- Hanya 3 menu: **Beranda**, **Anamnesis**, **Profil**.
- Tidak ada menu "Dashboard" maupun "Riwayat Pemeriksaan" terpisah.
- Sudut kanan `30px`, sudut kiri siku (`border-radius: 0 30px 30px 0`).
- Buka saat pointer masuk / tutup otomatis saat keluar (delay 140 ms), transisi halus.
- Keyboard: fokus membuka sidebar, blur keluar menutup, `Escape` menutup menu mobile.
- Responsif: drawer + backdrop pada layar ≤768px, toggle manual hanya untuk mobile (sama seperti Admin).
- Bagian bawah memuat identitas dokter dan tombol **Keluar Sesi**.

### Dashboard Beranda (`DoctorDashboardPage.jsx` + `doctor-dashboard.css`)
Mengikuti screenshot referensi:
- Kartu sambutan gradasi biru dengan sapaan dinamis (pagi/siang/sore/malam), nama dokter dari `user.name`, tanggal Jakarta, dan tombol **Mulai Pemeriksaan (Anamnesis)**.
- Dua kartu ringkasan: jumlah pasien menunggu dan selesai diperiksa dari `stats` backend.
- Kartu jadwal hari ini dari `/public/schedules` yang difilter berdasarkan `doctor_profile_id`, lengkap dengan jam, shift, nama dokter, dan badge dinamis **Sedang bertugas** / **Di luar jam praktik** / **Tidak ada jadwal**.
- Bagian "Antrean Pasien hari ini" dengan kartu bertorder biru, kolom pencarian (nama, NPM/NIP, nomor antrean, kategori, status), serta tabel: **Nomor Antrean**, **Antrean Pasien**, **Kategori**, **Status**.
- Semua data berasal dari API; tidak ada data dummy. State kosong, error, dan loading ditangani.

### Anamnesis (`DoctorAnamnesisPage.jsx` + `doctor-portal.css`)
- Satu halaman dengan tab **Pemeriksaan Pasien** dan **Riwayat Pemeriksaan**.
- Tab pemeriksaan merender `DoctorQueuesPage` apa adanya (antrean, panggil pasien, formulir, resep, pemotongan stok).
- Tab riwayat merender `DoctorRecordsPage` apa adanya (daftar rekam medis, detail, resep, hak akses dokter).
- Tidak ada endpoint atau logika pemeriksaan yang diubah/dihapus.

### Profil (`DoctorProfilePage.jsx`)
- Halaman baru (sebelumnya belum ada) bersifat **read-only**.
- Data diambil dari `/doctor/dashboard` dan `/public/schedules` serta akun `useAuth`.
- Menampilkan identitas, spesialisasi, jenis pelayanan, Nomor SIP, email, bio (jika ada), dan jadwal praktik dengan penanda "Hari ini".
- Tidak ada data profil palsu dan tidak mengubah data akun dokter.

### Routing (`App.jsx`)
```
/doctor            -> DoctorDashboardPage (via DoctorLayout)
/doctor/anamnesis  -> DoctorAnamnesisPage (tab default: pemeriksaan)
/doctor/queues     -> DoctorAnamnesisPage (alias, tab pemeriksaan)
/doctor/records    -> DoctorAnamnesisPage (alias, tab riwayat)
/doctor/profile    -> DoctorProfilePage
/doctor/*          -> DoctorDashboardPage
```
Route Admin dan Pasien tidak diubah. `DoctorQueuesPage`/`DoctorRecordsPage` tidak dihapus, hanya dipakai ulang di dalam Anamnesis.

---

## 3. Fitur yang Dipertahankan

- Seluruh endpoint dokter (`/doctor/dashboard`, `/doctor/queues/*/call`, `/doctor/records`, `/doctor/medicines/available`, `/doctor/records/{patientId}`) masih aktif dan tidak dimodifikasi.
- Proses panggil antrean, formulir anamnesis, resep, dan pemotongan stok obat tetap memakai implementasi lama.
- Riwayat pemeriksaan tetap dapat diakses, kini melalui tab di halaman Anamnesis (alias `/doctor/records` juga tetap berfungsi).
- Hak akses, role, middleware, autentikasi, dan aturan antrean tidak berubah.
- Portal Admin dan Portal Pasien tidak diubah.

---

## 4. Verifikasi

| Pemeriksaan | Hasil |
|-------------|-------|
| `npm run build` | ✅ PASS — 2218 modules, CSS 105.34 kB, JS 479.31 kB |
| `npm run lint` | ✅ 0 error, 26 warning (sama dengan baseline; seluruhnya peringatan yang sudah ada) |
| `php artisan test --testsuite=Feature` | ✅ 44 passed (264 assertions), termasuk `DoctorWorkflowSecurityTest`, `PublicScheduleEndpointTest`, dan `AdminMedicineTransactionTest` |
| Routing Beranda / Anamnesis / Profil | ✅ Terdaftar di `App.jsx`; alias lama `/doctor/queues` dan `/doctor/records` tetap ada |
| Riwayat dari Anamnesis | ✅ Tab riwayat merender `DoctorRecordsPage` yang existing |
| Plus Jakarta Sans | ✅ Di-scope ke `.doctor-nav-shell` (tidak menyentuh Admin/Pasien) |

### Belum dapat diverifikasi
- **Interaksi visual di browser** (hover sidebar, transisi, tampilan responsif, pencarian antrean, badge "Sedang bertugas", tab Anamnesis, halaman Profil) karena tool browser tidak terhubung pada sesi ini. Build, lint, dan seluruh tes backend lolos, tetapi render akhir sebaiknya dicek manual dengan akun dokter.
- Data jadwal dan antrean aktual bergantung pada isi database lokal; jika belum ada jadwal aktif hari ini, kartu akan menampilkan kondisi "Tidak ada jadwal" sesuai data sebenarnya.

---

## 5. File yang Diubah / Ditambahkan pada Tugas Ini

**Dimodifikasi**
- `frontend/src/App.jsx` — import `DoctorLayout` dan halaman dokter baru; routing doctor saja.

**Ditambahkan**
- `frontend/src/components/layout/DoctorLayout.jsx`
- `frontend/src/components/layout/doctor-layout.css`
- `frontend/src/pages/doctor/DoctorDashboardPage.jsx`
- `frontend/src/pages/doctor/doctor-dashboard.css`
- `frontend/src/pages/doctor/DoctorAnamnesisPage.jsx`
- `frontend/src/pages/doctor/DoctorProfilePage.jsx`
- `frontend/src/pages/doctor/doctor-portal.css`
- `LAPORAN_REVISI_PORTAL_DOKTER.md`

> Catatan: file lain yang tampak termodifikasi/untracked di Git (`AdminController.php`, `AdminMedicineTransactionTest.php`, `AdminPages.jsx`, `AdminLayout.jsx`, `admin-layout.css`, `admin-content.css`, `LAPORAN_REVISI_TAMBAH_OBAT.md`) berasal dari tugas sebelumnya dan **tidak disentuh** pada revisi Portal Dokter ini.

Tidak ada commit atau push Git yang dilakukan.

---

## 6. Finalisasi Font dan Identitas Portal Dokter

### Audit font

| Sumber | Temuan | Status di Portal Dokter |
|--------|--------|-------------------------|
| `index.css` | `:root` memakai `'DM Sans'` | Tertimpa oleh `.doctor-nav-shell` |
| `App.css` | `body` memakai `'Inter'`, `h1/h2/h3/strong` memakai `'Poppins'` | Tertimpa selector `.doctor-nav-shell *` (spesifisitas lebih tinggi) |
| `admin.css` | `.medicine-code` memakai `monospace` | Ditimpa `.doctor-nav-shell .medicine-code` |
| `figma-redesign.css` | `--font-main: 'Plus Jakarta Sans'` + import font | Dipakai sebagai sumber tunggal |
| File CSS Doctor | Tidak ada deklarasi `font-family` lokal | Semua mewarisi dari `.doctor-nav-shell` |

Kesimpulan: seluruh topbar, sidebar, dashboard, tab Anamnesis, formulir, tabel, tombol, input, badge, modal, dan halaman Profil di Portal Dokter menggunakan `var(--font-main, 'Plus Jakarta Sans', sans-serif)`. Tidak ada import font baru yang ditambahkan.

### Identitas dokter sementara

Dibuat util bersama `frontend/src/utils/doctorIdentity.js`:

- Urutan sumber: akun yang sedang login (`useAuth`) → relasi `doctor` dari `GET /doctor/dashboard` → fallback `'Dokter Klinik'`.
- Jika nama akun adalah identitas demo lama (`Demo Dokter Dian`, `Dokter Demo`, atau varian kombinasi `dian` + `demo`), tampilan diganti menjadi **Dokter Klinik**.
- Mapping hanya terjadi di lapisan tampilan. Email, password, data akun, dan data dokter di database **tidak diubah**.
- Dokter dengan nama lain tetap tampil sesuai akun yang sedang login (sistem dinamis tetap berfungsi).

Penerapan:
- Topbar: `DoctorLayout` → `displayName`
- Sidebar: `DoctorLayout` → `displayName` (informatif: spesialisasi/jenis pelayanan tetap dinamis)
- Sapaan Dashboard: `DoctorDashboardPage` → `greetingName`
- Jadwal Dashboard: `DoctorDashboardPage` → `namaDokter`
- Profil: `DoctorProfilePage` → `nama`

### File pada finalisasi ini

- Dimodifikasi: `frontend/src/components/layout/DoctorLayout.jsx`, `frontend/src/pages/doctor/DoctorDashboardPage.jsx`, `frontend/src/pages/doctor/DoctorProfilePage.jsx`, `LAPORAN_REVISI_PORTAL_DOKTER.md`
- Ditambahkan: `frontend/src/utils/doctorIdentity.js`

### Verifikasi final

| Pemeriksaan | Hasil |
|-------------|-------|
| `npm run build` | ✅ 2218 modules, CSS 105.34 kB, JS 479.31 kB |
| `npm run lint` | ✅ 0 error, 26 warning (baseline) |
| `php artisan test --testsuite=Feature` | ✅ 44 passed, 264 assertions |
| Audit font Doctor | ✅ Plus Jakarta Sans menang atas Inter/Poppins/DM Sans/monospace di selector doctor |
| Audit nama "Dian" | ✅ Tidak ada di komponen render; hanya ada di fungsi mapping util (bukan tampilan) |
| Admin & Pasien | ✅ Tidak diubah |

Belum diverifikasi via browser: render visual akhir (font terkomputasi, hover sidebar, sapaan, tab, profil). Tool browser tidak terhubung pada sesi ini.
