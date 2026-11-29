import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Bell, Check, CheckCircle2, RefreshCw } from 'lucide-react'
import api from '../../services/api'
import './doctor-notifications.css'

function formatWaktuLengkap(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date)
}

export default function DoctorNotificationsPage() {
  const location = useLocation()
  const focusId = location.state?.focusId
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const loadNotifications = useCallback((isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    return api.get('/doctor/notifications')
      .then(({ data }) => {
        setItems(Array.isArray(data?.data) ? data.data : [])
        setError('')
      })
      .catch(() => setError('Riwayat notifikasi belum dapat dimuat.'))
      .finally(() => {
        setLoading(false)
        setRefreshing(false)
      })
  }, [])

  useEffect(() => { loadNotifications() }, [loadNotifications])

  async function handleMarkRead(item) {
    setActionError('')
    try {
      await api.patch(`/doctor/notifications/${item.id}/read`)
      setItems((current) => current.map((row) => (
        row.id === item.id
          ? { ...row, is_read: true, read_at: new Date().toISOString() }
          : row
      )))
    } catch {
      setActionError('Notifikasi gagal ditandai dibaca. Silakan coba lagi.')
    }
  }

  const unread = items.filter((item) => !item.is_read).length

  return (
    <section className="doctor-portal-page doctor-notif-page">
      <header className="doctor-notif-page-head">
        <span className="doctor-portal-kicker"><Bell size={14} /> NOTIFIKASI DOKTER</span>
        <h1>Riwayat Notifikasi</h1>
        <p>Notifikasi dari Kelola Notifikasi Admin yang ditujukan kepada akun dokter yang sedang login.</p>
      </header>

      {error && <div className="doctor-notif-alert">{error}</div>}
      {actionError && <div className="doctor-notif-alert">{actionError}</div>}

      <article className="doctor-notif-card">
        <div className="doctor-notif-card-head">
          <h2>Daftar Notifikasi</h2>
          <button
            type="button"
            className="doctor-notif-refresh"
            onClick={() => loadNotifications(true)}
            disabled={refreshing}
          >
            <RefreshCw size={14} className={refreshing ? 'is-spinning' : ''} />
            Muat Ulang
          </button>
        </div>

        {loading ? (
          <div className="doctor-notif-empty">Memuat riwayat notifikasi…</div>
        ) : items.length ? (
          items.map((item) => {
            const notification = item.notification || {}
            return (
              <div
                key={item.id}
                className={`doctor-notif-history-item${item.is_read ? ' is-read' : ' is-unread'}${focusId === item.id ? ' is-focused' : ''}`}
              >
                <span className="doctor-notif-history-icon">
                  {item.is_read ? <CheckCircle2 size={18} /> : <Bell size={18} />}
                </span>
                <div className="doctor-notif-history-copy">
                  <span className="doctor-notif-category">{notification.category || 'Informasi Klinik'}</span>
                  <h3>{notification.title || 'Notifikasi'}</h3>
                  <p>{notification.message || 'Tidak ada isi pesan.'}</p>
                  <div className="doctor-notif-history-foot">
                    <span className="doctor-notif-time">{formatWaktuLengkap(notification.created_at)}</span>
                    {item.is_read ? (
                      <span className="doctor-notif-read-label"><Check size={10} /> Sudah dibaca</span>
                    ) : (
                      <span className="doctor-notif-unread-label">Belum dibaca</span>
                    )}
                    {!item.is_read && (
                      <button type="button" className="doctor-notif-mark-btn" onClick={() => handleMarkRead(item)}>
                        Tandai dibaca
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        ) : (
          <div className="doctor-notif-empty">Belum ada notifikasi untuk akun dokter ini.</div>
        )}
      </article>

      {unread > 0 && (
        <div className="doctor-notif-page-summary">
          {unread} notifikasi belum dibaca.
        </div>
      )}
    </section>
  )
}
