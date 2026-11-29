<?php

namespace Tests\Feature;

use App\Models\DoctorProfile;
use App\Models\Medicine;
use App\Models\PatientProfile;
use App\Models\Queue;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminQueueStatusTransitionTest extends TestCase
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
            'sip_number' => fake()->unique()->numerify('SIP-########'),
        ]);
        $this->patientUser = User::factory()->create(['role' => 'patient', 'is_active' => true]);
        $this->patient = PatientProfile::create([
            'user_id' => $this->patientUser->id,
            'identifier_number' => fake()->unique()->numerify('########'),
            'civitas_type' => 'mahasiswa',
        ]);
    }

    public function test_full_status_flow_follows_opi_b_and_leaves_only_admin_able_to_complete(): void
    {
        $medicine = $this->createMedicine('Paracetamol Uji', 10);

        // 1. Pasien mendaftar: menunggu konfirmasi, tanpa rekam medis maupun resep.
        $this->actingAs($this->patientUser)->postJson('/api/patient/queues', [
            'doctor_profile_id' => $this->doctor->id,
            'visit_date' => now()->toDateString(),
            'complaint' => 'Keluhan uji alur status',
        ])->assertCreated()
            ->assertJsonPath('data.status', 'Menunggu Konfirmasi');

        $queue = Queue::firstOrFail();
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Menunggu Konfirmasi']);
        $this->assertDatabaseCount('rekam_medis', 0);
        $this->assertDatabaseCount('resep', 0);
        $this->assertDatabaseCount('item_resep', 0);
        $this->assertDatabaseCount('transaksi_obat', 0);

        // 2. Antrean baru hanya masuk Permintaan, bukan Antrean Aktif.
        $this->actingAs($this->admin)
            ->getJson('/api/admin/queues?status='.rawurlencode('Menunggu Konfirmasi'))
            ->assertOk()
            ->assertJsonCount(1, 'data');
        $this->actingAs($this->admin)->getJson('/api/admin/queues?status=Menunggu')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        // 3. Dokter belum boleh memanggil sebelum konfirmasi Admin.
        $this->actingAs($this->doctorUser)->postJson("/api/doctor/queues/{$queue->id}/call")
            ->assertUnprocessable();
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Menunggu Konfirmasi']);

        // 4. Admin mengonfirmasi: berpindah ke Menunggu, bukan langsung Diperiksa.
        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/status", [
            'status' => 'Menunggu',
        ])->assertOk()
            ->assertJsonPath('data.status', 'Menunggu');
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Menunggu']);

        $this->actingAs($this->admin)
            ->getJson('/api/admin/queues?status='.rawurlencode('Menunggu Konfirmasi'))
            ->assertOk()
            ->assertJsonCount(0, 'data');
        $this->actingAs($this->admin)->getJson('/api/admin/queues?status=Menunggu')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        // 5. Pemanggilan dokter: menunggu menjadi diperiksa.
        $this->actingAs($this->doctorUser)->postJson("/api/doctor/queues/{$queue->id}/call")
            ->assertOk()
            ->assertJsonPath('data.status', 'Diperiksa');
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);

        // 6. Anamnesis/resep dokter baru bisa dilakukan setelah diperiksa, tanpa perubahan stok.
        $this->actingAs($this->doctorUser)->postJson('/api/doctor/examinations', [
            'queue_id' => $queue->id,
            'complaint' => 'Keluhan uji alur status',
            'physical_examination' => 'Pemeriksaan uji alur status',
            'diagnosis' => 'Diagnosis uji alur status',
            'action_treatment' => 'Tindakan uji alur status',
            'prescription_items' => [[
                'medicine_id' => $medicine->id,
                'quantity' => 3,
                'dosage_instructions' => '3x1 setelah makan',
            ]],
        ])->assertCreated();

        $this->assertDatabaseCount('rekam_medis', 1);
        $this->assertDatabaseCount('resep', 1);
        $this->assertDatabaseHas('item_resep', ['quantity' => 3, 'quantity_given' => null]);
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 10]);
        $this->assertDatabaseCount('transaksi_obat', 0);

        // 7. Admin adalah satu-satunya pihak yang menyelesaikan; Opsi B berlaku.
        $this->actingAs($this->doctorUser)->patchJson("/api/admin/queues/{$queue->id}/complete", [
            'items' => [[
                'prescription_item_id' => $this->firstItemId($queue),
                'quantity_given' => 2,
            ]],
        ])->assertForbidden();
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/complete", [
            'items' => [[
                'prescription_item_id' => $this->firstItemId($queue),
                'quantity_given' => 2,
            ]],
        ])->assertOk();

        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Selesai']);
        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 8]);
        $this->assertDatabaseHas('item_resep', ['quantity' => 3, 'quantity_given' => 2]);
        $this->assertDatabaseHas('transaksi_obat', [
            'medicine_id' => $medicine->id,
            'type' => 'keluar',
            'quantity' => 2,
            'stock_before' => 10,
            'stock_after' => 8,
            'reference_type' => 'antrean_selesai',
        ]);
        $this->assertDatabaseCount('transaksi_obat', 1);
    }

    public function test_confirmation_only_accepts_pending_to_waiting(): void
    {
        $queue = $this->createQueue($this->patient, $this->doctor, 'Menunggu Konfirmasi');

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/status", [
            'status' => 'Diperiksa',
        ])->assertUnprocessable();
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Menunggu Konfirmasi']);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/status", [
            'status' => 'Menunggu',
        ])->assertOk();
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Menunggu']);

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/status", [
            'status' => 'Menunggu',
        ])->assertUnprocessable();
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Menunggu']);
    }

    public function test_completed_queue_cannot_be_reopened_by_status_endpoint(): void
    {
        $queue = $this->createQueue($this->patient, $this->doctor, 'Selesai', now()->subDay()->toDateString());

        $this->actingAs($this->admin)->patchJson("/api/admin/queues/{$queue->id}/status", [
            'status' => 'Menunggu',
        ])->assertUnprocessable();
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Selesai']);
    }

    public function test_admin_and_doctor_calling_only_accepts_waiting(): void
    {
        $queue = $this->createQueue($this->patient, $this->doctor, 'Menunggu');

        $this->actingAs($this->admin)->postJson("/api/admin/queues/{$queue->id}/call")
            ->assertOk()
            ->assertJsonPath('data.status', 'Diperiksa');
        $this->actingAs($this->admin)->postJson("/api/admin/queues/{$queue->id}/call")
            ->assertUnprocessable();
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Diperiksa']);
    }

    public function test_doctor_examination_is_blocked_before_examining_status(): void
    {
        $pending = $this->createQueue($this->patient, $this->doctor, 'Menunggu Konfirmasi');

        $this->actingAs($this->doctorUser)->postJson('/api/doctor/examinations', [
            'queue_id' => $pending->id,
            'complaint' => 'Keluhan uji',
            'physical_examination' => 'Pemeriksaan uji',
            'diagnosis' => 'Diagnosis uji',
            'action_treatment' => 'Tindakan uji',
        ])->assertUnprocessable();

        $waiting = $this->createQueue($this->patient, $this->doctor, 'Menunggu', now()->addDay()->toDateString());

        $this->actingAs($this->doctorUser)->postJson('/api/doctor/examinations', [
            'queue_id' => $waiting->id,
            'complaint' => 'Keluhan uji',
            'physical_examination' => 'Pemeriksaan uji',
            'diagnosis' => 'Diagnosis uji',
            'action_treatment' => 'Tindakan uji',
        ])->assertUnprocessable();

        $this->assertDatabaseCount('rekam_medis', 0);
        $this->assertDatabaseHas('antrean', ['id' => $pending->id, 'status' => 'Menunggu Konfirmasi']);
        $this->assertDatabaseHas('antrean', ['id' => $waiting->id, 'status' => 'Menunggu']);
    }

    public function test_doctor_dashboard_does_not_expose_unconfirmed_queue(): void
    {
        $queue = $this->createQueue($this->patient, $this->doctor, 'Menunggu Konfirmasi');

        $this->actingAs($this->doctorUser)->getJson('/api/doctor/dashboard')
            ->assertOk()
            ->assertJsonPath('data.stats.today_total', 0)
            ->assertJsonCount(0, 'data.queues');

        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Menunggu Konfirmasi']);
    }

    public function test_dashboard_stats_separate_confirmation_and_waiting_queues(): void
    {
        $this->createQueue($this->patient, $this->doctor, 'Menunggu Konfirmasi');

        $otherUser = User::factory()->create(['role' => 'patient', 'is_active' => true]);
        $otherPatient = PatientProfile::create([
            'user_id' => $otherUser->id,
            'identifier_number' => fake()->unique()->numerify('########'),
            'civitas_type' => 'dosen',
        ]);
        $this->createQueue($otherPatient, $this->doctor, 'Menunggu');

        $this->actingAs($this->admin)->getJson('/api/admin/dashboard/stats')
            ->assertOk()
            ->assertJsonPath('data.stats.confirmation_queues', 1)
            ->assertJsonPath('data.stats.waiting_queues', 1);
    }

    public function test_reading_queue_list_does_not_alter_status(): void
    {
        $queue = $this->createQueue($this->patient, $this->doctor, 'Menunggu Konfirmasi');

        // GET queue list hanya membaca data; tidak mengubah status antrean.
        $this->actingAs($this->admin)->getJson('/api/admin/queues')->assertOk();
        $this->assertDatabaseHas('antrean', ['id' => $queue->id, 'status' => 'Menunggu Konfirmasi']);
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

    private function createQueue(
        PatientProfile $patient,
        DoctorProfile $doctor,
        string $status,
        ?string $visitDate = null
    ): Queue {
        return Queue::create([
            'queue_number' => 'A-'.fake()->unique()->numerify('###'),
            'patient_profile_id' => $patient->id,
            'doctor_profile_id' => $doctor->id,
            'visit_date' => $visitDate ?? now()->toDateString(),
            'status' => $status,
        ]);
    }

    private function firstItemId(Queue $queue): int
    {
        $recordId = DB::table('rekam_medis')->where('queue_id', $queue->id)->value('id');
        $prescriptionId = DB::table('resep')->where('medical_record_id', $recordId)->value('id');

        return (int) DB::table('item_resep')->where('prescription_id', $prescriptionId)->value('id');
    }
}
