<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add the explicit confirmation stage without changing any existing row.
     */
    public function up(): void
    {
        if (DB::getDriverName() === 'sqlite') {
            Schema::table('antrean', function (Blueprint $table): void {
                $table->string('status')->default('Menunggu Konfirmasi')->change();
            });

            return;
        }

        DB::statement(
            'ALTER TABLE `antrean` MODIFY COLUMN `status` '
            ."ENUM('Menunggu Konfirmasi', 'Menunggu', 'Diperiksa', 'Selesai', 'Dibatalkan') "
            ."NOT NULL DEFAULT 'Menunggu Konfirmasi'"
        );
    }

    /**
     * Keep the added value to avoid destroying historical or pending rows.
     */
    public function down(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        DB::statement(
            'ALTER TABLE `antrean` MODIFY COLUMN `status` '
            ."ENUM('Menunggu Konfirmasi', 'Menunggu', 'Diperiksa', 'Selesai', 'Dibatalkan') "
            ."NOT NULL DEFAULT 'Menunggu'"
        );
    }
};
