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
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminQueueCompletionDispenseTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $doctorUser;

    private DoctorProfile $doctor;

    private User $patientUser;

    private PatientProfile $patient;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $this->doctorUser = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        $this->doctor = DoctorProfile::create([
            'user_id' => $this->doctorUser->id,
            'sip_number' => 'SIP-DISPENSE-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
        ]);
        $this->patientUser = User::factory()->create(['role' => 'patient', 'is_active' => true]);
        $this->patient = PatientProfile::create([
            'user_id' => $this->patientUser->id,
            'identifier_number' => '20269901',
            'civitas_type' => 'mahasiswa',
        ]);
    }

    public function test_doctor_examination_stores_prescription_without_reducing_stock(): void
    {
        $medicine = $this->createMedicine('Paracetamol Uji', 10);
        $queue = $this->createExaminedQueue([$medicine]);

        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 10]);
        $this->assertDatabaseCount('transaksi_obat', 0);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);

        $prescription = $this->prescriptionFor($queue);
        $this->assertNotNull($prescription);
        $this->assertDatabaseHas('item_resep', [
            'prescription_id' => $prescription->id,
            'medicine_id' => $medicine->id,
            'quantity' => 3,
            'quantity_given' => null,
        ]);
    }

    public function test_admin_can_view_patient_prescription(): void
    {
        $medicine = $this->createMedicine('Amoxicillin Uji', 8);
        $this->createExaminedQueue([$medicine]);
        $prescription = $this->prescriptionFor(Queue::firstOrFail());

        $this->actingAs($this->admin)->getJson('/api/admin/prescriptions')
            ->assertOk()
            ->assertJsonPath('data.0.prescription_code', $prescription->prescription_code)
            ->assertJsonPath('data.0.medical_record.queue.patient_profile.user.name', $this->patientUser->name)
            ->assertJsonPath('data.0.medical_record.doctor_profile.user.name', $this->doctorUser->name)
            ->assertJsonPath('data.0.items.0.medicine.name', 'Amoxicillin Uji')
            ->assertJsonPath('data.0.items.0.quantity', 3);
    }

    public function test_admin_completion_deducts_actual_given_quantity_and_records_one_transaction(): void
    {
        $medicine = $this->createMedicine('Ibuprofen Uji', 10);
        $queue = $this->createExaminedQueue([$medicine]);
        $item = $this->firstItem($queue);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", [
            'items' => [[
                'prescription_item_id' => $item->id,
                'quantity_given' => 2,
            ]],
        ])->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 8]);
        $this->assertDatabaseHas('item_resep', [
            'id' => $item->id,
            'quantity' => 3,
            'quantity_given' => 2,
        ]);
        $this->assertDatabaseHas('transaksi_obat', [
            'medicine_id' => $medicine->id,
            'type' => 'keluar',
            'quantity' => 2,
            'stock_before' => 10,
            'stock_after' => 8,
            'reference_type' => 'antrean_selesai',
            'reference_id' => (string) $queue->id,
        ]);
        $this->assertDatabaseCount('transaksi_obat', 1);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Selesai']);
    }

    public function test_admin_completion_with_zero_quantity_stores_zero_without_stock_change_or_transaction(): void
    {
        $medicine = $this->createMedicine('Obat Tanpa Diberikan', 10);
        $queue = $this->createExaminedQueue([$medicine]);
        $item = $this->firstItem($queue);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", [
            'items' => [[
                'prescription_item_id' => $item->id,
                'quantity_given' => 0,
            ]],
        ])->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 10]);
        $this->assertDatabaseHas('item_resep', [
            'id' => $item->id,
            'quantity' => 3,
            'quantity_given' => 0,
        ]);
        $this->assertDatabaseCount('transaksi_obat', 0);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Selesai']);
    }

    public function test_repeated_queue_completion_does_not_deduct_stock_twice(): void
    {
        $medicine = $this->createMedicine('Paracetamol Uji', 10);
        $queue = $this->createExaminedQueue([$medicine]);
        $item = $this->firstItem($queue);

        $payload = ['items' => [[
            'prescription_item_id' => $item->id,
            'quantity_given' => 3,
        ]]];

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", $payload)
            ->assertOk();
        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", $payload)
            ->assertOk()
            ->assertJsonPath('message', 'Antrean sudah selesai. Tidak ada perubahan stok.');

        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 7]);
        $this->assertDatabaseCount('transaksi_obat', 1);
    }

    public function test_insufficient_stock_at_completion_rolls_back_all_changes(): void
    {
        $first = $this->createMedicine('Obat A', 5);
        $second = $this->createMedicine('Obat B', 5);
        $queue = $this->createExaminedQueue([$first, $second]);
        $items = $this->items($queue);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", [
            'items' => [
                ['prescription_item_id' => $items[0]->id, 'quantity_given' => 3],
                ['prescription_item_id' => $items[1]->id, 'quantity_given' => 6],
            ],
        ])->assertUnprocessable();

        $this->assertDatabaseHas('obat', ['id' => $first->id, 'stock' => 5]);
        $this->assertDatabaseHas('obat', ['id' => $second->id, 'stock' => 5]);
        $this->assertDatabaseCount('transaksi_obat', 0);
        $this->assertDatabaseHas('item_resep', ['id' => $items[0]->id, 'quantity_given' => null]);
        $this->assertDatabaseHas('item_resep', ['id' => $items[1]->id, 'quantity_given' => null]);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
    }

    public function test_completion_requires_quantity_for_every_prescription_item(): void
    {
        $first = $this->createMedicine('Obat A', 10);
        $second = $this->createMedicine('Obat B', 10);
        $queue = $this->createExaminedQueue([$first, $second]);
        $items = $this->items($queue);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", [
            'items' => [
                ['prescription_item_id' => $items[0]->id, 'quantity_given' => 2],
            ],
        ])->assertUnprocessable();

        $this->assertDatabaseHas('obat', ['id' => $first->id, 'stock' => 10]);
        $this->assertDatabaseHas('obat', ['id' => $second->id, 'stock' => 10]);
        $this->assertDatabaseCount('transaksi_obat', 0);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
    }

    public function test_admin_cannot_give_more_than_prescribed_quantity(): void
    {
        $medicine = $this->createMedicine('Paracetamol Uji', 10);
        $queue = $this->createExaminedQueue([$medicine]);
        $item = $this->firstItem($queue);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", [
            'items' => [[
                'prescription_item_id' => $item->id,
                'quantity_given' => 4,
            ]],
        ])->assertUnprocessable()
            ->assertJsonPath('errors.items.0', 'Jumlah yang diberikan untuk Paracetamol Uji tidak boleh melebihi jumlah resep (3).');

        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 10]);
        $this->assertDatabaseHas('item_resep', [
            'id' => $item->id,
            'quantity' => 3,
            'quantity_given' => null,
        ]);
        $this->assertDatabaseCount('transaksi_obat', 0);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
    }

    public function test_doctor_cannot_complete_queue(): void
    {
        $medicine = $this->createMedicine('Paracetamol Uji', 10);
        $queue = $this->createExaminedQueue([$medicine]);
        $item = $this->firstItem($queue);

        $this->actingAs($this->doctorUser)->patchJson("/api/admin/queues/{$queue->id}/complete", [
            'items' => [[
                'prescription_item_id' => $item->id,
                'quantity_given' => 3,
            ]],
        ])->assertForbidden();

        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 10]);
        $this->assertDatabaseCount('transaksi_obat', 0);
    }

    public function test_medical_record_and_prescription_survive_completion(): void
    {
        $medicine = $this->createMedicine('Paracetamol Uji', 10);
        $queue = $this->createExaminedQueue([$medicine]);
        $item = $this->firstItem($queue);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", [
            'items' => [[
                'prescription_item_id' => $item->id,
                'quantity_given' => 3,
            ]],
        ])->assertOk();

        $this->assertDatabaseHas('rekam_medis', [
            'queue_id' => $queue->id,
            'patient_profile_id' => $this->patient->id,
            'doctor_profile_id' => $this->doctor->id,
            'diagnosis' => 'Diagnosis uji farmasi',
        ]);
        $this->assertDatabaseHas('resep', [
            'id' => $item->prescription_id,
            'prescription_code' => $this->prescriptionFor($queue)->prescription_code,
        ]);
    }

    public function test_patient_can_still_view_prescription_after_completion(): void
    {
        $medicine = $this->createMedicine('Paracetamol Uji', 10);
        $queue = $this->createExaminedQueue([$medicine]);
        $item = $this->firstItem($queue);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", [
            'items' => [[
                'prescription_item_id' => $item->id,
                'quantity_given' => 3,
            ]],
        ])->assertOk();

        $this->actingAs($this->patientUser)->getJson('/api/patient/medical-records')
            ->assertOk()
            ->assertJsonPath('data.0.prescription.items.0.quantity', 3)
            ->assertJsonPath('data.0.prescription.items.0.quantity_given', 3);
    }

    public function test_queue_without_prescription_can_be_completed_without_stock_change(): void
    {
        $medicine = $this->createMedicine('Obat Cadangan', 10);
        $queue = Queue::create([
            'queue_number' => 'B-001',
            'patient_profile_id' => $this->patient->id,
            'doctor_profile_id' => $this->doctor->id,
            'visit_date' => now()->toDateString(),
            'status' => 'Diperiksa',
        ]);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", [])
            ->assertOk();

        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 10]);
        $this->assertDatabaseCount('transaksi_obat', 0);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Selesai']);
    }

    private function createMedicine(string $name, int $stock): Medicine
    {
        return Medicine::create([
            'name' => $name,
            'category' => 'Uji',
            'form' => 'Tablet',
            'stock' => $stock,
            'min_stock_alert' => 1,
        ]);
    }

    /**
     * @param  array<int, Medicine>  $medicines
     */
    private function createExaminedQueue(array $medicines): Queue
    {
        $queue = Queue::create([
            'queue_number' => 'A-'.fake()->unique()->numerify('###'),
            'patient_profile_id' => $this->patient->id,
            'doctor_profile_id' => $this->doctor->id,
            'visit_date' => now()->toDateString(),
            'status' => 'Diperiksa',
        ]);

        $items = array_map(fn (Medicine $medicine): array => [
            'medicine_id' => $medicine->id,
            'quantity' => 3,
            'dosage_instructions' => '3x1 setelah makan',
        ], $medicines);

        $this->actingAs($this->doctorUser)->postJson('/api/doctor/examinations', [
            'queue_id' => $queue->id,
            'complaint' => 'Keluhan uji farmasi',
            'physical_examination' => 'Pemeriksaan uji farmasi',
            'diagnosis' => 'Diagnosis uji farmasi',
            'action_treatment' => 'Tindakan uji farmasi',
            'prescription_items' => $items,
        ])->assertCreated();

        return $queue;
    }

    private function prescriptionFor(Queue $queue): ?Prescription
    {
        $record = MedicalRecord::where('queue_id', $queue->id)->firstOrFail();

        return Prescription::where('medical_record_id', $record->id)->first();
    }

    private function items(Queue $queue): Collection
    {
        return PrescriptionItem::where('prescription_id', $this->prescriptionFor($queue)->id)->get();
    }

    private function firstItem(Queue $queue): PrescriptionItem
    {
        return $this->items($queue)->first();
    }
}
