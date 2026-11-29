<?php

namespace Tests\Feature;

use App\Models\DoctorProfile;
use App\Models\NotificationRecipient;
use App\Models\PatientProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PatientNotificationAuditTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $patientA;

    private User $patientB;

    private User $doctor;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $this->patientA = User::factory()->create(['role' => 'patient', 'is_active' => true]);
        $this->patientB = User::factory()->create(['role' => 'patient', 'is_active' => true]);
        $this->doctor = User::factory()->create(['role' => 'doctor', 'is_active' => true]);

        PatientProfile::create([
            'user_id' => $this->patientA->id,
            'identifier_number' => '20260011',
            'civitas_type' => 'mahasiswa',
        ]);
        PatientProfile::create([
            'user_id' => $this->patientB->id,
            'identifier_number' => '20260012',
            'civitas_type' => 'dosen',
        ]);
        DoctorProfile::create([
            'user_id' => $this->doctor->id,
            'sip_number' => 'SIP-AUDIT-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
        ]);
    }

    public function test_admin_patient_notification_reaches_patient_with_individual_read_status(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/admin/notifications', [
            'category' => 'Informasi Klinik',
            'title' => 'Jadwal Libur',
            'message' => 'Klinik libur pada tanggal 25 Desember.',
            'target_role' => 'patient',
        ]);

        $response->assertCreated()->assertJsonPath('data.target_role', 'patient');

        $notificationId = (int) $response->json('data.id');

        $this->assertDatabaseHas('penerima_notifikasi', [
            'notification_id' => $notificationId,
            'user_id' => $this->patientA->id,
            'is_read' => false,
        ]);
        $this->assertDatabaseHas('penerima_notifikasi', [
            'notification_id' => $notificationId,
            'user_id' => $this->patientB->id,
            'is_read' => false,
        ]);
        $this->assertDatabaseMissing('penerima_notifikasi', [
            'notification_id' => $notificationId,
            'user_id' => $this->doctor->id,
        ]);

        $patientAResponse = $this->actingAs($this->patientA)->getJson('/api/patient/notifications');
        $patientAResponse->assertOk()
            ->assertJsonPath('data.0.notification.title', 'Jadwal Libur')
            ->assertJsonPath('data.0.is_read', false);

        $this->actingAs($this->patientA)->getJson('/api/patient/dashboard')
            ->assertOk()
            ->assertJsonPath('data.unread_notifications_count', 1);

        $recipientA = (int) $patientAResponse->json('data.0.id');
        $recipientB = (int) NotificationRecipient::where('notification_id', $notificationId)
            ->where('user_id', $this->patientB->id)
            ->value('id');

        $this->actingAs($this->patientA)
            ->patchJson("/api/patient/notifications/{$recipientA}/read")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->actingAs($this->patientA)->getJson('/api/patient/dashboard')
            ->assertOk()
            ->assertJsonPath('data.unread_notifications_count', 0);

        $this->actingAs($this->patientB)->getJson('/api/patient/dashboard')
            ->assertOk()
            ->assertJsonPath('data.unread_notifications_count', 1);

        $this->actingAs($this->patientA)
            ->patchJson("/api/patient/notifications/{$recipientB}/read")
            ->assertNotFound();

        $this->assertDatabaseHas('penerima_notifikasi', [
            'id' => $recipientB,
            'is_read' => false,
        ]);

        $this->actingAs($this->doctor)->getJson('/api/doctor/notifications')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('unread_count', 0);
    }

    public function test_admin_all_target_notification_reaches_patient_and_doctor(): void
    {
        $this->actingAs($this->admin)->postJson('/api/admin/notifications', [
            'category' => 'Pengumuman',
            'title' => 'Pengumuman Bersama',
            'message' => 'Informasi untuk seluruh civitas.',
            'target_role' => 'all',
        ])->assertCreated();

        $this->actingAs($this->patientA)->getJson('/api/patient/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.notification.title', 'Pengumuman Bersama');

        $this->actingAs($this->doctor)->getJson('/api/doctor/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.notification.title', 'Pengumuman Bersama')
            ->assertJsonPath('unread_count', 1);
    }
}
