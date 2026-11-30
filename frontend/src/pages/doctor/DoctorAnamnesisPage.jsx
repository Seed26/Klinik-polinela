import { useState } from 'react'
import { ClipboardList, History, Stethoscope } from 'lucide-react'
import DoctorQueuesPage from './DoctorQueuesPage'
import DoctorRecordsPage from './DoctorRecordsPage'
import './doctor-portal.css'

/**
 * Halaman Anamnesis menggabungkan dua fitur yang sudah ada:
 * - Formulir pemeriksaan & antrean pasien (DoctorQueuesPage)
 * - Riwayat pemeriksaan (DoctorRecordsPage)
 * Saat formulir pemeriksaan dibuka, header dan tab disembunyikan agar
 * halaman pemeriksaan memakai seluruh area konten di sebelah sidebar.
 */
export default function DoctorAnamnesisPage({ initialTab = 'queues' }) {
  const [tab, setTab] = useState(initialTab)
  const [examMode, setExamMode] = useState(false)

  return (
    <section className={`doctor-portal-page${examMode ? ' is-exam-mode' : ''}`}>
      {!examMode && (
        <>
          <header className="doctor-portal-head">
            <div>
              <span className="doctor-portal-kicker"><Stethoscope size={14} /> PEMERIKSAAN PASIEN</span>
              <h1>Anamnesis</h1>
              <p>
                Periksa pasien yang menunggu dan lihat riwayat pemeriksaan yang telah Anda buat.
                Pilih tab di bawah untuk berpindah antara formulir dan riwayat.
              </p>
            </div>
          </header>

          <div className="doctor-anamnesis-tabs" role="tablist" aria-label="Bagian Anamnesis">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'queues'}
              className={tab === 'queues' ? 'is-active' : ''}
              onClick={() => setTab('queues')}
            >
              <ClipboardList size={17} /> Pemeriksaan Pasien
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'records'}
              className={tab === 'records' ? 'is-active' : ''}
              onClick={() => setTab('records')}
            >
              <History size={17} /> Riwayat Pemeriksaan
            </button>
          </div>
        </>
      )}

      <div className="doctor-anamnesis-panel" role="tabpanel">
        {tab === 'queues' ? <DoctorQueuesPage onExamModeChange={setExamMode} /> : <DoctorRecordsPage />}
      </div>
    </section>
  )
}
