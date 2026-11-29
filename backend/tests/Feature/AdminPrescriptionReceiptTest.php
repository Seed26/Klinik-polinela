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
use Tests\TestCase;

class AdminPrescriptionReceiptTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_incoming_prescriptions_with_patient_doctor_and_items(): void
    {
        $doctorUser = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => fake()->unique()->numerify('SIP-########'),
        ]);

        $patientUser = User::factory()->create(['role' => 'patient', 'is_active' => true]);
        $patient = PatientProfile::create([
            'user_id' => $patientUser->id,
            'identifier_number' => fake()->unique()->numerify('########'),
            'civitas_type' => 'mahasiswa',
        ]);

        $queue = Queue::create([
            'queue_number' => 'RX-TEST-001',
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'visit_date' => now()->toDateString(),
            'status' => 'Selesai',
        ]);

        $record = MedicalRecord::create([
            'queue_id' => $queue->id,
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'record_date' => now()->toDateString(),
            'complaint' => 'Demam',
            'blood_pressure' => '120/80',
            'body_temperature' => '38.0',
            'body_weight' => '55',
            'physical_examination' => 'Pemeriksaan fisik uji',
            'diagnosis' => 'Demam uji',
            'action_treatment' => 'Tindakan uji',
        ]);

        $prescription = Prescription::create([
            'prescription_code' => 'RX-TEST-001',
            'medical_record_id' => $record->id,
        ]);

        $medicine = Medicine::create([
            'name' => 'Paracetamol',
            'category' => 'Obat Bebas',
            'form' => 'Tablet',
            'stock' => 20,
            'min_stock_alert' => 5,
        ]);

        PrescriptionItem::create([
            'prescription_id' => $prescription->id,
            'medicine_id' => $medicine->id,
            'quantity' => 3,
            'dosage_instructions' => '3x1 setelah makan',
        ]);

        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        $this->actingAs($admin)->getJson('/api/admin/prescriptions')
            ->assertOk()
            ->assertJsonPath('data.0.prescription_code', 'RX-TEST-001')
            ->assertJsonPath('data.0.medical_record.queue.patient_profile.user.name', $patientUser->name)
            ->assertJsonPath('data.0.medical_record.doctor_profile.user.name', $doctorUser->name)
            ->assertJsonPath('data.0.items.0.medicine.name', 'Paracetamol')
            ->assertJsonPath('data.0.items.0.dosage_instructions', '3x1 setelah makan');
    }

    public function test_non_admin_cannot_view_incoming_prescriptions(): void
    {
        $doctor = User::factory()->create(['role' => 'doctor', 'is_active' => true]);

        $this->actingAs($doctor)->getJson('/api/admin/prescriptions')
            ->assertForbidden();
    }
}
