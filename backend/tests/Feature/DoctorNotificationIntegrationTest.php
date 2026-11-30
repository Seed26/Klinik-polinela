<?php

namespace Tests\Feature;

use App\Models\DoctorProfile;
use App\Models\NotificationRecipient;
use App\Models\PatientProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DoctorNotificationIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $doctorA;

    private User $doctorB;

    private User $patient;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $this->doctorA = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        $this->doctorB = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        $this->patient = User::factory()->create(['role' => 'patient', 'is_active' => true]);

        foreach ([$this->doctorA, $this->doctorB] as $index => $doctor) {
            DoctorProfile::create([
                'user_id' => $doctor->id,
                'sip_number' => 'SIP-NOTIF-'.($index + 1),
                'specialization' => 'Dokter Umum',
                'clinic_type' => 'Poli Umum',
            ]);
        }

        PatientProfile::create([
            'user_id' => $this->patient->id,
            'identifier_number' => '20260001',
            'civitas_type' => 'mahasiswa',
        ]);
    }

    public function test_admin_broadcast_for_doctors_is_received_and_read_per_recipient(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/admin/notifications', [
            'category' => 'Pengumuman',
            'title' => 'Rapat Dokter',
            'message' => 'Rapat diadakan pukul 13.00 WIB.',
            'target_role' => 'doctor',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.title', 'Rapat Dokter')
            ->assertJsonPath('data.target_role', 'doctor');

        $notificationId = (int) $response->json('data.id');

        $this->assertDatabaseHas('notifikasi', [
            'id' => $notificationId,
            'title' => 'Rapat Dokter',
            'target_role' => 'doctor',
            'created_by_user_id' => $this->admin->id,
        ]);
        $this->assertDatabaseHas('penerima_notifikasi', [
            'notification_id' => $notificationId,
            'user_id' => $this->doctorA->id,
            'is_read' => false,
        ]);
        $this->assertDatabaseHas('penerima_notifikasi', [
            'notification_id' => $notificationId,
            'user_id' => $this->doctorB->id,
            'is_read' => false,
        ]);
        $this->assertDatabaseMissing('penerima_notifikasi', [
            'notification_id' => $notificationId,
            'user_id' => $this->patient->id,
        ]);

        $doctorAResponse = $this->actingAs($this->doctorA)->getJson('/api/doctor/notifications');
        $doctorAResponse->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('unread_count', 1)
            ->assertJsonPath('data.0.notification.title', 'Rapat Dokter')
            ->assertJsonPath('data.0.notification.message', 'Rapat diadakan pukul 13.00 WIB.')
            ->assertJsonPath('data.0.is_read', false);

        $this->actingAs($this->doctorB)->getJson('/api/doctor/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 1);

        $recipientA = (int) $doctorAResponse->json('data.0.id');
        $recipientB = (int) NotificationRecipient::where('notification_id', $notificationId)
            ->where('user_id', $this->doctorB->id)
            ->value('id');

        $this->actingAs($this->doctorA)
            ->patchJson("/api/doctor/notifications/{$recipientA}/read")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('penerima_notifikasi', [
            'id' => $recipientA,
            'is_read' => true,
        ]);
        $this->assertNotNull(NotificationRecipient::findOrFail($recipientA)->read_at);

        $this->actingAs($this->doctorA)->getJson('/api/doctor/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 0)
            ->assertJsonPath('data.0.is_read', true);

        $this->actingAs($this->doctorB)->getJson('/api/doctor/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 1)
            ->assertJsonPath('data.0.is_read', false);

        $this->actingAs($this->doctorA)
            ->patchJson("/api/doctor/notifications/{$recipientB}/read")
            ->assertNotFound();

        $this->assertDatabaseHas('penerima_notifikasi', [
            'id' => $recipientB,
            'is_read' => false,
        ]);
    }

    public function test_patient_target_is_hidden_from_doctor_and_all_target_reaches_both(): void
    {
        $this->actingAs($this->admin)->postJson('/api/admin/notifications', [
            'category' => 'Informasi Klinik',
            'title' => 'Untuk Pasien',
            'message' => 'Informasi khusus pasien.',
            'target_role' => 'patient',
        ])->assertCreated();

        $this->actingAs($this->doctorA)->getJson('/api/doctor/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 0)
            ->assertJsonCount(0, 'data');

        $this->actingAs($this->patient)->getJson('/api/patient/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.notification.title', 'Untuk Pasien');

        $this->actingAs($this->admin)->postJson('/api/admin/notifications', [
            'category' => 'Pengumuman',
            'title' => 'Untuk Semua',
            'message' => 'Informasi seluruh pengguna.',
            'target_role' => 'all',
        ])->assertCreated();

        $this->actingAs($this->doctorA)->getJson('/api/doctor/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 1)
            ->assertJsonPath('data.0.notification.title', 'Untuk Semua');

        $this->actingAs($this->patient)->getJson('/api/patient/notifications')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonFragment(['title' => 'Untuk Pasien'])
            ->assertJsonFragment(['title' => 'Untuk Semua']);

        $this->actingAs($this->patient)->getJson('/api/patient/dashboard')
            ->assertOk()
            ->assertJsonPath('data.unread_notifications_count', 2);
    }

    public function test_doctor_notification_routes_are_role_protected_and_validated(): void
    {
        $this->getJson('/api/doctor/notifications')->assertUnauthorized();
        $this->patchJson('/api/doctor/notifications/1/read')->assertUnauthorized();

        $this->actingAs($this->patient)->getJson('/api/doctor/notifications')->assertForbidden();
        $this->actingAs($this->patient)->patchJson('/api/doctor/notifications/1/read')->assertForbidden();

        $this->actingAs($this->doctorA)->patchJson('/api/doctor/notifications/bukan-angka/read')
            ->assertNotFound();

        $this->actingAs($this->doctorA)->getJson('/api/admin/notifications')->assertForbidden();
        $this->actingAs($this->doctorA)->getJson('/api/patient/notifications')->assertForbidden();
    }
}
