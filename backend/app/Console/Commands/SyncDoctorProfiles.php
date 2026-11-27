<?php

namespace App\Console\Commands;

use App\Models\DoctorProfile;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

#[Signature('doctors:sync-profiles')]
#[Description('Sinkronisasi profil dokter untuk akun user ber-role doctor yang belum memiliki profil_dokter')]
class SyncDoctorProfiles extends Command
{
    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $created = 0;
        $skipped = 0;

        DB::transaction(function () use (&$created, &$skipped): void {
            $doctors = User::query()
                ->where('role', 'doctor')
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            foreach ($doctors as $doctor) {
                $existingProfile = DoctorProfile::query()
                    ->where('user_id', $doctor->id)
                    ->first();

                if ($existingProfile !== null) {
                    $skipped++;

                    continue;
                }

                $sipNumber = $this->generateUniqueSipNumber($doctor->id);

                DoctorProfile::create([
                    'user_id' => $doctor->id,
                    'sip_number' => $sipNumber,
                    'specialization' => 'Dokter Umum',
                    'clinic_type' => 'Poli Umum',
                    'bio' => null,
                ]);

                $created++;
            }
        });

        $this->info("Sinkronisasi profil dokter selesai: {$created} dibuat, {$skipped} sudah memiliki profil.");

        return self::SUCCESS;
    }

    /**
     * Generate unique placeholder SIP number for doctor users missing a profile.
     */
    private function generateUniqueSipNumber(int $userId): string
    {
        $base = 'SIP-SYNC-'.str_pad((string) $userId, 4, '0', STR_PAD_LEFT);
        $candidate = $base;
        $suffix = 1;

        while (DoctorProfile::query()->where('sip_number', $candidate)->exists()) {
            $candidate = $base.'-'.$suffix;
            $suffix++;
        }

        return $candidate;
    }
}
