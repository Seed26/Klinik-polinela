export const DOCTOR_FALLBACK_NAME = 'Dokter Klinik'

/**
 * Nama demo lama tidak ditampilkan di Portal Dokter.
 * Pemetaan ini hanya terjadi di lapisan tampilan: data akun dan profil dokter
 * di database tetap tidak diubah.
 */
function isDemoDoctorName(name) {
  const normalized = name.trim().toLowerCase()
  return (
    normalized === 'demo dokter dian' ||
    (normalized.includes('dian') && normalized.includes('demo')) ||
    normalized === 'dokter demo'
  )
}

/**
 * Mengambil nama pertama yang tersedia dari kandidat (akun login lebih dulu),
 * lalu mengganti identitas demo dengan nama fallback yang wajar.
 */
export function resolveDoctorDisplayName(...candidates) {
  const name = candidates.find(
    (value) => typeof value === 'string' && value.trim().length > 0,
  )?.trim()

  if (!name) return DOCTOR_FALLBACK_NAME
  if (isDemoDoctorName(name)) return DOCTOR_FALLBACK_NAME

  return name
}
