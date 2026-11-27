<?php

namespace Database\Seeders;

use App\Models\DoctorProfile;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * Hanya data dummy minimal untuk kebutuhan local development / testing.
     * JANGAN gunakan di lingkungan production.
     */
    public function run(): void
    {
        DB::transaction(function (): void {
            User::firstOrCreate(
                ['email' => 'admin.demo@example.test'],
                [
                    'name' => 'Admin Demo',
                    'password' => Hash::make('change-me-local'),
                    'role' => 'admin',
                    'is_active' => true,
                ]
            );

            $doctor = User::firstOrCreate(
                ['email' => 'doctor.demo@example.test'],
                [
                    'name' => 'Dokter Demo',
                    'password' => Hash::make('change-me-local'),
                    'role' => 'doctor',
                    'is_active' => true,
                ]
            );

            DoctorProfile::firstOrCreate(
                ['user_id' => $doctor->id],
                [
                    'sip_number' => 'SIP-DEMO-'.str_pad((string) $doctor->id, 4, '0', STR_PAD_LEFT),
                    'specialization' => 'Dokter Umum',
                    'clinic_type' => 'Poli Umum',
                ]
            );
        });
    }
}
