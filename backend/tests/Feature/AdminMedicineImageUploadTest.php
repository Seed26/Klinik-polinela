<?php

namespace Tests\Feature;

use App\Models\Medicine;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminMedicineImageUploadTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->create(['role' => 'admin', 'is_active' => true]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function medicinePayload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Paracetamol 500mg',
            'category' => 'Umum',
            'form' => 'Tablet',
            'stock' => 10,
            'min_stock_alert' => 2,
            'description' => 'Obat demam',
            'dosage' => '1 tablet 3x sehari',
            'side_effects' => 'Mengantuk',
        ], $overrides);
    }

    public function test_admin_can_create_medicine_with_image(): void
    {
        Storage::fake('public');

        $response = $this->actingAs($this->admin())->post('/api/admin/medicines', $this->medicinePayload([
            'image' => UploadedFile::fake()->image('paracetamol.jpg', 200, 200),
        ]));

        $response->assertCreated()->assertJsonPath('success', true);

        $medicine = Medicine::findOrFail($response->json('data.id'));
        $this->assertMatchesRegularExpression('#^medicine-images/.+\.jpg$#', (string) $medicine->image_url);
        Storage::disk('public')->assertExists($medicine->image_url);
        $this->assertStringContainsString((string) $medicine->image_url, (string) $response->json('data.image_url'));
    }

    public function test_admin_can_create_medicine_without_image(): void
    {
        Storage::fake('public');

        $response = $this->actingAs($this->admin())->post('/api/admin/medicines', $this->medicinePayload());

        $response->assertCreated()->assertJsonPath('data.image_url', null);

        $medicine = Medicine::findOrFail($response->json('data.id'));
        $this->assertNull($medicine->image_url);
    }

    public function test_admin_can_replace_medicine_image_and_old_file_is_deleted(): void
    {
        Storage::fake('public');

        $createResponse = $this->actingAs($this->admin())->post('/api/admin/medicines', $this->medicinePayload([
            'image' => UploadedFile::fake()->image('obat-lama.jpg', 200, 200),
        ]));
        $createResponse->assertCreated();

        $medicine = Medicine::findOrFail($createResponse->json('data.id'));
        $oldPath = $medicine->image_url;
        Storage::disk('public')->assertExists($oldPath);

        $updateResponse = $this->actingAs($this->admin())->put("/api/admin/medicines/{$medicine->id}", $this->medicinePayload([
            'description' => 'Deskripsi diperbarui',
            'image' => UploadedFile::fake()->image('obat-baru.png', 200, 200),
        ]));

        $updateResponse->assertOk()->assertJsonPath('success', true);

        $medicine->refresh();
        $this->assertMatchesRegularExpression('#^medicine-images/.+\.png$#', (string) $medicine->image_url);
        $this->assertNotSame($oldPath, $medicine->image_url);
        Storage::disk('public')->assertExists($medicine->image_url);
        Storage::disk('public')->assertMissing($oldPath);
        $this->assertSame('Deskripsi diperbarui', $medicine->description);
    }

    public function test_medicine_image_is_kept_when_no_new_image_is_uploaded(): void
    {
        Storage::fake('public');

        $createResponse = $this->actingAs($this->admin())->post('/api/admin/medicines', $this->medicinePayload([
            'image' => UploadedFile::fake()->image('obat.jpg', 200, 200),
        ]));
        $medicine = Medicine::findOrFail($createResponse->json('data.id'));
        $oldPath = $medicine->image_url;

        $this->actingAs($this->admin())->putJson("/api/admin/medicines/{$medicine->id}", $this->medicinePayload([
            'description' => 'Tanpa ganti foto',
        ]))->assertOk();

        $medicine->refresh();
        $this->assertSame($oldPath, $medicine->image_url);
        Storage::disk('public')->assertExists($oldPath);
    }

    public function test_invalid_image_format_is_rejected(): void
    {
        Storage::fake('public');

        $this->actingAs($this->admin())->withHeaders(['Accept' => 'application/json'])->post('/api/admin/medicines', $this->medicinePayload([
            'image' => UploadedFile::fake()->create('catatan.txt', 10, 'text/plain'),
        ]))->assertUnprocessable()->assertJsonValidationErrors('image');

        $this->assertDatabaseCount('obat', 0);
    }

    public function test_image_larger_than_two_megabytes_is_rejected(): void
    {
        Storage::fake('public');

        $file = UploadedFile::fake()->image('besar.jpg', 200, 200)->size(2049);

        $this->actingAs($this->admin())->withHeaders(['Accept' => 'application/json'])->post('/api/admin/medicines', $this->medicinePayload([
            'image' => $file,
        ]))->assertUnprocessable()->assertJsonValidationErrors('image');

        $this->assertDatabaseCount('obat', 0);
    }

    public function test_medicine_image_url_is_returned_as_public_url(): void
    {
        Storage::fake('public');

        $createResponse = $this->actingAs($this->admin())->post('/api/admin/medicines', $this->medicinePayload([
            'image' => UploadedFile::fake()->image('obat.jpg', 200, 200),
        ]));
        $medicine = Medicine::findOrFail($createResponse->json('data.id'));
        $expectedUrl = Storage::disk('public')->url($medicine->image_url);

        $this->actingAs($this->admin())->getJson('/api/admin/medicines')
            ->assertOk()
            ->assertJsonPath('data.0.image_url', $expectedUrl);
    }

    public function test_legacy_base64_image_is_still_returned_as_is(): void
    {
        $base64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/wFJvZkAAAAASUVORK5CYII=';
        Medicine::create($this->medicinePayload(['image_url' => $base64]));

        $this->actingAs($this->admin())->getJson('/api/admin/medicines')
            ->assertOk()
            ->assertJsonPath('data.0.image_url', $base64);
    }

    public function test_stock_transaction_still_works_without_changing_image(): void
    {
        Storage::fake('public');

        $createResponse = $this->actingAs($this->admin())->post('/api/admin/medicines', $this->medicinePayload([
            'image' => UploadedFile::fake()->image('obat.jpg', 200, 200),
        ]));
        $medicine = Medicine::findOrFail($createResponse->json('data.id'));
        $imagePath = $medicine->image_url;

        $this->actingAs($this->admin())->postJson('/api/admin/medicine-transactions', [
            'medicine_id' => $medicine->id,
            'type' => 'masuk',
            'quantity' => 5,
            'notes' => 'Batch: BATCH-FOTO-001',
        ])->assertCreated()->assertJsonPath('data.stock_after', 15);

        $medicine->refresh();
        $this->assertSame($imagePath, $medicine->image_url);
        $this->assertSame(15, $medicine->stock);
        Storage::disk('public')->assertExists($imagePath);
        $this->assertDatabaseCount('transaksi_obat', 1);
    }
}
