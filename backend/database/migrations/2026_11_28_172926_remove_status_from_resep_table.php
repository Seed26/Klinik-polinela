<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('resep', function (Blueprint $table) {
            $table->dropColumn('status');
        });
    }

    /**
     * Reverse the migrations.
     *
     * Data resep lama tidak dihapus; kolom status dikembalikan agar rollback
     * tidak merusak baris yang sudah ada.
     */
    public function down(): void
    {
        Schema::table('resep', function (Blueprint $table) {
            $table->enum('status', ['Menunggu Pengambilan', 'Selesai', 'Dibatalkan'])
                ->default('Menunggu Pengambilan')
                ->after('medical_record_id');
        });
    }
};
