import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, AlertCircle, BarChart2, Bell, CalendarDays, Calendar, Camera, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Clock3, ClipboardList, Download, Edit, FileText, History, Info, ListOrdered, MapPin, PackagePlus, Pencil, Pill, Plus, PlusCircle, QrCode, RefreshCw, Search, Send, Stethoscope, Trash2, TrendingUp, Upload, User, Users, Volume2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'
import { getJakartaDateParts, getJakartaDateString, getJakartaMonthString } from '../../utils/dateUtils'
import './admin.css'
import './schedule.css'
import './queues-v2.css'
import './figma-redesign.css'
import './admin-dashboard-colors.css'
import clinicLogo from '../../assets/clinic-admin-logo.png'

function SlideOver({ title, sub, onClose, children, footer }) {
  return (
    <div className="slide-over-backdrop" onClick={(e) => e.target.className === 'slide-over-backdrop' && onClose()}>
      <section className="slide-over-panel">
        <div className="slide-over-header">
          <div className="slide-over-title-area" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><PackagePlus size={19} /></div>
            <div><h2>{title}</h2>
            <p>{sub}</p></div>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Tutup"><X size={20} /></button>
        </div>
        <div className="slide-over-body">{children}</div>
        <div className="slide-over-footer">{footer}</div>
      </section>
    </div>
  )
}


function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading-row admin-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  )
}

function StatTile({ icon: Icon, label, value, tone = 'blue', detail }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}>
        <Icon size={19} />
      </div>
      <div className="metric-label">{label}</div>
      <strong className="metric-value">{value ?? '—'}</strong>
      <span className="metric-detail">{detail}</span>
    </article>
  )
}

function useAdminData(endpoint, fallback = [], options = {}) {
  const { clearOnError = false } = options
  const [data, setData] = useState(fallback)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async (params) => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get(endpoint, { params })
      setData(response.data.data ?? fallback)
    } catch (requestError) {
      // Saat gagal, data lama tidak boleh disajikan seolah-olah data terbaru.
      if (clearOnError) setData(fallback)
      setError(requestError.response?.data?.message || 'Data gagal dimuat. Periksa koneksi server.')
    } finally {
      setLoading(false)
    }
  }, [endpoint, clearOnError])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { data, setData, loading, error, refresh }
}

function Alert({ children, type = 'error' }) {
  return children ? <div className={`alert-banner admin-alert ${type}`}>{children}</div> : null
}

function Modal({ title, onClose, children }) {
  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="admin-modal" role="dialog" aria-modal="true" aria-label={title}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2>{title}</h2>
          <button className="btn-close" onClick={onClose} aria-label="Tutup"><X size={19} /></button>
        </header>
        {children}
      </section>
    </div>
  )
}

function Pagination({ page, pageCount, onChange }) {
  if (pageCount <= 1) return null
  return (
    <div className="admin-pagination">
      <span>Halaman {page} dari {pageCount}</span>
      <div>
        <button disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Halaman sebelumnya">
          <ChevronLeft size={17} />
        </button>
        <button disabled={page >= pageCount} onClick={() => onChange(page + 1)} aria-label="Halaman berikutnya">
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  )
}

