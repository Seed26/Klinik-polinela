<?php

namespace Tests\Feature;

use App\Models\DoctorProfile;
use App\Models\Medicine;
use App\Models\PatientProfile;
use App\Models\Queue;
use App\Models\User;
use Carbon\Carbon;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CriticalBugFixesTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_can_authenticate_via_sanctum_and_invalid_or_patient_web_login_is_rejected(): void
    {
        $admin = User::factory()->create([
            'email' => 'admin.staff@example.test',
            'password' => 'StaffPass123!',
            'role' => 'admin',
            'is_active' => true,
        ]);

        $patient = User::factory()->create([
            'email' => 'patient.only@example.test',
            'password' => 'PatientPass123!',
            'role' => 'patient',
            'is_active' => true,
        ]);

        $loginResponse = $this->postJson('/api/auth/login', [
            'identifier' => $admin->email,
            'password' => 'StaffPass123!',
            'client' => 'web',
        ]);

        $loginResponse->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.email', $admin->email)
            ->assertJsonStructure(['data' => ['token', 'user']]);

        $token = $loginResponse->json('data.token');

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', $admin->email);

        $this->postJson('/api/auth/login', [
            'identifier' => $admin->email,
            'password' => 'WrongPassword!',
            'client' => 'web',
        ])->assertUnauthorized();

        $this->postJson('/api/auth/login', [
            'identifier' => $patient->email,
            'password' => 'PatientPass123!',
            'client' => 'web',
        ])->assertForbidden();
    }

    public function test_sync_doctor_profiles_command_and_seeder_create_profiles_without_duplicates(): void
    {
        $doctorOne = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        $doctorTwo = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        $this->artisan('doctors:sync-profiles')->assertSuccessful();
        $this->artisan('doctors:sync-profiles')->assertSuccessful();

        $this->assertDatabaseHas('profil_dokter', ['user_id' => $doctorOne->id]);
        $this->assertDatabaseHas('profil_dokter', ['user_id' => $doctorTwo->id]);
        $this->assertDatabaseMissing('profil_dokter', ['user_id' => $admin->id]);
        $this->assertSame(2, DoctorProfile::count());

        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $seededDoctor = User::where('email', 'doctor.demo@example.test')->firstOrFail();
        $this->assertNotNull($seededDoctor->doctorProfile);
        $this->assertSame(3, User::where('role', 'doctor')->count());
        $this->assertSame(3, DoctorProfile::count());
    }

    public function test_admin_can_create_doctor_with_profile_atomically(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        $this->actingAs($admin)->postJson('/api/admin/doctors', [
            'name' => 'Dr. Uji Integrasi',
            'email' => 'dr.uji@example.test',
            'password' => 'Secret123!',
            'sip_number' => 'SIP-TEST-2026-01',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
        ])->assertCreated()
            ->assertJsonPath('data.user.email', 'dr.uji@example.test')
            ->assertJsonPath('data.sip_number', 'SIP-TEST-2026-01');

        $this->assertDatabaseHas('users', ['email' => 'dr.uji@example.test', 'role' => 'doctor']);
        $this->assertDatabaseHas('profil_dokter', ['sip_number' => 'SIP-TEST-2026-01']);
    }

    public function test_application_timezone_and_public_queue_date_use_asia_jakarta(): void
    {
        $this->assertSame('Asia/Jakarta', config('app.timezone'));

        // 2026-11-26 17:30:00 UTC === 2026-11-27 00:30:00 Asia/Jakarta
        Carbon::setTestNow(Carbon::create(2026, 11, 26, 17, 30, 0, 'UTC'));

        try {
            $this->getJson('/api/public/queues')
                ->assertOk()
                ->assertJsonPath('data.date', '2026-11-27');
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_min_stock_alert_validation_is_consistent_for_empty_zero_one_and_negative_values(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        // 1. Nilai kosong / omitted -> default 10
        $omittedResponse = $this->actingAs($admin)->postJson('/api/admin/medicines', [
            'name' => 'Obat Default Alert',
            'category' => 'Analgesik',
            'form' => 'Tablet',
            'stock' => 25,
        ]);
        $omittedResponse->assertCreated()->assertJsonPath('data.min_stock_alert', 10);

        // 2. Nilai null (dari input kosong) -> default 10
        $nullResponse = $this->actingAs($admin)->postJson('/api/admin/medicines', [
            'name' => 'Obat Null Alert',
            'category' => 'Analgesik',
            'form' => 'Tablet',
            'stock' => 15,
            'min_stock_alert' => null,
        ]);
        $nullResponse->assertCreated()->assertJsonPath('data.min_stock_alert', 10);

        // 3. Nilai 0 -> diizinkan dan tersimpan sebagai 0
        $zeroResponse = $this->actingAs($admin)->postJson('/api/admin/medicines', [
            'name' => 'Obat Alert Nol',
            'category' => 'Vitamin',
            'form' => 'Kapsul',
            'stock' => 5,
            'min_stock_alert' => 0,
        ]);
        $zeroResponse->assertCreated()->assertJsonPath('data.min_stock_alert', 0);
        $zeroMedicineId = $zeroResponse->json('data.id');

        // 4. Update nilai 1 dan 0 -> konsisten berhasil
        $this->actingAs($admin)->putJson("/api/admin/medicines/{$zeroMedicineId}", [
            'name' => 'Obat Alert Nol',
            'category' => 'Vitamin',
            'form' => 'Kapsul',
            'stock' => 5,
            'min_stock_alert' => 1,
        ])->assertOk()->assertJsonPath('data.min_stock_alert', 1);

        $this->actingAs($admin)->putJson("/api/admin/medicines/{$zeroMedicineId}", [
            'name' => 'Obat Alert Nol',
            'category' => 'Vitamin',
            'form' => 'Kapsul',
            'stock' => 5,
            'min_stock_alert' => 0,
        ])->assertOk()->assertJsonPath('data.min_stock_alert', 0);

        // 5. Nilai negatif -> ditolak 422 pada create & update
        $this->actingAs($admin)->postJson('/api/admin/medicines', [
            'name' => 'Obat Alert Negatif',
            'category' => 'Vitamin',
            'form' => 'Tablet',
            'stock' => 5,
            'min_stock_alert' => -1,
        ])->assertUnprocessable();

        $this->actingAs($admin)->putJson("/api/admin/medicines/{$zeroMedicineId}", [
            'name' => 'Obat Alert Nol',
            'category' => 'Vitamin',
            'form' => 'Kapsul',
            'stock' => 5,
            'min_stock_alert' => -1,
        ])->assertUnprocessable();

        $this->assertSame(0, Medicine::findOrFail($zeroMedicineId)->min_stock_alert);
    }

    public function test_patient_can_re_register_on_same_date_after_cancellation_while_active_duplicates_remain_blocked(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $patientUser = User::factory()->create(['role' => 'patient', 'is_active' => true]);
        $patient = PatientProfile::create([
            'user_id' => $patientUser->id,
            'identifier_number' => '23000111',
            'civitas_type' => 'mahasiswa',
        ]);
        $doctorUser = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-QUEUE-001',
        ]);

        $visitDate = Carbon::today()->toDateString();

        // 1. Pendaftaran pertama via pasien
        $first = $this->actingAs($patientUser)->postJson('/api/patient/queues', [
            'doctor_profile_id' => $doctor->id,
            'visit_date' => $visitDate,
            'complaint' => 'Keluhan pertama',
        ]);
        $first->assertCreated()->assertJsonPath('data.queue_number', 'A-001');
        $firstId = $first->json('data.id');

        // 2. Pendaftaran ganda saat masih Menunggu harus ditolak
        $this->actingAs($admin)->postJson('/api/admin/queues', [
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'visit_date' => $visitDate,
        ])->assertUnprocessable();

        // 3. Batalkan antrean pertama
        $this->actingAs($patientUser)->deleteJson("/api/patient/queues/{$firstId}")
            ->assertOk();

        // 4. Daftar ulang di tanggal yang sama via admin dan via patient (batalkan lagi di tengah)
        $second = $this->actingAs($admin)->postJson('/api/admin/queues', [
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'visit_date' => $visitDate,
            'complaint' => 'Daftar ulang kedua',
        ]);
        $second->assertCreated()
            ->assertJsonPath('data.queue_number', 'A-002')
            ->assertJsonPath('data.status', 'Menunggu Konfirmasi');

        // 5. Mengubah status antrean lama ('Dibatalkan') kembali menjadi 'Menunggu' harus ditolak 422 karena ada antrean aktif
        $this->actingAs($admin)->patchJson("/api/admin/queues/{$firstId}/status", [
            'status' => 'Menunggu',
        ])->assertUnprocessable();

        // 6. Constraint database tetap mencegah duplikasi antrean aktif di level DB
        $this->expectException(QueryException::class);
        Queue::create([
            'queue_number' => 'A-099',
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'visit_date' => $visitDate,
            'status' => 'Menunggu',
        ]);
    }

    public function test_cancelled_queue_history_is_preserved_after_patient_re_registration(): void
    {
        $patientUser = User::factory()->create(['role' => 'patient', 'is_active' => true]);
        $patient = PatientProfile::create([
            'user_id' => $patientUser->id,
            'identifier_number' => '23000222',
            'civitas_type' => 'mahasiswa',
        ]);
        $doctorUser = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-QUEUE-002',
        ]);

        $visitDate = Carbon::today()->toDateString();

        $first = $this->actingAs($patientUser)->postJson('/api/patient/queues', [
            'doctor_profile_id' => $doctor->id,
            'visit_date' => $visitDate,
            'complaint' => 'Keluhan awal',
        ])->assertCreated();

        $this->actingAs($patientUser)->deleteJson('/api/patient/queues/'.$first->json('data.id'))
            ->assertOk();

        $second = $this->actingAs($patientUser)->postJson('/api/patient/queues', [
            'doctor_profile_id' => $doctor->id,
            'visit_date' => $visitDate,
            'complaint' => 'Keluhan daftar ulang',
        ])->assertCreated();

        $this->assertDatabaseCount('antrean', 2);
        $this->assertDatabaseHas('antrean', [
            'id' => $first->json('data.id'),
            'queue_number' => 'A-001',
            'status' => 'Dibatalkan',
        ]);
        $this->assertDatabaseHas('antrean', [
            'id' => $second->json('data.id'),
            'queue_number' => 'A-002',
            'status' => 'Menunggu Konfirmasi',
        ]);
    }

    public function test_admin_can_only_call_waiting_queues(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $patientUser = User::factory()->create(['role' => 'patient', 'is_active' => true]);
        $patient = PatientProfile::create([
            'user_id' => $patientUser->id,
            'identifier_number' => '23000333',
            'civitas_type' => 'mahasiswa',
        ]);
        $doctorUser = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-QUEUE-003',
        ]);

        $queue = Queue::create([
            'queue_number' => 'A-001',
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'visit_date' => Carbon::today()->toDateString(),
            'status' => 'Menunggu',
        ]);

        // Antrean Menunggu boleh dipanggil -> berubah menjadi Diperiksa
        $this->actingAs($admin)->postJson("/api/admin/queues/{$queue->id}/call")
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'Diperiksa');

        $this->assertDatabaseHas('antrean', [
            'id' => $queue->id,
            'status' => 'Diperiksa',
        ]);

        // Status bukan Menunggu -> ditolak 422 dan tidak berubah
        $this->actingAs($admin)->postJson("/api/admin/queues/{$queue->id}/call")
            ->assertUnprocessable()
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('antrean', [
            'id' => $queue->id,
            'status' => 'Diperiksa',
        ]);
    }
}
