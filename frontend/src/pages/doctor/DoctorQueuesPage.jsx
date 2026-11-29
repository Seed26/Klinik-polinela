import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { ClipboardList, RefreshCw, Stethoscope } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'

const DoctorExaminationView = lazy(() => import('./DoctorExaminationView'))
import '../admin/admin.css'
import '../admin/queues-v2.css'

const emptyForm = {
  complaint: '',
  blood_pressure: '',
  body_temperature: '',
  body_weight: '',
  physical_examination: '',
  diagnosis: '',
  follow_up_notes: '',
  prescription_items: [],
}

function statusClass(status) {
  if (status === 'Selesai') return 'done'
  if (status === 'Diperiksa') return 'process'
  return 'waiting'
}

export default function DoctorQueuesPage({ onExamModeChange = () => {} }) {
  const [payload, setPayload] = useState(null)
  const [medicines, setMedicines] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [examQueue, setExamQueue] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [medicineSearch, setMedicineSearch] = useState('')
  const [pickerMedicine, setPickerMedicine] = useState('')
  const [pickerQuantity, setPickerQuantity] = useState(1)
  const [pickerDosage, setPickerDosage] = useState('')

  const load = useCallback(() => {
    api.get('/doctor/dashboard')
      .then(({ data }) => setPayload(data.data))
      .catch((err) => setError(err.response?.data?.message || 'Antrean belum dapat dimuat. Pastikan API berjalan.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
    api.get('/doctor/medicines/available')
      .then(({ data }) => setMedicines(data.data || []))
      .catch(() => setMedicines([]))
  }, [load])

  const callPatient = async (queue) => {
    try {
      await api.post(`/doctor/queues/${queue.id}/call`)
      toast.success(`Pasien ${queue.queue_number} dipanggil.`)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memanggil pasien.')
    }
  }

  const openExamination = (queue) => {
    setExamQueue(queue)
    setForm({ ...emptyForm, complaint: queue.complaint || '' })
    onExamModeChange(true)
  }

  const closeExamination = () => {
    if (saving) return
    setExamQueue(null)
    setForm(emptyForm)
    onExamModeChange(false)
  }

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }))

  const setPrescriptionItem = (index, field, value) => {
    setForm((current) => {
      const items = current.prescription_items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      )
      return { ...current, prescription_items: items }
    })
  }

  const removePrescriptionItem = (index) => {
    setForm((current) => ({
      ...current,
      prescription_items: current.prescription_items.filter((_, itemIndex) => itemIndex !== index),
    }))
  }

  const openMedicinePicker = () => {
    setMedicineSearch('')
    setPickerMedicine('')
    setPickerQuantity(1)
    setPickerDosage('')
    setPickerOpen(true)
  }

  const closeMedicinePicker = () => {
    setPickerOpen(false)
  }

  const addPickedMedicine = () => {
    if (!pickerMedicine) {
      toast.error('Pilih obat terlebih dahulu.')
      return
    }
    if (!pickerDosage.trim()) {
      toast.error('Aturan pakai wajib diisi.')
      return
    }
    if (Number(pickerQuantity) < 1) {
      toast.error('Jumlah obat minimal 1.')
      return
    }
    const selected = medicines.find((item) => item.id === Number(pickerMedicine))
    if (selected && Number(pickerQuantity) > Number(selected.stock)) {
      toast(`Stok ${selected.name} tersedia ${selected.stock}. Jumlah akan diverifikasi Admin saat penyerahan obat.`, { icon: '⚠️' })
    }
    setForm((current) => ({
      ...current,
      prescription_items: [
        ...current.prescription_items,
        { medicine_id: pickerMedicine, quantity: Number(pickerQuantity), dosage_instructions: pickerDosage },
      ],
    }))
    closeMedicinePicker()
  }

  const submitExamination = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const payloadRequest = {
        queue_id: examQueue.id,
        complaint: form.complaint,
        blood_pressure: form.blood_pressure || null,
        body_temperature: form.body_temperature || null,
        body_weight: form.body_weight || null,
        physical_examination: form.physical_examination,
        diagnosis: form.diagnosis,
        follow_up_notes: form.follow_up_notes || null,
        prescription_items: form.prescription_items.filter((item) => item.medicine_id),
      }
      await api.post('/doctor/examinations', payloadRequest)
      toast.success('Rekam medis berhasil disimpan.')
      setExamQueue(null)
      setForm(emptyForm)
      onExamModeChange(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rekam medis gagal disimpan.')
    } finally {
      setSaving(false)
    }
  }

  const queues = (payload?.queues || []).filter((queue) => queue.status !== 'Menunggu Konfirmasi')
  const stats = payload?.stats || {}

  return (
    <section>
      {examQueue ? (
        <Suspense fallback={<div className="empty-state">Memuat formulir pemeriksaan…</div>}>
          <DoctorExaminationView
            queue={examQueue}
            form={form}
            medicines={medicines}
            saving={saving}
            pickerOpen={pickerOpen}
            medicineSearch={medicineSearch}
            pickerMedicine={pickerMedicine}
            pickerQuantity={pickerQuantity}
            pickerDosage={pickerDosage}
            onClose={closeExamination}
            onFieldChange={setField}
            onPrescriptionItemChange={setPrescriptionItem}
            onRemovePrescriptionItem={removePrescriptionItem}
            onOpenMedicinePicker={openMedicinePicker}
            onCloseMedicinePicker={closeMedicinePicker}
            onMedicineSearchChange={setMedicineSearch}
            onPickerMedicineChange={setPickerMedicine}
            onPickerQuantityChange={setPickerQuantity}
            onPickerDosageChange={setPickerDosage}
            onAddPickedMedicine={addPickedMedicine}
            onSubmit={submitExamination}
          />
        </Suspense>
      ) : (
        <>
          <header className="page-header-v2">
            <div className="header-left">
              <h1>Antrian Saya</h1>
              <p>Kelola antrean pasien yang ditugaskan kepada Anda dan simpan hasil pemeriksaan.</p>
            </div>
            <button className="btn-download-v2" onClick={() => { setLoading(true); setError(''); load() }}>
              <RefreshCw size={16} /> Muat Ulang
            </button>
          </header>

          <div className="kpi-grid-v2">
            <article className="kpi-card-v2"><span className="kpi-label">Total Hari Ini</span><strong className="kpi-value">{stats.today_total ?? 0}</strong></article>
            <article className="kpi-card-v2"><span className="kpi-label">Menunggu</span><strong className="kpi-value">{stats.waiting ?? 0}</strong></article>
            <article className="kpi-card-v2"><span className="kpi-label">Diperiksa</span><strong className="kpi-value">{stats.processing ?? 0}</strong></article>
            <article className="kpi-card-v2"><span className="kpi-label">Selesai</span><strong className="kpi-value">{stats.completed ?? 0}</strong></article>
          </div>

          {error && <div className="alert-banner">{error}</div>}

          <div className="main-tabs-container-v2">
            <div className="tab-content-v2">
              <div className="table-header-v2">
                <h3>Antrean hari ini</h3>
                <span className="table-info">Menampilkan {queues.length} antrean</span>
              </div>

              {loading ? (
                <div className="empty-state">Memuat antrean…</div>
              ) : queues.length === 0 ? (
                <div className="empty-state">Belum ada antrean yang ditugaskan hari ini.</div>
              ) : (
                <div className="table-responsive-v2">
                  <table className="table-v2">
                    <thead>
                      <tr>
                        <th>NOMOR ANTREAN</th>
                        <th>PASIEN</th>
                        <th>KELUHAN</th>
                        <th>STATUS</th>
                        <th>AKSI</th>
                      </tr>
                    </thead>
                    <tbody>
                      {queues.map((queue) => (
                        <tr key={queue.id}>
                          <td><span className="queue-number-v2">{queue.queue_number}</span></td>
                          <td>
                            <div className="patient-cell-v2">
                              <div className="avatar-v2">{queue.patient_profile?.user?.name?.[0]?.toUpperCase() || 'P'}</div>
                              <div>
                                <strong className="patient-name-v2">{queue.patient_profile?.user?.name || 'Pasien'}</strong>
                                <span className="patient-meta-v2">{queue.patient_profile?.identifier_number || '-'}</span>
                              </div>
                            </div>
                          </td>
                          <td>{queue.complaint || '-'}</td>
                          <td><span className={`status-indicator-v2 ${statusClass(queue.status)}`}>{queue.status}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              {queue.status === 'Menunggu' && (
                                <button className="btn-status-v2" onClick={() => callPatient(queue)}>
                                  <Stethoscope size={14} /> Panggil
                                </button>
                              )}
                              {queue.status === 'Diperiksa' && (
                                <button className="btn-confirm-v2" onClick={() => openExamination(queue)}>
                                  <ClipboardList size={14} /> Periksa
                                </button>
                              )}
                              {queue.status === 'Selesai' && <span style={{ fontSize: '12px', color: '#64748b' }}>Selesai</span>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
