'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Toaster } from 'react-hot-toast';
import TabelAbsensi from './components/TabelAbsensi';
import FormAbsensi from './components/FormAbsensi';
import DashboardAdmin from './components/DashboardAdmin';
import { useAuth } from './hooks/useAuth';
import { useAbsensi } from './hooks/useAbsensi';
import { useLaporan } from './hooks/useLaporan';
import FilterAbsensi from './components/FilterAbsensi';

export default function Home() {
  const router = useRouter();
  const { isCheckingAuth, isAdmin, currentUser, personel, handleLogout } = useAuth();
  const {
    statusKehadiran, setStatusKehadiran, loading, daftarAbsen,
    kameraTerbuka, setKameraTerbuka, webcamRef, handleAbsen, handleEdit, handleHapus
  } = useAbsensi(isCheckingAuth, currentUser, isAdmin, personel);

  const [filterTanggal, setFilterTanggal] = useState('');
  const [filterBulan, setFilterBulan] = useState('');
  const [kataKunci, setKataKunci] = useState('');
  const [halamanSaatIni, setHalamanSaatIni] = useState(1);
  const barisPerHalaman = 10;

  const hitungStatistik = () => {
    const dataGrafik: { [key: string]: number } = {};
    let kehadiranHariIni = 0;
    const tanggalHariIni = new Date().toISOString().split('T')[0];

    daftarAbsen.forEach((absen) => {
      const tanggal = absen.waktu_masuk?.split('T')[0];
      if (tanggal) {
        const isHadir = !absen.status_kehadiran || absen.status_kehadiran === 'Hadir';
        if (isHadir) {
          if (tanggal === tanggalHariIni) kehadiranHariIni += 1;
          dataGrafik[tanggal] = (dataGrafik[tanggal] || 0) + 1;
        }
      }
    });
    const labelTanggal = Object.keys(dataGrafik).sort().slice(-7);
    return { kehadiranHariIni, labelTanggal, jumlahHadir: labelTanggal.map((tgl) => dataGrafik[tgl]) };
  };

  const { kehadiranHariIni, labelTanggal, jumlahHadir } = hitungStatistik();
  const dataChart = {
    labels: labelTanggal,
    datasets: [{ label: 'Jumlah Hadir', data: jumlahHadir, backgroundColor: '#f1c40f', borderColor: '#001f3f', borderWidth: 1, borderRadius: 4 }]
  };
  const opsiChart = { responsive: true, plugins: { legend: { position: 'top' as const }, title: { display: true, text: 'Tren 7 Hari' } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } };

  const daftarAbsenTerfilter = daftarAbsen.filter((absen) => {
    const absenTanggal = absen.waktu_masuk?.split('T')[0];
    const absenBulan = absen.waktu_masuk?.substring(0, 7);
    const cocokTanggal = !filterTanggal || absenTanggal === filterTanggal;
    const cocokBulan = !filterBulan || absenBulan === filterBulan;
    const cocokNama = !kataKunci || (absen.nama_pegawai || '').toLowerCase().includes(kataKunci.toLowerCase());
    return cocokTanggal && cocokBulan && cocokNama;
  });

  const { unduhExcel, unduhPDF } = useLaporan(daftarAbsenTerfilter);
  const indexTerakhir = halamanSaatIni * barisPerHalaman;
  const indexPertama = indexTerakhir - barisPerHalaman;
  const dataTampil = daftarAbsenTerfilter.slice(indexPertama, indexTerakhir);
  const totalHalaman = Math.ceil(daftarAbsenTerfilter.length / barisPerHalaman);
  useEffect(() => { setHalamanSaatIni(1); }, [filterTanggal, filterBulan, kataKunci]);

  const tanggalHariIni = new Date().toISOString().split('T')[0];
  const absenPersonelHariIni = daftarAbsen.find((item) =>
    item.uid_personel === currentUser?.uid && item.waktu_masuk?.startsWith(tanggalHariIni)
  );

  let teksTombol = 'Absen Masuk';
  let tombolDisable = loading || !personel;
  let warnaTombol = '#001f3f';
  if (absenPersonelHariIni) {
    if (absenPersonelHariIni.waktu_pulang) {
      teksTombol = 'Selesai (Sudah Absen)';
      tombolDisable = true;
      warnaTombol = '#6c757d';
    } else {
      teksTombol = 'Absen Pulang';
      warnaTombol = '#dc3545';
    }
  }

  const butuhKamera = !!personel && (
    (!absenPersonelHariIni && (statusKehadiran === 'Hadir' || statusKehadiran === 'Dinas Luar')) ||
    (!!absenPersonelHariIni && !absenPersonelHariIni.waktu_pulang)
  );

  if (isCheckingAuth) return <div style={{ padding: '2rem', textAlign: 'center' }}>Memeriksa keamanan dan identitas akun...</div>;

  return (
    <main>
      <Toaster position="top-center" />
      <div className="header-container">
        <div className="logo-wrapper">
          <div className="logo-icon">🏢</div>
          <h1 className="page-title">e-Absensi Setum Polri</h1>
        </div>
        <button onClick={handleLogout} className="btn-danger">Logout</button>
      </div>

      {isAdmin && (
        <DashboardAdmin isAdmin={isAdmin} kehadiranHariIni={kehadiranHariIni} totalDataAbsen={daftarAbsen.length} dataChart={dataChart} opsiChart={opsiChart} />
      )}

      {!personel ? (
        <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
          <h2 style={{ color: '#991b1b' }}>Akun belum terhubung dengan data personel</h2>
          <p>Admin perlu menghubungkan UID akun Firebase ini ke satu data personel sebelum akun dapat melakukan absensi.</p>
          {isAdmin && <p>Untuk akun Admin, tautkan UID akun Admin ke data personel yang sesuai atau gunakan akun personel terpisah untuk absensi.</p>}
        </div>
      ) : (
        <FormAbsensi
          butuhKamera={butuhKamera}
          kameraTerbuka={kameraTerbuka}
          setKameraTerbuka={setKameraTerbuka}
          webcamRef={webcamRef}
          personel={personel}
          absenPegawaiHariIni={absenPersonelHariIni}
          statusKehadiran={statusKehadiran}
          setStatusKehadiran={setStatusKehadiran}
          handleAbsen={() => handleAbsen(absenPersonelHariIni, tanggalHariIni)}
          tombolDisable={tombolDisable}
          loading={loading}
          teksTombol={teksTombol}
          warnaTombol={warnaTombol}
        />
      )}

      <FilterAbsensi filterBulan={filterBulan} setFilterBulan={setFilterBulan} filterTanggal={filterTanggal} setFilterTanggal={setFilterTanggal} kataKunci={kataKunci} setKataKunci={setKataKunci} />

      {isAdmin && (
        <div className="export-container">
          <button onClick={unduhExcel} className="btn-success"><span>📊</span> Unduh Excel</button>
          <button onClick={unduhPDF} className="btn-danger" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span>📑</span> Unduh PDF</button>
        </div>
      )}

      <TabelAbsensi dataTampil={dataTampil} isAdmin={isAdmin} handleEdit={handleEdit} handleHapus={handleHapus} halamanSaatIni={halamanSaatIni} totalHalaman={totalHalaman} setHalamanSaatIni={setHalamanSaatIni} />
    </main>
  );
}