export function AdminDashboardPage() {
  const { data, loading, error, refresh } = useAdminData('/admin/dashboard/stats', {}, { clearOnError: true })
  const stats = data?.stats || {}
  const queues = data?.latest_queues || []
  const medicines = data?.medicines || []

  const hasError = Boolean(error)
  const isReady = !loading && !hasError
  const statValue = (key) => (isReady ? (stats[key] ?? 0) : '—')
  const statUnit = (label) => (loading ? 'Memuat…' : hasError ? 'Tidak tersedia' : label)
  const statNote = (label) => (isReady ? label : loading ? 'Memuat data…' : 'Data tidak tersedia')

  useEffect(() => {
    const timer = setInterval(() => { refresh() }, 15000)
    return () => clearInterval(timer)
  }, [refresh])

  return (
    <>
      {/* 3. Hero Welcome Banner */}
      <div className="hero-welcome-banner admin-dashboard-scope">
        <div className="hero-welcome-left">
          <span className="hero-welcome-badge"><i />WELCOME BACK</span>
          <h1>Selamat Datang, Admin Klinik</h1>
          <p>Senang melihat Anda kembali. Pantau aktivitas pelayanan klinik hari ini dengan data terkini.</p>
        </div>
        <div className="hero-welcome-right">
          <div className="hero-operating-pill">
            <i />{isReady && data?.stats
              ? 'Operasional Normal (08:00 - 16:00 WIB)'
              : loading
                ? 'Menunggu data operasional…'
                : 'Data operasional tidak tersedia'}
          </div>
          <div className="hero-status-card">
            <div className="hero-status-row">
              <span>Status Pelayanan</span>
              <span className="blue-val">Umum</span>
            </div>
            <div className="hero-status-row">
              <span>Dokter Jaga Bertugas:</span>
              <span>{isReady ? `${statValue('active_doctors')} Dokter Aktif` : 'Dokter aktif: —'}</span>
            </div>
            <div className="hero-status-row">
              <span>Sesi Aktif:</span>
              <span>Pagi (08:00 - 12:00)</span>
            </div>
          </div>
        </div>
      </div>

      {hasError && (
        <Alert>
          Data dashboard gagal dimuat: {error}{' '}
          <button type="button" onClick={refresh} style={{ marginLeft: '8px', cursor: 'pointer' }}>Coba lagi</button>
        </Alert>
      )}

      {/* 4. Aktivitas Antrean Terbaru */}
      <div className="activity-queue-card admin-dashboard-scope">
        <div className="activity-queue-header">
          <div>
            <h2>Aktivitas Antrean Terbaru</h2>
            <p>Pemantauan alur antrean pelayanan pasien saat ini.</p>
          </div>
        </div>
        <div className="activity-table-wrap">
          <table className="activity-table">
            <thead>
              <tr>
                <th>Nomor Antrean</th>
                <th>Nama Pasien</th>
                <th>Jenis Layanan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {hasError ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    Data antrean tidak tersedia.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    Memuat antrean…
                  </td>
                </tr>
              ) : queues.length ? (
                queues.slice(0, 5).map((queue) => (
                  <tr key={queue.id}>
                    <td><strong>{queue.queue_number}</strong></td>
                    <td>{queue.patient_profile?.user?.name || 'Pasien'}</td>
                    <td>{queue.doctor_profile?.clinic_type || 'Umum'}</td>
                    <td>
                      {queue.status === 'Menunggu Konfirmasi' && (
                        <span className="queue-badge-waiting"><Clock3 size={12} />Menunggu Konfirmasi</span>
                      )}
                      {queue.status === 'Menunggu' && (
                        <span className="queue-badge-waiting"><Clock3 size={12} />Menunggu</span>
                      )}
                      {queue.status === 'Diperiksa' && (
                        <span className="queue-badge-process"><Activity size={12} />Diperiksa</span>
                      )}
                      {queue.status === 'Selesai' && (
                        <span className="queue-badge-done"><Check size={12} />Selesai</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    Belum ada antrean hari ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="activity-footer-action">
          <Link className="btn-manage-queues" to="/admin/queues">
            Kelola Seluruh Antrean
          </Link>
        </div>
      </div>

      {/* 5. Bottom Grid Section */}
      <div className="bottom-grid-section admin-dashboard-scope">
        {/* Stats 2x2 Grid — no outer wrapper box */}
        <div className="stats-2x2-bare">
          <div className="stat-card-item">
            <div className="stat-card-header-row">
              <span className="stat-card-label">Total Pasien</span>
              <div className="stat-card-icon-box"><Users size={18} /></div>
            </div>
            <div className="stat-card-value-row">
              <span className="stat-card-number">{statValue('total_patients')}</span>
              <span className="stat-card-unit">{statUnit('Total pasien')}</span>
            </div>
            <div className="stat-card-footer-note">
              <CheckCircle2 size={12} /> {statNote('Seluruh pasien terdaftar')}
            </div>
          </div>

          <div className="stat-card-item">
            <div className="stat-card-header-row">
              <span className="stat-card-label">Antrean Hari Ini</span>
              <div className="stat-card-icon-box"><ClipboardList size={18} /></div>
            </div>
            <div className="stat-card-value-row">
              <span className="stat-card-number">{statValue('today_queues')}</span>
              <span className="stat-card-unit">{statUnit('Pasien')}</span>
            </div>
            <div className="stat-card-footer-note">
              <Clock3 size={12} /> {isReady ? (stats.waiting_queues ?? 0) : '—'} menunggu &amp; diperiksa
            </div>
          </div>

          <div className="stat-card-item">
            <div className="stat-card-header-row">
              <span className="stat-card-label">Menunggu Konfirmasi</span>
              <div className="stat-card-icon-box"><Clock3 size={18} /></div>
            </div>
            <div className="stat-card-value-row">
              <span className="stat-card-number">{statValue('confirmation_queues')}</span>
              <span className="stat-card-unit">{statUnit('Pendaftar')}</span>
            </div>
            <div className="stat-card-footer-note">
              <AlertCircle size={12} /> {statNote('Belum dikonfirmasi admin')}
            </div>
          </div>

          <div className="stat-card-item">
            <div className="stat-card-header-row">
              <span className="stat-card-label">Total Jenis Obat</span>
              <div className="stat-card-icon-box"><Pill size={18} /></div>
            </div>
            <div className="stat-card-value-row">
              <span className="stat-card-number">{statValue('total_medicines')}</span>
              <span className="stat-card-unit">{statUnit('Jenis')}</span>
            </div>
            <div className="stat-card-footer-note">
              <ClipboardList size={12} /> {statNote('Inventaris aktif farmasi')}
            </div>
          </div>
        </div>

        {/* Medicine Stock Panel */}
        <div className="medicine-stock-panel">
          <div className="medicine-panel-header">
            <h2>Informasi Stok Obat</h2>
            <p>Status ketersediaan obat menipis atau kritis.</p>
          </div>
          <div className="medicine-list-container">
            {hasError ? (
              <div className="medicine-row-item row-normal">
                <div className="medicine-row-info">
                  <strong>Data obat tidak tersedia.</strong>
                  <span>Coba muat ulang dashboard setelah server kembali normal.</span>
                </div>
              </div>
            ) : loading ? (
              <div className="medicine-row-item row-normal">
                <div className="medicine-row-info">
                  <strong>Memuat data obat…</strong>
                  <span>Menunggu respons dari server.</span>
                </div>
              </div>
            ) : medicines.length ? (
              medicines.slice(0, 4).map((med) => {
                const isLow = Number(med.stock) <= Number(med.min_stock_alert)
                const isOut = Number(med.stock) === 0
                return (
                  <div className={`medicine-row-item ${isOut ? 'row-danger' : 'row-normal'}`} key={med.id}>
                    <div className="medicine-row-info">
                      <strong className={isOut ? 'text-red' : ''}>{med.name}</strong>
                      <span className={isOut ? 'text-red' : ''}>
                        {med.stock} / {med.min_stock_alert} {med.form || 'strip'}
                      </span>
                    </div>
                    {isOut ? (
                      <span className="medicine-badge-danger">Habis</span>
                    ) : isLow ? (
                      <span className="medicine-badge-warning">Menipis</span>
                    ) : (
                      <span className="medicine-badge-safe">Aman</span>
                    )}
                  </div>
                )
              })
            ) : (
              <div className="medicine-row-item row-normal">
                <div className="medicine-row-info">
                  <strong>Belum ada data obat.</strong>
                  <span>Tambahkan obat melalui menu Manajemen Obat.</span>
                </div>
              </div>
            )}
          </div>
          <Link className="btn-manage-medicines" to="/admin/medicines">
            <ClipboardList size={16} /> Kelola Obat
          </Link>
        </div>
      </div>

      {/* 6. Footer Halaman */}
      <footer className="clinic-page-footer admin-dashboard-scope">
        <div className="footer-top-row">
          <div className="footer-brand-info">
            <img src={clinicLogo} alt="Logo Klinik Polinela" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />
            <div>
              <strong>Klinik Pratama Polinela</strong>
              <span>Politeknik Negeri Lampung Healthcare Service</span>
            </div>
          </div>
          <div className="footer-location-info">
            <MapPin size={15} color="#0A589C" />
            Gedung Pusat Kegiatan Mahasiswa (PKM) Polinela, Jl. Soekarno Hatta No.10 Rajabasa, Bandar Lampung
          </div>
        </div>
        <div className="footer-bottom-row">
          <span>&copy; 2025 Klinik Polinela Management System. Politeknik Negeri Lampung.</span>
          <div className="footer-links-group">
            <span>Kebijakan Privasi Medis</span>
            <span>Panduan Rawat Jalan</span>
            <span>Kontak Tim Media</span>
          </div>
        </div>
      </footer>
    </>
  )
}

export function AdminQueuesPage() {
  const [activeTab, setActiveTab] = useState('permintaan')
  const [activePopover, setActivePopover] = useState(null)
  const [date, setDate] = useState(() => getJakartaDateString())
  const [status, setStatus] = useState('Semua')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [callingId, setCallingId] = useState(null)
  const [selectedMonth, setSelectedMonth] = useState(() => getJakartaMonthString())
  const [completionQueue, setCompletionQueue] = useState(null)
  const [completionItems, setCompletionItems] = useState([])
  const [completing, setCompleting] = useState(false)
  const [popoverStyle, setPopoverStyle] = useState(null)
  const statusButtonRef = useRef(null)
  const popoverRef = useRef(null)

  const updatePopoverPosition = useCallback(() => {
    const button = statusButtonRef.current
    const popover = popoverRef.current
    if (!button || !popover) {
      return
    }

    const gap = 8
    const margin = 8
    const buttonRect = button.getBoundingClientRect()
    const popoverRect = popover.getBoundingClientRect()
    const spaceBelow = window.innerHeight - buttonRect.bottom - margin
    const spaceAbove = buttonRect.top - margin
    const placeAbove = spaceBelow < popoverRect.height + gap && spaceAbove > spaceBelow

    const top = placeAbove
      ? buttonRect.top - popoverRect.height - gap
      : buttonRect.bottom + gap
    const left = buttonRect.right - popoverRect.width

    setPopoverStyle({
      position: 'fixed',
      top: `${Math.max(margin, Math.min(top, window.innerHeight - popoverRect.height - margin))}px`,
      left: `${Math.max(margin, Math.min(left, window.innerWidth - popoverRect.width - margin))}px`,
      right: 'auto',
      marginTop: 0,
    })
  }, [])

  useLayoutEffect(() => {
    if (activePopover === null) {
      return
    }

    updatePopoverPosition()
    window.addEventListener('scroll', updatePopoverPosition, true)
    window.addEventListener('resize', updatePopoverPosition)

    return () => {
      window.removeEventListener('scroll', updatePopoverPosition, true)
      window.removeEventListener('resize', updatePopoverPosition)
    }
  }, [activePopover, updatePopoverPosition])

  const { data, loading, error, refresh } = useAdminData('/admin/queues', [])

  useEffect(() => {
    if (activeTab === 'data') {
      refresh({ month: selectedMonth })
    } else {
      refresh({ date })
    }
  }, [activeTab, date, selectedMonth, refresh])

  useEffect(() => {
    const handleClickOutside = () => setActivePopover(null)
    window.addEventListener('click', handleClickOutside)
    return () => window.removeEventListener('click', handleClickOutside)
  }, [])

  const allRows = Array.isArray(data) ? data : []
  
  // Filter data untuk masing-masing tab
  const permintaanRows = allRows.filter(r => r.status === 'Menunggu Konfirmasi')
  const aktifRows = allRows.filter(r => r.status === 'Menunggu' || r.status === 'Diperiksa')
  
  const getFilteredRows = () => {
    let rows = []
    if (activeTab === 'permintaan') rows = permintaanRows
    else if (activeTab === 'aktif') rows = aktifRows
    else rows = allRows

    if (search) {
      const s = search.toLowerCase()
      rows = rows.filter(row => 
        `${row.queue_number} ${row.patient_profile?.user?.name || ''} ${row.patient_profile?.identifier_number || ''} ${row.patient_profile?.study_program || ''} ${row.complaint || ''}`
          .toLowerCase()
          .includes(s)
      )
    }
    return rows
  }

  const rows = getFilteredRows()
  const pageCount = Math.max(1, Math.ceil(rows.length / 8))
  const pageRows = rows.slice((page - 1) * 8, page * 8)

  const changeStatus = async (row, nextStatus) => {
    try {
      await api.patch(`/admin/queues/${row.id}/status`, { status: nextStatus })
      toast.success(`Status antrean ${row.queue_number} diubah menjadi "${nextStatus}".`)
      refresh({ date })
      setActivePopover(null)
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Status antrean gagal diperbarui.')
    }
  }

  const openCompletion = async (row) => {
    setCompletionQueue(row)
    setCompletionItems([])
    try {
      const { data } = await api.get('/admin/prescriptions')
      const list = Array.isArray(data?.data) ? data.data : []
      const prescription = list.find((item) => item.medical_record?.queue?.id === row.id)
      setCompletionItems((prescription?.items || []).map((item) => ({
        id: item.id,
        medicine_name: item.medicine?.name || 'Obat',
        quantity: item.quantity,
        quantity_given: item.quantity_given ?? item.quantity,
      })))
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Resep pasien belum dapat dimuat.')
      setCompletionQueue(null)
    }
  }

  const submitCompletion = async () => {
    const invalid = completionItems.some((item) => {
      const given = Number(item.quantity_given)
      const prescribed = Number(item.quantity)
      return item.quantity_given === '' || !Number.isInteger(given) || given < 0 || given > prescribed
    })
    if (invalid) {
      toast.error('Jumlah obat yang diberikan harus berupa bilangan bulat antara 0 dan jumlah resep. Periksa kembali setiap item.')
      return
    }

    setCompleting(true)
    try {
      await api.patch(`/admin/queues/${completionQueue.id}/complete`, {
        items: completionItems.map((item) => ({
          prescription_item_id: item.id,
          quantity_given: Number(item.quantity_given),
        })),
      })
      toast.success(`Antrean ${completionQueue.queue_number} selesai. Stok obat diperbarui.`)
      setCompletionQueue(null)
      setActivePopover(null)
      refresh({ date })
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Antrean gagal diselesaikan.')
    } finally {
      setCompleting(false)
    }
  }

  const handleCallPatient = async (row) => {
    setCallingId(row.id)
    try {
      await api.post(`/admin/queues/${row.id}/call`)
      const patientName = row.patient_profile?.user?.name || 'Pasien'
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const speech = new SpeechSynthesisUtterance(`Nomor antrean ${row.queue_number}. Atas nama ${patientName}. Silakan menuju ruang pemeriksaan.`)
        speech.lang = 'id-ID'
        speech.rate = 0.95
        window.speechSynthesis.speak(speech)
      }
      toast.success(`Nomor antrean ${row.queue_number} (${patientName}) dipanggil!`, { icon: '📢' })
      refresh({ date })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memanggil antrean.')
    } finally {
      setCallingId(null)
    }
  }

  const exportQueues = () => {
    const headers = ['No. Antrean', 'Nama Pasien', 'NPM/Identitas', 'Program Studi', 'Layanan', 'Tanggal', 'Jam', 'Status']
    const csvContent = [
      headers.join(','),
      ...rows.map(r => [
        `"${r.queue_number}"`,
        `"${r.patient_profile?.user?.name || 'Pasien'}"`,
        `"${r.patient_profile?.identifier_number || '-'}"`,
        `"${r.patient_profile?.study_program || '-'}"`,
        `"${r.doctor_profile?.clinic_type || 'Umum'}"`,
        `"${r.visit_date}"`,
        `"${r.estimated_time || '-'}"`,
        `"${r.status}"`
      ].join(','))
    ].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Rekap_Antrean_${date}.csv`
    link.click()
    toast.success('Rekap antrean berhasil diunduh.')
  }

  const kpi = {
    permintaan: allRows.filter(r => r.status === 'Menunggu Konfirmasi').length,
    hariIni: allRows.length,
    diperiksa: allRows.filter(r => r.status === 'Diperiksa').length,
    selesai: allRows.filter(r => r.status === 'Selesai').length,
    kuota: 60 // ponytail: kuota harian statis, upgrade dengan config API
  }

  return (
    <section className="admin-queues-v2">
      <header className="page-header-v2">
        <div className="header-left">
          <h1>Kelola Antrean Klinik</h1>
          <p>Kelola pendaftaran mandiri dari aplikasi pengguna, konfirmasi nomor antrean resmi dengan aman, dan pantau antrean aktif secara real-time.</p>
        </div>
        {(activeTab === 'permintaan' || activeTab === 'aktif') && (
          <button className="btn-download-v2" onClick={exportQueues}>
            <Download size={18} /> Download Rekap Harian (CSV)
          </button>
        )}
      </header>

      <div className="kpi-grid-v2">
        <div className="kpi-card-v2">
          <div className="kpi-top">
            <div>
              <span className="kpi-label">PERMINTAAN BARU</span>
              <div className="kpi-value">{kpi.permintaan} <small>Pengajuan</small></div>
            </div>
            <div className="kpi-icon-box alert"><AlertCircle size={22} /></div>
          </div>
          <div className="kpi-footer">
            <span className="badge-v2 warning">Menunggu Validasi</span>
            <span className="kpi-note">Perlu verifikasi poli segera</span>
          </div>
        </div>

        <div className="kpi-card-v2">
          <div className="kpi-top">
            <div>
              <span className="kpi-label">ANTREAN HARI INI</span>
              <div className="kpi-value">{kpi.hariIni} <small>/ {kpi.kuota} kuota</small></div>
            </div>
            <div className="kpi-icon-box blue"><ListOrdered size={22} /></div>
          </div>
          <div className="kpi-footer">
            <span className="kpi-note-icon"><Users size={14} /> Pasien Terkonfirmasi</span>
            <span className="kpi-percent">{Math.round((kpi.hariIni / kpi.kuota) * 100)}% kuota terisi</span>
          </div>
        </div>

        <div className="kpi-card-v2">
          <div className="kpi-top">
            <div>
              <span className="kpi-label">SEDANG DIPERIKSA</span>
              <div className="kpi-value">{kpi.diperiksa} <small>Ruang Aktif</small></div>
            </div>
            <div className="kpi-icon-box mint"><Stethoscope size={22} /></div>
          </div>
          <div className="kpi-footer">
            <span className="badge-v2 success">Pasien di Ruang Poli</span>
            <span className="kpi-note">Konsultasi dokter berjalan</span>
          </div>
        </div>

        <div className="kpi-card-v2">
          <div className="kpi-top">
            <div>
              <span className="kpi-label">SELESAI DILAYANI</span>
              <div className="kpi-value">{kpi.selesai} <small>Pasien</small></div>
            </div>
            <div className="kpi-icon-box violet"><CheckCircle2 size={22} /></div>
          </div>
          <div className="kpi-footer">
            <span className="kpi-note-icon text-violet"><TrendingUp size={14} /> Penanganan {Math.round((kpi.selesai / (kpi.hariIni || 1)) * 100)}%</span>
            <span className="kpi-note">Obat selesai diambil</span>
          </div>
        </div>
      </div>

      <div className="main-tabs-container-v2">
        <nav className="tabs-header-v2">
          <button className={activeTab === 'permintaan' ? 'active' : ''} onClick={() => setActiveTab('permintaan')}>
            PERMINTAAN ANTREAN <span className="tab-badge">{kpi.permintaan}</span>
          </button>
          <button className={activeTab === 'aktif' ? 'active' : ''} onClick={() => setActiveTab('aktif')}>
            ANTREAN AKTIF <span className="tab-badge">{aktifRows.length}</span>
          </button>
          <button className={activeTab === 'data' ? 'active' : ''} onClick={() => setActiveTab('data')}>
            Data Antrean <span className="tab-badge">{kpi.hariIni}</span>
          </button>
        </nav>

        <div className="tab-content-v2">
          {activeTab !== 'data' ? (
            <>
              <div className="search-bar-v2">
                <Search size={18} />
                <input 
                  type="text" 
                  placeholder="Cari nama pemohon, NPM, jurusan, atau keluhan ringkas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="table-header-v2">
                <h3>Daftar antrean klinik Polinela</h3>
                <span className="table-info">Menampilkan {pageRows.length} dari {rows.length} permintaan</span>
              </div>

              <div className="table-responsive-v2">
                <table className="table-v2">
                  <thead>
                    {activeTab === 'permintaan' ? (
                      <tr>
                        <th>NAMA & IDENTITAS PASIEN</th>
                        <th>JENIS LAYANAN</th>
                        <th>TANGGAL & WAKTU PENDAFTARAN</th>
                        <th>STATUS</th>
                        <th>TINDAKAN ADMIN</th>
                      </tr>
                    ) : (
                      <tr>
                        <th>NO. ANTREAN</th>
                        <th>IDENTITAS PASIEN</th>
                        <th>LAYANAN & DOKTER</th>
                        <th>JAM ANTRIAN</th>
                        <th>STATUS ALUR</th>
                        <th>AKSI TINDAKAN</th>
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan="6" className="text-center py-8">Memuat data...</td></tr>
                    ) : pageRows.length === 0 ? (
                      <tr><td colSpan="6" className="text-center py-8">Tidak ada data ditemukan</td></tr>
                    ) : pageRows.map(row => (
                      <tr key={row.id}>
                        {activeTab === 'permintaan' ? (
                          <>
                            <td>
                              <div className="patient-cell-v2">
                                <div className="avatar-v2">{row.patient_profile?.user?.name?.[0] || 'P'}</div>
                                <div>
                                  <div className="patient-name-v2">{row.patient_profile?.user?.name}</div>
                                  <div className="patient-meta-v2">NPM: {row.patient_profile?.identifier_number}</div>
                                  <div className="patient-meta-v2">{row.patient_profile?.study_program}</div>
                                </div>
                              </div>
                            </td>
                            <td><span className="badge-pill-v2">{row.doctor_profile?.clinic_type || 'Poli Umum'}</span></td>
                            <td>
                              <div className="time-cell-v2">
                                <strong>{row.visit_date}</strong>
                                <span>{row.estimated_time?.slice(0, 5)} WIB</span>
                              </div>
                            </td>
                            <td><span className="badge-pill-v2 waiting">{row.status}</span></td>
                            <td>
                              <button className="btn-confirm-v2" onClick={() => changeStatus(row, 'Menunggu')}>
                                <Check size={16} /> Konfirmasi
                              </button>
                            </td>
                          </>
                        ) : (
                          <>
                            <td><span className="queue-number-v2">{row.queue_number}</span></td>
                            <td>
                              <div>
                                <div className="patient-name-v2">{row.patient_profile?.user?.name}</div>
                                <div className="patient-meta-v2">
                                  <span className="badge-npm-v2">{row.patient_profile?.identifier_number}</span> • {row.patient_profile?.study_program}
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className="doctor-cell-v2">
                                <User size={14} /> {row.doctor_profile?.user?.name || 'Dokter'}
                              </div>
                            </td>
                            <td>
                              <div className="time-cell-v2">
                                <strong>{row.estimated_time?.slice(0, 5)}</strong>
                                <span>Est: ~15 Menit lagi</span>
                              </div>
                            </td>
                            <td>
                              <span className={`status-indicator-v2 ${row.status === 'Diperiksa' ? 'process' : 'waiting'}`}>
                                {row.status}
                              </span>
                            </td>
                            <td className="relative">
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              {row.status === 'Menunggu' && (
                                <button
                                  className="btn-status-v2"
                                  disabled={callingId === row.id}
                                  onClick={(e) => { e.stopPropagation(); handleCallPatient(row) }}
                                >
                                  <Stethoscope size={14} /> {callingId === row.id ? 'Memanggil…' : 'Panggil'}
                                </button>
                              )}
                              {row.status === 'Diperiksa' && (
                                <button className="btn-confirm-v2" onClick={(e) => { e.stopPropagation(); openCompletion(row) }}>
                                  <CheckCircle2 size={16} /> Selesaikan Antrean
                                </button>
                              )}
                              {row.status === 'Menunggu' && (
                                <>
                                  <button
                                    className={`btn-status-v2 ${activePopover === row.id ? 'active' : ''}`}
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      if (activePopover === row.id) {
                                        setActivePopover(null)
                                        return
                                      }
                                      statusButtonRef.current = e.currentTarget
                                      setActivePopover(row.id)
                                    }}
                                  >
                                    Ubah Status
                                  </button>

                                  {activePopover === row.id && (
                                    <div ref={popoverRef} className="popover-v2" style={popoverStyle} onClick={e => e.stopPropagation()}>
                                      <div className="popover-header-v2">
                                        <span>UBAH STATUS KE</span>
                                        <strong>{row.queue_number}</strong>
                                      </div>
                                      <div className="popover-options-v2">
                                        {['Diperiksa'].map(st => (
                                          <button key={st} onClick={() => changeStatus(row, st)}>
                                            <span className={`dot-v2 ${st === 'Menunggu' ? 'waiting' : st === 'Diperiksa' ? 'process' : 'done'}`}></span>
                                            {st}
                                            {row.status === st && <Check size={14} className="ml-auto" />}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </>
                              )}
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pagination-v2">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
                <div className="page-numbers-v2">
                  {[...Array(pageCount)].map((_, i) => (
                    <button key={i} className={page === i + 1 ? 'active' : ''} onClick={() => setPage(i + 1)}>{i + 1}</button>
                  ))}
                </div>
                <button disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Berikutnya</button>
              </div>
            </>
          ) : (() => {
            const [selectedYear, selectedMonthNum] = selectedMonth.split('-').map(Number)
            const daysInMonth = new Date(selectedYear, selectedMonthNum, 0).getDate()
            const monthDateObj = new Date(Date.UTC(selectedYear, selectedMonthNum - 1, 1, 12, 0, 0))
            const monthName = monthDateObj.toLocaleString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })
            const todayJakarta = getJakartaDateString()
            const { year: jakartaYear, month: jakartaMonth, day: jakartaDay } = getJakartaDateParts()
            const isCurrentMonth = jakartaYear === selectedYear && jakartaMonth === selectedMonthNum
            const todayNum = isCurrentMonth ? jakartaDay : -1

            // Hitung data per hari dari allRows
            const dailyStats = {}
            for (let d = 1; d <= daysInMonth; d++) {
              dailyStats[d] = { total: 0, konfirmasi: 0, selesai: 0, dibatalkan: 0 }
            }
            allRows.forEach(r => {
              if (r.visit_date) {
                const day = parseInt(r.visit_date.slice(8, 10), 10)
                if (dailyStats[day]) {
                  dailyStats[day].total += 1
                  if (r.status === 'Menunggu Konfirmasi') dailyStats[day].konfirmasi += 1
                  if (r.status === 'Selesai') dailyStats[day].selesai += 1
                  if (r.status === 'Dibatalkan') dailyStats[day].dibatalkan += 1
                }
              }
            })

            const maxDailyCount = Math.max(...Object.values(dailyStats).map(s => s.total), kpi.kuota || 60)
            const ySteps = [maxDailyCount, Math.round(maxDailyCount * 0.75), Math.round(maxDailyCount * 0.5), Math.round(maxDailyCount * 0.25), 0]

            return (
              <div className="chart-container-v2">
                <header className="chart-header-v2">
                  <div className="header-left">
                    <div className="chart-title">
                      <BarChart2 size={20} />
                      <div>
                        <h4>Jumlah Antrean per Hari</h4>
                        <p>Data harian bulan {monthName}. Tampilan dimulai dari tanggal 1 hingga {daysInMonth}.</p>
                      </div>
                    </div>
                  </div>
                  <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f8fafc', padding: '4px 8px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <Calendar size={15} style={{ color: '#0071CE' }} />
                      <input 
                        type="month" 
                        value={selectedMonth} 
                        onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                        style={{ border: 'none', background: 'transparent', fontSize: '13px', fontWeight: 600, color: '#1e293b', outline: 'none', cursor: 'pointer' }}
                      />
                    </div>
                    <button className="btn-download-white-v2" onClick={() => {
                      const headers = ['Tanggal', 'Nomor Antrean', 'Nama Pasien', 'NPM/NIP', 'Status']
                      const csv = [headers.join(','), ...allRows.map(r => [
                        `"${r.visit_date}"`, `"${r.queue_number}"`, `"${r.patient_profile?.user?.name || '-'}"`, `"${r.patient_profile?.identifier_number || '-'}"`, `"${r.status}"`
                      ].join(','))].join('\n')
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = `Rekap_Antrean_${selectedMonth}.csv`
                      a.click()
                    }}>
                      <Download size={16} /> Download Rekap Bulanan (CSV)
                    </button>
                  </div>
                </header>

                <div className="chart-visual-v2">
                  <div className="y-axis-v2">
                    {ySteps.map((val, idx) => <span key={idx}>{val}</span>)}
                  </div>
                  <div className="chart-area-v2">
                    <div className="quota-line-v2" style={{ bottom: `${(kpi.kuota / maxDailyCount) * 100}%` }}>
                      <span>● Kuota Harian Maks: {kpi.kuota} Pasien</span>
                    </div>
                    <div className="bars-v2">
                      {[...Array(daysInMonth)].map((_, i) => {
                        const day = i + 1
                        const count = dailyStats[day]?.total || 0
                        const selesaiCount = dailyStats[day]?.selesai || 0
                        const batalCount = dailyStats[day]?.dibatalkan || 0
                        const konfirmasiCount = dailyStats[day]?.konfirmasi || 0

                        const barDateStr = `${selectedYear}-${String(selectedMonthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                        let type = 'future'
                        if (isCurrentMonth) {
                          if (day < todayNum) type = 'past'
                          if (day === todayNum) type = 'today'
                        } else if (barDateStr < todayJakarta) {
                          type = 'past'
                        }

                        const barHeight = count > 0 ? Math.max(6, Math.min(100, (count / maxDailyCount) * 100)) : 3

                        return (
                          <div key={i} className="bar-wrapper-v2 group">
                            <div 
                              className={`bar-v2 ${type}`} 
                              style={{ height: `${barHeight}%` }}
                            ></div>
                            <span className="bar-label-v2">{day}</span>
                            
                            <div className="chart-tooltip-v2">
                              <strong>{day} {monthName} {day === todayNum && <span className="tooltip-today">Hari ini</span>}</strong>
                              <div>{count} Antrean Tercatat</div>
                              <ul>
                                <li className="waiting">● {konfirmasiCount} Menunggu Konfirmasi</li>
                                <li className="done">● {selesaiCount} Selesai</li>
                                <li className="cancel">● {batalCount} Dibatalkan</li>
                              </ul>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
                <div className="chart-legend-v2">
                  <span><span className="dot past"></span> Hari lalu</span>
                  {isCurrentMonth && <span><span className="dot today"></span> Hari ini ({todayNum})</span>}
                  <span><span className="dot future"></span> Belum berjalan</span>
                  <span><span className="dot-line"></span> Batas kuota harian ({kpi.kuota})</span>
                </div>
              </div>
            )
          })()}
        </div>
      </div>

      <footer className="info-card-v2">
        <div className="info-left-v2">
          <div className="info-icon-v2"><Activity size={24} /></div>
          <div>
            <h4>Alur Status Triase Otomatis</h4>
            <p>Setiap pembaruan status akan langsung disiarkan ke papan monitor ruang tunggu dan aplikasi seluler mahasiswa secara simultan.</p>
          </div>
        </div>
        <div className="info-right-v2">
          <div className="flow-step-v2">
            <span className="flow-dot waiting"></span>
            <span>Menunggu</span>
          </div>
          <div className="flow-arrow-v2"></div>
          <div className="flow-step-v2">
            <span className="flow-dot process"></span>
            <span>Diperiksa</span>
          </div>
          <div className="flow-arrow-v2"></div>
          <div className="flow-step-v2">
            <span className="flow-dot done"></span>
            <span>Selesai</span>
          </div>
        </div>
      </footer>

      {completionQueue && (
        <Modal title={`Selesaikan Antrean ${completionQueue.queue_number}`} onClose={() => setCompletionQueue(null)}>
          <div style={{ padding: '16px' }}>
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#64748b' }}>
              Masukkan jumlah obat yang benar-benar diberikan ke {completionQueue.patient_profile?.user?.name || 'pasien'}. Stok akan dipotong sesuai jumlah tersebut.
            </p>
            {completionItems.length ? (
              <div>
                {completionItems.map((item) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '10px 0', borderBottom: '1px solid #e2e8f0' }}>
                    <div>
                      <strong style={{ display: 'block', fontSize: '13px', color: '#1e293b' }}>{item.medicine_name}</strong>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>Diresepkan: {item.quantity}</span>
                    </div>
                    <input
                      type="number"
                      min="0"
                      max={item.quantity}
                      value={item.quantity_given}
                      onChange={(event) => setCompletionItems((current) => current.map((row) => (row.id === item.id ? { ...row, quantity_given: event.target.value } : row)))}
                      style={{ width: '90px', padding: '6px 8px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '13px' }}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>Tidak ada resep pada antrean ini. Antrean akan diselesaikan tanpa pemotongan stok.</p>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '20px' }}>
              <button className="btn-secondary" onClick={() => setCompletionQueue(null)}>Batal</button>
              <button className="btn-confirm-v2" onClick={submitCompletion} disabled={completing}>
                {completing ? 'Memproses…' : 'Selesaikan Antrean'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}

export function AdminSchedulesPage() {
  const { data: schedules, loading, error, refresh } = useAdminData('/admin/schedules')
  const { data: doctors, error: doctorError } = useAdminData('/admin/doctors')
  const [editing, setEditing] = useState(null)
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false)
  const [form, setForm] = useState({ doctor_profile_id: '', day: 'Senin', start_time: '08:00', end_time: '12:00', is_active: true })

  const openForm = (item = null) => {
    setEditing(item)
    setScheduleModalOpen(true)
    setForm(item ? {
      doctor_profile_id: String(item.doctor_profile_id),
      day: item.day,
      start_time: item.start_time?.slice(0, 5),
      end_time: item.end_time?.slice(0, 5),
      is_active: item.is_active
    } : {
      doctor_profile_id: String(doctors[0]?.id || ''),
      day: 'Senin',
      start_time: '08:00',
      end_time: '12:00',
      is_active: true
    })
  }

  const save = async (event) => {
    event.preventDefault()
    try {
      if (editing) await api.put(`/admin/schedules/${editing.id}`, form)
      else await api.post('/admin/schedules', form)
      setScheduleModalOpen(false)
      setEditing(null)
      toast.success('Jadwal berhasil disimpan.')
      refresh()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Jadwal gagal disimpan.')
    }
  }

  const remove = async (item) => {
    if (!window.confirm(`Hapus jadwal ${item.day} milik ${item.doctor_profile?.user?.name || 'dokter'}?`)) return
    try {
      await api.delete(`/admin/schedules/${item.id}`)
      toast.success('Jadwal dihapus.')
      refresh()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Jadwal gagal dihapus.')
    }
  }

  return (
    <section>
      <PageHeading
        eyebrow="JADWAL PRAKTIK"
        title="Jadwal Dokter"
        description="Atur jadwal praktik dokter yang bertugas di Klinik Polinela."
        action={
          <button className="schedule-add-btn" onClick={() => openForm()}>
            <Plus size={17} /> Tambah Jadwal
          </button>
        }
      />
      {(error || doctorError) && <Alert>{error || doctorError}</Alert>}
      <div className="surface-card admin-panel schedule-card-container">
        <div className="schedule-card-header">
          <div>
            <h2 className="schedule-card-title">Daftar Jadwal Praktek</h2>
            <p className="schedule-card-subtitle">Silakan datang sesuai hari dan jam praktek dokter.</p>
          </div>
        </div>
        {loading ? (
          <div className="loading-panel">Memuat jadwal…</div>
        ) : schedules.length ? (
          <div className="schedule-cards-grid">
            {schedules.map((item) => (
              <article key={item.id} className="schedule-item-card">
                <div className="schedule-top-section">
                  <div className="schedule-doctor-info">
                    <div className="schedule-avatar" style={{ background: '#E0F2FE', color: '#0284C7' }}>
                      <Stethoscope size={18} />
                    </div>
                    <div>
                      <span className="schedule-label">DOKTER KLINIK</span>
                      <h3 className="schedule-doctor-name">{item.doctor_profile?.user?.name || 'Dokter'}</h3>
                      <p className="schedule-clinic-type">{item.doctor_profile?.clinic_type || 'Jenis pelayanan'}</p>
                    </div>
                  </div>
                </div>
                <div className="schedule-details-section">
                  <div className="schedule-detail-item">
                    <Calendar size={16} />
                    <span>{item.day || '—'}</span>
                  </div>
                  <div className="schedule-detail-item">
                    <Clock3 size={16} />
                    <span>{item.start_time?.slice(0, 5) || '—'}–{item.end_time?.slice(0, 5) || '—'}</span>
                  </div>
                  <div className={`schedule-status-badge ${item.is_active ? 'status-active' : 'status-inactive'}`}>
                    <i />
                    {item.is_active ? 'Aktif' : 'Nonaktif'}
                  </div>
                </div>
                <div className="schedule-card-actions">
                  <button className="schedule-action-btn edit" onClick={() => openForm(item)}>
                    <Pencil size={16} /> Edit
                  </button>
                  <button className="schedule-action-btn delete" onClick={() => remove(item)} title="Hapus jadwal" aria-label="Hapus jadwal">
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">Belum ada jadwal terdaftar.</div>
        )}
      </div>

      {scheduleModalOpen && (
        <Modal title={editing?.id ? 'Edit Jadwal' : 'Tambah Jadwal'} onClose={() => setScheduleModalOpen(false)}>
          <form className="admin-form schedule-form" onSubmit={save}>
            <div className="schedule-form-fields">
            <label>
              Dokter
              <select required value={form.doctor_profile_id} onChange={(e) => setForm({ ...form, doctor_profile_id: e.target.value })}>
                <option value="">Pilih dokter</option>
                {doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.user?.name}</option>)}
              </select>
            </label>
            <label>
              Hari
              <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
                {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map((day) => <option key={day}>{day}</option>)}
              </select>
            </label>
            <label>
              Mulai
              <input type="time" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
            </label>
            <label>
              Selesai
              <input type="time" required value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
            </label>
            </div>
            <label className="schedule-active-field">
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
              Status Jadwal Aktif
            </label>
            <div className="schedule-form-actions">
              <button type="button" className="schedule-cancel-btn" onClick={() => setScheduleModalOpen(false)}>Batal</button>
              <button type="submit" className="schedule-save-btn">Simpan Jadwal</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  )
}

export function AdminMedicinesPage() {
  const { data: medicines, loading, error, refresh } = useAdminData('/admin/medicines')
  const { data: transactions, loading: loadingTransactions, refresh: refreshTransactions } = useAdminData('/admin/medicine-transactions')
  const { data: prescriptions, loading: loadingPrescriptions, error: prescriptionsError, refresh: refreshPrescriptions } = useAdminData('/admin/prescriptions')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState('')
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState(null)
  const [category, setCategory] = useState('Semua kategori')
  const [drawerTab, setDrawerTab] = useState('form')
  const emptyForm = { name: '', category: '', form: '', stock: 0, min_stock_alert: 10, description: '', dosage: '', side_effects: '', image_url: '' }
  const [form, setForm] = useState(emptyForm)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp']
  const maxImageSize = 2 * 1024 * 1024
  const [stockForm, setStockForm] = useState({ medicine_id: '', medicine_name: '', category: '', form: '', type: 'masuk', quantity: 1, notes: '', batch: '', entry_date: '', exp_date: '' })
  const findMedicineByName = (name) => {
    const typed = String(name || '').trim().toLowerCase()
    return typed ? medicines.find((item) => String(item.name || '').trim().toLowerCase() === typed) : null
  }
  const selectedAdd = findMedicineByName(stockForm.medicine_name)

  const categories = ['Semua kategori', ...new Set(medicines.map((item) => item.category).filter(Boolean))]
  const shown = medicines.filter((item) => {
    const matchesCategory = category === 'Semua kategori' || item.category === category
    const text = `${item.name} ${item.category} ${item.form} ${item.id} RAK-${item.id}`.toLowerCase()
    return matchesCategory && text.includes(search.toLowerCase())
  })

  const exportCsv = () => {
    const headers = ['Kode Obat', 'Nama Obat', 'Kategori', 'Sediaan', 'Stok', 'Batas Min', 'Status']
    const csvContent = [
      headers.join(','),
      ...shown.map(m => [
        `"OBT-${String(m.id).padStart(4, '0')}"`,
        `"${m.name}"`,
        `"${m.category}"`,
        `"${m.form}"`,
        m.stock,
        m.min_stock_alert,
        Number(m.stock) === 0 ? 'Habis' : Number(m.stock) <= Number(m.min_stock_alert) ? 'Menipis' : 'Tersedia'
      ].join(','))
    ].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Rekap_Obat_${getJakartaDateString()}.csv`
    link.click()
  }

  const openMedicine = (item = null) => {
    setSelected(item)
    setForm(item ? { ...emptyForm, ...item } : emptyForm)
    setImageFile(null)
    setImagePreview(null)
    setModal('medicine')
  }

  const handleImageChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!allowedImageTypes.includes(file.type)) {
      toast.error('Format foto harus JPG, JPEG, PNG, atau WEBP.')
      return
    }
    if (file.size > maxImageSize) {
      toast.error('Ukuran foto maksimal 2MB.')
      return
    }
    setImageFile(file)
    const reader = new FileReader()
    reader.onload = (loadEvent) => setImagePreview(loadEvent.target?.result)
    reader.readAsDataURL(file)
  }

  const openAddStock = () => {
    setDrawerTab('form')
    setStockForm({
      medicine_id: '',
      medicine_name: '',
      category: '',
      form: '',
      type: 'masuk',
      quantity: 1,
      notes: '',
      batch: '',
      entry_date: getJakartaDateString(),
      exp_date: ''
    })
    setModal('add_stock')
  }

  const saveMedicine = async (event) => {
    event.preventDefault()
    if (saving) return

    if (!String(form.name || '').trim() || !String(form.category || '').trim() || !String(form.form || '').trim()) {
      toast.error('Nama, kategori, dan bentuk obat wajib diisi.')
      return
    }
    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) {
      toast.error('Stok awal harus berupa bilangan bulat 0 atau lebih.')
      return
    }

    const rawMinStock = form.min_stock_alert
    const normalizedMinStock =
      rawMinStock === '' || rawMinStock === null || rawMinStock === undefined
        ? 10
        : Number(rawMinStock)

    if (!Number.isInteger(normalizedMinStock) || normalizedMinStock < 0) {
      toast.error('Batas minimum stok harus berupa bilangan bulat 0 atau lebih.')
      return
    }

    // Edit informasi obat tidak boleh mengubah stok. Kirim stok aktual apa adanya
    // karena endpoint updateMedicine masih mewajibkan field stock.
    const payload = {
      name: String(form.name).trim(),
      category: String(form.category).trim(),
      form: String(form.form).trim(),
      stock: Number(form.stock),
      min_stock_alert: normalizedMinStock,
      description: form.description || '',
      dosage: form.dosage || '',
      side_effects: form.side_effects || '',
    }

    const url = selected ? `/admin/medicines/${selected.id}` : '/admin/medicines'
    setSaving(true)
    try {
      if (imageFile) {
        const formData = new FormData()
        Object.entries(payload).forEach(([key, value]) => formData.append(key, value))
        formData.append('image', imageFile)
        const requestOptions = { headers: { 'Content-Type': false } }
        if (selected) {
          await api.put(url, formData, requestOptions)
        } else {
          await api.post(url, formData, requestOptions)
        }
      } else if (selected) {
        await api.put(url, payload)
      } else {
        await api.post(url, payload)
      }

      setImageFile(null)
      setImagePreview(null)
      setModal('')
      toast.success(selected ? 'Informasi obat berhasil disimpan.' : 'Obat baru berhasil ditambahkan.')
      refresh()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Data obat gagal disimpan.')
    } finally {
      setSaving(false)
    }
  }

  const saveStock = async (event) => {
    if (event) event.preventDefault()
    if (saving) return
    const typedName = String(stockForm.medicine_name || '').trim()
    if (!typedName) {
      toast.error('Nama obat wajib diisi.')
      return
    }

    const matchedMedicine = findMedicineByName(typedName)
    if (!matchedMedicine) {
      toast.error('Obat belum terdaftar. Tambahkan obat baru melalui menu Tambah Obat.')
      return
    }
    if (!stockForm.quantity || stockForm.quantity < 1) {
      toast.error('Jumlah masuk minimal 1.')
      return
    }
    if (!stockForm.batch) {
      toast.error('Nomor batch wajib diisi.')
      return
    }

    const notes = `Batch: ${stockForm.batch} | Masuk: ${stockForm.entry_date || '-'} | EXP: ${stockForm.exp_date || '-'} | Ket: ${stockForm.notes || 'Pengadaan stok fisik'}`

    setSaving(true)
    try {
      await api.post('/admin/medicine-transactions', {
        medicine_id: matchedMedicine.id,
        type: 'masuk',
        quantity: Number(stockForm.quantity),
        notes,
      })
      setModal('')
      setStockForm({ medicine_id: '', medicine_name: '', category: '', form: '', type: 'masuk', quantity: 1, notes: '', batch: '', entry_date: '', exp_date: '' })
      toast.success('Penambahan stok berhasil dicatat.')
      refresh()
      refreshTransactions()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Penambahan stok gagal dicatat.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <PageHeading
        eyebrow="MANAJEMEN FARMASI"
        title="Manajemen Obat & Resep"
        description="Kelola persediaan obat, penyesuaian stok fisik secara atomik, dan verifikasi rekomendasi resep dokter poliklinik."
        action={
          <button className="btn-download" onClick={exportCsv}>
            <Download size={16} /> Download Rekap Obat (CSV)
          </button>
        }
      />
      <div style={{ borderBottom: '1px solid #E2E8F0', marginBottom: '24px', paddingBottom: '20px' }}></div>
      {error && <Alert>{error}</Alert>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '14px', marginBottom: '20px', borderBottom: '1px solid #E2E8F0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '15px', color: '#1e293b', borderBottom: '2px solid #0071CE', paddingBottom: '12px', marginBottom: '-14px' }}>
          <Pill size={20} /> Stok Obat 
          <span style={{ padding: '3px 10px', borderRadius: '12px', background: '#e2e8f0', fontSize: '12px', fontWeight: 600 }}>{medicines.length}</span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn-secondary" onClick={openAddStock}>
            <PackagePlus size={17} /> Tambah Stok
          </button>
          <button className="btn-primary" onClick={() => openMedicine()}>
            <PlusCircle size={17} /> Tambah Obat
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={17} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
          <input 
            style={{ width: '100%', height: '44px', paddingLeft: '40px', paddingRight: '16px', fontSize: '14px', background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', outline: 'none' }} 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            placeholder="Cari nama, kode obat, batch, lokasi rak..." 
          />
        </div>
        <div style={{ position: 'relative' }}>
          <select 
            style={{ height: '44px', padding: '0 36px 0 16px', fontSize: '14px', background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', outline: 'none', appearance: 'none', cursor: 'pointer', minWidth: '180px' }} 
            value={category} 
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
          <ChevronDown size={16} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
        </div>
      </div>

      {loading ? (
        <div className="loading-panel">Memuat obat…</div>
      ) : (
        <div className="admin-medicine-grid">
          {shown.map((item) => {
            const isLow = Number(item.stock) <= Number(item.min_stock_alert)
            const isOut = Number(item.stock) === 0
            const kodeObat = `OBT-${String(item.id).padStart(4, '0')}`
            const lokasiRak = `RAK-${String(item.id % 12 || 1).padStart(2, '0')}`
            return (
              <article className="admin-medicine-card" key={item.id}>
                <div className="medicine-card-image">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                      <Pill size={36} />
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>Foto Sediaan</span>
                    </div>
                  )}
                  <div className={`medicine-card-badge ${isOut ? 'badge-empty' : isLow ? 'badge-low' : 'badge-available'}`}>
                    {isOut ? 'HABIS' : isLow ? 'MENIPIS' : 'TERSEDIA'}
                  </div>
                </div>
                <div className="medicine-card-content">
                  <div className="medicine-card-meta">
                    <span className="medicine-code">Rak {lokasiRak} • KODE: <strong>{kodeObat}</strong></span>
                    <span className="medicine-category-tag">{String(item.category || 'OBAT').toUpperCase()}</span>
                  </div>
                  <h3 className="medicine-name">{item.name}</h3>
                  <p className="medicine-desc">{item.form} {item.dosage ? `(${item.dosage})` : `(${item.form})`}</p>
                  
                  <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '8px', marginTop: '12px', border: '1px solid #edf2f7' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>Stok Tersedia:</span>
                      <strong style={{ fontSize: '13px', color: '#1e293b' }}>{item.stock} {item.form}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: '#64748b' }}>
                      <span>Batas Min: {item.min_stock_alert} {item.form}</span>
                      <span>EXP: {item.updated_at ? new Date(item.updated_at).toLocaleDateString('id-ID', { month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }) : 'Des 2026'}</span>
                    </div>
                  </div>
                </div>
                <div className="medicine-card-footer">
                  <button className="btn-edit-card" onClick={() => openMedicine(item)}>
                    <Edit size={14} /> Edit
                  </button>
                </div>
              </article>
            )
          })}
          {!shown.length && <div className="empty-state" style={{ gridColumn: '1 / -1' }}>Tidak ada obat ditemukan.</div>}
        </div>
      )}

      {/* RESEP MASUK DARI DOKTER */}
      <div style={{ marginTop: '32px', borderTop: '1px solid #E2E8F0', paddingTop: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '15px', color: '#1e293b', borderBottom: '2px solid #0071CE', paddingBottom: '12px' }}>
            <FileText size={20} /> Resep Masuk dari Dokter
            <span style={{ padding: '3px 10px', borderRadius: '12px', background: '#e2e8f0', fontSize: '12px', fontWeight: 600 }}>{prescriptions?.length || 0}</span>
          </div>
          <button className="btn-download" onClick={refreshPrescriptions}>
            <RefreshCw size={16} /> Muat Ulang
          </button>
        </div>
        {prescriptionsError && <Alert>{prescriptionsError}</Alert>}
        {loadingPrescriptions ? (
          <div className="empty-state">Memuat resep…</div>
        ) : (!prescriptions || prescriptions.length === 0) ? (
          <div className="empty-state">Belum ada resep masuk dari dokter.</div>
        ) : (
          <div className="table-responsive-v2">
            <table className="table-v2">
              <thead>
                <tr>
                  <th>KODE RESEP</th>
                  <th>PASIEN</th>
                  <th>DOKTER PEMERIKSA</th>
                  <th>TANDA VITAL</th>
                  <th>OBAT &amp; ATURAN PAKAI</th>
                  <th>DIBERIKAN</th>
                  <th>TANGGAL PEMERIKSAAN</th>
                </tr>
              </thead>
              <tbody>
                {prescriptions.map((item) => {
                  const record = item.medical_record || {}
                  const queue = record.queue || {}
                  const patient = queue.patient_profile || {}
                  const doctor = record.doctor_profile || {}
                  const items = item.items || []
                  return (
                    <tr key={item.id}>
                      <td><span className="medicine-code">{item.prescription_code}</span></td>
                      <td>
                        <div className="patient-cell-v2">
                          <div className="avatar-v2">{patient.user?.name?.[0]?.toUpperCase() || 'P'}</div>
                          <div>
                            <strong className="patient-name-v2">{patient.user?.name || 'Pasien'}</strong>
                            <span className="patient-meta-v2">{patient.identifier_number || '-'}</span>
                          </div>
                        </div>
                      </td>
                      <td>{doctor.user?.name || 'Dokter'}</td>
                      <td>{[record.blood_pressure && `TD ${record.blood_pressure}`, record.body_temperature && `Suhu ${record.body_temperature}°C`, record.body_weight && `BB ${record.body_weight}kg`].filter(Boolean).join(' · ') || '-'}</td>
                      <td>
                        {items.length > 0 ? (
                          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px' }}>
                            {items.map((row) => <li key={row.id}>{row.medicine?.name || 'Obat'} — {row.quantity} ({row.dosage_instructions})</li>)}
                          </ul>
                        ) : '-'}
                      </td>
                      <td>
                        <span style={{ display: 'inline-block', padding: '3px 8px', borderRadius: '12px', background: '#e2e8f0', color: '#64748b', fontSize: '11px', fontWeight: 700 }}>
                          {items.length > 0 ? items.map((row) => row.quantity_given ?? '-').join(', ') : '-'}
                        </span>
                      </td>
                      <td>{record.record_date ? new Date(record.record_date).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' }) : (item.created_at ? new Date(item.created_at).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-')}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL EDIT INFORMASI OBAT */}
      {modal === 'medicine' && (
        <Modal title="" onClose={() => setModal('')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Pill size={20} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>{selected ? 'Edit Informasi Obat' : 'Tambah Obat'}</h2>
                <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                  {selected
                    ? 'Perbarui foto sediaan dan deskripsi obat. Perubahan stok hanya melalui menu Tambah Stok.'
                    : 'Lengkapi data obat baru, termasuk stok awal dan foto sediaan.'}
                </p>
              </div>
            </div>
            <button className="btn-close" onClick={() => setModal('')} aria-label="Tutup"><X size={20} /></button>
          </div>

          {selected && (
            <div style={{ marginBottom: '16px', padding: '14px', background: '#f8fafc', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #e2e8f0' }}>
              <div>
                <small style={{ color: '#94a3b8', fontSize: '10px', fontWeight: 700, letterSpacing: '0.5px' }}>SEDIAAN OBAT</small>
                <div style={{ fontSize: '15px', fontWeight: 700, color: '#1e293b' }}>{selected?.name}</div>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <span className="medicine-code" style={{ padding: '4px 8px', background: '#fff', borderRadius: '6px', border: '1px solid #e2e8f0', fontWeight: 700 }}>OBT-{String(selected?.id).padStart(4, '0')}</span>
                <span className="medicine-category-tag">{selected?.form} ({selected?.category})</span>
              </div>
            </div>
          )}

          <form className="admin-form" onSubmit={saveMedicine}>
            {!selected && (
              <>
                <div className="form-section-title" style={{ marginTop: '12px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Pill size={15} /> 1. DATA OBAT</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                  <label>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>Nama Obat <span style={{ color: '#ef4444' }}>*</span></span>
                    <input type="text" required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Paracetamol" />
                  </label>
                  <label>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>Kategori <span style={{ color: '#ef4444' }}>*</span></span>
                    <input type="text" required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Contoh: Umum" />
                  </label>
                  <label>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>Bentuk / Satuan <span style={{ color: '#ef4444' }}>*</span></span>
                    <input type="text" required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} value={form.form || ''} onChange={(e) => setForm({ ...form, form: e.target.value })} placeholder="Contoh: Tablet" />
                  </label>
                  <label>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>Stok Awal <span style={{ color: '#ef4444' }}>*</span></span>
                    <input type="number" min="0" required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
                  </label>
                  <label>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>Batas Minimum Stok</span>
                    <input type="number" min="0" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} value={form.min_stock_alert} onChange={(e) => setForm({ ...form, min_stock_alert: e.target.value })} />
                  </label>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                  <label>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>Dosis (Opsional)</span>
                    <input type="text" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} value={form.dosage || ''} onChange={(e) => setForm({ ...form, dosage: e.target.value })} placeholder="Contoh: 1 tablet 3x sehari" />
                  </label>
                  <label>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>Efek Samping (Opsional)</span>
                    <input type="text" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} value={form.side_effects || ''} onChange={(e) => setForm({ ...form, side_effects: e.target.value })} placeholder="Contoh: Mengantuk" />
                  </label>
                </div>
              </>
            )}

            {/* SECTION: FOTO OBAT */}
            <div className="form-section-title" style={{ marginTop: '12px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Camera size={15} /> {selected ? '1' : '2'}. FOTO OBAT</span>
            </div>
            <div className="image-upload-wrapper" style={{ marginBottom: '18px', background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <div className="image-preview-sm">
                  {(imagePreview || form.image_url)
                    ? <img src={imagePreview || form.image_url} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <Pill size={24} />}
                </div>
                <span style={{ fontSize: '9px', fontWeight: 700, color: imageFile ? '#2563eb' : '#059669', background: imageFile ? '#eff6ff' : '#ecfdf5', padding: '2px 6px', borderRadius: '4px' }}>
                  {imageFile ? 'Foto Baru' : form.image_url ? 'Foto Aktif' : 'Belum Ada Foto'}
                </span>
              </div>
              <div className="image-upload-info" style={{ flex: 1 }}>
                <label className="btn-image" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> {selected ? 'Ganti Foto' : 'Unggah Foto'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={handleImageChange} />
                </label>
                <p>Format JPG, JPEG, PNG, atau WEBP (Maks. 2MB)</p>
                {imageFile && (
                  <button type="button" style={{ marginTop: '6px', background: 'none', border: 'none', padding: 0, fontSize: '11px', color: '#0284c7', cursor: 'pointer' }} onClick={() => { setImageFile(null); setImagePreview(null) }}>
                    Batalkan foto baru
                  </button>
                )}
              </div>
            </div>

            {/* SECTION: DESKRIPSI OBAT */}
            <div className="form-section-title">
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><FileText size={15} /> {selected ? '2' : '3'}. DESKRIPSI OBAT</span>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>{(form.description || '').length} karakter</span>
            </div>
            <textarea
              style={{ width: '100%', minHeight: '80px', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', lineHeight: 1.5 }}
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Deskripsi obat dan kegunaan sediaan..."
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#64748b', marginTop: '6px', marginBottom: '20px' }}>
              <Info size={14} />
              <span>Deskripsi ini membantu tenaga farmasi & pasien memahami indikasi sediaan.</span>
            </div>

            <div className="footer-actions" style={{ marginBottom: '8px' }}>
              <button type="button" className="btn-secondary" onClick={() => setModal('')} disabled={saving}>Batal</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Menyimpan…' : selected ? 'Simpan Perubahan' : 'Simpan Obat'}
              </button>
            </div>
            <p style={{ margin: 0, textAlign: 'center', fontSize: '10px', color: '#94a3b8' }}>
              {selected
                ? 'Perubahan foto dan deskripsi disimpan ke database. Mutasi stok hanya dicatat melalui menu Tambah Stok.'
                : 'Obat baru dibuat dengan stok awal. Penambahan stok berikutnya dicatat melalui menu Tambah Stok.'}
            </p>
          </form>
        </Modal>
      )}

      {/* SLIDE-OVER DRAWER TAMBAH STOK OBAT */}
      {modal === 'add_stock' && (
        <SlideOver 
          title="Tambah Stok Obat" 
          sub="Pencatatan stok fisik untuk obat yang sudah terdaftar. Foto obat tidak diubah di sini."
          onClose={() => setModal('')}
          footer={
            drawerTab === 'form' ? (
              <div className="footer-actions" style={{ width: '100%' }}>
                <button type="button" className="btn-secondary" onClick={() => setModal('')} disabled={saving}>Batal</button>
                <button type="button" className="btn-primary" onClick={saveStock} disabled={saving}>
                  <CheckCircle2 size={16} /> {saving ? 'Menyimpan…' : 'Simpan Penambahan Stok'}
                </button>
              </div>
            ) : (
              <button type="button" className="btn-secondary" onClick={() => setModal('')}>Tutup</button>
            )
          }
        >
          {/* TAB NAVIGASI DRAWER */}
          <div className="slide-over-tabs">
            <button className={`slide-over-tab ${drawerTab === 'form' ? 'active' : ''}`} onClick={() => setDrawerTab('form')}>
              Form Tambah Stok
            </button>
            <button className={`slide-over-tab ${drawerTab === 'history' ? 'active' : ''}`} onClick={() => setDrawerTab('history')} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <History size={15} /> Lihat Riwayat Stok Masuk
            </button>
          </div>

          {drawerTab === 'form' ? (
            <div>
              {/* CARD RINGKASAN OBAT TERPILIH */}
              <label style={{ display: 'block', marginBottom: '16px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>Pilih Obat Terdaftar</span>
                <input
                  type="text"
                  placeholder="Ketik nama obat..."
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  value={stockForm.medicine_name}
                  onChange={(e) => setStockForm({ ...stockForm, medicine_name: e.target.value })}
                />
              </label>

              {!selectedAdd && stockForm.medicine_name && (
                <div style={{ marginBottom: '16px', padding: '10px 12px', borderRadius: '8px', background: '#fff7ed', border: '1px solid #fed7aa', fontSize: '12px', color: '#9a3412' }}>
                  Obat belum terdaftar. Tutup drawer ini dan gunakan menu <strong>Tambah Obat</strong> untuk membuat obat baru.
                </div>
              )}

              {selectedAdd && (
                <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                    <div>
                      <strong style={{ fontSize: '14px', color: '#1e293b' }}>{selectedAdd.name}</strong>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>OBT-{String(selectedAdd.id).padStart(4, '0')} • {selectedAdd.category}</div>
                    </div>
                    <span style={{ fontSize: '11px', background: '#fff', border: '1px solid #e2e8f0', padding: '2px 8px', borderRadius: '6px', color: '#475569' }}>
                      Satuan Dasar: <strong>{selectedAdd.form}</strong>
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', paddingTop: '10px', borderTop: '1px solid #edf2f7' }}>
                    <div>
                      <small style={{ color: '#94a3b8', fontSize: '11px' }}>Stok Saat Ini</small>
                      <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>{selectedAdd.stock} {selectedAdd.form}</div>
                    </div>
                    <div>
                      <small style={{ color: '#94a3b8', fontSize: '11px' }}>Batas Minimum</small>
                      <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>{selectedAdd.min_stock_alert} {selectedAdd.form}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* FIELD INPUT FORM */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Jumlah Masuk <span style={{ color: '#ef4444' }}>*</span></span>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>Min. 1 {selectedAdd?.form || stockForm.form || 'Satuan'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                <button type="button" onClick={() => setStockForm({...stockForm, quantity: Math.max(1, stockForm.quantity - 1)})} style={{ width: '40px', height: '40px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '18px', cursor: 'pointer' }}>-</button>
                <input type="number" min="1" value={stockForm.quantity} onChange={(e) => setStockForm({...stockForm, quantity: Math.max(1, Number(e.target.value))})} style={{ flex: 1, textAlign: 'center', height: '40px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }} />
                <button type="button" onClick={() => setStockForm({...stockForm, quantity: stockForm.quantity + 1})} style={{ width: '40px', height: '40px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '18px', cursor: 'pointer' }}>+</button>
                <span style={{ fontWeight: 600, color: '#475569', background: '#f1f5f9', padding: '10px 14px', borderRadius: '8px' }}>{selectedAdd?.form || stockForm.form || 'Satuan'}</span>
              </div>

              <label style={{ display: 'block', marginBottom: '18px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>Nomor Batch <span style={{ color: '#ef4444' }}>*</span></span>
                <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0 10px', background: '#fff' }}>
                  <QrCode size={16} style={{ color: '#94a3b8', marginRight: '8px' }} />
                  <input placeholder="Contoh: BATCH-202611-MTF" style={{ width: '100%', padding: '10px 0', border: 'none', outline: 'none' }} value={stockForm.batch} onChange={(e) => setStockForm({...stockForm, batch: e.target.value})} />
                </div>
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '18px' }}>
                <label>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                    <Calendar size={13} /> Tanggal Masuk <span style={{ color: '#ef4444' }}>*</span>
                  </span>
                  <input type="date" style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }} value={stockForm.entry_date} onChange={(e) => setStockForm({...stockForm, entry_date: e.target.value})} />
                </label>
                <label>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                    <Calendar size={13} /> Tanggal EXP <span style={{ color: '#ef4444' }}>*</span>
                  </span>
                  <input type="date" style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }} value={stockForm.exp_date} onChange={(e) => setStockForm({...stockForm, exp_date: e.target.value})} />
                </label>
              </div>

              <label style={{ display: 'block', marginBottom: '18px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>Catatan (Opsional)</span>
                <textarea placeholder="Contoh: Pengadaan rutin poliklinik..." style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', minHeight: '60px' }} value={stockForm.notes} onChange={(e) => setStockForm({ ...stockForm, notes: e.target.value })} />
              </label>

              {/* FOTO OBAT (READ-ONLY) */}
              {selectedAdd && (
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>FOTO OBAT</span>
                  <div className="image-upload-wrapper">
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                      <div className="image-preview-sm">
                        {selectedAdd.image_url ? <img src={selectedAdd.image_url} alt="Foto obat" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Pill size={24} />}
                      </div>
                      <span style={{ fontSize: '9px', fontWeight: 700, color: '#64748b' }}>
                        {selectedAdd.image_url ? 'Foto Aktif' : 'Belum Ada Foto'}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>
                      Foto diubah melalui menu Edit Informasi Obat. Penambahan stok tidak mengubah foto.
                    </p>
                  </div>
                </div>
              )}

              {/* BOX KALKULASI STOK OTOMATIS */}
              {selectedAdd && (
                <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '10px', padding: '14px', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#0369a1', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <PackagePlus size={15} /> Kalkulasi Stok Otomatis
                    </span>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#059669', background: '#ecfdf5', padding: '2px 8px', borderRadius: '12px' }}>
                      • Tersedia
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#0c4a6e' }}>
                      {selectedAdd.stock} {selectedAdd.form} + {stockForm.quantity} {selectedAdd.form} = {Number(selectedAdd.stock) + Number(stockForm.quantity)} {selectedAdd.form}
                    </span>
                    <span style={{ fontSize: '11px', color: '#0284c7' }}>Batas Min: {selectedAdd.min_stock_alert}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#0369a1', paddingTop: '8px', borderTop: '1px solid #e0f2fe' }}>
                    <CheckCircle2 size={14} style={{ color: '#0284c7' }} />
                    <span>Stok berada di atas batas aman minimum ({selectedAdd.min_stock_alert} {selectedAdd.form})</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '12px' }}>Riwayat Stok Masuk Terkini</h3>
              {loadingTransactions ? (
                <div className="loading-panel">Memuat riwayat transaksi...</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {transactions?.filter(tx => tx.type === 'masuk').slice(0, 10).map((tx) => (
                    <div key={tx.id} style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, marginBottom: '4px' }}>
                        <span>{tx.medicine?.name || 'Obat'}</span>
                        <span style={{ color: '#059669' }}>+{tx.quantity}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px' }}>
                        <span>{new Date(tx.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}</span>
                        <span>Stok: {tx.stock_before} → {tx.stock_after}</span>
                      </div>
                      {tx.notes && <div style={{ color: '#94a3b8', fontSize: '10px', marginTop: '4px' }}>{tx.notes}</div>}
                    </div>
                  ))}
                  {(!transactions || !transactions.filter(tx => tx.type === 'masuk').length) && (
                    <div className="empty-state">Belum ada riwayat stok masuk.</div>
                  )}
                </div>
              )}
            </div>
          )}
        </SlideOver>
      )}

    </section>
  )
}

export function AdminNotificationsPage() {
  const { data: notifications, loading, error, refresh } = useAdminData('/admin/notifications')
  const { data: users } = useAdminData('/admin/dashboard/stats', {})
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Semua Kategori')
  const [period, setPeriod] = useState('Semua Periode')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ category: 'Informasi Klinik', title: '', message: '', target_role: 'all' })

  const totalUsers = (users?.stats?.total_patients || 0) + (users?.stats?.active_doctors || 0)

  const filtered = notifications.filter((item) => {
    const matchCategory = category === 'Semua Kategori' || item.category === category
    const matchSearch = `${item.title} ${item.message}`.toLowerCase().includes(search.toLowerCase())
    
    let matchPeriod = true
    const itemDate = new Date(item.created_at)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    if (period === 'Hari Ini') {
      const itemDay = new Date(itemDate)
      itemDay.setHours(0, 0, 0, 0)
      matchPeriod = itemDay.getTime() === today.getTime()
    }
    
    return matchCategory && matchSearch && matchPeriod
  })

  const resetForm = () => {
    setForm({ category: 'Informasi Klinik', title: '', message: '', target_role: 'all' })
  }

  const publish = async (event) => {
    event.preventDefault()
    if (!form.category || !form.title.trim() || !form.message.trim() || !form.target_role) {
      toast.error('Semua field wajib harus diisi.')
      return
    }
    try {
      await api.post('/admin/notifications', form)
      resetForm()
      setShowForm(false)
      toast.success('Notifikasi berhasil dikirim kepada target.')
      refresh()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Notifikasi gagal dikirim.')
    }
  }

  return (
    <section>
      <PageHeading
        eyebrow="INFORMASI PENGGUNA"
        title="Kelola Notifikasi Pengguna"
        description="Kelola pengumuman klinik, perubahan jadwal dokter, dan siaran darurat untuk mahasiswa, dosen, serta staf kampus Politeknik Negeri Lampung."
        action={
          <button 
            className="primary-button admin-action" 
            onClick={() => setShowForm(!showForm)} 
            style={{ height: '40px', padding: '0 20px', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', border: 'none', background: '#0060a9', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.12)' }}
          >
            <Plus size={16} /> Buat Notifikasi Baru
          </button>
        }
      />
      {error && <Alert>{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {showForm && (
          <div className="lg:col-span-5">
            <div className="surface-card">
              <div className="surface-heading" style={{ paddingBottom: '16px' }}>
                <div>
                  <span className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', color: '#10b981' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                    BUAT NOTIFIKASI BARU
                  </span>
                  <h2 style={{ fontSize: '17px', marginTop: '6px' }}>Buat Notifikasi Baru</h2>
                  <p style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>Kirim pemberitahuan resmi klinik kepada target pengguna tertentu.</p>
                </div>
              </div>

              <form onSubmit={publish} style={{ padding: '16px', borderTop: '1px solid #e2e8f0' }}>
                <label style={{ display: 'block', marginBottom: '14px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '8px' }}>KATEGORI NOTIFIKASI *</span>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {['Jadwal Dokter Berubah', 'Informasi Klinik', 'Pengumuman'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setForm({ ...form, category: cat })}
                        style={{ padding: '6px 12px', fontSize: '11px', fontWeight: 600, borderRadius: '16px', border: form.category === cat ? '1.5px solid #0060a9' : '1px solid #cbd5e1', background: form.category === cat ? '#e0f2fe' : '#fff', color: form.category === cat ? '#0060a9' : '#64748b', cursor: 'pointer' }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </label>

                <label style={{ display: 'block', marginBottom: '14px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '8px' }}>JUDUL NOTIFIKASI *</span>
                  <input
                    required
                    maxLength={150}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Contoh: Perubahan Jam Pelayanan Klinik"
                    style={{ width: '100%', height: '40px', padding: '0 14px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC' }}
                  />
                </label>

                <label style={{ display: 'block', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>ISI PESAN NOTIFIKASI *</span>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>{form.message.length} / 500</span>
                  </div>
                  <textarea
                    required
                    maxLength={500}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Tuliskan isi pesan..."
                    style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC', minHeight: '100px' }}
                  />
                </label>

                <label style={{ display: 'block' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>TARGET PENERIMA *</span>
                  <select
                    value={form.target_role}
                    onChange={(e) => setForm({ ...form, target_role: e.target.value })}
                    style={{ width: '100%', height: '40px', padding: '0 14px', fontSize: '14px', border: '1px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC' }}
                  >
                    <option value="all">Semua Pengguna</option>
                    <option value="patient">Pasien</option>
                    <option value="doctor">Dokter</option>
                  </select>
                </label>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
                  <button type="button" onClick={resetForm} style={{ height: '40px', padding: '0 20px', borderRadius: '10px', border: 'none', background: '#F1F5F9', color: '#334155', fontSize: '14px', fontWeight: 500, cursor: 'pointer' }}>Reset Form</button>
                  <button type="submit" style={{ height: '40px', padding: '0 22px', borderRadius: '10px', border: 'none', background: '#0060a9', color: '#fff', fontSize: '14px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}><Send size={16} /> Kirim Notifikasi</button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className={showForm ? 'lg:col-span-7' : 'lg:col-span-12'}>
          <div className="surface-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', borderBottom: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari judul, kategori, atau isi pesan..."
                  style={{ width: '100%', height: '40px', padding: '0 14px 0 40px', borderRadius: '10px', border: '1px solid #E2E8F0', background: '#F8FAFC', fontSize: '14px', outline: 'none' }}
                />
              </div>
              <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ height: '40px', padding: '0 34px 0 14px', borderRadius: '10px', border: '1px solid #E2E8F0', background: '#fff', fontSize: '14px', cursor: 'pointer' }}>
                <option>Semua Kategori</option>
                <option>Jadwal Dokter Berubah</option>
                <option>Informasi Klinik</option>
                <option>Pengumuman</option>
              </select>
              <select value={period} onChange={(e) => setPeriod(e.target.value)} style={{ height: '40px', padding: '0 34px 0 14px', borderRadius: '10px', border: '1px solid #E2E8F0', background: '#fff', fontSize: '14px', cursor: 'pointer' }}>
                <option>Semua Periode</option>
                <option>Hari Ini</option>
              </select>
              <button onClick={refresh} style={{ width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #E2E8F0', background: '#fff', color: '#475569', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>

            {loading ? (
              <div className="loading-panel">Memuat notifikasi…</div>
            ) : (
              <div style={{ padding: '16px' }}>
                {filtered.map((item) => (
                  <article key={item.id} style={{ marginBottom: '12px', padding: '14px', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#fff' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                      <span style={{ padding: '4px 8px', fontSize: '10px', fontWeight: 600, borderRadius: '12px', background: '#dbeafe', color: '#1e40af', textTransform: 'uppercase' }}>{item.category || 'Informasi'}</span>
                      <time style={{ fontSize: '11px', color: '#64748b', marginLeft: 'auto' }}>{new Date(item.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}</time>
                    </div>
                    <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>{item.title}</h3>
                    <p style={{ fontSize: '12px', color: '#475569' }}>{item.message}</p>
                  </article>
                ))}
                {!filtered.length && <div className="empty-state">Belum ada notifikasi.</div>}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
