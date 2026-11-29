<?php

namespace Tests\Feature;

use App\Models\DoctorProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class StaffLoginAndRoleIsolationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $doctor;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'name' => 'Admin Portal',
            'role' => 'admin',
            'is_active' => true,
            'password' => Hash::make('StaffPass123!'),
        ]);

        $this->doctor = User::factory()->create([
            'name' => 'Dokter Portal',
            'role' => 'doctor',
            'is_active' => true,
            'password' => Hash::make('StaffPass123!'),
        ]);

        DoctorProfile::create([
            'user_id' => $this->doctor->id,
            'sip_number' => 'SIP-LOGIN-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
        ]);
    }

    public function test_admin_can_login_manually_with_web_client(): void
    {
        $this->postJson('/api/auth/login', [
            'identifier' => $this->admin->email,
            'password' => 'StaffPass123!',
            'client' => 'web',
        ])->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.role', 'admin')
            ->assertJsonStructure(['data' => ['token', 'user' => ['id', 'name', 'email', 'role']]]);
    }

    public function test_doctor_can_login_manually_with_web_client(): void
    {
        $this->postJson('/api/auth/login', [
            'identifier' => $this->doctor->email,
            'password' => 'StaffPass123!',
            'client' => 'web',
        ])->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.role', 'doctor')
            ->assertJsonStructure(['data' => ['token', 'user' => ['id', 'name', 'email', 'role']]]);
    }

    public function test_wrong_credentials_are_rejected(): void
    {
        $this->postJson('/api/auth/login', [
            'identifier' => $this->admin->email,
            'password' => 'kata-sandi-salah',
            'client' => 'web',
        ])->assertUnauthorized()->assertJsonPath('success', false);

        $this->postJson('/api/auth/login', [
            'identifier' => 'tidak.ada@example.test',
            'password' => 'StaffPass123!',
            'client' => 'web',
        ])->assertUnauthorized()->assertJsonPath('success', false);
    }

    public function test_patient_account_cannot_use_web_portal(): void
    {
        $patient = User::factory()->create([
            'role' => 'patient',
            'is_active' => true,
            'password' => Hash::make('StaffPass123!'),
        ]);

        $this->postJson('/api/auth/login', [
            'identifier' => $patient->email,
            'password' => 'StaffPass123!',
            'client' => 'web',
        ])->assertForbidden()->assertJsonPath('success', false);
    }

    public function test_inactive_staff_account_cannot_login(): void
    {
        $inactive = User::factory()->create([
            'role' => 'admin',
            'is_active' => false,
            'password' => Hash::make('StaffPass123!'),
        ]);

        $this->postJson('/api/auth/login', [
            'identifier' => $inactive->email,
            'password' => 'StaffPass123!',
            'client' => 'web',
        ])->assertForbidden()->assertJsonPath('success', false);
    }

    public function test_admin_and_doctor_cannot_access_each_others_api_routes(): void
    {
        $this->actingAs($this->admin)->getJson('/api/admin/dashboard/stats')->assertOk();
        $this->actingAs($this->doctor)->getJson('/api/doctor/dashboard')->assertOk();

        $this->actingAs($this->admin)->getJson('/api/doctor/dashboard')->assertForbidden();
        $this->actingAs($this->admin)->getJson('/api/doctor/notifications')->assertForbidden();
        $this->actingAs($this->admin)->getJson('/api/doctor/records')->assertForbidden();

        $this->actingAs($this->doctor)->getJson('/api/admin/dashboard/stats')->assertForbidden();
        $this->actingAs($this->doctor)->getJson('/api/admin/notifications')->assertForbidden();
        $this->actingAs($this->doctor)->postJson('/api/admin/notifications', [])->assertForbidden();
    }
}
