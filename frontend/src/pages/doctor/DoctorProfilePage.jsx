import { useCallback, useEffect, useState } from 'react'
import { Camera, Pencil, ShieldCheck, User, X } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { resolveDoctorDisplayName } from '../../utils/doctorIdentity'
import './doctor-portal.css'

const emptyForm = {
  name: '',
  phone: '',
  specialization: '',
  sip_number: '',
  clinic_type: '',
  bio: '',
}

const photoTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxPhotoSize = 2 * 1024 * 1024

function EditField({ label, name, value, onChange, error, required, textarea, wide, readOnly }) {
  return (
    <label className={`doctor-profile-form-field${wide ? ' is-wide' : ''}`}>
      <span>{label}{required ? ' *' : ''}</span>
      {readOnly ? (
        <input type="text" value={value} readOnly className="doctor-profile-form-field-readonly" />
      ) : textarea ? (
        <textarea rows={3} value={value} onChange={(event) => onChange(name, event.target.value)} />
      ) : (
        <input type="text" value={value} onChange={(event) => onChange(name, event.target.value)} />
      )}
      {error && <em>{error}</em>}
    </label>
  )
}

export default function DoctorProfilePage() {
  const { user, refreshUser } = useAuth()
  const [doctor, setDoctor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editOpen, setEditOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [formErrors, setFormErrors] = useState({})
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  const loadProfile = useCallback(() => (
    api.get('/doctor/dashboard')
      .then(({ data }) => setDoctor(data.data?.doctor || null))
      .catch((err) => setError(err.response?.data?.message || 'Profil dokter belum dapat dimuat.'))
      .finally(() => setLoading(false))
  ), [])

  useEffect(() => { loadProfile() }, [loadProfile])
  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
  }, [photoPreview])

  const nama = resolveDoctorDisplayName(user?.name, doctor?.user?.name)
  const email = doctor?.user?.email || user?.email || '—'
  const photoUrl = doctor?.user?.photo_url || user?.photo_url || ''

  function openEdit() {
    setForm({
      name: user?.name || doctor?.user?.name || '',
      phone: user?.phone || doctor?.phone || '',
      specialization: doctor?.specialization || 'Dokter Umum',
      sip_number: doctor?.sip_number || '',
      clinic_type: doctor?.clinic_type || '',
      bio: doctor?.bio || '',
    })
    setFormErrors({})
    setSaveError('')
    setPhotoFile(null)
    setPhotoPreview(null)
    setEditOpen(true)
  }

  function closeEdit() {
    setEditOpen(false)
    setFormErrors({})
    setSaveError('')
    setPhotoFile(null)
    setPhotoPreview(null)
  }

  function setField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setFormErrors((current) => ({ ...current, [field]: '' }))
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!photoTypes.includes(file.type)) {
      setFormErrors((current) => ({ ...current, photo: 'Format foto harus JPG, PNG, atau WebP.' }))
      return
    }
    if (file.size > maxPhotoSize) {
      setFormErrors((current) => ({ ...current, photo: 'Ukuran foto maksimal 2 MB.' }))
      return
    }

    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
    setFormErrors((current) => ({ ...current, photo: '' }))
  }

  function validate() {
    const next = {}
    if (!form.name.trim()) next.name = 'Nama lengkap wajib diisi.'
    if (form.phone.length > 50) next.phone = 'Nomor telepon maksimal 50 karakter.'
    if (!form.sip_number.trim()) next.sip_number = 'Nomor SIP wajib diisi.'
    if (!form.clinic_type.trim()) next.clinic_type = 'Jenis pelayanan wajib diisi.'
    if (photoFile && !photoTypes.includes(photoFile.type)) next.photo = 'Format foto harus JPG, PNG, atau WebP.'
    if (photoFile && photoFile.size > maxPhotoSize) next.photo = 'Ukuran foto maksimal 2 MB.'
    setFormErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!validate()) return

    setSaving(true)
    setSaveError('')

    const fields = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      specialization: form.specialization?.trim() || 'Dokter Umum',
      sip_number: form.sip_number.trim(),
      clinic_type: form.clinic_type.trim(),
      bio: form.bio,
    }

    try {
      let response
      if (photoFile) {
        const payload = new FormData()
        Object.entries(fields).forEach(([key, value]) => payload.append(key, value))
        payload.append('photo', photoFile)
        // PHP 8.3 tidak mengurai multipart pada PUT, sehingga file tidak masuk
        // ke $_FILES. Kirim POST dengan _method=PUT agar Laravel tetap
        // mencocokkan route PUT dan menerima file melalui $request->file('photo').
        payload.append('_method', 'PUT')
        response = await api.post('/auth/profile', payload)
      } else {
        response = await api.put('/auth/profile', fields)
      }

      const updated = response.data?.data
      if (updated) {
        setDoctor((current) => (current ? {
          ...current,
          user: {
            ...(current.user || {}),
            name: updated.name ?? current.user?.name,
            email: updated.email ?? current.user?.email,
            photo_url: updated.photo_url ?? null,
          },
          sip_number: updated.doctor_profile?.sip_number ?? current.sip_number,
          specialization: updated.doctor_profile?.specialization ?? current.specialization,
          clinic_type: updated.doctor_profile?.clinic_type ?? current.clinic_type,
          bio: updated.doctor_profile?.bio ?? current.bio,
        } : current))
      }

      await Promise.allSettled([refreshUser(), loadProfile()])
      window.dispatchEvent(new Event('clinic:doctor-profile-updated'))
      toast.success('Profil dokter berhasil disimpan.')
      closeEdit()
    } catch (err) {
      const response = err.response?.data
      if (response?.errors) {
        const mapped = {}
        Object.entries(response.errors).forEach(([key, messages]) => {
          mapped[key] = Array.isArray(messages) ? messages[0] : String(messages)
        })
        setFormErrors(mapped)

        // Field tanpa input tampilan (misalnya specialization) tetap harus terlihat jika validasi gagal.
        const visibleFields = ['name', 'phone', 'sip_number', 'clinic_type', 'bio', 'photo']
        const hiddenMessages = Object.entries(response.errors)
          .filter(([key]) => !visibleFields.includes(key))
          .map(([, messages]) => (Array.isArray(messages) ? messages[0] : String(messages)))
        if (hiddenMessages.length > 0) {
          setSaveError(`${response?.message || 'Profil gagal disimpan.'} ${hiddenMessages.join(' ')}`)
          return
        }
      }
      setSaveError(response?.message || 'Profil gagal disimpan. Periksa kembali data yang diisi.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="doctor-portal-page doctor-profile-page">
      <header className="doctor-portal-head">
        <span className="doctor-portal-kicker"><User size={14} /> PROFIL DOKTER</span>
        <h1>Profil Saya</h1>
        <p>Informasi akun dan data keprofesian dokter yang terdaftar di Klinik Polinela.</p>
      </header>

      {error && <div className="doctor-alert">{error}</div>}

      <div className="doctor-profile-wrapper">
        {/* Kolom kiri: Kartu Profil */}
        <article className="doctor-profile-card doctor-profile-card-left">
          <div className="doctor-profile-avatar-wrap">
            <span className="doctor-profile-avatar">
              {photoUrl ? (
                <img src={photoUrl} alt={nama} />
              ) : (
                <div>{nama[0]?.toUpperCase()}</div>
              )}
            </span>
            <button
              type="button"
              className="doctor-profile-camera-icon"
              onClick={openEdit}
              aria-label="Ganti foto profil"
              title="Ganti foto profil"
            >
              <Camera size={14} />
            </button>
          </div>
          <h2>{nama}</h2>
          <div className="doctor-profile-identity-text">
            <span>Klinik Polinela</span>
          </div>
        </article>

        {/* Kolom kanan: Informasi Profil */}
        <article className="doctor-profile-card doctor-profile-card-right">
          <h3>Data Diri</h3>

          <div className="doctor-profile-display">
            <div className="doctor-profile-row">
              <span>Nama Lengkap & Gelar</span>
              <strong>{nama}</strong>
            </div>
            <div className="doctor-profile-row">
              <span>NIP / Nomor SIP</span>
              <strong>{doctor?.sip_number || 'Belum tersedia'}</strong>
            </div>
            <div className="doctor-profile-row">
              <span>Unit Layanan</span>
              <strong>{doctor?.clinic_type || 'Belum tersedia'}</strong>
            </div>
            <div className="doctor-profile-row">
              <span>Email Institusi</span>
              <strong>{email}</strong>
            </div>
            <div className="doctor-profile-row">
              <span>Nomor WhatsApp / Darurat</span>
              <strong>{user?.phone || 'Belum tersedia'}</strong>
            </div>
          </div>

          {/* Tombol Edit Profil di kiri bawah kartu informasi putih */}
          <div className="doctor-profile-edit-container">
            <button type="button" className="doctor-profile-edit" onClick={openEdit} disabled={loading}>
              <Pencil size={15} /> Edit Profil
            </button>
          </div>
        </article>
      </div>

      <div className="doctor-profile-note">
        <ShieldCheck size={16} />
        <span>
          Data profil diambil langsung dari akun dan profesi dokter yang terdaftar.
          Perubahan disimpan hanya untuk akun dokter yang sedang login.
        </span>
      </div>

      {editOpen && (
        <div className="doctor-profile-modal-backdrop" onClick={(event) => event.target === event.currentTarget && closeEdit()}>
          <section className="doctor-profile-modal" role="dialog" aria-modal="true" aria-labelledby="doctor-profile-edit-title">
            <header className="doctor-profile-modal-head">
              <h3 id="doctor-profile-edit-title"><Pencil size={17} /> Edit Profil</h3>
              <button type="button" className="doctor-profile-modal-close" onClick={closeEdit} aria-label="Tutup">
                <X size={18} />
              </button>
            </header>
            <form onSubmit={handleSubmit}>
              <div className="doctor-profile-modal-body">
                {saveError && <div className="doctor-alert">{saveError}</div>}

                <div className="doctor-profile-photo-row">
                  <div className="doctor-profile-photo-preview">
                    {photoPreview || photoUrl
                      ? <img src={photoPreview || photoUrl} alt="Preview foto profil" />
                      : <span>{nama[0]?.toUpperCase()}</span>}
                  </div>
                  <div className="doctor-profile-photo-copy">
                    <strong>Foto Profil</strong>
                    <p>JPG, PNG, atau WebP · maksimal 2 MB</p>
                    <label className="doctor-profile-photo-button">
                      <Camera size={14} /> Pilih Foto
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
                    </label>
                    {formErrors.photo && <em className="doctor-profile-error">{formErrors.photo}</em>}
                  </div>
                </div>

                <div className="doctor-profile-form-grid">
                  <EditField
                    label="Nama Lengkap"
                    name="name"
                    value={form.name}
                    onChange={setField}
                    error={formErrors.name}
                    required
                    readOnly={false}
                  />
                  <EditField
                    label="Nomor WhatsApp"
                    name="phone"
                    value={form.phone}
                    onChange={setField}
                    error={formErrors.phone}
                    readOnly={false}
                  />
                  <EditField
                    label="Nomor SIP"
                    name="sip_number"
                    value={form.sip_number}
                    onChange={setField}
                    error={formErrors.sip_number}
                    readOnly={true}
                  />
                  <EditField
                    label="Unit Layanan"
                    name="clinic_type"
                    value={form.clinic_type}
                    onChange={setField}
                    error={formErrors.clinic_type}
                    readOnly={true}
                  />
                  <EditField
                    label="Biografi"
                    name="bio"
                    value={form.bio}
                    onChange={setField}
                    textarea
                    wide
                    readOnly={false}
                  />
                </div>
              </div>
              <footer className="doctor-profile-modal-footer">
                <button type="button" className="doctor-profile-modal-cancel" onClick={closeEdit} disabled={saving}>Batal</button>
                <button type="submit" className="doctor-profile-modal-save" disabled={saving}>
                  {saving ? 'Menyimpan…' : 'Simpan'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}
