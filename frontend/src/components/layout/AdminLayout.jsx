import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, CalendarDays, ClipboardList, Home, LogOut, Menu, Pill, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import clinicLogo from '../../assets/clinic-admin-logo.png'
import './admin-layout.css'
import './admin-content.css'

const navigation = [
  { to: '/admin', label: 'Dashboard', icon: Home, end: true },
  { to: '/admin/queues', label: 'Kelola Antrean', icon: ClipboardList },
  { to: '/admin/schedules', label: 'Jadwal Dokter', icon: CalendarDays },
  { to: '/admin/medicines', label: 'Obat', icon: Pill },
  { to: '/admin/notifications', label: 'Kelola Notifikasi', icon: Bell },
]

const breadcrumbLabels = {
  '/admin': 'Beranda',
  '/admin/queues': 'Kelola Antrean',
  '/admin/schedules': 'Jadwal Dokter',
  '/admin/medicines': 'Obat',
  '/admin/notifications': 'Kelola Notifikasi',
}

function useHoverCapable() {
  const [hoverCapable, setHoverCapable] = useState(() => (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches
  ))

  useEffect(() => {
    const query = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = (event) => setHoverCapable(event.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return hoverCapable
}

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const collapseTimer = useRef(null)
  const hoverCapable = useHoverCapable()

  const displayName = user?.name || 'Administrator Klinik'
  const roleLabel = 'Administrator'
  const currentLabel = breadcrumbLabels[location.pathname] || 'Beranda'
  const showLabels = !collapsed || mobileOpen

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('keydown', handleEscape)
      window.clearTimeout(collapseTimer.current)
    }
  }, [])

  function closeMenus() {
    setMobileOpen(false)
  }

  async function handleLogout() {
    closeMenus()
    await logout()
    navigate('/login', { replace: true })
  }

  function handleSidebarEnter() {
    if (!hoverCapable) return
    window.clearTimeout(collapseTimer.current)
    setCollapsed(false)
  }

  function handleSidebarLeave() {
    if (!hoverCapable) return
    window.clearTimeout(collapseTimer.current)
    collapseTimer.current = window.setTimeout(() => setCollapsed(true), 140)
  }

  function handleSidebarFocus() {
    window.clearTimeout(collapseTimer.current)
    setCollapsed(false)
  }

  function handleSidebarBlur(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      window.clearTimeout(collapseTimer.current)
      collapseTimer.current = window.setTimeout(() => setCollapsed(true), 140)
    }
  }

  return (
    <div className={`admin-nav-shell${collapsed ? ' is-collapsed' : ''}`}>
      <header className="admin-nav-topbar">
        <div className="admin-nav-topbar-left">
          <button
            type="button"
            className="admin-nav-mobile-toggle"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="admin-nav-brand">
            <img src={clinicLogo} alt="Logo Klinik Polinela" />
            <strong>Klinik Polinela</strong>
          </div>
          <span className="admin-nav-topbar-divider" />
          <div className="admin-nav-breadcrumb">
            <span>{roleLabel}</span>
            <span className="admin-nav-breadcrumb-sep">/</span>
            <strong>{currentLabel}</strong>
          </div>
        </div>

        <div className="admin-nav-topbar-right">
          <div className="admin-nav-profile-identity">
            <span className="admin-nav-avatar">{displayName[0]?.toUpperCase()}</span>
            <span className="admin-nav-profile-copy">
              <strong>{displayName}</strong>
              <span>{roleLabel}</span>
            </span>
          </div>
        </div>
      </header>

      {mobileOpen && <div className="admin-nav-backdrop" onClick={() => setMobileOpen(false)} />}

      <div className="admin-nav-body">
        <aside
          className={`admin-nav-sidebar${mobileOpen ? ' is-open' : ''}`}
          tabIndex={-1}
          aria-label="Navigasi Administrator"
          onMouseEnter={handleSidebarEnter}
          onMouseLeave={handleSidebarLeave}
          onFocus={handleSidebarFocus}
          onBlur={handleSidebarBlur}
        >
          <div className="admin-nav-sidebar-head">
            <div className="admin-nav-sidebar-identity">
              <img src={clinicLogo} alt="Logo Klinik Polinela" />
              {showLabels && (
                <div>
                  <strong>Klinik Polinela</strong>
                  <span>Politeknik Negeri Lampung</span>
                </div>
              )}
            </div>
          </div>

          <nav className="admin-nav-menu" aria-label="Menu Administrator">
            {showLabels && <span className="admin-nav-caption">MENU ADMINISTRATOR</span>}
            {navigation.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={`${to}-${label}`}
                to={to}
                end={end}
                title={label}
                data-tooltip={showLabels ? undefined : label}
                onClick={closeMenus}
                className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}
              >
                <Icon size={19} strokeWidth={2} />
                {showLabels && <span>{label}</span>}
              </NavLink>
            ))}
          </nav>

          <div className="admin-nav-sidebar-bottom">
            <div className="admin-nav-sidebar-profile" title={displayName}>
              <span className="admin-nav-avatar">{displayName[0]?.toUpperCase()}</span>
              {showLabels && (
                <div className="admin-nav-sidebar-profile-copy">
                  <strong>{displayName}</strong>
                  <span>{roleLabel}</span>
                </div>
              )}
            </div>
            <button
              type="button"
              className="admin-nav-logout"
              title="Keluar Sesi"
              data-tooltip={showLabels ? undefined : 'Keluar Sesi'}
              onClick={handleLogout}
            >
              <LogOut size={17} />
              {showLabels && <span>Keluar Sesi</span>}
            </button>
          </div>
        </aside>

        <main className="admin-nav-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
