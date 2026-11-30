<?php

namespace Tests\Feature;

use App\Models\Medicine;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminMedicineTransactionTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_record_medicine_stock_in_and_out(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $medicine = Medicine::create([
            'name' => 'Obat Uji',
            'category' => 'Umum',
            'form' => 'Tablet',
            'stock' => 10,
            'min_stock_alert' => 2,
        ]);

        $this->actingAs($admin)->postJson('/api/admin/medicine-transactions', [
            'medicine_id' => $medicine->id,
            'type' => 'masuk',
            'quantity' => 5,
            'notes' => 'Stok masuk',
        ])->assertCreated()->assertJsonPath('data.stock_after', 15);

        $this->actingAs($admin)->postJson('/api/admin/medicine-transactions', [
            'medicine_id' => $medicine->id,
            'type' => 'keluar',
            'quantity' => 3,
            'notes' => 'Stok keluar',
        ])->assertCreated()->assertJsonPath('data.stock_after', 12);

        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 12]);
        $this->assertDatabaseCount('transaksi_obat', 2);
    }

    public function test_admin_cannot_record_stock_out_when_stock_is_insufficient(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $medicine = Medicine::create([
            'name' => 'Obat Stok Terbatas',
            'category' => 'Umum',
            'form' => 'Tablet',
            'stock' => 2,
            'min_stock_alert' => 1,
        ]);

        $this->actingAs($admin)->postJson('/api/admin/medicine-transactions', [
            'medicine_id' => $medicine->id,
            'type' => 'keluar',
            'quantity' => 3,
        ])->assertUnprocessable();

        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 2]);
        $this->assertDatabaseCount('transaksi_obat', 0);
    }

    public function test_admin_can_create_new_medicine_and_record_first_stock_in_atomically(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        $response = $this->actingAs($admin)->postJson('/api/admin/medicine-transactions', [
            'is_new' => true,
            'name' => 'Amoksisilin 250mg',
            'category' => 'Umum',
            'form' => 'Kapsul',
            'type' => 'masuk',
            'quantity' => 12,
            'notes' => 'Batch: BATCH-001 | Masuk: 2026-11-28 | EXP: 2027-11-28',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.stock_before', 0)
            ->assertJsonPath('data.stock_after', 12);

        $medicine = Medicine::where('name', 'Amoksisilin 250mg')->firstOrFail();
        $this->assertEquals(12, $medicine->stock);
        $this->assertEquals('Umum', $medicine->category);
        $this->assertEquals('Kapsul', $medicine->form);

        $this->assertDatabaseHas('transaksi_obat', [
            'medicine_id' => $medicine->id,
            'type' => 'masuk',
            'quantity' => 12,
            'stock_before' => 0,
            'stock_after' => 12,
        ]);
    }

    public function test_existing_medicine_is_reused_and_no_duplicate_is_created(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $medicine = Medicine::create([
            'name' => 'Paracetamol 500mg',
            'category' => 'Umum',
            'form' => 'Tablet',
            'stock' => 4,
            'min_stock_alert' => 2,
        ]);

        $this->actingAs($admin)->postJson('/api/admin/medicine-transactions', [
            'is_new' => true,
            'name' => '  paracetamol 500mg  ',
            'category' => 'Umum',
            'form' => 'Kapsul',
            'type' => 'masuk',
            'quantity' => 6,
        ])->assertCreated()
            ->assertJsonPath('data.medicine.id', $medicine->id)
            ->assertJsonPath('data.stock_after', 10);

        $this->assertEquals(1, Medicine::count());
        $this->assertDatabaseHas('obat', ['id' => $medicine->id, 'stock' => 10, 'form' => 'Tablet']);
        $this->assertDatabaseCount('transaksi_obat', 1);
    }

    public function test_new_medicine_transaction_fails_without_required_medicine_fields(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        $this->actingAs($admin)->postJson('/api/admin/medicine-transactions', [
            'is_new' => true,
            'name' => 'Obat Tanpa Kategori',
            'type' => 'masuk',
            'quantity' => 5,
        ])->assertUnprocessable();

        $this->assertEquals(0, Medicine::count());
        $this->assertDatabaseCount('transaksi_obat', 0);
    }

    public function test_non_admin_cannot_read_or_create_admin_medicine_transactions(): void
    {
        $doctor = User::factory()->create(['role' => 'doctor', 'is_active' => true]);

        $this->actingAs($doctor)
            ->getJson('/api/admin/medicine-transactions')
            ->assertForbidden();

        $this->actingAs($doctor)
            ->postJson('/api/admin/medicine-transactions', [])
            ->assertForbidden();
    }
}
