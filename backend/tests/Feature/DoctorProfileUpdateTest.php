<?php

namespace Tests\Feature;

use App\Models\DoctorProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DoctorProfileUpdateTest extends TestCase
{
    use RefreshDatabase;

    public function test_doctor_can_update_own_profile_without_changing_account_credentials(): void
    {
        $doctorUser = User::factory()->create([
            'name' => 'dr. Lama',
            'email' => 'dokter.lama@example.test',
            'role' => 'doctor',
            'is_active' => true,
            'phone' => '0811000000',
            'password' => 'Rahasia123!',
        ]);
        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-LAMA-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
            'bio' => 'Biografi lama.',
        ]);

        $otherUser = User::factory()->create([
            'name' => 'dr. Lain',
            'email' => 'dokter.lain@example.test',
            'role' => 'doctor',
            'is_active' => true,
        ]);
        $otherProfile = DoctorProfile::create([
            'user_id' => $otherUser->id,
            'sip_number' => 'SIP-LAIN-002',
        ]);

        $response = $this->actingAs($doctorUser)->putJson('/api/auth/profile', [
            'name' => 'dr. Baru',
            'phone' => '0812999999',
            'sip_number' => 'SIP-BARU-001',
            'specialization' => 'Dokter Penyakit Dalam',
            'clinic_type' => 'Poli Penyakit Dalam',
            'bio' => 'Biografi baru.',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.name', 'dr. Baru')
            ->assertJsonPath('data.phone', '0812999999')
            ->assertJsonPath('data.photo_url', null)
            ->assertJsonPath('data.doctor_profile.sip_number', 'SIP-BARU-001')
            ->assertJsonPath('data.doctor_profile.specialization', 'Dokter Penyakit Dalam')
            ->assertJsonPath('data.doctor_profile.clinic_type', 'Poli Penyakit Dalam')
            ->assertJsonPath('data.doctor_profile.bio', 'Biografi baru.');

        $this->assertDatabaseHas('users', [
            'id' => $doctorUser->id,
            'name' => 'dr. Baru',
            'phone' => '0812999999',
            'email' => 'dokter.lama@example.test',
            'role' => 'doctor',
        ]);
        $this->assertTrue(Hash::check('Rahasia123!', $doctorUser->fresh()->password));
        $this->assertDatabaseHas('profil_dokter', [
            'id' => $doctor->id,
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-BARU-001',
            'specialization' => 'Dokter Penyakit Dalam',
            'clinic_type' => 'Poli Penyakit Dalam',
            'bio' => 'Biografi baru.',
        ]);

        $this->assertDatabaseHas('users', [
            'id' => $otherUser->id,
            'name' => 'dr. Lain',
            'email' => 'dokter.lain@example.test',
            'role' => 'doctor',
        ]);
        $this->assertDatabaseHas('profil_dokter', [
            'id' => $otherProfile->id,
            'sip_number' => 'SIP-LAIN-002',
        ]);
    }

    public function test_doctor_can_upload_and_replace_profile_photo(): void
    {
        Storage::fake('public');

        $doctorUser = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-FOTO-001',
        ]);

        $first = $this->actingAs($doctorUser)->put('/api/auth/profile', [
            'name' => $doctorUser->name,
            'sip_number' => 'SIP-FOTO-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
            'photo' => UploadedFile::fake()->image('foto-pertama.jpg', 200, 200),
        ]);

        $first->assertOk();
        $firstPath = $doctorUser->fresh()->photo;
        $this->assertNotNull($firstPath);
        $this->assertStringStartsWith('profile-photos/', $firstPath);
        Storage::disk('public')->assertExists($firstPath);
        $this->assertNotNull($first->json('data.photo_url'));
        $this->assertStringContainsString($firstPath, $first->json('data.photo_url'));

        $second = $this->actingAs($doctorUser)->put('/api/auth/profile', [
            'name' => $doctorUser->name,
            'sip_number' => 'SIP-FOTO-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
            'photo' => UploadedFile::fake()->image('foto-kedua.png', 200, 200),
        ]);

        $second->assertOk();
        $secondPath = $doctorUser->fresh()->photo;
        $this->assertNotSame($firstPath, $secondPath);
        Storage::disk('public')->assertExists($secondPath);
        Storage::disk('public')->assertMissing($firstPath);
        $this->assertSame('doctor', $doctorUser->fresh()->role);
    }

    public function test_browser_style_multipart_post_with_method_spoofing_uploads_photo(): void
    {
        Storage::fake('public');

        $doctorUser = User::factory()->create([
            'name' => 'dr. Spoof',
            'role' => 'doctor',
            'is_active' => true,
            'phone' => '0811111111',
        ]);
        DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-SPOOF-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
            'bio' => 'Bio lama',
        ]);

        $response = $this->actingAs($doctorUser)->post('/api/auth/profile', [
            '_method' => 'PUT',
            'name' => 'dr. Spoof Baru',
            'phone' => '0822222222',
            'sip_number' => 'SIP-SPOOF-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
            'bio' => 'Bio baru',
            'photo' => UploadedFile::fake()->image('foto-spoof.jpg', 200, 200),
        ]);

        $response->assertOk()
            ->assertJsonPath('data.name', 'dr. Spoof Baru')
            ->assertJsonPath('data.phone', '0822222222')
            ->assertJsonPath('data.doctor_profile.bio', 'Bio baru');

        $doctorUser->refresh();
        $this->assertNotNull($doctorUser->photo);
        $this->assertStringStartsWith('profile-photos/', $doctorUser->photo);
        Storage::disk('public')->assertExists($doctorUser->photo);
        $this->assertStringContainsString($doctorUser->photo, $response->json('data.photo_url'));

        $this->actingAs($doctorUser)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.photo_url', $response->json('data.photo_url'));
    }

    public function test_doctor_profile_photo_is_preserved_when_no_new_photo_is_selected(): void
    {
        Storage::fake('public');

        $doctorUser = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-FOTO-TETAP-001',
        ]);

        $first = $this->actingAs($doctorUser)->post('/api/auth/profile', [
            '_method' => 'PUT',
            'name' => $doctorUser->name,
            'sip_number' => 'SIP-FOTO-TETAP-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
            'photo' => UploadedFile::fake()->image('foto-tersimpan.jpg', 200, 200),
        ]);
        $first->assertOk();
        $savedPath = $doctorUser->fresh()->photo;
        $this->assertNotNull($savedPath);

        $this->actingAs($doctorUser)->putJson('/api/auth/profile', [
            'name' => 'dr. Tanpa Foto Baru',
            'sip_number' => 'SIP-FOTO-TETAP-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
            'bio' => 'Bio diperbarui',
        ])->assertOk()
            ->assertJsonPath('data.name', 'dr. Tanpa Foto Baru')
            ->assertJsonPath('data.doctor_profile.bio', 'Bio diperbarui');

        $this->assertSame($savedPath, $doctorUser->fresh()->photo);
        Storage::disk('public')->assertExists($savedPath);
    }

    public function test_profile_photo_validation_rejects_invalid_format_and_oversized_file(): void
    {
        Storage::fake('public');

        $doctorUser = User::factory()->create(['role' => 'doctor', 'is_active' => true]);
        DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-VALIDASI-001',
        ]);

        $base = [
            'name' => $doctorUser->name,
            'sip_number' => 'SIP-VALIDASI-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
        ];

        $this->actingAs($doctorUser)->withHeaders(['Accept' => 'application/json'])->put('/api/auth/profile', $base + [
            'photo' => UploadedFile::fake()->create('script.txt', 100, 'text/plain'),
        ])->assertStatus(422)->assertJsonValidationErrors('photo');

        $this->actingAs($doctorUser)->withHeaders(['Accept' => 'application/json'])->put('/api/auth/profile', $base + [
            'photo' => UploadedFile::fake()->image('terlalu-besar.jpg')->size(2049),
        ])->assertStatus(422)->assertJsonValidationErrors('photo');

        $this->assertNull($doctorUser->fresh()->photo);
    }

    public function test_doctor_cannot_update_another_account_through_profile_payload(): void
    {
        $doctorUser = User::factory()->create([
            'name' => 'dr. A',
            'email' => 'dokter.a@example.test',
            'role' => 'doctor',
            'is_active' => true,
            'password' => 'Rahasia123!',
        ]);
        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-A-001',
        ]);

        $otherUser = User::factory()->create([
            'name' => 'dr. B',
            'email' => 'dokter.b@example.test',
            'role' => 'doctor',
            'is_active' => true,
            'password' => 'Rahasia456!',
        ]);
        $otherProfile = DoctorProfile::create([
            'user_id' => $otherUser->id,
            'sip_number' => 'SIP-B-001',
        ]);

        $this->actingAs($doctorUser)->putJson('/api/auth/profile', [
            'user_id' => $otherUser->id,
            'doctor_profile_id' => $otherProfile->id,
            'role' => 'admin',
            'email' => 'dokter.a@example.test',
            'password' => 'PasswordBaru!',
            'name' => 'dr. A Update',
            'sip_number' => 'SIP-A-001',
            'specialization' => 'Dokter Umum',
            'clinic_type' => 'Poli Umum',
        ])->assertOk()->assertJsonPath('data.role', 'doctor');

        $this->assertDatabaseHas('users', [
            'id' => $doctorUser->id,
            'name' => 'dr. A Update',
            'email' => 'dokter.a@example.test',
            'role' => 'doctor',
        ]);
        $this->assertTrue(Hash::check('Rahasia123!', $doctorUser->fresh()->password));
        $this->assertDatabaseHas('profil_dokter', [
            'id' => $doctor->id,
            'user_id' => $doctorUser->id,
            'sip_number' => 'SIP-A-001',
        ]);

        $this->assertDatabaseHas('users', [
            'id' => $otherUser->id,
            'name' => 'dr. B',
            'email' => 'dokter.b@example.test',
            'role' => 'doctor',
        ]);
        $this->assertTrue(Hash::check('Rahasia456!', $otherUser->fresh()->password));
        $this->assertDatabaseHas('profil_dokter', [
            'id' => $otherProfile->id,
            'user_id' => $otherUser->id,
            'sip_number' => 'SIP-B-001',
        ]);
    }
}
