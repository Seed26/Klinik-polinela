import { useCallback, useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Pill, RefreshCw } from 'lucide-react'
import api from '../../services/api'
import '../admin/admin.css'
import '../admin/queues-v2.css'

function formatDate(value) {
  if (!value) return '-'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(new Date(value))
}

export default function DoctorRecordsPage() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(null)

  const load = useCallback(() => {
    api.get('/doctor/records')
      .then(({ data }) => setRecords(data.data || []))
      .catch((err) => setError(err.response?.data?.message || 'Riwayat pemeriksaan belum dapat dimuat.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <section>
      <header className="page-header-v2">
        <div className="header-left">
          <h1>Riwayat Pemeriksaan</h1>
          <p>Riwayat rekam medis yang Anda buat, beserta resep obat yang diberikan.</p>
        </div>
        <button className="btn-download-v2" onClick={() => { setLoading(true); setError(''); load() }}>
          <RefreshCw size={16} /> Muat Ulang
        </button>
      </header>

      <div className="main-tabs-container-v2">
        <div className="tab-content-v2">
          <div className="table-header-v2">
            <h3>Riwayat pemeriksaan</h3>
            <span className="table-info">Menampilkan {records.length} rekam medis</span>
          </div>

          {error && <div className="alert-banner">{error}</div>}

          {loading ? (
            <div className="empty-state">Memuat riwayat…</div>
          ) : records.length === 0 ? (
            <div className="empty-state">Belum ada rekam medis yang Anda buat.</div>
          ) : (
            <div className="table-responsive-v2">
              <table className="table-v2">
                <thead>
                  <tr>
                    <th>TANGGAL</th>
                    <th>PASIEN</th>
                    <th>NOMOR ANTREAN</th>
                    <th>DIAGNOSIS</th>
                    <th>RESEP</th>
                    <th>DETAIL</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => {
                    const isExpanded = expanded === record.id
                    const items = record.prescription?.items || []
                    return [
                      <tr key={record.id}>
                        <td>{formatDate(record.record_date)}</td>
                        <td>
                          <div className="patient-cell-v2">
                            <div className="avatar-v2">{record.queue?.patient_profile?.user?.name?.[0]?.toUpperCase() || 'P'}</div>
                            <div>
                              <strong className="patient-name-v2">{record.queue?.patient_profile?.user?.name || 'Pasien'}</strong>
                              <span className="patient-meta-v2">{record.queue?.patient_profile?.identifier_number || '-'}</span>
                            </div>
                          </div>
                        </td>
                        <td><span className="queue-number-v2">{record.queue?.queue_number || '-'}</span></td>
                        <td>{record.diagnosis}</td>
                        <td>{items.length > 0 ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Pill size={13} /> {items.length} obat</span> : '-'}</td>
                        <td>
                          <button className="btn-status-v2" onClick={() => setExpanded(isExpanded ? null : record.id)}>
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {isExpanded ? 'Tutup' : 'Lihat'}
                          </button>
                        </td>
                      </tr>,
                      isExpanded && (
                        <tr key={`${record.id}-detail`}>
                          <td colSpan="6" style={{ background: '#F8FAFC', padding: '16px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                              <div><strong style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Keluhan</strong><p style={{ margin: '4px 0 0', fontSize: '13px' }}>{record.complaint || '-'}</p></div>
                              <div><strong style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Pemeriksaan Fisik</strong><p style={{ margin: '4px 0 0', fontSize: '13px' }}>{record.physical_examination || '-'}</p></div>
                              <div><strong style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Tindakan</strong><p style={{ margin: '4px 0 0', fontSize: '13px' }}>{record.action_treatment || '-'}</p></div>
                              <div><strong style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Tanda Vital</strong><p style={{ margin: '4px 0 0', fontSize: '13px' }}>{[record.blood_pressure && `TD ${record.blood_pressure}`, record.body_temperature && `Suhu ${record.body_temperature}°C`, record.body_weight && `BB ${record.body_weight}kg`].filter(Boolean).join(' · ') || '-'}</p></div>
                              <div><strong style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Tindak Lanjut</strong><p style={{ margin: '4px 0 0', fontSize: '13px' }}>{record.follow_up_notes || '-'}</p></div>
                              <div><strong style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Resep</strong>{items.length > 0 ? <ul style={{ margin: '4px 0 0', paddingLeft: '18px', fontSize: '13px' }}>{items.map((item) => <li key={item.id}>{item.medicine?.name || 'Obat'} — {item.quantity} ({item.dosage_instructions})</li>)}</ul> : <p style={{ margin: '4px 0 0', fontSize: '13px' }}>Tidak ada resep</p>}</div>
                            </div>
                          </td>
                        </tr>
                      ),
                    ]
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
