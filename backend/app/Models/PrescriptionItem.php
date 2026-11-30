<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PrescriptionItem extends Model
{
    use HasFactory;

    protected $table = 'item_resep';

    protected $fillable = [
        'prescription_id',
        'medicine_id',
        'quantity',
        'quantity_given',
        'dosage_instructions',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'quantity_given' => 'integer',
    ];

    public function prescription()
    {
        return $this->belongsTo(Prescription::class);
    }

    public function medicine()
    {
        return $this->belongsTo(Medicine::class);
    }
}
