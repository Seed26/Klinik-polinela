import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  HeartPulse,
  RefreshCw,
  Search,
  Stethoscope,
  Users,
} from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { DOCTOR_FALLBACK_NAME, resolveDoctorDisplayName } from '../../utils/doctorIdentity'
import './doctor-dashboard.css'

const civitasLabels = {
  mahasiswa: 'Mahasiswa',
  dosen: 'Dosen',
  tendik: 'Tendik',
}

function jamJakarta() {
  return Number(new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(new Date()))
}

function hariJakarta() {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', timeZone: 'Asia/Jakarta' }).format(new Date())
}

function tanggalJakarta() {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date())
}

function sapa() {
  const jam = jamJakarta()
  if (jam < 11) return 'Selamat pagi'
  if (jam < 15) return 'Selamat siang'
  if (jam < 18) return 'Selamat sore'
  return 'Selamat malam'
}

function formatJam(value) {
  return value ? value.replace(':', '.') : '—'
}

function menitDariJam(value) {
  if (!value) return 0
  const [jam, menit] = value.split(':').map(Number)
  return jam * 60 + (menit || 0)
}

function menitSekarangJakarta() {
  const menit = Number(new Intl.DateTimeFormat('en-GB', {
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date()))
  return jamJakarta() * 60 + menit
}

function statusKelas(status) {
  if (status === 'Selesai') return 'done'
  if (status === 'Diperiksa') return 'process'
  return 'waiting'
}

function shiftLabel(startTime) {
  const jam = menitDariJam(startTime) / 60
  if (jam < 11) return 'Shift Pagi'
  if (jam < 15) return 'Shift Siang'
  return 'Shift Sore'
}

export default function DoctorDashboardPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [payload, setPayload] = useState(null)
  const [schedules, setSchedules] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(() => (
    Promise.all([
      api.get('/doctor/dashboard'),
      api.get('/public/schedules').catch(() => ({ data: { data: [] } })),
    ])
      .then(([dashboardRes, scheduleRes]) => {
        setPayload(dashboardRes.data.data)
        const doctorId = dashboardRes.data.data?.doctor?.id
        const semua = scheduleRes.data?.data || []
        setSchedules(semua.filter((item) => item.doctor_profile_id === doctorId || item.doctor_profile?.id === doctorId))
      })
      .catch((err) => setError(err.response?.data?.message || 'Data dashboard belum dapat dimuat. Pastikan API berjalan.'))
      .finally(() => setLoading(false))
  ), [])

  useEffect(() => { loadData() }, [loadData])

  function handleRefresh() {
    setLoading(true)
    setError('')
    loadData()
  }

  const doctor = payload?.doctor || {}
  // Prioritaskan akun yang sedang login, lalu relasi profil dokter dari API.
  const namaDokter = resolveDoctorDisplayName(user?.name, doctor.user?.name)
  const firstName = namaDokter === DOCTOR_FALLBACK_NAME
    ? namaDokter
    : (namaDokter.replace(/^dr\.?\s*/i, '').split(' ')[0] || 'Dokter')
  const greetingName = namaDokter === DOCTOR_FALLBACK_NAME ? namaDokter : `Dokter ${firstName}`
  const stats = payload?.stats || {}
  const queues = useMemo(
    () => (payload?.queues || []).filter((item) => item.status !== 'Menunggu Konfirmasi'),
    [payload]
  )

  const todaySchedule = useMemo(() => {
    const hari = hariJakarta()
    const aktif = schedules.filter((item) => item.day === hari && item.is_active !== false)
    return aktif.sort((a, b) => formatJam(a.start_time).localeCompare(formatJam(b.start_time)))[0] || null
  }, [schedules])

  const onDuty = useMemo(() => {
    if (!todaySchedule) return false
    const sekarang = menitSekarangJakarta()
    return sekarang >= menitDariJam(todaySchedule.start_time) && sekarang <= menitDariJam(todaySchedule.end_time)
  }, [todaySchedule])

  const filteredQueues = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return queues
    return queues.filter((item) => {
      const pasien = item.patient_profile || {}
      const pengguna = pasien.user || {}
      return [
        item.queue_number,
        pengguna.name,
        pasien.identifier_number,
        pasien.study_program,
        pasien.civitas_type && (civitasLabels[pasien.civitas_type] || pasien.civitas_type),
        item.status,
      ].some((value) => String(value || '').toLowerCase().includes(keyword))
    })
  }, [queues, search])

  return (
    <section className="doctor-dash">
      <div className="doctor-dash-top">
        <article className="doctor-welcome-card">
          <span className="doctor-welcome-kicker">
            <HeartPulse size={14} /> DASHBOARD PELAYANAN MEDIS
          </span>
          <h1>Selamat Datang {greetingName}!</h1>
          <p>
            {sapa()}, selamat beraktivitas. Berikut ringkasan antrean pemeriksaan
            pasien kampus hari ini, {tanggalJakarta()}.
          </p>
          <div className="doctor-welcome-actions">
            <button type="button" className="doctor-welcome-btn" onClick={() => navigate('/doctor/anamnesis')}>
              <Stethoscope size={17} /> Mulai Pemeriksaan (Anamnesis)
            </button>
          </div>
          <span className="doctor-welcome-decor" aria-hidden="true" />
        </article>

        <div className="doctor-dash-side">
          <div className="doctor-stat-grid">
            <article className="doctor-stat-card">
              <span className="doctor-stat-icon waiting"><Users size={18} /></span>
              <span>
                <strong>{stats.waiting ?? 0}</strong>
                <small>pasien menunggu</small>
              </span>
            </article>
            <article className="doctor-stat-card">
              <span className="doctor-stat-icon done"><CheckCircle2 size={18} /></span>
              <span>
                <strong>{stats.completed ?? 0}</strong>
                <small>selesai diperiksa</small>
              </span>
            </article>
          </div>

          <article className="doctor-schedule-card">
            <div className="doctor-schedule-head">
              <span className="doctor-schedule-label"><CalendarDays size={15} /> JADWAL HARI INI</span>
              <span className={`doctor-duty-badge${onDuty ? ' is-active' : ''}`}>
                <i /> {onDuty ? 'Sedang bertugas' : (todaySchedule ? 'Di luar jam praktik' : 'Tidak ada jadwal')}
              </span>
            </div>
            {todaySchedule ? (
              <>
                <strong className="doctor-schedule-time">
                  {formatJam(todaySchedule.start_time)} – {formatJam(todaySchedule.end_time)}
                </strong>
                <p className="doctor-schedule-meta">
                  {shiftLabel(todaySchedule.start_time)} • {namaDokter || todaySchedule.doctor_profile?.user?.name || 'Dokter Klinik'}
                </p>
              </>
            ) : (
              <>
                <strong className="doctor-schedule-time">—</strong>
                <p className="doctor-schedule-meta">Belum ada jadwal aktif untuk hari {hariJakarta()}.</p>
              </>
            )}
          </article>
        </div>
      </div>

      <div className="doctor-section-title">
        <ClipboardList size={18} /> <h2>Antrean Pasien hari ini</h2>
        <span className="doctor-section-count">{queues.length} pasien</span>
      </div>

      <article className="doctor-queue-card">
        <div className="doctor-queue-card-head">
          <div>
            <h3>Daftar Antrean Pasien Hari Ini</h3>
            <p>Kelola antrean pasien dan buka formulir Anamnesis untuk mulai pemeriksaan.</p>
          </div>
          <button type="button" className="doctor-refresh-btn" onClick={handleRefresh} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'is-spinning' : ''} /> Muat Ulang
          </button>
        </div>

        <label className="doctor-search">
          <Search size={17} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama pasien, NPM/NIP, nomor antrean, atau kategori..."
            aria-label="Cari antrean pasien"
          />
        </label>

        {error && <div className="doctor-alert">{error}</div>}

        <div className="doctor-table-wrap">
          <table className="doctor-queue-table">
            <thead>
              <tr>
                <th>Nomor Antrean</th>
                <th>Antrean Pasien</th>
                <th>Kategori</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="doctor-empty-cell">Memuat antrean pasien…</td></tr>
              ) : filteredQueues.length === 0 ? (
                <tr><td colSpan="4" className="doctor-empty-cell">
                  {search ? 'Tidak ada antrean yang cocok dengan pencarian.' : 'Belum ada antrean pasien hari ini.'}
                </td></tr>
              ) : filteredQueues.map((item) => {
                const pasien = item.patient_profile || {}
                const pengguna = pasien.user || {}
                return (
                  <tr key={item.id}>
                    <td><span className="doctor-queue-number">{item.queue_number || '—'}</span></td>
                    <td>
                      <div className="doctor-patient-cell">
                        <strong>{pengguna.name || 'Nama pasien tidak tersedia'}</strong>
                        <small>
                          {pasien.identifier_number || 'NPM/NIP belum tersedia'}
                          {pasien.study_program ? ` • ${pasien.study_program}` : ''}
                        </small>
                      </div>
                    </td>
                    <td>
                      <span className="doctor-category">
                        {(pasien.civitas_type && (civitasLabels[pasien.civitas_type] || pasien.civitas_type)) || '—'}
                      </span>
                    </td>
                    <td>
                      <span className={`doctor-status-pill ${statusKelas(item.status)}`}>
                        {item.status || 'Menunggu'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="doctor-queue-footer">
          <span><Clock3 size={14} /> Data diperbaruhi otomatis dari antrean hari ini.</span>
          <button type="button" onClick={() => navigate('/doctor/anamnesis')}>
            Buka Anamnesis <Stethoscope size={14} />
          </button>
        </div>
      </article>
    </section>
  )
}
