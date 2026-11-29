# Klinik Polinela

Aplikasi informasi Klinik Polinela dengan frontend React + Vite dan backend Laravel REST API. Website menyediakan Landing Page publik serta portal Admin dan Dokter. API/data pasien dipertahankan untuk kompatibilitas klien, tetapi portal pasien tidak disediakan di website.

## Teknologi

- Frontend: React, Vite, React Router, Axios.
- Backend: Laravel 13, PHP 8.3+, Laravel Sanctum.
- Database: MySQL atau MariaDB.

## Prasyarat

- Git.
- PHP 8.3+ beserta ekstensi yang dibutuhkan Laravel.
- Composer.
- Node.js dan npm.
- MySQL/MariaDB.

## Clone project

```bash
git clone <URL-REPOSITORY>
cd <FOLDER-REPOSITORY>
```

## Menjalankan Aplikasi

Berikut adalah panduan lengkap untuk menjalankan proyek Klinik Polinela di lingkungan lokal Anda (pastikan MySQL/MariaDB sudah aktif, misalnya melalui XAMPP atau Laragon):

### 1. Menjalankan Backend Laravel
Buka terminal baru di root proyek, lalu masuk ke folder `backend`:
```bash
cd backend
composer install
```
Jika file `backend/.env` belum ada, salin dari `.env.example`:
```bash
cp .env.example .env
```
*(Atau gunakan `Copy-Item .env.example .env` di PowerShell).*

Pastikan konfigurasi database di `backend/.env` sudah sesuai dengan database lokal Anda:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=klinik_polinela
DB_USERNAME=root
DB_PASSWORD=
```
*(Jangan pernah mengubah, menghapus, atau mengunggah file `.env` ke Git).*

Jalankan server backend Laravel:
```bash
php artisan serve --host=127.0.0.1 --port=8000
```
Backend akan berjalan di `http://127.0.0.1:8000`.

### 2. Menjalankan Frontend React + Vite
Buka terminal terpisah lainnya dari root proyek, lalu masuk ke folder `frontend`:
```bash
cd frontend
npm install
npm run dev
```
Frontend akan berjalan di `http://localhost:5173`.

### 3. Akses Halaman Utama
- **Landing Page Publik:** `http://localhost:5173/` (halaman informasi klinik, profil, jadwal, dan peta lokasi untuk umum/pasien).
- **Portal Login Staf (Admin & Dokter):** `http://localhost:5173/login` (halaman masuk khusus Administrator dan Dokter Klinik).

## Akun pengujian

Gunakan akun berikut untuk login **manual** di `http://localhost:5173/login` (pintasan demo sudah dihapus dari halaman login):

| Role | Email / Identitas Akun | Kata Sandi | Dashboard setelah login |
|---|---|---|---|
| Admin | `admin.demo@example.test` | `change-me-local` | `/admin` |
| Dokter | `doctor.demo@example.test` | `change-me-local` | `/doctor` |

Akun Admin dan Dokter lain yang sudah ada di database lokal (`admin@klinik.test`, `adminklinik@polinela.ac.id`, `dokter.demo@example.test`, `dr.dian@polinela.ac.id`) tidak dibagikan kata sandinya dan tidak diubah.

> Kredensial ini hanya untuk pengembangan lokal. Jangan gunakan di lingkungan bersama atau produksi, dan jangan mengunggah kredensial produksi ke repository.

## Pengujian

Backend:

```bash
cd backend
php artisan test --compact
```

Frontend:

```bash
cd frontend
npm run build
npm run lint
```

## Struktur repository

- `backend/` — Laravel API, routes, controller, model, migration, seeder, factory, dan tests.
- `frontend/` — React/Vite, routing, komponen, halaman, CSS, dan assets.
- `docs/` — dokumentasi arsitektur, API, alur, dan database.

Dokumentasi lanjutan: `docs/ARSITEKTUR.md`, `docs/ERD.md`, dan `docs/API-DOCUMENTATION.md`.

## Kolaborasi Git

- Gunakan `main` sebagai branch utama; hindari commit langsung ke `main`.
- Pull perubahan terbaru sebelum mulai bekerja.
- Buat branch untuk setiap fitur/perbaikan, misalnya `feat/nama-fitur` atau `fix/nama-bug`.
- Gunakan commit message deskriptif dan Pull Request untuk review.
- Hindari force push ke `main`.

> **Catatan sebelum publikasi:** repository lokal saat audit tidak memiliki `.git` di folder project dan Git mendeteksi root pada direktori induk `C:\Users\Latitude`. Pastikan root repository sudah benar sebelum menambahkan remote atau mengunggah file.

## Akses aplikasi

- `/` — Landing Page publik.
- `/login` — login Admin/Dokter; setelah autentikasi diarahkan sesuai role akun.
- `/admin/*` — portal Admin (dilindungi role).
- `/doctor/*` — portal Dokter (dilindungi role).
- `/patient/*` — diarahkan ke Landing Page; portal pasien web tidak tersedia.
"# Klinik-polinela"
