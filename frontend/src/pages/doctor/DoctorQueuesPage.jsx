import { useCallback, useEffect, useState } from 'react'
import { Activity, ClipboardList, Pill, Plus, RefreshCw, Stethoscope, X } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'
import '../admin/admin.css'
import '../admin/queues-v2.css'

const emptyForm = {
  complaint: '',
  blood_pressure: '',
  body_temperature: '',
  body_weight: '',
  physical_examination: '',
  diagnosis: '',
  action_treatment: '',
  follow_up_notes: '',
  prescription_items: [],
}

function statusClass(status) {
  if (status === 'Selesai') return 'done'
  if (status === 'Diperiksa') return 'process'
  return 'waiting'
}

export default function DoctorQueuesPage() {
  const [payload, setPayload] = useState(null)
  const [medicines, setMedicines] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [examQueue, setExamQueue] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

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
  }

  const closeExamination = () => {
    if (saving) return
    setExamQueue(null)
    setForm(emptyForm)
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

  const addPrescriptionItem = () => {
    setForm((current) => ({
      ...current,
      prescription_items: [...current.prescription_items, { medicine_id: '', quantity: 1, dosage_instructions: '' }],
    }))
  }

  const removePrescriptionItem = (index) => {
    setForm((current) => ({
      ...current,
      prescription_items: current.prescription_items.filter((_, itemIndex) => itemIndex !== index),
    }))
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
        action_treatment: form.action_treatment,
        follow_up_notes: form.follow_up_notes || null,
        prescription_items: form.prescription_items.filter((item) => item.medicine_id),
      }
      await api.post('/doctor/examinations', payloadRequest)
      toast.success('Rekam medis berhasil disimpan.')
      setExamQueue(null)
      setForm(emptyForm)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rekam medis gagal disimpan.')
    } finally {
      setSaving(false)
    }
  }

  const queues = payload?.queues || []
  const stats = payload?.stats || {}

  return (
    <section>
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

      {examQueue && (
        <div className="slide-over-backdrop" onClick={(event) => event.target.className === 'slide-over-backdrop' && closeExamination()}>
          <section className="slide-over-panel">
            <div className="slide-over-header">
              <div className="slide-over-title-area" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Stethoscope size={19} /></div>
                <div>
                  <h2>Periksa {examQueue.queue_number}</h2>
                  <p>{examQueue.patient_profile?.user?.name || 'Pasien'}</p>
                </div>
              </div>
              <button className="btn-close" onClick={closeExamination}><X size={18} /></button>
            </div>

            <form onSubmit={submitExamination} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="slide-over-body">
                <div className="form-section-title">Pemeriksaan</div>

                <label style={{ display: 'block', marginBottom: '14px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '8px' }}>KELUHAN *</span>
                  <textarea required value={form.complaint} onChange={(event) => setField('complaint', event.target.value)} style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC', minHeight: '70px' }} />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '14px' }}>
                  <label><span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '8px' }}>TEKANAN DARAH</span><input value={form.blood_pressure} onChange={(event) => setField('blood_pressure', event.target.value)} placeholder="120/80" style={{ width: '100%', height: '40px', padding: '0 12px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC' }} /></label>
                  <label><span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '8px' }}>SUHU (°C)</span><input value={form.body_temperature} onChange={(event) => setField('body_temperature', event.target.value)} placeholder="36.5" style={{ width: '100%', height: '40px', padding: '0 12px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC' }} /></label>
                  <label><span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '8px' }}>BERAT (kg)</span><input value={form.body_weight} onChange={(event) => setField('body_weight', event.target.value)} placeholder="60" style={{ width: '100%', height: '40px', padding: '0 12px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC' }} /></label>
                </div>

                <label style={{ display: 'block', marginBottom: '14px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '8px' }}>PEMERIKSAAN FISIK *</span>
                  <textarea required value={form.physical_examination} onChange={(event) => setField('physical_examination', event.target.value)} style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC', minHeight: '70px' }} />
                </label>

                <label style={{ display: 'block', marginBottom: '14px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '8px' }}>DIAGNOSIS *</span>
                  <input required value={form.diagnosis} onChange={(event) => setField('diagnosis', event.target.value)} style={{ width: '100%', height: '40px', padding: '0 14px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC' }} />
                </label>

                <label style={{ display: 'block', marginBottom: '14px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '8px' }}>TINDAKAN / PENGOBATAN *</span>
                  <textarea required value={form.action_treatment} onChange={(event) => setField('action_treatment', event.target.value)} style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC', minHeight: '70px' }} />
                </label>

                <label style={{ display: 'block', marginBottom: '14px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '8px' }}>CATATAN TINDAK LANJUT</span>
                  <textarea value={form.follow_up_notes} onChange={(event) => setField('follow_up_notes', event.target.value)} style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC', minHeight: '60px' }} />
                </label>

                <div className="form-section-title" style={{ justifyContent: 'flex-start', gap: '8px' }}>
                  <Pill size={14} /> RESEP OBAT
                </div>
                {form.prescription_items.map((item, index) => (
                  <div key={index} style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '10px', marginBottom: '10px', background: '#F8FAFC' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>Obat {index + 1}</span>
                      <button type="button" onClick={() => removePrescriptionItem(index)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#dc2626' }}><X size={15} /></button>
                    </div>
                    <select value={item.medicine_id} onChange={(event) => setPrescriptionItem(index, 'medicine_id', event.target.value)} style={{ width: '100%', height: '38px', padding: '0 10px', fontSize: '13px', border: '1px solid #E2E8F0', borderRadius: '8px', background: '#fff', marginBottom: '8px' }}>
                      <option value="">Pilih obat</option>
                      {medicines.map((medicine) => <option key={medicine.id} value={medicine.id}>{medicine.name} (stok {medicine.stock})</option>)}
                    </select>
                    <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '8px' }}>
                      <input type="number" min="1" value={item.quantity} onChange={(event) => setPrescriptionItem(index, 'quantity', event.target.value)} style={{ height: '38px', padding: '0 10px', fontSize: '13px', border: '1px solid #E2E8F0', borderRadius: '8px', background: '#fff' }} />
                      <input value={item.dosage_instructions} onChange={(event) => setPrescriptionItem(index, 'dosage_instructions', event.target.value)} placeholder="Aturan pakai" style={{ height: '38px', padding: '0 10px', fontSize: '13px', border: '1px solid #E2E8F0', borderRadius: '8px', background: '#fff' }} />
                    </div>
                  </div>
                ))}
                <button type="button" onClick={addPrescriptionItem} style={{ border: '1px dashed #94a3b8', background: '#fff', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', fontWeight: 600, color: '#475569', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Plus size={14} /> Tambah Obat
                </button>
              </div>

              <div className="slide-over-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-secondary" onClick={closeExamination} disabled={saving}>Batal</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  <Activity size={15} /> {saving ? 'Menyimpan…' : 'Simpan Rekam Medis'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}
