import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronRight } from 'lucide-react'
import api from '../../services/api'
import '../../pages/doctor/doctor-notifications.css'

function formatWaktu(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date)
}

export default function DoctorNotificationBell() {
  const navigate = useNavigate()
  const location = useLocation()
  const wrapRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadNotifications = useCallback(() => (
    api.get('/doctor/notifications')
      .then(({ data }) => {
        setItems(Array.isArray(data?.data) ? data.data : [])
        setError('')
      })
      .catch(() => setError('Notifikasi belum dapat dimuat.'))
      .finally(() => setLoading(false))
  ), [])

  useEffect(() => {
    setLoading(true)
    loadNotifications()
    const timer = window.setInterval(loadNotifications, 30000)
    return () => window.clearInterval(timer)
  }, [loadNotifications])

  useEffect(() => { setOpen(false) }, [location.pathname])

  useEffect(() => {
    function handlePointerDown(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false)
    }
    function handleEscape(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const unread = items.filter((item) => !item.is_read).length

  async function handleOpenItem(item) {
    if (!item.is_read) {
      try {
        await api.patch(`/doctor/notifications/${item.id}/read`)
        setItems((current) => current.map((row) => (
          row.id === item.id
            ? { ...row, is_read: true, read_at: new Date().toISOString() }
            : row
        )))
        setError('')
      } catch {
        setError('Notifikasi gagal ditandai dibaca.')
      }
    }
    setOpen(false)
    navigate('/doctor/notifications', { state: { focusId: item.id } })
  }

  return (
    <div className="doctor-notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`doctor-notif-button${open ? ' is-open' : ''}`}
        onClick={() => setOpen((current) => !current)}
        aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'}
        aria-expanded={open}
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="doctor-notif-badge">{unread > 99 ? '99+' : unread}</span>
        )}
      </button>

      {open && (
        <div className="doctor-notif-dropdown" aria-label="Daftar notifikasi dokter">
          <div className="doctor-notif-dropdown-head">
            <strong>Notifikasi</strong>
            <span>{unread} belum dibaca</span>
          </div>

          {error && <p className="doctor-notif-inline-error">{error}</p>}

          {loading ? (
            <div className="doctor-notif-empty">Memuat notifikasi…</div>
          ) : items.length ? (
            <div className="doctor-notif-list">
              {items.map((item) => {
                const notification = item.notification || {}
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`doctor-notif-item${item.is_read ? ' is-read' : ' is-unread'}`}
                    onClick={() => handleOpenItem(item)}
                  >
                    <span className="doctor-notif-dot" aria-hidden="true" />
                    <span className="doctor-notif-item-copy">
                      <strong>{notification.title || 'Notifikasi'}</strong>
                      <p>{notification.message || 'Tidak ada isi pesan.'}</p>
                      <span className="doctor-notif-meta">
                        {notification.category || 'Informasi Klinik'} · {formatWaktu(notification.created_at)}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="doctor-notif-empty">Belum ada notifikasi untuk akun dokter ini.</div>
          )}

          <div className="doctor-notif-dropdown-foot">
            <Link to="/doctor/notifications" onClick={() => setOpen(false)}>
              Lihat seluruh notifikasi <ChevronRight size={13} />
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
