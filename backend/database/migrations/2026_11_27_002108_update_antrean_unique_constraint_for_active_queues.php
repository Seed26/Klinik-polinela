<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('antrean', function (Blueprint $table): void {
            $table->unsignedTinyInteger('active_slot')
                ->nullable()
                ->storedAs("CASE WHEN status <> 'Dibatalkan' THEN 1 ELSE NULL END")
                ->after('status');

            $table->unique(['patient_profile_id', 'visit_date', 'active_slot'], 'antrean_active_patient_visit_unique');
        });

        Schema::table('antrean', function (Blueprint $table): void {
            $table->dropUnique('antrean_patient_profile_id_visit_date_unique');
        });
    }

    public function down(): void
    {
        Schema::table('antrean', function (Blueprint $table): void {
            $table->unique(['patient_profile_id', 'visit_date'], 'antrean_patient_profile_id_visit_date_unique');
        });

        Schema::table('antrean', function (Blueprint $table): void {
            $table->dropUnique('antrean_active_patient_visit_unique');
            $table->dropColumn('active_slot');
        });
    }
};
