<?php

namespace Tests\Feature;

use App\Models\DoctorProfile;
use App\Models\MedicalRecord;
use App\Models\Medicine;
use App\Models\PatientProfile;
use App\Models\Prescription;
use App\Models\PrescriptionItem;
use App\Models\Queue;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DoctorWorkflowSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_doctor_can_call_an_assigned_waiting_queue(): void
    {
        $doctor = $this->createDoctor();
        $patient = $this->createPatient();
        $queue = $this->createQueue($patient, $doctor, 'Menunggu');

        $this->actingAs($doctor->user)->postJson("/api/doctor/queues/{$queue->id}/call")
            ->assertOk()
            ->assertJsonPath('data.status', 'Diperiksa');

        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
    }

    public function test_doctor_can_examine_an_assigned_queue_and_queue_stays_under_examination(): void
    {
        $doctor = $this->createDoctor();
        $patient = $this->createPatient();
        $queue = $this->createQueue($patient, $doctor, 'Diperiksa');

        $response = $this->actingAs($doctor->user)->postJson('/api/doctor/examinations', [
            'queue_id' => $queue->id,
            'complaint' => 'Keluhan uji integrasi fiktif',
            'blood_pressure' => '120/80',
            'body_temperature' => '36.5',
            'body_weight' => '60',
            'physical_examination' => 'Pemeriksaan uji fiktif',
            'diagnosis' => 'Diagnosis uji fiktif',
            'action_treatment' => 'Tindakan uji fiktif',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.queue_id', $queue->id)
            ->assertJsonPath('data.patient_profile_id', $patient->id);

        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
        $this->assertDatabaseHas('rekam_medis', [
            'queue_id' => $queue->id,
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'diagnosis' => 'Diagnosis uji fiktif',
        ]);
    }

    public function test_doctor_can_save_examination_without_action_treatment_and_keep_other_fields(): void
    {
        $doctor = $this->createDoctor();
        $patient = $this->createPatient();
        $queue = $this->createQueue($patient, $doctor, 'Diperiksa');
        $medicine = Medicine::create([
            'name' => 'Paracetamol Uji Tanpa Tindakan',
            'category' => 'Uji',
            'form' => 'Tablet',
            'stock' => 10,
            'min_stock_alert' => 1,
        ]);

        $response = $this->actingAs($doctor->user)->postJson('/api/doctor/examinations', [
            'queue_id' => $queue->id,
            'complaint' => 'Keluhan uji tanpa tindakan',
            'blood_pressure' => '120/80',
            'body_temperature' => '37.1',
            'body_weight' => '55',
            'physical_examination' => 'Pemeriksaan uji tanpa tindakan',
            'diagnosis' => 'Diagnosis uji tanpa tindakan',
            'follow_up_notes' => 'Kontrol kembali dalam 3 hari',
            'prescription_items' => [[
                'medicine_id' => $medicine->id,
                'quantity' => 2,
                'dosage_instructions' => '2x1 setelah makan',
            ]],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.queue_id', $queue->id)
            ->assertJsonPath('data.follow_up_notes', 'Kontrol kembali dalam 3 hari');

        $recordId = MedicalRecord::where('queue_id', $queue->id)->value('id');

        $this->assertDatabaseHas('rekam_medis', [
            'queue_id' => $queue->id,
            'complaint' => 'Keluhan uji tanpa tindakan',
            'physical_examination' => 'Pemeriksaan uji tanpa tindakan',
            'diagnosis' => 'Diagnosis uji tanpa tindakan',
            'action_treatment' => '',
            'follow_up_notes' => 'Kontrol kembali dalam 3 hari',
        ]);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
        $this->assertDatabaseHas('resep', ['medical_record_id' => $recordId]);
        $this->assertDatabaseHas('item_resep', [
            'quantity' => 2,
            'dosage_instructions' => '2x1 setelah makan',
            'quantity_given' => null,
        ]);
        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 10]);
        $this->assertDatabaseCount('transaksi_obat', 0);
    }

    public function test_examination_validation_failure_does_not_create_a_record_or_finish_queue(): void
    {
        $doctor = $this->createDoctor();
        $patient = $this->createPatient();
        $queue = $this->createQueue($patient, $doctor, 'Diperiksa');

        $this->actingAs($doctor->user)->postJson('/api/doctor/examinations', [
            'queue_id' => $queue->id,
            'complaint' => 'Keluhan uji fiktif',
            'physical_examination' => 'Pemeriksaan uji fiktif',
        ])->assertUnprocessable();

        $this->assertDatabaseCount('rekam_medis', 0);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
    }

    public function test_doctor_cannot_call_another_doctors_queue_or_view_their_patient_history(): void
    {
        $doctor = $this->createDoctor();
        $otherDoctor = $this->createDoctor();
        $patient = $this->createPatient();
        $queue = $this->createQueue($patient, $otherDoctor, 'Menunggu');

        $this->actingAs($doctor->user)->postJson("/api/doctor/queues/{$queue->id}/call")
            ->assertNotFound();

        $this->actingAs($doctor->user)->getJson("/api/doctor/patient-history/{$patient->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Menunggu']);
    }

    public function test_doctor_can_issue_prescription_without_changing_stock(): void
    {
        $doctor = $this->createDoctor();
        $patient = $this->createPatient();
        $queue = $this->createQueue($patient, $doctor, 'Diperiksa');
        $medicineId = DB::table('obat')->insertGetId([
            'name' => 'Obat resep uji',
            'category' => 'Uji',
            'form' => 'Tablet',
            'stock' => 5,
            'min_stock_alert' => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->actingAs($doctor->user)->postJson('/api/doctor/examinations', [
            'queue_id' => $queue->id,
            'complaint' => 'Keluhan uji fiktif',
            'physical_examination' => 'Pemeriksaan uji fiktif',
            'diagnosis' => 'Diagnosis uji fiktif',
            'action_treatment' => 'Tindakan uji fiktif',
            'prescription_items' => [[
                'medicine_id' => $medicineId,
                'quantity' => 2,
                'dosage_instructions' => '1x sehari untuk keperluan tes',
            ]],
        ])->assertCreated()
            ->assertJsonPath('data.prescription.items.0.quantity', 2);

        $this->assertDatabaseHas('obat', ['id' => $medicineId, 'stock' => 5]);
        $this->assertDatabaseCount('transaksi_obat', 0);
        $this->assertDatabaseHas('item_resep', [
            'medicine_id' => $medicineId,
            'quantity' => 2,
            'quantity_given' => null,
        ]);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
    }

    public function test_non_doctor_cannot_call_queues_or_submit_examinations(): void
    {
        $patientUser = User::factory()->create(['role' => 'patient', 'is_active' => true]);

        $this->actingAs($patientUser)
            ->getJson('/api/doctor/dashboard')
            ->assertForbidden();

        $this->actingAs($patientUser)
            ->postJson('/api/doctor/examinations', [])
            ->assertForbidden();

        $this->actingAs($patientUser)
            ->getJson('/api/doctor/records')
            ->assertForbidden();

        $adminUser = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        $this->actingAs($adminUser)
            ->getJson('/api/doctor/records')
            ->assertForbidden();
    }

    public function test_doctor_can_list_only_own_medical_records(): void
    {
        $doctor = $this->createDoctor();
        $otherDoctor = $this->createDoctor();
        $patient = $this->createPatient();
        $otherPatient = $this->createPatient();
        $queue = $this->createQueue($patient, $doctor, 'Selesai');
        $otherQueue = $this->createQueue($otherPatient, $otherDoctor, 'Selesai');

        $ownRecord = MedicalRecord::create([
            'queue_id' => $queue->id,
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'record_date' => now()->toDateString(),
            'complaint' => 'Keluhan rekam medis dokter sendiri',
            'physical_examination' => 'Pemeriksaan fiktif',
            'diagnosis' => 'Diagnosis fiktif',
            'action_treatment' => 'Tindakan fiktif',
        ]);

        $otherRecord = MedicalRecord::create([
            'queue_id' => $otherQueue->id,
            'patient_profile_id' => $otherPatient->id,
            'doctor_profile_id' => $otherDoctor->id,
            'record_date' => now()->toDateString(),
            'complaint' => 'Keluhan rekam medis dokter lain',
            'physical_examination' => 'Pemeriksaan fiktif',
            'diagnosis' => 'Diagnosis rahasia dokter lain',
            'action_treatment' => 'Tindakan fiktif',
        ]);

        $response = $this->actingAs($doctor->user)->getJson('/api/doctor/records');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownRecord->id)
            ->assertJsonPath('data.0.complaint', 'Keluhan rekam medis dokter sendiri')
            ->assertJsonPath('data.0.queue.patient_profile.user.name', $patient->user->name)
            ->assertJsonMissingPath('data.1')
            ->assertJsonMissing(['diagnosis' => 'Diagnosis rahasia dokter lain']);
    }

    public function test_doctor_can_prescribe_even_when_current_stock_is_insufficient(): void
    {
        $doctor = $this->createDoctor();
        $patient = $this->createPatient();
        $queue = $this->createQueue($patient, $doctor, 'Diperiksa');
        $medicineId = DB::table('obat')->insertGetId([
            'name' => 'Obat uji fiktif',
            'category' => 'Uji',
            'form' => 'Tablet',
            'stock' => 1,
            'min_stock_alert' => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->actingAs($doctor->user)->postJson('/api/doctor/examinations', [
            'queue_id' => $queue->id,
            'complaint' => 'Keluhan uji fiktif',
            'physical_examination' => 'Pemeriksaan uji fiktif',
            'diagnosis' => 'Diagnosis uji fiktif',
            'action_treatment' => 'Tindakan uji fiktif',
            'prescription_items' => [[
                'medicine_id' => $medicineId,
                'quantity' => 2,
                'dosage_instructions' => '1x sehari untuk keperluan tes',
            ]],
        ])->assertCreated();

        $this->assertDatabaseCount('rekam_medis', 1);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
        $this->assertDatabaseHas('obat', ['id' => $medicineId, 'stock' => 1]);
        $this->assertDatabaseHas('item_resep', ['medicine_id' => $medicineId, 'quantity' => 2]);
        $this->assertDatabaseCount('transaksi_obat', 0);
    }

    public function test_doctor_only_sees_own_records_when_two_doctors_treated_same_patient(): void
    {
        $doctorA = $this->createDoctor();
        $doctorB = $this->createDoctor();
        $patient = $this->createPatient();

        $queueA = $this->createQueue($patient, $doctorA, 'Selesai');
        $queueB = $this->createQueue($patient, $doctorB, 'Selesai', now()->subDay()->toDateString());

        $recordA = $this->createRecord($queueA, $patient, $doctorA, 'Diagnosis dokter A');
        $this->createRecord($queueB, $patient, $doctorB, 'Diagnosis rahasia dokter B');

        $this->actingAs($doctorA->user)->getJson("/api/doctor/patient-history/{$patient->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $recordA->id)
            ->assertJsonPath('data.0.diagnosis', 'Diagnosis dokter A')
            ->assertJsonMissing(['diagnosis' => 'Diagnosis rahasia dokter B'])
            ->assertJsonMissing(['name' => $doctorB->user->name]);

        $this->actingAs($doctorB->user)->getJson("/api/doctor/patient-history/{$patient->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.diagnosis', 'Diagnosis rahasia dokter B')
            ->assertJsonMissing(['diagnosis' => 'Diagnosis dokter A']);
    }

    public function test_doctor_with_assigned_queue_but_no_record_sees_empty_history(): void
    {
        $doctorA = $this->createDoctor();
        $doctorB = $this->createDoctor();
        $patient = $this->createPatient();

        $this->createQueue($patient, $doctorA, 'Diperiksa');
        $queueB = $this->createQueue($patient, $doctorB, 'Selesai', now()->subDay()->toDateString());
        $this->createRecord($queueB, $patient, $doctorB, 'Diagnosis rahasia dokter B');

        $this->actingAs($doctorA->user)->getJson("/api/doctor/patient-history/{$patient->id}")
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonMissing(['diagnosis' => 'Diagnosis rahasia dokter B']);
    }

    public function test_patient_history_response_does_not_leak_other_doctors_prescription(): void
    {
        $doctorA = $this->createDoctor();
        $doctorB = $this->createDoctor();
        $patient = $this->createPatient();

        $queueA = $this->createQueue($patient, $doctorA, 'Selesai');
        $queueB = $this->createQueue($patient, $doctorB, 'Selesai', now()->subDay()->toDateString());

        $recordA = $this->createRecord($queueA, $patient, $doctorA, 'Diagnosis dokter A');
        $recordB = $this->createRecord($queueB, $patient, $doctorB, 'Diagnosis dokter B');

        $medicineA = DB::table('obat')->insertGetId([
            'name' => 'Obat dokter A',
            'category' => 'Uji',
            'form' => 'Tablet',
            'stock' => 5,
            'min_stock_alert' => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $medicineB = DB::table('obat')->insertGetId([
            'name' => 'Obat rahasia dokter B',
            'category' => 'Uji',
            'form' => 'Tablet',
            'stock' => 5,
            'min_stock_alert' => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $prescriptionA = Prescription::create([
            'prescription_code' => 'RX-A-TEST',
            'medical_record_id' => $recordA->id,
        ]);
        $prescriptionB = Prescription::create([
            'prescription_code' => 'RX-B-TEST',
            'medical_record_id' => $recordB->id,
        ]);

        PrescriptionItem::create([
            'prescription_id' => $prescriptionA->id,
            'medicine_id' => $medicineA,
            'quantity' => 1,
            'dosage_instructions' => 'Dosis dokter A',
        ]);
        PrescriptionItem::create([
            'prescription_id' => $prescriptionB->id,
            'medicine_id' => $medicineB,
            'quantity' => 1,
            'dosage_instructions' => 'Dosis rahasia dokter B',
        ]);

        $this->actingAs($doctorA->user)->getJson("/api/doctor/patient-history/{$patient->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.prescription.items.0.dosage_instructions', 'Dosis dokter A')
            ->assertJsonMissing(['dosage_instructions' => 'Dosis rahasia dokter B'])
            ->assertJsonMissing(['name' => 'Obat rahasia dokter B']);
    }

    public function test_patient_can_still_view_all_own_records_from_both_doctors(): void
    {
        $doctorA = $this->createDoctor();
        $doctorB = $this->createDoctor();
        $patient = $this->createPatient();

        $queueA = $this->createQueue($patient, $doctorA, 'Selesai');
        $queueB = $this->createQueue($patient, $doctorB, 'Selesai', now()->subDay()->toDateString());

        $this->createRecord($queueA, $patient, $doctorA, 'Diagnosis dokter A');
        $this->createRecord($queueB, $patient, $doctorB, 'Diagnosis dokter B');

        $this->actingAs($patient->user)->getJson('/api/patient/medical-records')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonFragment(['diagnosis' => 'Diagnosis dokter A'])
            ->assertJsonFragment(['diagnosis' => 'Diagnosis dokter B']);
    }

    public function test_no_doctor_endpoint_accepts_medical_record_id(): void
    {
        $doctor = $this->createDoctor();

        $this->actingAs($doctor->user)->getJson('/api/doctor/records/1')
            ->assertNotFound();
    }

    private function createDoctor(): DoctorProfile
    {
        $user = User::factory()->create(['role' => 'doctor', 'is_active' => true]);

        return DoctorProfile::create([
            'user_id' => $user->id,
            'sip_number' => fake()->unique()->numerify('SIP-########'),
        ]);
    }

    private function createPatient(): PatientProfile
    {
        $user = User::factory()->create(['role' => 'patient']);

        return PatientProfile::create([
            'user_id' => $user->id,
            'identifier_number' => fake()->unique()->numerify('########'),
            'civitas_type' => 'mahasiswa',
        ]);
    }

    private function createQueue(PatientProfile $patient, DoctorProfile $doctor, string $status, ?string $visitDate = null): Queue
    {
        return Queue::create([
            'queue_number' => 'A-'.fake()->unique()->numerify('###'),
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'visit_date' => $visitDate ?? now()->toDateString(),
            'status' => $status,
        ]);
    }

    private function createRecord(Queue $queue, PatientProfile $patient, DoctorProfile $doctor, string $diagnosis): MedicalRecord
    {
        return MedicalRecord::create([
            'queue_id' => $queue->id,
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'record_date' => now()->toDateString(),
            'complaint' => 'Keluhan uji otorisasi',
            'physical_examination' => 'Pemeriksaan uji otorisasi',
            'diagnosis' => $diagnosis,
            'action_treatment' => 'Tindakan uji otorisasi',
        ]);
    }
}
