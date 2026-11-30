import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ClipboardList, Home, LogOut, Menu, User, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { resolveDoctorDisplayName } from '../../utils/doctorIdentity'
import DoctorNotificationBell from './DoctorNotificationBell'
import api from '../../services/api'
import clinicLogo from '../../assets/clinic-admin-logo.png'
import './doctor-layout.css'

// Portal Dokter hanya memiliki tiga menu. Riwayat Pemeriksaan berada di
// dalam halaman Anamnesis (tab), bukan sebagai menu tersendiri.
const navigation = [
  { to: '/doctor', label: 'Beranda', icon: Home, end: true },
  { to: '/doctor/anamnesis', label: 'Anamnesis', icon: ClipboardList },
  { to: '/doctor/profile', label: 'Profil', icon: User },
]

const breadcrumbLabels = {
  '/doctor': 'Beranda',
  '/doctor/anamnesis': 'Anamnesis',
  '/doctor/queues': 'Anamnesis',
  '/doctor/records': 'Anamnesis',
  '/doctor/profile': 'Profil',
  '/doctor/notifications': 'Notifikasi',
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

export default function DoctorLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [doctorProfile, setDoctorProfile] = useState(null)
  const collapseTimer = useRef(null)
  const hoverCapable = useHoverCapable()

  // Nama berasal dari akun yang sedang login; informasi profesi dari relasi
  // profil dokter milik akun tersebut (endpoint sudah dibatasi role doctor).
  const displayName = resolveDoctorDisplayName(user?.name, doctorProfile?.user?.name)
  const photoUrl = user?.photo_url || ''
  const specialization = doctorProfile?.specialization || ''
  const clinicType = doctorProfile?.clinic_type || ''
  const currentLabel = breadcrumbLabels[location.pathname] || 'Beranda'
  const showLabels = !collapsed || mobileOpen

  useEffect(() => {
    let aktif = true
    const fetchProfile = () => api.get('/doctor/dashboard')
      .then(({ data }) => {
        if (aktif) setDoctorProfile(data.data?.doctor || null)
      })
      .catch(() => {
        // Fallback tetap memakai identitas akun + label generik.
      })

    fetchProfile()
    window.addEventListener('clinic:doctor-profile-updated', fetchProfile)
    return () => {
      aktif = false
      window.removeEventListener('clinic:doctor-profile-updated', fetchProfile)
    }
  }, [])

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
    <div className={`doctor-nav-shell${collapsed ? ' is-collapsed' : ''}`}>
      <header className="doctor-nav-topbar">
        <div className="doctor-nav-topbar-left">
          <button
            type="button"
            className="doctor-nav-mobile-toggle"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="doctor-nav-brand">
            <img src={clinicLogo} alt="Logo Klinik Polinela" />
            <strong>Klinik Polinela</strong>
          </div>
          <span className="doctor-nav-topbar-divider" />
          <div className="doctor-nav-breadcrumb">
            <span>Portal Dokter</span>
            <span className="doctor-nav-breadcrumb-sep">/</span>
            <strong>{currentLabel}</strong>
          </div>
        </div>

        <div className="doctor-nav-topbar-right">
          <DoctorNotificationBell />
          <div className="doctor-nav-profile-identity">
            <span className="doctor-nav-avatar">
                {photoUrl ? <img src={photoUrl} alt={displayName} /> : displayName[0]?.toUpperCase()}
              </span>
            <span className="doctor-nav-profile-copy">
              <strong>{displayName}</strong>
              <span>{specialization || 'Profil Dokter'}</span>
            </span>
          </div>
        </div>
      </header>

      {mobileOpen && <div className="doctor-nav-backdrop" onClick={() => setMobileOpen(false)} />}

      <div className="doctor-nav-body">
        <aside
          className={`doctor-nav-sidebar${mobileOpen ? ' is-open' : ''}`}
          tabIndex={-1}
          aria-label="Navigasi Dokter"
          onMouseEnter={handleSidebarEnter}
          onMouseLeave={handleSidebarLeave}
          onFocus={handleSidebarFocus}
          onBlur={handleSidebarBlur}
        >
          <div className="doctor-nav-sidebar-head">
            <div className="doctor-nav-sidebar-identity">
              <img src={clinicLogo} alt="Logo Klinik Polinela" />
              {showLabels && (
                <div>
                  <strong>Klinik Polinela</strong>
                  <span>Politeknik Negeri Lampung</span>
                </div>
              )}
            </div>
          </div>

          <nav className="doctor-nav-menu" aria-label="Menu Dokter">
            {showLabels && <span className="doctor-nav-caption">MENU DOKTER</span>}
            {navigation.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={`${to}-${label}`}
                to={to}
                end={end}
                title={label}
                data-tooltip={showLabels ? undefined : label}
                onClick={closeMenus}
                className={({ isActive }) => `doctor-nav-link${isActive ? ' is-active' : ''}`}
              >
                <Icon size={19} strokeWidth={2} />
                {showLabels && <span>{label}</span>}
              </NavLink>
            ))}
          </nav>

          <div className="doctor-nav-sidebar-bottom">
            <div className="doctor-nav-sidebar-profile" title={displayName}>
              <span className="doctor-nav-avatar">
                {photoUrl ? <img src={photoUrl} alt={displayName} /> : displayName[0]?.toUpperCase()}
              </span>
              {showLabels && (
                <div className="doctor-nav-sidebar-profile-copy">
                  <strong>{displayName}</strong>
                  <span>{clinicType || specialization || 'Dokter'}</span>
                </div>
              )}
            </div>
            <button
              type="button"
              className="doctor-nav-logout"
              title="Keluar Sesi"
              data-tooltip={showLabels ? undefined : 'Keluar Sesi'}
              onClick={handleLogout}
            >
              <LogOut size={17} />
              {showLabels && <span>Keluar Sesi</span>}
            </button>
          </div>
        </aside>

        <main className="doctor-nav-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
