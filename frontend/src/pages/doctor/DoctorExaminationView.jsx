import {
  Activity,
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  FileText,
  Hash,
  HeartPulse,
  Pill,
  Plus,
  Search,
  Stethoscope,
  UserRound,
  X,
} from 'lucide-react'
import './doctor-examination.css'

const identityRows = (queue) => [
  { label: 'Nomor antrean', value: queue.queue_number, icon: Hash },
  { label: 'Tanggal kunjungan', value: queue.visit_date || '-', icon: CalendarDays },
  { label: 'Identitas pasien', value: queue.patient_profile?.identifier_number || '-', icon: UserRound },
  {
    label: 'Program studi',
    value: queue.patient_profile?.study_program || '-',
    icon: ClipboardList,
  },
]

export default function DoctorExaminationView({
  queue,
  form,
  medicines,
  saving,
  pickerOpen,
  medicineSearch,
  pickerMedicine,
  pickerQuantity,
  pickerDosage,
  onClose,
  onFieldChange,
  onPrescriptionItemChange,
  onRemovePrescriptionItem,
  onOpenMedicinePicker,
  onCloseMedicinePicker,
  onMedicineSearchChange,
  onPickerMedicineChange,
  onPickerQuantityChange,
  onPickerDosageChange,
  onAddPickedMedicine,
  onSubmit,
}) {
  const patientName = queue.patient_profile?.user?.name || 'Pasien'

  return (
    <section className="doctor-exam-page">
      <header className="doctor-exam-header">
        <div className="doctor-exam-header-top">
          <button type="button" className="doctor-exam-back-btn" onClick={onClose} disabled={saving} aria-label="Kembali ke antrean" title="Kembali ke antrean">
            <ArrowLeft size={16} />
          </button>
          <div className="doctor-exam-title">
            <span className="doctor-exam-kicker"><Stethoscope size={14} /> PEMERIKSAAN PASIEN</span>
            <h1>Formulir Pemeriksaan</h1>
            <p>Lengkapi hasil anamnesis, pemeriksaan fisik, diagnosis, dan resep untuk antrean yang dipilih.</p>
          </div>
          <div className="doctor-exam-queue-chip">
            <strong>{queue.queue_number}</strong>
            <span className={`doctor-exam-status ${queue.status === 'Diperiksa' ? 'is-active' : ''}`}>{queue.status}</span>
          </div>
        </div>

        <div className="doctor-exam-identity">
          <div className="doctor-exam-avatar">{patientName[0]?.toUpperCase() || 'P'}</div>
          <div className="doctor-exam-identity-main">
            <span>Identitas Pasien &amp; Antrean</span>
            <strong>{patientName}</strong>
            <small>{queue.patient_profile?.civitas_type || 'Pasien'} · {queue.patient_profile?.study_program || 'Program studi tidak diisi'}</small>
          </div>
          <div className="doctor-exam-identity-grid">
            {identityRows(queue).map(({ label, value, icon: Icon }) => (
              <div key={label} className="doctor-exam-identity-item">
                <Icon size={15} />
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </div>
      </header>

      <form className="doctor-exam-layout" onSubmit={onSubmit}>
        <div className="doctor-exam-main">
          <section className="exam-card">
            <div className="exam-card-head">
              <div className="exam-card-icon blue"><ClipboardList size={18} /></div>
              <div>
                <h2>Anamnesis &amp; Keluhan Utama</h2>
                <p>Catat keluhan pasien dan informasi pendukung dari wawancara.</p>
              </div>
            </div>
            <label className="exam-field">
              <span className="exam-label">KELUHAN UTAMA *</span>
              <textarea
                required
                className="exam-textarea"
                value={form.complaint}
                onChange={(event) => onFieldChange('complaint', event.target.value)}
                placeholder="Contoh: Demam dan batuk sejak dua hari lalu"
              />
            </label>
          </section>

          <section className="exam-card">
            <div className="exam-card-head">
              <div className="exam-card-icon mint"><HeartPulse size={18} /></div>
              <div>
                <h2>Pemeriksaan Fisik</h2>
                <p>Isi data vital dan temuan pemeriksaan fisik.</p>
              </div>
            </div>
            <div className="exam-field-grid exam-field-grid-three">
              <label className="exam-field">
                <span className="exam-label">TEKANAN DARAH</span>
                <input
                  className="exam-input"
                  value={form.blood_pressure}
                  onChange={(event) => onFieldChange('blood_pressure', event.target.value)}
                  placeholder="120/80"
                />
              </label>
              <label className="exam-field">
                <span className="exam-label">SUHU (°C)</span>
                <input
                  className="exam-input"
                  value={form.body_temperature}
                  onChange={(event) => onFieldChange('body_temperature', event.target.value)}
                  placeholder="36.5"
                />
              </label>
              <label className="exam-field">
                <span className="exam-label">BERAT BADAN (kg)</span>
                <input
                  className="exam-input"
                  value={form.body_weight}
                  onChange={(event) => onFieldChange('body_weight', event.target.value)}
                  placeholder="60"
                />
              </label>
            </div>
            <label className="exam-field">
              <span className="exam-label">PEMERIKSAAN FISIK *</span>
              <textarea
                required
                className="exam-textarea"
                value={form.physical_examination}
                onChange={(event) => onFieldChange('physical_examination', event.target.value)}
                placeholder="Contoh: Konjungtiva hiperemis, paru vesikuler, Abdomen supel"
              />
            </label>
          </section>

          <section className="exam-card">
            <div className="exam-card-head">
              <div className="exam-card-icon violet"><FileText size={18} /></div>
              <div>
                <h2>Diagnosis</h2>
                <p>Tuliskan diagnosis yang ditetapkan dari hasil pemeriksaan.</p>
              </div>
            </div>
            <label className="exam-field">
              <span className="exam-label">DIAGNOSIS *</span>
              <input
                required
                className="exam-input"
                value={form.diagnosis}
                onChange={(event) => onFieldChange('diagnosis', event.target.value)}
                placeholder="Contoh: ISPA ringan"
              />
            </label>
          </section>

          <section className="exam-card">
            <div className="exam-card-head">
              <div className="exam-card-icon blue"><Pill size={18} /></div>
              <div>
                <h2>Resep Obat</h2>
                <p>Tambahkan obat beserta jumlah dan aturan pakai. Stok akan diverifikasi Admin saat penyerahan.</p>
              </div>
            </div>

            {form.prescription_items.length === 0 ? (
              <div className="exam-empty">Belum ada obat yang ditambahkan ke resep.</div>
            ) : (
              <div className="exam-prescription-list">
                {form.prescription_items.map((item, index) => (
                  <div className="exam-prescription-item" key={index}>
                    <div className="exam-prescription-head">
                      <strong>Obat {index + 1}</strong>
                      <button type="button" className="exam-remove" onClick={() => onRemovePrescriptionItem(index)} aria-label={`Hapus obat ${index + 1}`}>
                        <X size={16} />
                      </button>
                    </div>
                    <label className="exam-field">
                      <span className="exam-label">NAMA OBAT</span>
                      <select className="exam-select" value={item.medicine_id} onChange={(event) => onPrescriptionItemChange(index, 'medicine_id', event.target.value)}>
                        <option value="">Pilih obat</option>
                        {medicines.map((medicine) => (
                          <option key={medicine.id} value={medicine.id}>{medicine.name} (stok {medicine.stock})</option>
                        ))}
                      </select>
                    </label>
                    <div className="exam-field-grid exam-prescription-detail">
                      <label className="exam-field">
                        <span className="exam-label">JUMLAH</span>
                        <input
                          type="number"
                          min="1"
                          className="exam-input"
                          value={item.quantity}
                          onChange={(event) => onPrescriptionItemChange(index, 'quantity', event.target.value)}
                        />
                      </label>
                      <label className="exam-field">
                        <span className="exam-label">ATURAN PAKAI</span>
                        <input
                          className="exam-input"
                          value={item.dosage_instructions}
                          onChange={(event) => onPrescriptionItemChange(index, 'dosage_instructions', event.target.value)}
                          placeholder="Contoh: 3x1 setelah makan"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button type="button" className="exam-add-button" onClick={onOpenMedicinePicker}>
              <Plus size={16} /> Tambah Obat
            </button>
          </section>

          <section className="exam-card">
            <div className="exam-card-head">
              <div className="exam-card-icon mint"><ClipboardList size={18} /></div>
              <div>
                <h2>Catatan &amp; Saran</h2>
                <p>Rencana tindak lanjut, kontrol kembali, atau catatan lain untuk pasien.</p>
              </div>
            </div>
            <label className="exam-field">
              <span className="exam-label">CATATAN TINDAK LANJUT</span>
              <textarea
                className="exam-textarea"
                value={form.follow_up_notes}
                onChange={(event) => onFieldChange('follow_up_notes', event.target.value)}
                placeholder="Contoh: Kontrol kembali dalam 3 hari bila keluhan belum membaik"
              />
            </label>
          </section>
        </div>

        <aside className="doctor-exam-side">
          <div className="exam-card exam-summary-card">
            <h2>Ringkasan Pemeriksaan</h2>
            <dl className="exam-summary-list">
              <div><dt>Pasien</dt><dd>{patientName}</dd></div>
              <div><dt>Antrean</dt><dd>{queue.queue_number}</dd></div>
              <div><dt>Tanggal</dt><dd>{queue.visit_date || '-'}</dd></div>
              <div><dt>Obat dalam resep</dt><dd>{form.prescription_items.filter((item) => item.medicine_id).length} item</dd></div>
            </dl>
            <div className="exam-summary-note">
              <Pill size={15} />
              <span>Dokter menyusun resep. Admin mencatat obat yang diberikan dan melakukan pengurangan stok.</span>
            </div>
            <button type="submit" className="exam-submit" disabled={saving}>
              <Activity size={16} /> {saving ? 'Menyimpan…' : 'Selesaikan Pemeriksaan'}
            </button>
            <button type="button" className="exam-cancel" onClick={onClose} disabled={saving}>
              Batal
            </button>
          </div>
        </aside>
      </form>

      {pickerOpen && (
        <div className="exam-modal-backdrop" onClick={(event) => event.target === event.currentTarget && onCloseMedicinePicker()}>
          <section className="exam-modal" role="dialog" aria-modal="true" aria-label="Pilih Obat">
            <div className="exam-modal-head">
              <div className="exam-card-icon blue"><Pill size={19} /></div>
              <div>
                <h2>Pilih Obat</h2>
                <p>Cari obat, tentukan jumlah, dan isi aturan pakai.</p>
              </div>
              <button type="button" className="exam-modal-close" onClick={onCloseMedicinePicker} aria-label="Tutup"><X size={18} /></button>
            </div>

            <div className="exam-modal-body">
              <label className="exam-field">
                <span className="exam-label">CARI NAMA OBAT</span>
                <div className="exam-search">
                  <Search size={16} />
                  <input
                    autoFocus
                    className="exam-input"
                    value={medicineSearch}
                    onChange={(event) => onMedicineSearchChange(event.target.value)}
                    placeholder="Cari nama obat..."
                  />
                </div>
              </label>

              <div className="exam-medicine-list">
                {medicines
                  .filter((medicine) => medicine.name.toLowerCase().includes(medicineSearch.toLowerCase()))
                  .map((medicine) => (
                    <button
                      type="button"
                      key={medicine.id}
                      className={`exam-medicine-option ${pickerMedicine === String(medicine.id) ? 'is-selected' : ''}`}
                      onClick={() => onPickerMedicineChange(String(medicine.id))}
                    >
                      <span>
                        <strong>{medicine.name}</strong>
                        <small>{medicine.form}{medicine.dosage ? ` · ${medicine.dosage}` : ''}</small>
                      </span>
                      <span className="exam-stock-chip">Stok {medicine.stock}</span>
                    </button>
                  ))}
                {!medicines.filter((medicine) => medicine.name.toLowerCase().includes(medicineSearch.toLowerCase())).length && (
                  <div className="exam-empty">Tidak ada obat tersedia.</div>
                )}
              </div>

              <div className="exam-field-grid exam-modal-fields">
                <label className="exam-field">
                  <span className="exam-label">JUMLAH</span>
                  <input type="number" min="1" className="exam-input" value={pickerQuantity} onChange={(event) => onPickerQuantityChange(event.target.value)} />
                </label>
                <label className="exam-field">
                  <span className="exam-label">ATURAN PAKAI</span>
                  <input className="exam-input" value={pickerDosage} onChange={(event) => onPickerDosageChange(event.target.value)} placeholder="Contoh: 3x1 setelah makan" />
                </label>
              </div>
            </div>

            <div className="exam-modal-footer">
              <button type="button" className="exam-cancel" onClick={onCloseMedicinePicker}>Kembali ke Formulir</button>
              <button type="button" className="exam-submit" onClick={onAddPickedMedicine}>
                <Plus size={16} /> Tambah ke Resep
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
