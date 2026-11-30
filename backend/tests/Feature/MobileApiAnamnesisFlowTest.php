<?php

namespace Tests\Feature;

use App\Models\DoctorProfile;
use App\Models\Medicine;
use App\Models\PatientProfile;
use App\Models\Prescription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MobileApiAnamnesisFlowTest extends TestCase
{
    use RefreshDatabase;

    private function withSanctumToken(string $token): self
    {
        // Guard diputus supaya perpindahan token antar peran tidak memakai user yang di-cache.
        $this->app['auth']->forgetGuards();

        return $this->withToken($token);
    }

    public function test_mobile_registration_queue_examination_prescription_and_records_are_connected(): void
    {
        $doctorUser = User::factory()->create([
            'name' => 'dr. Uji Anamnesis',
            'role' => 'doctor',
            'is_active' => true,
            'password' => 'DoctorFlow123!',
        ]);
        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-MOBILE-001',
        ]);

        $otherDoctorUser = User::factory()->create([
            'name' => 'dr. Bukan Yang Ditugaskan',
            'role' => 'doctor',
            'is_active' => true,
            'password' => 'OtherDoctor123!',
        ]);
        $otherDoctor = DoctorProfile::create([
            'user_id' => $otherDoctorUser->id,
            'sip_number' => 'SIP-MOBILE-002',
        ]);

        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
            'password' => 'AdminFlow123!',
        ]);

        $paracetamol = Medicine::create([
            'name' => 'Paracetamol Uji',
            'category' => 'Obat Bebas',
            'form' => 'Tablet',
            'stock' => 20,
            'min_stock_alert' => 5,
        ]);
        $amoxicillin = Medicine::create([
            'name' => 'Amoxicillin Uji',
            'category' => 'Obat Keras',
            'form' => 'Kapsul',
            'stock' => 5,
            'min_stock_alert' => 2,
        ]);

        // 1. Simulasi registrasi mandiri dari aplikasi mobile (tanpa login website).
        $registration = $this->postJson('/api/auth/register', [
            'name' => 'Pasien Uji Mobile',
            'email' => 'pasien.mobile@example.test',
            'password' => 'MobileFlow123!',
            'identifier_number' => '22331999',
            'civitas_type' => 'mahasiswa',
            'study_program' => 'D4 Manajemen',
        ]);
        $registration->assertCreated()
            ->assertJsonPath('data.user.role', 'patient')
            ->assertJsonPath('data.user.patient_profile.identifier_number', '22331999');

        $patientProfileId = PatientProfile::where('identifier_number', '22331999')->value('id');

        // 2. Simulasi login aplikasi mobile memakai NIM.
        $patientLogin = $this->postJson('/api/auth/login', [
            'identifier' => '22331999',
            'password' => 'MobileFlow123!',
        ]);
        $patientLogin->assertOk()->assertJsonPath('data.user.role', 'patient');
        $patientToken = $patientLogin->json('data.token');

        // 3. Simulasi pendaftaran antrean dari aplikasi mobile.
        $queueResponse = $this->withSanctumToken($patientToken)->postJson('/api/patient/queues', [
            'doctor_profile_id' => $doctor->id,
            'visit_date' => now()->toDateString(),
            'complaint' => 'Demam dan batuk sejak 2 hari',
        ]);
        $queueResponse->assertCreated()->assertJsonPath('data.status', 'Menunggu Konfirmasi');
        $queueId = $queueResponse->json('data.id');

        $this->assertDatabaseHas('antrean', [
            'id' => $queueId,
            'patient_profile_id' => $patientProfileId,
            'doctor_profile_id' => $doctor->id,
            'visit_date' => now()->toDateString(),
            'status' => 'Menunggu Konfirmasi',
            'complaint' => 'Demam dan batuk sejak 2 hari',
        ]);

        // Pasien tidak boleh mendaftar dua kali pada tanggal yang sama.
        $this->withSanctumToken($patientToken)->postJson('/api/patient/queues', [
            'doctor_profile_id' => $doctor->id,
            'visit_date' => now()->toDateString(),
            'complaint' => 'Duplikat',
        ])->assertStatus(422);

        // 4. Login website dokter (client=web) dan cek Anamnesis.
        $doctorLogin = $this->postJson('/api/auth/login', [
            'identifier' => $doctorUser->email,
            'password' => 'DoctorFlow123!',
            'client' => 'web',
        ]);
        $doctorLogin->assertOk()->assertJsonPath('data.user.role', 'doctor');
        $doctorToken = $doctorLogin->json('data.token');

        // Antrean yang belum dikonfirmasi tidak boleh terlihat oleh dokter.
        $this->withSanctumToken($doctorToken)->getJson('/api/doctor/dashboard')
            ->assertOk()
            ->assertJsonPath('data.stats.today_total', 0)
            ->assertJsonCount(0, 'data.queues');

        // 5. Antrean hanya terlihat oleh dokter yang ditugaskan.
        $otherLogin = $this->postJson('/api/auth/login', [
            'identifier' => $otherDoctorUser->email,
            'password' => 'OtherDoctor123!',
            'client' => 'web',
        ]);
        $otherToken = $otherLogin->json('data.token');

        $this->withSanctumToken($otherToken)->getJson('/api/doctor/dashboard')
            ->assertOk()
            ->assertJsonPath('data.stats.today_total', 0)
            ->assertJsonCount(0, 'data.queues');
        $this->withSanctumToken($otherToken)->postJson("/api/doctor/queues/{$queueId}/call")
            ->assertNotFound();

        // 6. Admin mengonfirmasi pengajuan sebelum dokter memanggil pasien.
        $this->actingAs($admin)->patchJson("/api/admin/queues/{$queueId}/status", ['status' => 'Menunggu'])
            ->assertOk()
            ->assertJsonPath('data.status', 'Menunggu');

        $this->withSanctumToken($doctorToken)->getJson('/api/doctor/dashboard')
            ->assertOk()
            ->assertJsonPath('data.stats.today_total', 1)
            ->assertJsonPath('data.queues.0.id', $queueId)
            ->assertJsonPath('data.queues.0.patient_profile.user.name', 'Pasien Uji Mobile')
            ->assertJsonPath('data.queues.0.patient_profile.identifier_number', '22331999')
            ->assertJsonPath('data.queues.0.complaint', 'Demam dan batuk sejak 2 hari');

        // 7. Dokter memanggil pasien, lalu membuka formulir pemeriksaan.
        $this->withSanctumToken($doctorToken)->postJson("/api/doctor/queues/{$queueId}/call")
            ->assertOk()
            ->assertJsonPath('data.status', 'Diperiksa');

        // 8. Simpan anamnesis, diagnosis, dua obat, dan aturan pakai.
        $examination = $this->withSanctumToken($doctorToken)->postJson('/api/doctor/examinations', [
            'queue_id' => $queueId,
            'complaint' => 'Demam dan batuk sejak 2 hari',
            'blood_pressure' => '120/80',
            'body_temperature' => '38.2',
            'body_weight' => '58',
            'physical_examination' => 'Konjungtiva hiperemis, paru vesikuler.',
            'diagnosis' => 'ISPA ringan',
            'action_treatment' => 'Paracetamol 500 mg dan istirahat cukup.',
            'follow_up_notes' => 'Kontrol kembali dalam 3 hari.',
            'prescription_items' => [
                [
                    'medicine_id' => $paracetamol->id,
                    'quantity' => 3,
                    'dosage_instructions' => '3x1 setelah makan',
                ],
                [
                    'medicine_id' => $amoxicillin->id,
                    'quantity' => 2,
                    'dosage_instructions' => '2x1 pagi dan sore',
                ],
            ],
        ]);
        $examination->assertCreated();
        $recordId = $examination->json('data.id');

        $this->assertDatabaseHas('rekam_medis', [
            'id' => $recordId,
            'queue_id' => $queueId,
            'patient_profile_id' => $patientProfileId,
            'doctor_profile_id' => $doctor->id,
            'record_date' => now()->toDateString(),
            'complaint' => 'Demam dan batuk sejak 2 hari',
            'blood_pressure' => '120/80',
            'body_temperature' => '38.2',
            'body_weight' => '58',
            'physical_examination' => 'Konjungtiva hiperemis, paru vesikuler.',
            'diagnosis' => 'ISPA ringan',
            'action_treatment' => 'Paracetamol 500 mg dan istirahat cukup.',
            'follow_up_notes' => 'Kontrol kembali dalam 3 hari.',
        ]);
        $this->assertDatabaseHas('antrean', ['id' => $queueId, 'status' => 'Diperiksa']);

        // Resep tersimpan sebagai bagian rekam medis; stok belum dipotong oleh Dokter.
        $prescription = Prescription::where('medical_record_id', $recordId)->firstOrFail();
        $this->assertDatabaseCount('item_resep', 2);
        $this->assertDatabaseHas('item_resep', [
            'prescription_id' => $prescription->id,
            'medicine_id' => $paracetamol->id,
            'quantity' => 3,
            'dosage_instructions' => '3x1 setelah makan',
        ]);
        $this->assertDatabaseHas('item_resep', [
            'prescription_id' => $prescription->id,
            'medicine_id' => $amoxicillin->id,
            'quantity' => 2,
            'dosage_instructions' => '2x1 pagi dan sore',
        ]);
        $this->assertDatabaseHas('obat', ['id' => $paracetamol->id, 'stock' => 20]);
        $this->assertDatabaseHas('obat', ['id' => $amoxicillin->id, 'stock' => 5]);
        $this->assertDatabaseCount('transaksi_obat', 0);
        $this->assertDatabaseHas('item_resep', [
            'prescription_id' => $prescription->id,
            'medicine_id' => $paracetamol->id,
            'quantity_given' => null,
        ]);

        // 8. Admin/Perawat menerima resep lengkap dengan identitas dan obat.
        $admin = User::factory()->create([
            'email' => 'admin.flow@example.test',
            'role' => 'admin',
            'is_active' => true,
            'password' => 'AdminFlow123!',
        ]);
        $adminToken = $this->postJson('/api/auth/login', [
            'identifier' => $admin->email,
            'password' => 'AdminFlow123!',
            'client' => 'web',
        ])->json('data.token');

        $this->withSanctumToken($adminToken)->getJson('/api/admin/prescriptions')
            ->assertOk()
            ->assertJsonPath('data.0.id', $prescription->id)
            ->assertJsonPath('data.0.prescription_code', $prescription->prescription_code)
            ->assertJsonPath('data.0.medical_record.record_date', now()->toDateString())
            ->assertJsonPath('data.0.medical_record.queue.patient_profile.user.name', 'Pasien Uji Mobile')
            ->assertJsonPath('data.0.medical_record.doctor_profile.user.name', 'dr. Uji Anamnesis')
            ->assertJsonPath('data.0.items.0.medicine.name', 'Paracetamol Uji')
            ->assertJsonPath('data.0.items.0.quantity', 3)
            ->assertJsonPath('data.0.items.0.dosage_instructions', '3x1 setelah makan')
            ->assertJsonPath('data.0.items.1.medicine.name', 'Amoxicillin Uji')
            ->assertJsonPath('data.0.items.1.quantity', 2)
            ->assertJsonPath('data.0.items.1.dosage_instructions', '2x1 pagi dan sore');

        // 9. Riwayat pemeriksaan dokter dan rekam medis pasien terisi.
        $this->withSanctumToken($doctorToken)->getJson('/api/doctor/records')
            ->assertOk()
            ->assertJsonPath('data.0.id', $recordId)
            ->assertJsonPath('data.0.prescription.items.0.medicine.name', 'Paracetamol Uji');

        $this->withSanctumToken($otherToken)->getJson('/api/doctor/records')
            ->assertOk()
            ->assertJsonCount(0, 'data');
        $this->withSanctumToken($otherToken)->getJson("/api/doctor/patient-history/{$patientProfileId}")
            ->assertForbidden();

        $this->withSanctumToken($patientToken)->getJson('/api/patient/medical-records')
            ->assertOk()
            ->assertJsonPath('data.0.id', $recordId)
            ->assertJsonPath('data.0.diagnosis', 'ISPA ringan')
            ->assertJsonPath('data.0.prescription.items.0.dosage_instructions', '3x1 setelah makan');
    }

    public function test_patient_without_profile_cannot_register_queue_and_web_login_is_not_treated_as_patient_flow(): void
    {
        $doctorUser = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-MOBILE-003',
        ]);

        $patientWithoutProfile = User::factory()->create([
            'role' => 'patient',
            'is_active' => true,
            'email' => 'tanpa.profil@example.test',
            'password' => 'NoProfile123!',
        ]);

        // Website menolak pasien; ini bukan bug dan tidak diubah.
        $this->postJson('/api/auth/login', [
            'identifier' => $patientWithoutProfile->email,
            'password' => 'NoProfile123!',
            'client' => 'web',
        ])->assertForbidden();

        // Pasien tanpa profil tidak dapat mendaftar antrean.
        $this->actingAs($patientWithoutProfile)->postJson('/api/patient/queues', [
            'doctor_profile_id' => $doctor->id,
            'visit_date' => now()->toDateString(),
        ])->assertNotFound();
    }
}
